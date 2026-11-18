const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const TASKS_FILE = path.join(__dirname, "tasks.json");
const CATEGORIES_FILE = path.join(__dirname, "categories.json");

// Run task and category creation operations one at a time.
let pendingSave = Promise.resolve();

function queueSave(operation) {
    const result = pendingSave.then(operation);
    pendingSave = result.catch(() => { });
    return result;
}

async function readRecords(file) {
    const contents = await fs.readFile(file, "utf8");
    const records = JSON.parse(contents);

    if (!Array.isArray(records)) {
        throw new Error(`${path.basename(file)} must contain a JSON array.`);
    }

    return records;
}

async function saveRecords(file, records) {
    const temporaryFile = `${file}.${randomUUID()}.tmp`;

    try {
        await fs.writeFile(
            temporaryFile,
            JSON.stringify(records, null, 2),
            "utf8"
        );
        await fs.rename(temporaryFile, file);
    } finally {
        await fs.rm(temporaryFile, { force: true });
    }
}

function cleanText(value) {
    return typeof value === "string" ? value.trim() : "";
}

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

// CREATE TASK
async function createTask(req, res) {
    const body = req.body ?? {};
    const title = cleanText(body.title);
    const category = cleanText(body.category);
    const deadline = cleanText(body.deadline);
    const priority = body.priority ?? "Medium";

    if (!title || !category || !deadline) {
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

    try {
        return await queueSave(async () => {
            const categories = await readRecords(CATEGORIES_FILE);

            const selectedCategory = categories.find(
                (item) =>
                    item.name.trim().toLowerCase() === category.toLowerCase()
            );

            if (!selectedCategory) {
                return res.status(400).json({
                    message: "Select an existing category."
                });
            }

            const tasks = await readRecords(TASKS_FILE);

            const duplicate = tasks.some(
                (task) =>
                    task.title.trim().toLowerCase() === title.toLowerCase()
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

            await saveRecords(TASKS_FILE, [...tasks, task]);

            return res.status(201).json({
                message: "Task created successfully!",
                task
            });
        });
    } catch (error) {
        console.error("Unable to create task:", error);

        return res.status(500).json({
            message: "Unable to save the task. Please try again."
        });
    }
}

// CREATE CATEGORY
async function createCategory(req, res) {
    const name = cleanText(req.body?.name);

    if (!name) {
        return res.status(400).json({
            message: "Category name is required."
        });
    }

    try {
        return await queueSave(async () => {
            const categories = await readRecords(CATEGORIES_FILE);

            // Check for duplicate category names.
            const duplicate = categories.some(
                (category) =>
                    category.name.trim().toLowerCase() === name.toLowerCase()
            );

            if (duplicate) {
                return res.status(409).json({
                    message: "This category already exists."
                });
            }

            const category = {
                id: randomUUID(),
                name
            };

            await saveRecords(CATEGORIES_FILE, [...categories, category]);

            return res.status(201).json({
                message: "Category created successfully!",
                category
            });
        });
    } catch (error) {
        console.error("Unable to create category:", error);

        return res.status(500).json({
            message: "Unable to save the category."
        });
    }
}

// GET CATEGORIES
async function getCategories(req, res) {
    try {
        const categories = await readRecords(CATEGORIES_FILE);
        return res.json(categories);
    } catch (error) {
        console.error("Unable to load categories:", error);

        return res.status(500).json({
            message: "Unable to load categories."
        });
    }
}

module.exports = {
    createTask,
    createCategory,
    getCategories
};
