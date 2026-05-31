const projectService = require("../src/services/projectService");
const projectMemberService = require("../src/services/projectMemberService");
const Project = require("../src/models/project");
const ProjectMember = require("../src/models/projectMember");

jest.mock("../src/models/project");
jest.mock("../src/models/projectMember");
jest.mock("uuid");

const { v4: uuidv4 } = require("uuid");

describe("projectService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("createProject", () => {
    it("should create a project and add creator as OWNER", async () => {
      const userId = "user-123";
      const projectId = "project-123";
      const projectData = {
        name: "Test Project",
        description: "A test project"
      };

      uuidv4.mockReturnValue(projectId);

      const mockProject = {
        id: projectId,
        name: projectData.name,
        description: projectData.description,
        createdBy: userId
      };

      Project.create.mockResolvedValue(mockProject);
      ProjectMember.create.mockResolvedValue({
        projectId,
        userId,
        role: "OWNER"
      });

      const result = await projectService.createProject(userId, projectData);

      expect(Project.create).toHaveBeenCalledWith({
        id: projectId,
        name: projectData.name,
        description: projectData.description,
        createdBy: userId
      });

      expect(ProjectMember.create).toHaveBeenCalledWith({
        projectId,
        userId,
        role: "OWNER"
      });

      expect(result).toEqual(mockProject);
    });

    it("should handle project creation errors", async () => {
      const userId = "user-123";
      const projectData = {
        name: "Test Project",
        description: "A test project"
      };

      Project.create.mockRejectedValue(new Error("Database error"));

      await expect(
        projectService.createProject(userId, projectData)
      ).rejects.toThrow("Database error");
    });
  });

  describe("getProjectById", () => {
    it("should return a project by ID", async () => {
      const projectId = "project-123";
      const mockProject = {
        id: projectId,
        name: "Test Project",
        description: "A test project",
        createdBy: "user-123"
      };

      Project.findByPk.mockResolvedValue(mockProject);

      const result = await projectService.getProjectById(projectId);

      expect(Project.findByPk).toHaveBeenCalledWith(projectId);
      expect(result).toEqual(mockProject);
    });

    it("should throw error when project not found", async () => {
      const projectId = "non-existent";

      Project.findByPk.mockResolvedValue(null);

      await expect(
        projectService.getProjectById(projectId)
      ).rejects.toThrow("Project not found");
    });
  });

  describe("getProjectsForCurrentUser", () => {
    it("should return all projects for a user", async () => {
      const userId = "user-123";
      const mockProjects = [
        {
          id: "project-1",
          name: "Project 1",
          project: { id: "project-1", name: "Project 1" }
        },
        {
          id: "project-2",
          name: "Project 2",
          project: { id: "project-2", name: "Project 2" }
        }
      ];

      ProjectMember.findAll.mockResolvedValue(mockProjects);

      const result = await projectService.getProjectsForCurrentUser(userId);

      expect(ProjectMember.findAll).toHaveBeenCalledWith({
        where: { userId },
        include: [
          {
            model: Project,
            as: "project"
          }
        ]
      });

      expect(result).toEqual([
        { id: "project-1", name: "Project 1" },
        { id: "project-2", name: "Project 2" }
      ]);
    });

    it("should return empty array when user has no projects", async () => {
      const userId = "user-123";

      ProjectMember.findAll.mockResolvedValue([]);

      const result = await projectService.getProjectsForCurrentUser(userId);

      expect(result).toEqual([]);
    });
  });

  describe("updateProject", () => {
    it("should update project when user is OWNER", async () => {
      const projectId = "project-123";
      const userId = "user-123";
      const updateData = {
        name: "Updated Project",
        description: "Updated description"
      };

      const mockMember = {
        projectId,
        userId,
        role: "OWNER"
      };

      const mockProject = {
        id: projectId,
        name: "Test Project",
        description: "A test project",
        createdBy: userId,
        save: jest.fn().mockResolvedValue(true)
      };

      ProjectMember.findOne.mockResolvedValue(mockMember);
      Project.findByPk.mockResolvedValue(mockProject);

      const result = await projectService.updateProject(
        projectId,
        userId,
        updateData
      );

      expect(mockProject.name).toBe(updateData.name);
      expect(mockProject.description).toBe(updateData.description);
      expect(mockProject.save).toHaveBeenCalled();
      expect(result).toEqual(mockProject);
    });

    it("should update project when user is MAINTAINER", async () => {
      const projectId = "project-123";
      const userId = "user-123";
      const updateData = {
        name: "Updated Project",
        description: "Updated description"
      };

      const mockMember = {
        projectId,
        userId,
        role: "MAINTAINER"
      };

      const mockProject = {
        id: projectId,
        name: "Test Project",
        description: "A test project",
        save: jest.fn().mockResolvedValue(true)
      };

      ProjectMember.findOne.mockResolvedValue(mockMember);
      Project.findByPk.mockResolvedValue(mockProject);

      const result = await projectService.updateProject(
        projectId,
        userId,
        updateData
      );

      expect(mockProject.save).toHaveBeenCalled();
      expect(result).toEqual(mockProject);
    });

    it("should throw error when user is not a project member", async () => {
      const projectId = "project-123";
      const userId = "user-123";

      ProjectMember.findOne.mockResolvedValue(null);

      await expect(
        projectService.updateProject(projectId, userId, {})
      ).rejects.toThrow("Not a project member");
    });

    it("should throw error when user has no permission (MEMBER)", async () => {
      const projectId = "project-123";
      const userId = "user-123";

      const mockMember = {
        projectId,
        userId,
        role: "MEMBER"
      };

      ProjectMember.findOne.mockResolvedValue(mockMember);

      await expect(
        projectService.updateProject(projectId, userId, {})
      ).rejects.toThrow("No permission");
    });

    it("should throw error when project not found", async () => {
      const projectId = "project-123";
      const userId = "user-123";

      const mockMember = {
        projectId,
        userId,
        role: "OWNER"
      };

      ProjectMember.findOne.mockResolvedValue(mockMember);
      Project.findByPk.mockResolvedValue(null);

      await expect(
        projectService.updateProject(projectId, userId, {})
      ).rejects.toThrow("Project not found");
    });
  });

  describe("deleteProject", () => {
    it("should delete a project and its members", async () => {
      const projectId = "project-123";

      const mockProject = {
        id: projectId,
        destroy: jest.fn().mockResolvedValue(true)
      };

      Project.findByPk.mockResolvedValue(mockProject);
      ProjectMember.destroy.mockResolvedValue(3);

      const result = await projectService.deleteProject(projectId);

      expect(Project.findByPk).toHaveBeenCalledWith(projectId);
      expect(ProjectMember.destroy).toHaveBeenCalledWith({
        where: { projectId }
      });
      expect(mockProject.destroy).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it("should throw error when project not found", async () => {
      const projectId = "non-existent";

      Project.findByPk.mockResolvedValue(null);

      await expect(projectService.deleteProject(projectId)).rejects.toThrow(
        "Project not found"
      );
    });
  });
});

describe("projectMemberService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("addProjectMember", () => {
    it("should add a new member when user has permission", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newUserId = "user-456";
      const role = "MEMBER";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "OWNER"
      };

      const mockNewMember = {
        projectId,
        userId: newUserId,
        role
      };

      const mockProject = {
        id: projectId,
        name: "Test Project"
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentMember)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(mockNewMember);

      Project.findByPk.mockResolvedValue(mockProject);
      ProjectMember.create.mockResolvedValue(mockNewMember);

      const result = await projectMemberService.addProjectMember(
        projectId,
        currentUserId,
        role,
        newUserId
      );

      expect(ProjectMember.create).toHaveBeenCalledWith({
        projectId,
        userId: newUserId,
        role
      });

      expect(result).toEqual(mockNewMember);
    });

    it("should add member when user is MAINTAINER", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newUserId = "user-456";
      const role = "MEMBER";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "MAINTAINER"
      };

      const mockNewMember = {
        projectId,
        userId: newUserId,
        role
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentMember)
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(mockNewMember);

      Project.findByPk.mockResolvedValue({ id: projectId });
      ProjectMember.create.mockResolvedValue(mockNewMember);

      const result = await projectMemberService.addProjectMember(
        projectId,
        currentUserId,
        role,
        newUserId
      );

      expect(result).toEqual(mockNewMember);
    });

    it("should throw error when current user is not a member", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newUserId = "user-456";

      ProjectMember.findOne.mockResolvedValueOnce(null);

      await expect(
        projectMemberService.addProjectMember(
          projectId,
          currentUserId,
          "MEMBER",
          newUserId
        )
      ).rejects.toThrow("Current user not member");
    });

    it("should throw error when current user has no permission", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newUserId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "MEMBER"
      };

      ProjectMember.findOne.mockResolvedValueOnce(mockCurrentMember);

      await expect(
        projectMemberService.addProjectMember(
          projectId,
          currentUserId,
          "MEMBER",
          newUserId
        )
      ).rejects.toThrow("No permission");
    });

    it("should throw error when trying to assign OWNER role", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newUserId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "OWNER"
      };

      ProjectMember.findOne.mockResolvedValueOnce(mockCurrentMember);

      await expect(
        projectMemberService.addProjectMember(
          projectId,
          currentUserId,
          "OWNER",
          newUserId
        )
      ).rejects.toThrow("Cannot assign OWNER");
    });

    it("should throw error when user is already a member", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newUserId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "OWNER"
      };

      const mockExistingMember = {
        projectId,
        userId: newUserId,
        role: "MEMBER"
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentMember)
        .mockResolvedValueOnce(mockExistingMember);

      await expect(
        projectMemberService.addProjectMember(
          projectId,
          currentUserId,
          "MEMBER",
          newUserId
        )
      ).rejects.toThrow("User already member");
    });

    it("should throw error when project not found", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newUserId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "OWNER"
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentMember)
        .mockResolvedValueOnce(null);

      Project.findByPk.mockResolvedValue(null);

      await expect(
        projectMemberService.addProjectMember(
          projectId,
          currentUserId,
          "MEMBER",
          newUserId
        )
      ).rejects.toThrow("Project not found");
    });
  });

  describe("removeProjectMember", () => {
    it("should remove a member when user is OWNER", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const memberToRemoveId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "OWNER"
      };

      const mockMemberToRemove = {
        projectId,
        userId: memberToRemoveId,
        role: "MEMBER",
        destroy: jest.fn().mockResolvedValue(true)
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentMember)
        .mockResolvedValueOnce(mockMemberToRemove);

      const result = await projectMemberService.removeProjectMember(
        projectId,
        currentUserId,
        memberToRemoveId
      );

      expect(mockMemberToRemove.destroy).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it("should throw error when current user is not a member", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const memberToRemoveId = "user-456";

      ProjectMember.findOne.mockResolvedValueOnce(null);

      await expect(
        projectMemberService.removeProjectMember(
          projectId,
          currentUserId,
          memberToRemoveId
        )
      ).rejects.toThrow("Current user not member");
    });

    it("should throw error when current user is not OWNER", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const memberToRemoveId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "MEMBER"
      };

      ProjectMember.findOne.mockResolvedValueOnce(mockCurrentMember);

      await expect(
        projectMemberService.removeProjectMember(
          projectId,
          currentUserId,
          memberToRemoveId
        )
      ).rejects.toThrow("Only OWNER can remove");
    });

    it("should throw error when member not found", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const memberToRemoveId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "OWNER"
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentMember)
        .mockResolvedValueOnce(null);

      await expect(
        projectMemberService.removeProjectMember(
          projectId,
          currentUserId,
          memberToRemoveId
        )
      ).rejects.toThrow("Member not found");
    });

    it("should throw error when trying to remove OWNER", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const memberToRemoveId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "OWNER"
      };

      const mockMemberToRemove = {
        projectId,
        userId: memberToRemoveId,
        role: "OWNER"
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentMember)
        .mockResolvedValueOnce(mockMemberToRemove);

      await expect(
        projectMemberService.removeProjectMember(
          projectId,
          currentUserId,
          memberToRemoveId
        )
      ).rejects.toThrow("Cannot remove OWNER");
    });
  });

  describe("transferProjectOwnership", () => {
    it("should transfer ownership from current owner to new owner", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newOwnerId = "user-456";

      const mockCurrentOwner = {
        projectId,
        userId: currentUserId,
        role: "OWNER",
        save: jest.fn().mockResolvedValue(true)
      };

      const mockNewOwner = {
        projectId,
        userId: newOwnerId,
        role: "MEMBER",
        save: jest.fn().mockResolvedValue(true)
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentOwner)
        .mockResolvedValueOnce(mockNewOwner);

      const result = await projectMemberService.transferProjectOwnership(
        projectId,
        currentUserId,
        newOwnerId
      );

      expect(mockCurrentOwner.role).toBe("MAINTAINER");
      expect(mockNewOwner.role).toBe("OWNER");
      expect(mockCurrentOwner.save).toHaveBeenCalled();
      expect(mockNewOwner.save).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it("should throw error when current user is not a member", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newOwnerId = "user-456";

      ProjectMember.findOne.mockResolvedValueOnce(null);

      await expect(
        projectMemberService.transferProjectOwnership(
          projectId,
          currentUserId,
          newOwnerId
        )
      ).rejects.toThrow("Current user not member");
    });

    it("should throw error when current user is not OWNER", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newOwnerId = "user-456";

      const mockCurrentMember = {
        projectId,
        userId: currentUserId,
        role: "MEMBER"
      };

      ProjectMember.findOne.mockResolvedValueOnce(mockCurrentMember);

      await expect(
        projectMemberService.transferProjectOwnership(
          projectId,
          currentUserId,
          newOwnerId
        )
      ).rejects.toThrow("Only OWNER can transfer ownership");
    });

    it("should throw error when new owner is not a member", async () => {
      const projectId = "project-123";
      const currentUserId = "user-123";
      const newOwnerId = "user-456";

      const mockCurrentOwner = {
        projectId,
        userId: currentUserId,
        role: "OWNER"
      };

      ProjectMember.findOne
        .mockResolvedValueOnce(mockCurrentOwner)
        .mockResolvedValueOnce(null);

      await expect(
        projectMemberService.transferProjectOwnership(
          projectId,
          currentUserId,
          newOwnerId
        )
      ).rejects.toThrow("New owner not member");
    });
  });

  describe("getUserRoleForProject", () => {
    it("should return user role when user is a project member", async () => {
      const projectId = "project-123";
      const userId = "user-123";

      const mockMember = {
        projectId,
        userId,
        role: "MAINTAINER"
      };

      ProjectMember.findOne.mockResolvedValue(mockMember);

      const result = await projectMemberService.getUserRoleForProject(
        projectId,
        userId
      );

      expect(result).toBe("MAINTAINER");
    });

    it("should return NO_ROLE when user is not a member", async () => {
      const projectId = "project-123";
      const userId = "user-123";

      ProjectMember.findOne.mockResolvedValue(null);

      const result = await projectMemberService.getUserRoleForProject(
        projectId,
        userId
      );

      expect(result).toBe("NO_ROLE");
    });

    it("should handle OWNER role", async () => {
      const projectId = "project-123";
      const userId = "user-123";

      const mockMember = {
        projectId,
        userId,
        role: "OWNER"
      };

      ProjectMember.findOne.mockResolvedValue(mockMember);

      const result = await projectMemberService.getUserRoleForProject(
        projectId,
        userId
      );

      expect(result).toBe("OWNER");
    });

    it("should handle MEMBER role", async () => {
      const projectId = "project-123";
      const userId = "user-123";

      const mockMember = {
        projectId,
        userId,
        role: "MEMBER"
      };

      ProjectMember.findOne.mockResolvedValue(mockMember);

      const result = await projectMemberService.getUserRoleForProject(
        projectId,
        userId
      );

      expect(result).toBe("MEMBER");
    });
  });
});
