const projectService = require("../services/projectService");
const projectMemberService = require("../services/projectMemberService");

async function createProject(req, res) {
  try {
    const userId = req.user.id;

    const project = await projectService.createProject(
      userId,
      req.body
    );

    return res.status(201).json(project);

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

async function addProjectMember(req, res) {
  try {
    const currentUserId = req.user.id;
    const projectId = req.params.projectId;

    const { userId, role } = req.body;

    const member = await projectMemberService.addProjectMember(
      projectId,
      currentUserId,
      role,
      userId
    );

    return res.status(201).json(member);

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

async function getProjectById(req, res) {
  try {
    const project = await projectService.getProjectById(
      req.params.projectId || req.params.id
    );

    return res.status(200).json(project);

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

async function getProjectsForCurrentUser(req, res) {
  try {
    const userId = req.user.id;

    const projects = await projectService.getProjectsForCurrentUser(
      userId
    );

    return res.status(200).json(projects);

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

async function deleteProject(req, res) {
  try {
    await projectService.deleteProject(
      req.params.projectId || req.params.id
    );

    return res.status(200).json({
      message: "Project deleted successfully"
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

async function updateProject(req, res) {
  try {
    const userId = req.user.id;

    const project = await projectService.updateProject(
      req.params.projectId,
      userId,
      req.body
    );

    return res.status(200).json(project);

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

async function removeProjectMember(req, res) {
  try {
    const currentUserId = req.user.id;

    await projectMemberService.removeProjectMember(
      req.params.projectId,
      currentUserId,
      req.params.userId
    );

    return res.status(200).json({
      message: "Member removed successfully"
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

async function transferProjectOwnership(req, res) {
  try {
    const currentUserId = req.user.id;

    await projectMemberService.transferProjectOwnership(
      req.params.projectId,
      currentUserId,
      req.body.newOwnerId
    );

    return res.status(200).json({
      message: "Ownership transferred successfully"
    });

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

async function getUserRoleForProject(req, res) {
  try {
    const userId = req.user.id;

    const role = await projectMemberService.getUserRoleForProject(
      req.params.projectId,
      userId
    );

    
    return res.status(200).json(role);

  } catch (error) {
    return res.status(500).json({
      message: error.message
    });
  }
}

module.exports = {
  createProject,
  addProjectMember,
  getProjectById,
  getProjectsForCurrentUser,
  deleteProject,
  updateProject,
  removeProjectMember,
  transferProjectOwnership,
  getUserRoleForProject
};