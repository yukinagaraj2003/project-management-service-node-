const { DataTypes } = require("sequelize");

const sequelize = require("../config/db");



const Project = sequelize.define(
  "Project",
  {

    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },

    name: {
      type: DataTypes.STRING,
      allowNull: false
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },

    createdBy: {
      type: DataTypes.UUID,
      allowNull: false
    }

  },
  {
    tableName: "projects",

    timestamps: true,

    createdAt: "created_at",

    updatedAt: false
  }
);



module.exports = Project;