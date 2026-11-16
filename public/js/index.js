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

const { filterTasks } = require("./utils/ShangXuanUtil");

const app = express();
const PORT = 5050;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/tasks", filterTasks);
app.post("/api/tasks", createTask);
app.put("/api/tasks/:id", updateTask);
app.delete("/api/tasks/:id", deleteTask);

app.get("/api/categories", getCategories);
app.post("/api/categories", createCategory);

app.listen(PORT, () => {
    console.log(`TaskMate running at http://localhost:${PORT}`);
});