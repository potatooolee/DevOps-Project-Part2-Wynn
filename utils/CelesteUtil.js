const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const TASKS_FILE = path.join(__dirname, "tasks.json");
const CATEGORIES_FILE = path.join(__dirname, "categories.json");

let pendingSave = Promise.resolve();

function isValidDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    return (
        !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value
    );
}

async function createTask(req, res) {
    const body = req.body || {};

    const title = typeof body.title === "string" ? body.title.trim() : "";
    const category =
        typeof body.category === "string" ? body.category.trim() : "";
    const deadline =
        typeof body.deadline === "string" ? body.deadline.trim() : "";
    const priority = body.priority ?? "Medium";

    if (!title || !deadline || !category) {
        return res.status(400).json({
            message: "Title, deadline, and category are required."
        });
    }

    if (title.length > 100) {
        return res.status(400).json({
            message: "Title must be 100 characters or fewer."
        });
    }

    if (!isValidDate(deadline)) {
        return res.status(400).json({
            message: "Enter a valid deadline in YYYY-MM-DD format."
        });
    }

    if (!["Low", "Medium", "High"].includes(priority)) {
        return res.status(400).json({
            message: "Priority must be Low, Medium, or High."
        });
    }

    // Process creation requests one at a time in this server.
    const operation = pendingSave.then(async () => {
        const categories = JSON.parse(
            await fs.readFile(CATEGORIES_FILE, "utf8")
        );

        const selectedCategory = categories.find(
            (item) => item.name.trim().toLowerCase() === category.toLowerCase()
        );

        if (!selectedCategory) {
            return res.status(400).json({
                message: "Select an existing category."
            });
        }

        const tasks = JSON.parse(await fs.readFile(TASKS_FILE, "utf8"));

        const duplicate = tasks.some(
            (task) => task.title.trim().toLowerCase() === title.toLowerCase()
        );

        if (duplicate) {
            return res.status(409).json({
                message: "A task with this title already exists."
            });
        }

        const task = {
            id: randomUUID(),
            title,
            category: selectedCategory.name.trim(),
            priority,
            deadline,
            status: "Pending",
            createdAt: new Date().toISOString()
        };

        const temporaryFile = `${TASKS_FILE}.tmp`;

        try {
            await fs.writeFile(
                temporaryFile,
                JSON.stringify([...tasks, task], null, 2),
                "utf8"
            );

            await fs.rename(temporaryFile, TASKS_FILE);
        } finally {
            await fs.rm(temporaryFile, { force: true });
        }

        return res.status(201).json({
            message: "Task created successfully!",
            task
        });
    });

    pendingSave = operation.catch(() => { });

    try {
        return await operation;
    } catch (error) {
        console.error("Unable to create task", error);

        return res.status(500).json({
            message: "Unable to save the task. Please try again."
        });
    }
}

module.exports = { createTask };