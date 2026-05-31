const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Project = require("./project");

const ProjectMember = sequelize.define(
  "ProjectMember",
  {
    projectId: {
      type: DataTypes.CHAR(36),
      allowNull: false,
      field: "projectId"
    },

    userId: {
      type: DataTypes.CHAR(36),
      allowNull: false,
      field: "userId"
    },

    role: {
      type: DataTypes.ENUM("OWNER", "MAINTAINER", "MEMBER"),
      defaultValue: "MEMBER"
    }
  },
  {
    tableName: "project_members",
    timestamps: false,
    freezeTableName: true
  }
);

Project.hasMany(ProjectMember, {
  foreignKey: { name: "projectId", field: "projectId" }, // 🔥 IMPORTANT FIX
  sourceKey: "id",
  as: "members"
});

ProjectMember.belongsTo(Project, {
  foreignKey: { name: "projectId", field: "projectId" }, // 🔥 IMPORTANT FIX
  targetKey: "id",
  as: "project"
});

module.exports = ProjectMember;