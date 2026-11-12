const express = require("express");
const path = require("node:path");
const fs = require("node:fs/promises");

const {
    createTask,
    createCategory,
    getCategories
} = require("./utils/CelesteUtil");
const { filterTasks } = require("./utils/XuanUtil");

const app = express();
const PORT = 5050;

const TASKS_FILE = path.join(__dirname, "utils", "tasks.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/tasks", createTask);
app.post("/api/categories", createCategory);
app.get("/api/categories", getCategories);

// Retrieve and filter tasks (Xuan)
app.get("/api/tasks", filterTasks);

app.listen(PORT, () => {
    console.log(`TaskMate running at http://localhost:${PORT}`);
});