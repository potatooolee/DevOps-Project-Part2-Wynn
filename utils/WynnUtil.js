
const fs = require("node:fs/promises");
const path = require("node:path");

const TASKS_FILE = path.join(__dirname, "tasks.json");
const CATEGORIES_FILE = path.join(__dirname, "categories.json");

let pendingSave = Promise.resolve();

// Prevent multiple JSON writes from happening at the same time
function queueSave(operation) {
    pendingSave = pendingSave.then(operation, operation);
    return pendingSave;
}

// Read records from JSON files
async function readRecords(filePath) {
    try {
        const data = await fs.readFile(filePath, "utf8");

        // Handle an empty JSON file
        if (!data.trim()) {
            return [];
        }

        const records = JSON.parse(data);

        if (!Array.isArray(records)) {
            throw new Error("JSON data must be an array.");
        }

        return records;

    } catch (error) {
        if (error.code === "ENOENT") {
            return [];
        }

        throw error;
    }
}

// Save records into JSON files
async function saveRecords(filePath, records) {
    await fs.writeFile(
        filePath,
        JSON.stringify(records, null, 2),
        "utf8"
    );
}

// Remove unnecessary spaces from text
function cleanText(value) {
    return typeof value === "string" ? value.trim() : "";
}

// Validate deadline (today until 5 years from today)
function isValidDate(date) {
    if (
        typeof date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return false;
    }

    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    // Check whether the date actually exists
    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
    ) {
        return false;
    }

    const now = new Date();

    const today = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const selectedDate = new Date(`${date}T00:00:00`);

    const fiveYearsLater = new Date(today);
    fiveYearsLater.setFullYear(
        fiveYearsLater.getFullYear() + 5
    );

    return selectedDate >= today &&
        selectedDate <= fiveYearsLater;
}

// UPDATE TASK
async function updateTask(req, res) {
    try {
        const id = cleanText(req.params.id);

        const title = cleanText(req.body?.title);
        const category = cleanText(req.body?.category);
        const priority = cleanText(req.body?.priority);
        const deadline = cleanText(req.body?.deadline);
        const status = cleanText(req.body?.status);

        // Check required fields
        if (!id || !title || !category || !priority || !deadline) {
            return res.status(400).json({
                message: "Please fill in all required fields."
            });
        }

        // Check title length
        if (title.length > 100) {
            return res.status(400).json({
                message: "Task title cannot exceed 100 characters."
            });
        }

        // Check priority
        if (!["Low", "Medium", "High"].includes(priority)) {
            return res.status(400).json({
                message: "Priority must be Low, Medium or High."
            });
        }

        // Check status
        if (
            status &&
            !["Pending", "In Progress", "Completed"].includes(status)
        ) {
            return res.status(400).json({
                message: "Invalid task status."
            });
        }

        // ERROR HANDLING 1: Invalid deadline
        if (!isValidDate(deadline)) {
            return res.status(400).json({
                message: "Deadline must be a valid date within the next 5 years."
            });
        }

        const updatedTask = await queueSave(async () => {
            const tasks = await readRecords(TASKS_FILE);
            const categories = await readRecords(CATEGORIES_FILE);

            // Check whether category exists
            const categoryExists = categories.some(
                item =>
                    typeof item.name === "string" &&
                    item.name.toLowerCase() === category.toLowerCase()
            );

            if (!categoryExists) {
                const error = new Error(
                    "Selected category does not exist."
                );
                error.statusCode = 400;
                throw error;
            }

            const taskIndex = tasks.findIndex(
                task => task.id === id
            );

            // ERROR HANDLING 2: Task not found
            if (taskIndex === -1) {
                const error = new Error("Task not found.");
                error.statusCode = 404;
                throw error;
            }

            // Check for duplicate task titles
            const duplicateTask = tasks.some(
                task =>
                    task.id !== id &&
                    typeof task.title === "string" &&
                    task.title.toLowerCase() === title.toLowerCase()
            );

            if (duplicateTask) {
                const error = new Error(
                    "A task with this title already exists."
                );
                error.statusCode = 409;
                throw error;
            }

            // Update the selected task
            tasks[taskIndex] = {
                ...tasks[taskIndex],
                title,
                category,
                priority,
                deadline,
                status: status || tasks[taskIndex].status
            };

            await saveRecords(TASKS_FILE, tasks);

            return tasks[taskIndex];
        });

        return res.status(200).json({
            message: "Task updated successfully!",
            task: updatedTask
        });

    } catch (error) {
        console.error("Update task error:", error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : "Unable to update task. Please try again."
        });
    }
}

// DELETE TASK
async function deleteTask(req, res) {
    try {
        const id = cleanText(req.params.id);

        if (!id) {
            return res.status(400).json({
                message: "Task ID is required."
            });
        }

        await queueSave(async () => {
            const tasks = await readRecords(TASKS_FILE);

            const taskIndex = tasks.findIndex(
                task => task.id === id
            );

            if (taskIndex === -1) {
                const error = new Error("Task not found.");
                error.statusCode = 404;
                throw error;
            }

            tasks.splice(taskIndex, 1);

            await saveRecords(TASKS_FILE, tasks);
        });

        return res.status(200).json({
            message: "Task deleted successfully!"
        });

    } catch (error) {
        console.error("Delete task error:", error);

        return res.status(error.statusCode || 500).json({
            message: error.statusCode
                ? error.message
                : "Unable to delete task. Please try again."
        });
    }
}

module.exports = {
    updateTask,
    deleteTask
};
