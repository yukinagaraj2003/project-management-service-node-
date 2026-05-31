require("dotenv").config();

const express = require("express");

const cors = require("cors");

const sequelize = require("./src/config/db");

require("./src/models/project");
require("./src/models/projectMember");

const projectRoutes = require("./src/routes/projectRoutes");

const app = express();

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Project Management Service Running");
});

app.use("/projects", projectRoutes);

sequelize.authenticate()
  .then(() => {
    console.log("Database Connected");

    app.listen(process.env.PORT || 8080, () => {
      console.log(`Server running`);
    });
  })
  .catch(err => console.log(err));