const { v4: uuidv4 } = require("uuid");

const Project = require("../models/project");
const ProjectMember = require("../models/projectMember");

// CREATE PROJECT
const createProject = async (userId, data) => {

  const project = await Project.create({
    id: uuidv4(),
    name: data.name,
    description: data.description,
    createdBy: userId
  });

  // Add creator as OWNER
  await ProjectMember.create({
    projectId: project.id,   // ✅ camelCase
    userId: userId,          // ✅ camelCase
    role: "OWNER"
  });

  return project;
};

// GET PROJECT BY ID
const getProjectById = async (projectId) => {

  const project = await Project.findByPk(projectId);

  if (!project) {
    throw new Error("Project not found");
  }

  return project;
};

// ✅ FIXED (MAIN ERROR HERE)
const getProjectsForCurrentUser = async (userId) => {

  const members = await ProjectMember.findAll({
    where: {
      userId: userId   // ✅ FIXED
    },
    include: [
      {
        model: Project,
        as:"project"
      }
    ]
  });

  return members.map(member => member.project);
};

// UPDATE PROJECT
const updateProject = async (projectId, userId, data) => {

  const member = await ProjectMember.findOne({
    where: {
      projectId: projectId,   // ✅ FIXED
      userId: userId          // ✅ FIXED
    }
  });

  if (!member) {
    throw new Error("Not a project member");
  }

  if (
    member.role !== "OWNER" &&
    member.role !== "MAINTAINER"
  ) {
    throw new Error("No permission");
  }

  const project = await Project.findByPk(projectId);

  if (!project) {
    throw new Error("Project not found");
  }

  project.name = data.name;
  project.description = data.description;

  await project.save();

  return project;
};

// DELETE PROJECT
const deleteProject = async (projectId) => {

  const project = await Project.findByPk(projectId);

  if (!project) {
    throw new Error("Project not found");
  }

  await ProjectMember.destroy({
    where: {
      projectId: projectId   // ✅ FIXED
    }
  });

  await project.destroy();

  return true;
};

module.exports = {
  createProject,
  getProjectById,
  getProjectsForCurrentUser,
  updateProject,
  deleteProject
};