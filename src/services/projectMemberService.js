const Project = require("../models/project");
const ProjectMember = require("../models/projectMember");

const addProjectMember = async (projectId, currentUserId, role, userId) => {

  console.log("DEBUG addProjectMember INPUT:", {
    projectId,
    currentUserId,
    role,
    userId
  });

  const currentMember = await ProjectMember.findOne({
    where: { projectId, userId: currentUserId }
  });

  console.log("DEBUG currentMember:", currentMember);

  if (!currentMember) throw new Error("Current user not member");

  if (currentMember.role !== "OWNER" && currentMember.role !== "MAINTAINER") {
    throw new Error("No permission");
  }

  if (role === "OWNER") throw new Error("Cannot assign OWNER");

  const existingMember = await ProjectMember.findOne({
    where: { projectId, userId }
  });

  console.log("DEBUG existingMember:", existingMember);

  if (existingMember) throw new Error("User already member");

  const project = await Project.findByPk(projectId);

  console.log("DEBUG project:", project);

  if (!project) throw new Error("Project not found");

  const member = await ProjectMember.create({
    projectId,
    userId,
    role
  });

  console.log("DEBUG created member:", member);

  return member;
};

const removeProjectMember = async (projectId, currentUserId, userId) => {

  console.log("DEBUG removeProjectMember INPUT:", {
    projectId,
    currentUserId,
    userId
  });

  const currentMember = await ProjectMember.findOne({
    where: { projectId, userId: currentUserId }
  });

  console.log("DEBUG currentMember:", currentMember);

  if (!currentMember) throw new Error("Current user not member");

  if (currentMember.role !== "OWNER") throw new Error("Only OWNER can remove");

  const member = await ProjectMember.findOne({
    where: { projectId, userId }
  });

  console.log("DEBUG member:", member);

  if (!member) throw new Error("Member not found");

  if (member.role === "OWNER") throw new Error("Cannot remove OWNER");

  await member.destroy();

  return true;
};

const transferProjectOwnership = async (projectId, currentUserId, newOwnerId) => {

  console.log("DEBUG transferProjectOwnership INPUT:", {
    projectId,
    currentUserId,
    newOwnerId
  });

  const currentOwner = await ProjectMember.findOne({
    where: { projectId, userId: currentUserId }
  });

  console.log("DEBUG currentOwner:", currentOwner);

  if (!currentOwner) throw new Error("Current user not member");

  if (currentOwner.role !== "OWNER") {
    throw new Error("Only OWNER can transfer ownership");
  }

  const newOwner = await ProjectMember.findOne({
    where: { projectId, userId: newOwnerId }
  });

  console.log("DEBUG newOwner:", newOwner);

  if (!newOwner) throw new Error("New owner not member");

  currentOwner.role = "MAINTAINER";
  newOwner.role = "OWNER";

  await currentOwner.save();
  await newOwner.save();

  return true;
};

const getUserRoleForProject = async (projectId, userId) => {

  console.log("DEBUG getUserRoleForProject INPUT:", {
    projectId,
    userId
  });

  const member = await ProjectMember.findOne({
    where: { projectId, userId }
  });

  console.log("DEBUG member:", member);

  if (!member) return "NO_ROLE";

  return member.role;
};

module.exports = {
  addProjectMember,
  removeProjectMember,
  transferProjectOwnership,
  getUserRoleForProject
};