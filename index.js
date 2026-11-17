const express = require("express");
const path = require("node:path");

const {
    createTask,
    createCategory,
    getCategories
} = require("./utils/CelesteUtil");

const { filterTasks } = require("./utils/XuanUtil");

const app = express();
const PORT = 5050;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/tasks", filterTasks);
app.post("/api/tasks", createTask);

app.get("/api/categories", getCategories);
app.post("/api/categories", createCategory);

app.listen(PORT, () => {
    console.log(`TaskMate running at http://localhost:${PORT}`);
});