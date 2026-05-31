const request = require("supertest");
const { Sequelize } = require("sequelize");
const express = require("express");
const cors = require("cors");
const jwtUtils = require("../src/utils/jwtUtils");
require("dotenv").config();


const Project = require("../src/models/project");
const ProjectMember = require("../src/models/projectMember");


const projectService = require("../src/services/projectService");
const projectMemberService = require("../src/services/projectMemberService");

const projectRoutes = require("../src/routes/projectRoutes");
const authMiddleware = require("../src/middleware/authMiddleware");


let app;
let sequelize;


const testUserId = "550e8400-e29b-41d4-a716-446655440001";
const testUser2Id = "550e8400-e29b-41d4-a716-446655440002";
const testUser3Id = "550e8400-e29b-41d4-a716-446655440003";

let testToken;
let testToken2;
let testToken3;
let testProjectId;
let testProject2Id;


beforeAll(async () => {

  sequelize = new Sequelize(
    process.env.DB_TEST_NAME || process.env.DB_NAME,
    process.env.DB_USER,
    process.env.DB_PASSWORD,
    {
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      dialect: "mysql",
      logging: false,
      define: {
        underscored: false
      }
    }
  );

  
  try {
    await sequelize.authenticate();
    console.log("✅ Test database connected");
  } catch (error) {
    console.error("❌ Test database connection failed:", error);
    throw error;
  }

  
  try {
    await sequelize.sync({ force: true });
    console.log("✅ Database tables synced");
  } catch (error) {
    console.error("❌ Database sync failed:", error);
    throw error;
  }

  
  app = express();
  app.use(cors());
  app.use(express.json());

  
  app.get("/", (req, res) => {
    res.send("Project Management Service - Integration Tests");
  });

 
  app.use("/projects", projectRoutes);

  
  testToken = jwtUtils.generateToken(testUserId, "OWNER");
  testToken2 = jwtUtils.generateToken(testUser2Id, "MEMBER");
  testToken3 = jwtUtils.generateToken(testUser3Id, "MEMBER");

  console.log("✅ Test environment setup complete");
});

afterAll(async () => {
  
  try {
    await sequelize.close();
    console.log("✅ Database connection closed");
  } catch (error) {
    console.error("❌ Failed to close database:", error);
  }
});

beforeEach(async () => {
  try {
  
    await ProjectMember.destroy({ where: {} });
    await Project.destroy({ where: {} });

  
    const project1 = await Project.create({
      id: testProjectId || "550e8400-e29b-41d4-a716-446655440010",
      name: "Test Project 1",
      description: "First test project",
      createdBy: testUserId
    });
    testProjectId = project1.id;

    const project2 = await Project.create({
      id: "550e8400-e29b-41d4-a716-446655440011",
      name: "Test Project 2",
      description: "Second test project",
      createdBy: testUser2Id
    });
    testProject2Id = project2.id;

    
    await ProjectMember.create({
      projectId: testProjectId,
      userId: testUserId,
      role: "OWNER"
    });

    await ProjectMember.create({
      projectId: testProject2Id,
      userId: testUser2Id,
      role: "OWNER"
    });

    console.log("✅ Test data prepared");
  } catch (error) {
    console.error("❌ Error in beforeEach:", error);
    throw error;
  }
});



describe("Authorization", () => {
  describe("Missing Token", () => {
    it("should return 401 when token is missing", async () => {
      const response = await request(app).get("/projects");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Authorization token missing");
    });
  });

  describe("Invalid Token", () => {
    it("should return 401 when token is invalid", async () => {
      const response = await request(app)
        .get("/projects")
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Invalid token");
    });

    it("should return 401 when Bearer prefix is missing", async () => {
      const response = await request(app)
        .get("/projects")
        .set("Authorization", testToken);

      expect(response.status).toBe(401);
      expect(response.body.message).toBe("Authorization token missing");
    });
  });

  describe("Valid Token", () => {
    it("should allow request with valid token", async () => {
      const response = await request(app)
        .get("/projects")
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });
  });
});



describe("Project Operations", () => {
  describe("POST /projects - Create Project", () => {
    it("should successfully create a new project", async () => {
      const projectData = {
        name: "New Project",
        description: "A new project created by test"
      };

      const response = await request(app)
        .post("/projects")
        .set("Authorization", `Bearer ${testToken}`)
        .send(projectData);

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
      expect(response.body.name).toBe(projectData.name);
      expect(response.body.description).toBe(projectData.description);
      expect(response.body.createdBy).toBe(testUserId);

      
      const project = await Project.findByPk(response.body.id);
      expect(project).toBeDefined();
      expect(project.name).toBe(projectData.name);

     
      const member = await ProjectMember.findOne({
        where: {
          projectId: response.body.id,
          userId: testUserId
        }
      });
      expect(member).toBeDefined();
      expect(member.role).toBe("OWNER");
    });

    it("should fail to create project without name", async () => {
      const projectData = {
        description: "Missing name"
      };

      const response = await request(app)
        .post("/projects")
        .set("Authorization", `Bearer ${testToken}`)
        .send(projectData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBeDefined();
    });
  });

  describe("GET /projects - Get All User Projects", () => {
    it("should return all projects for current user", async () => {
      const response = await request(app)
        .get("/projects")
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
      expect(response.body[0].id).toBeDefined();
      expect(response.body[0].name).toBeDefined();
    });

    it("should return empty array for user with no projects", async () => {
      
      const newUserToken = jwtUtils.generateToken(
        "550e8400-e29b-41d4-a716-446655440099",
        "MEMBER"
      );

      const response = await request(app)
        .get("/projects")
        .set("Authorization", `Bearer ${newUserToken}`);

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });
  });

  describe("GET /projects/:id - Get Project by ID", () => {
    it("should return project by ID", async () => {
      const response = await request(app)
        .get(`/projects/${testProjectId}`)
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(testProjectId);
      expect(response.body.name).toBe("Test Project 1");
      expect(response.body.description).toBe("First test project");
    });

    it("should return 500 when project not found", async () => {
      const fakeProjectId = "550e8400-e29b-41d4-a716-446655440099";

      const response = await request(app)
        .get(`/projects/${fakeProjectId}`)
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Project not found");
    });
  });

  describe("PUT /projects/:projectId - Update Project", () => {
    it("should update project successfully as OWNER", async () => {
      const updateData = {
        name: "Updated Project Name",
        description: "Updated description"
      };

      const response = await request(app)
        .put(`/projects/${testProjectId}`)
        .set("Authorization", `Bearer ${testToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.name).toBe(updateData.name);
      expect(response.body.description).toBe(updateData.description);

     
      const project = await Project.findByPk(testProjectId);
      expect(project.name).toBe(updateData.name);
    });

    it("should fail to update project as non-member", async () => {
      const updateData = {
        name: "Hacked Project",
        description: "Unauthorized update"
      };

      const response = await request(app)
        .put(`/projects/${testProjectId}`)
        .set("Authorization", `Bearer ${testToken2}`)
        .send(updateData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Not a project member");
    });

    it("should fail to update project as MEMBER (insufficient permission)", async () => {
      
      await ProjectMember.create({
        projectId: testProjectId,
        userId: testUser2Id,
        role: "MEMBER"
      });

      const updateData = {
        name: "Unauthorized Update",
        description: "Should fail"
      };

      const response = await request(app)
        .put(`/projects/${testProjectId}`)
        .set("Authorization", `Bearer ${testToken2}`)
        .send(updateData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("No permission");
    });

    it("should update project as MAINTAINER", async () => {
   
      await ProjectMember.create({
        projectId: testProjectId,
        userId: testUser2Id,
        role: "MAINTAINER"
      });

      const updateData = {
        name: "Updated by Maintainer",
        description: "Maintainer can update"
      };

      const response = await request(app)
        .put(`/projects/${testProjectId}`)
        .set("Authorization", `Bearer ${testToken2}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.name).toBe(updateData.name);
    });
  });

  describe("DELETE /projects/:id - Delete Project", () => {
    it("should delete project successfully", async () => {
      const response = await request(app)
        .delete(`/projects/${testProjectId}`)
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toBe(true);

      
      const project = await Project.findByPk(testProjectId);
      expect(project).toBeNull();

      
      const members = await ProjectMember.findAll({
        where: { projectId: testProjectId }
      });
      expect(members.length).toBe(0);
    });

    it("should return 500 when deleting non-existent project", async () => {
      const fakeProjectId = "550e8400-e29b-41d4-a716-446655440099";

      const response = await request(app)
        .delete(`/projects/${fakeProjectId}`)
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Project not found");
    });
  });
});



describe("Project Members", () => {
  describe("POST /projects/:projectId/members - Add Member", () => {
    it("should add member successfully as OWNER", async () => {
      const memberData = {
        userId: testUser2Id,
        role: "MEMBER"
      };

      const response = await request(app)
        .post(`/projects/${testProjectId}/members`)
        .set("Authorization", `Bearer ${testToken}`)
        .send(memberData);

      expect(response.status).toBe(201);
      expect(response.body.projectId).toBe(testProjectId);
      expect(response.body.userId).toBe(testUser2Id);
      expect(response.body.role).toBe("MEMBER");

   
      const member = await ProjectMember.findOne({
        where: {
          projectId: testProjectId,
          userId: testUser2Id
        }
      });
      expect(member).toBeDefined();
      expect(member.role).toBe("MEMBER");
    });

    it("should add member as MAINTAINER role", async () => {
      const memberData = {
        userId: testUser2Id,
        role: "MAINTAINER"
      };

      const response = await request(app)
        .post(`/projects/${testProjectId}/members`)
        .set("Authorization", `Bearer ${testToken}`)
        .send(memberData);

      expect(response.status).toBe(201);
      expect(response.body.role).toBe("MAINTAINER");
    });

    it("should fail to add duplicate member", async () => {
   
      await ProjectMember.create({
        projectId: testProjectId,
        userId: testUser2Id,
        role: "MEMBER"
      });

  
      const memberData = {
        userId: testUser2Id,
        role: "MAINTAINER"
      };

      const response = await request(app)
        .post(`/projects/${testProjectId}/members`)
        .set("Authorization", `Bearer ${testToken}`)
        .send(memberData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("User already member");
    });

    it("should fail to assign OWNER role", async () => {
      const memberData = {
        userId: testUser2Id,
        role: "OWNER"
      };

      const response = await request(app)
        .post(`/projects/${testProjectId}/members`)
        .set("Authorization", `Bearer ${testToken}`)
        .send(memberData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Cannot assign OWNER");
    });

    it("should fail to add member as MEMBER (insufficient permission)", async () => {
   
      await ProjectMember.create({
        projectId: testProjectId,
        userId: testUser2Id,
        role: "MEMBER"
      });

      const memberData = {
        userId: testUser3Id,
        role: "MEMBER"
      };

      const response = await request(app)
        .post(`/projects/${testProjectId}/members`)
        .set("Authorization", `Bearer ${testToken2}`)
        .send(memberData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("No permission");
    });

    it("should fail when project does not exist", async () => {
      const fakeProjectId = "550e8400-e29b-41d4-a716-446655440099";

      const memberData = {
        userId: testUser2Id,
        role: "MEMBER"
      };

      const response = await request(app)
        .post(`/projects/${fakeProjectId}/members`)
        .set("Authorization", `Bearer ${testToken}`)
        .send(memberData);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Project not found");
    });
  });

  describe("DELETE /projects/:projectId/members/:userId - Remove Member", () => {
    beforeEach(async () => {
  
      await ProjectMember.create({
        projectId: testProjectId,
        userId: testUser2Id,
        role: "MEMBER"
      });
    });

    it("should remove member successfully as OWNER", async () => {
      const response = await request(app)
        .delete(`/projects/${testProjectId}/members/${testUser2Id}`)
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toBe(true);

      
      const member = await ProjectMember.findOne({
        where: {
          projectId: testProjectId,
          userId: testUser2Id
        }
      });
      expect(member).toBeNull();
    });

    it("should fail to remove non-existent member", async () => {
      const response = await request(app)
        .delete(`/projects/${testProjectId}/members/${testUser3Id}`)
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Member not found");
    });

    it("should fail to remove member as non-OWNER", async () => {
      const response = await request(app)
        .delete(`/projects/${testProjectId}/members/${testUser2Id}`)
        .set("Authorization", `Bearer ${testToken2}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Only OWNER can remove");
    });

    it("should fail to remove OWNER member", async () => {
    
      const ownerResponse = await request(app)
        .post(`/projects/${testProjectId}/members`)
        .set("Authorization", `Bearer ${testToken}`)
        .send({
          userId: testUser3Id,
          role: "MAINTAINER"
        });

     
      await request(app)
        .post(`/projects/${testProjectId}/transfer_ownership`)
        .set("Authorization", `Bearer ${testToken}`)
        .send({
          newOwnerId: testUser3Id
        });

     
      const response = await request(app)
        .delete(`/projects/${testProjectId}/members/${testUser3Id}`)
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Cannot remove OWNER");
    });
  });
});


describe("Ownership Transfer", () => {
  beforeEach(async () => {

    await ProjectMember.create({
      projectId: testProjectId,
      userId: testUser2Id,
      role: "MAINTAINER"
    });
  });

  describe("POST /projects/:projectId/transfer_ownership", () => {
    it("should transfer ownership successfully", async () => {
      const response = await request(app)
        .post(`/projects/${testProjectId}/transfer_ownership`)
        .set("Authorization", `Bearer ${testToken}`)
        .send({
          newOwnerId: testUser2Id
        });

      expect(response.status).toBe(200);
      expect(response.body).toBe(true);

     
      const oldOwner = await ProjectMember.findOne({
        where: {
          projectId: testProjectId,
          userId: testUserId
        }
      });
      expect(oldOwner.role).toBe("MAINTAINER");

      const newOwner = await ProjectMember.findOne({
        where: {
          projectId: testProjectId,
          userId: testUser2Id
        }
      });
      expect(newOwner.role).toBe("OWNER");
    });

    it("should fail when new owner is not a member", async () => {
      const response = await request(app)
        .post(`/projects/${testProjectId}/transfer_ownership`)
        .set("Authorization", `Bearer ${testToken}`)
        .send({
          newOwnerId: testUser3Id
        });

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("New owner not member");
    });

    it("should fail when current user is not OWNER", async () => {
      const response = await request(app)
        .post(`/projects/${testProjectId}/transfer_ownership`)
        .set("Authorization", `Bearer ${testToken2}`)
        .send({
          newOwnerId: testUserId
        });

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Only OWNER can transfer ownership");
    });

    it("should fail when current user is not a member", async () => {
      const newUserToken = jwtUtils.generateToken(
        "550e8400-e29b-41d4-a716-446655440099",
        "MEMBER"
      );

      const response = await request(app)
        .post(`/projects/${testProjectId}/transfer_ownership`)
        .set("Authorization", `Bearer ${newUserToken}`)
        .send({
          newOwnerId: testUser2Id
        });

      expect(response.status).toBe(500);
      expect(response.body.message).toBe("Current user not member");
    });
  });
});



describe("User Roles", () => {
  describe("GET /projects/:projectId/role", () => {
    it("should return OWNER role for project owner", async () => {
      const response = await request(app)
        .get(`/projects/${testProjectId}/role`)
        .set("Authorization", `Bearer ${testToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toBe("OWNER");
    });

    it("should return MEMBER role for project member", async () => {
   
      await ProjectMember.create({
        projectId: testProjectId,
        userId: testUser2Id,
        role: "MEMBER"
      });

      const response = await request(app)
        .get(`/projects/${testProjectId}/role`)
        .set("Authorization", `Bearer ${testToken2}`);

      expect(response.status).toBe(200);
      expect(response.body).toBe("MEMBER");
    });

    it("should return MAINTAINER role for maintainer", async () => {
      
      await ProjectMember.create({
        projectId: testProjectId,
        userId: testUser2Id,
        role: "MAINTAINER"
      });

      const response = await request(app)
        .get(`/projects/${testProjectId}/role`)
        .set("Authorization", `Bearer ${testToken2}`);

      expect(response.status).toBe(200);
      expect(response.body).toBe("MAINTAINER");
    });

    it("should return NO_ROLE for non-member", async () => {
      const response = await request(app)
        .get(`/projects/${testProjectId}/role`)
        .set("Authorization", `Bearer ${testToken2}`);

      expect(response.status).toBe(200);
      expect(response.body).toBe("NO_ROLE");
    });

    it("should return NO_ROLE for user not in project", async () => {
      const newUserToken = jwtUtils.generateToken(
        "550e8400-e29b-41d4-a716-446655440099",
        "MEMBER"
      );

      const response = await request(app)
        .get(`/projects/${testProjectId}/role`)
        .set("Authorization", `Bearer ${newUserToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toBe("NO_ROLE");
    });
  });
});


describe("Integration Scenarios", () => {
  it("should handle complete project workflow", async () => {
   
    const createResponse = await request(app)
      .post("/projects")
      .set("Authorization", `Bearer ${testToken}`)
      .send({
        name: "Workflow Test Project",
        description: "Complete workflow test"
      });

    expect(createResponse.status).toBe(201);
    const projectId = createResponse.body.id;

    
    const addMemberResponse = await request(app)
      .post(`/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${testToken}`)
      .send({
        userId: testUser2Id,
        role: "MAINTAINER"
      });

    expect(addMemberResponse.status).toBe(201);

   
    const updateResponse = await request(app)
      .put(`/projects/${projectId}`)
      .set("Authorization", `Bearer ${testToken}`)
      .send({
        name: "Updated Workflow Test",
        description: "Updated during workflow"
      });

    expect(updateResponse.status).toBe(200);

   
    const roleResponse = await request(app)
      .get(`/projects/${projectId}/role`)
      .set("Authorization", `Bearer ${testToken2}`);

    expect(roleResponse.status).toBe(200);
    expect(roleResponse.body).toBe("MAINTAINER");

   
    const getResponse = await request(app)
      .get(`/projects/${projectId}`)
      .set("Authorization", `Bearer ${testToken}`);

    expect(getResponse.status).toBe(200);
    expect(getResponse.body.name).toBe("Updated Workflow Test");
  });

  it("should handle multiple projects per user", async () => {
  
    const project1 = await request(app)
      .post("/projects")
      .set("Authorization", `Bearer ${testToken}`)
      .send({
        name: "Project A",
        description: "First project"
      });

    const project2 = await request(app)
      .post("/projects")
      .set("Authorization", `Bearer ${testToken}`)
      .send({
        name: "Project B",
        description: "Second project"
      });

    const project3 = await request(app)
      .post("/projects")
      .set("Authorization", `Bearer ${testToken}`)
      .send({
        name: "Project C",
        description: "Third project"
      });

    expect(project1.status).toBe(201);
    expect(project2.status).toBe(201);
    expect(project3.status).toBe(201);

    
    const response = await request(app)
      .get("/projects")
      .set("Authorization", `Bearer ${testToken}`);

    expect(response.status).toBe(200);
    expect(response.body.length).toBeGreaterThanOrEqual(3);
  });

  it("should handle role escalation and de-escalation", async () => {
   
    await ProjectMember.create({
      projectId: testProjectId,
      userId: testUser2Id,
      role: "MEMBER"
    });

    
    let roleResponse = await request(app)
      .get(`/projects/${testProjectId}/role`)
      .set("Authorization", `Bearer ${testToken2}`);
    expect(roleResponse.body).toBe("MEMBER");

  
    await ProjectMember.destroy({
      where: {
        projectId: testProjectId,
        userId: testUser2Id
      }
    });

    await ProjectMember.create({
      projectId: testProjectId,
      userId: testUser2Id,
      role: "MAINTAINER"
    });

    
    roleResponse = await request(app)
      .get(`/projects/${testProjectId}/role`)
      .set("Authorization", `Bearer ${testToken2}`);
    expect(roleResponse.body).toBe("MAINTAINER");
  });
});



describe("Database Integrity", () => {
  it("should maintain referential integrity when deleting project", async () => {
    
    await ProjectMember.create({
      projectId: testProjectId,
      userId: testUser2Id,
      role: "MEMBER"
    });

    await ProjectMember.create({
      projectId: testProjectId,
      userId: testUser3Id,
      role: "MAINTAINER"
    });

   
    const response = await request(app)
      .delete(`/projects/${testProjectId}`)
      .set("Authorization", `Bearer ${testToken}`);

    expect(response.status).toBe(200);

   
    const members = await ProjectMember.findAll({
      where: { projectId: testProjectId }
    });
    expect(members.length).toBe(0);

    
    const project = await Project.findByPk(testProjectId);
    expect(project).toBeNull();
  });

  it("should maintain data consistency across concurrent operations", async () => {
    const member1 = testUser2Id;
    const member2 = testUser3Id;

    
    const responses = await Promise.all([
      request(app)
        .post(`/projects/${testProjectId}/members`)
        .set("Authorization", `Bearer ${testToken}`)
        .send({
          userId: member1,
          role: "MEMBER"
        }),
      request(app)
        .post(`/projects/${testProjectId}/members`)
        .set("Authorization", `Bearer ${testToken}`)
        .send({
          userId: member2,
          role: "MEMBER"
        })
    ]);

    expect(responses[0].status).toBe(201);
    expect(responses[1].status).toBe(201);

    
    const members = await ProjectMember.findAll({
      where: { projectId: testProjectId }
    });
    expect(members.length).toBeGreaterThanOrEqual(3); 
  });
});
