const express = require("express");
const path = require("node:path");
const fs = require("node:fs/promises");

const {
    createTask,
    createCategory,
    getCategories
} = require("./utils/CelesteUtil");

const { updateTask, deleteTask } = require("./utils/WynnUtil");

const app = express();
const PORT = 5050;
const tasksFile = path.join(__dirname, "utils", "tasks.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Add your team's API routes here.

app.listen(PORT, () => {
    console.log(`TaskMate running at http://localhost:${PORT}`);
});