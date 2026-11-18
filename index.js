const express = require("express");
const path = require("node:path");

const {
    createTask,
    createCategory,
    getCategories
} = require("./utils/CelesteUtil");

const {
    updateTask,
    deleteTask
} = require("./utils/WynnUtil");

const { filterTasks } = require("./utils/XuanUtil");

const app = express();
const PORT = 5050;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Task routes
app.get("/api/tasks", filterTasks);
app.post("/api/tasks", createTask);
app.put("/api/tasks/:id", updateTask);
app.delete("/api/tasks/:id", deleteTask);

// Category routes
app.post("/api/categories", createCategory);
app.get("/api/categories", getCategories);

// Start server
app.listen(PORT, () => {
    console.log(`TaskMate running at http://localhost:${PORT}`);
});
