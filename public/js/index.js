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

// Celeste's task and category routes
app.post("/api/tasks", createTask);
app.post("/api/categories", createCategory);
app.get("/api/categories", getCategories);

// Wynn's update and delete routes
app.put("/api/tasks/:id", updateTask);
app.delete("/api/tasks/:id", deleteTask);

// Load saved tasks for the dashboard.
app.get("/api/tasks", async (req, res) => {
    try {
        const contents = await fs.readFile(tasksFile, "utf8");
        const tasks = JSON.parse(contents);

        if (!Array.isArray(tasks)) {
            throw new Error("tasks.json must contain a JSON array.");
        }

        return res.json(tasks);
    } catch (error) {
        console.error("Unable to load tasks:", error);
        return res.status(500).json({
            message: "Unable to load saved tasks."
        });
    }
});

app.listen(PORT, () => {
    console.log(`TaskMate running at http://localhost:${PORT}`);
});