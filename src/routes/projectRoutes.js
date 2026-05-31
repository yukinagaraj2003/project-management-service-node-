const express = require("express");
console.log("PROJECT ROUTES LOADED");

const router = express.Router();

const projectController =
  require("../controllers/projectController");

const authMiddleware =
  require("../middleware/authMiddleware");



router.post(
  "/",
  authMiddleware,
  projectController.createProject
);



router.post(
  "/:projectId/members",
  authMiddleware,
  projectController.addProjectMember
);



router.get(
  "/:id",
  authMiddleware,
  projectController.getProjectById
);



router.get(
  "/",
  authMiddleware,
  projectController.getProjectsForCurrentUser
);



router.delete(
  "/:id",
  authMiddleware,
  projectController.deleteProject
);



router.put(
  "/:projectId",
  authMiddleware,
  projectController.updateProject
);



router.delete(
  "/:projectId/members/:userId",
  authMiddleware,
  projectController.removeProjectMember
);



router.post(
  "/:projectId/transfer_ownership",
  authMiddleware,
  projectController.transferProjectOwnership
);

router.get(
  "/:projectId/role",
  authMiddleware,
  (req, res, next) => {
    console.log("ROLE ROUTE HIT");
    next();
  },
  projectController.getUserRoleForProject
);


module.exports = router;