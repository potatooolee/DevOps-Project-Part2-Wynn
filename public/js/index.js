
const express = require("express");
const path = require("path");

// Import your functions
const {
    updateTask,
    deleteTask
} = require("./utils/WynnUtil");

const app = express();
const PORT = 5050;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.put("/api/tasks/:id", updateTask);
app.delete("/api/tasks/:id", deleteTask);

// Add your teammates' API routes here too.

app.listen(PORT, () => {
    console.log(`TaskMate running at http://localhost:${PORT}`);
});
