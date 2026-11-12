const fs = require('fs').promises;
const path = require('path');

const TASKS_FILE = path.join(__dirname, 'tasks.json');
const CATEGORIES_FILE = path.join(__dirname, 'categories.json');

// Allowed values for the filters (must match the values used when tasks are created)
const VALID_PRIORITIES = ['Low', 'Medium', 'High'];
const VALID_STATUSES = ['Pending', 'In Progress', 'Completed'];
const VALID_SORT_FIELDS = ['title', 'priority', 'status', 'deadline'];
const VALID_ORDERS = ['asc', 'desc'];

// Ranks so that priority and status can be sorted in a sensible order
const PRIORITY_RANK = { 'Low': 1, 'Medium': 2, 'High': 3 };
const STATUS_RANK = { 'Pending': 1, 'In Progress': 2, 'Completed': 3 };

// Remove extra spaces. If the filter was not given, return an empty string
function cleanValue(value) {
    if (value === undefined || value === null) {
        return '';
    }
    return String(value).trim();
}

// Check that the value is in the allowed list (ignoring upper/lower case)
// Returns the allowed value if found, otherwise returns undefined
function findAllowedValue(value, allowedList) {
    return allowedList.find(item => item.toLowerCase() === value.toLowerCase());
}

// Check that the date is in YYYY-MM-DD format and is a real date (e.g. no 2026-02-31)
function isValidDate(dateString) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return false;
    }
    const date = new Date(dateString);
    return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateString;
}

// Read a JSON file that contains an array. If the file does not exist yet, return an empty list
async function readRecords(file) {
    try {
        const data = await fs.readFile(file, 'utf8');
        const records = JSON.parse(data);
        if (!Array.isArray(records)) {
            throw new Error(path.basename(file) + ' must contain an array.');
        }
        return records;
    } catch (err) {
        if (err.code === 'ENOENT') {
            return [];
        }
        throw err;
    }
}

async function filterTasks(req, res) {
    try {
        let category = cleanValue(req.query.category);
        let priority = cleanValue(req.query.priority);
        let status = cleanValue(req.query.status);
        const deadlineFrom = cleanValue(req.query.deadlineFrom);
        const deadlineTo = cleanValue(req.query.deadlineTo);
        let sortBy = cleanValue(req.query.sortBy);
        let order = cleanValue(req.query.order);

        // Validate the filters before reading the file
        if (priority !== '') {
            priority = findAllowedValue(priority, VALID_PRIORITIES);
            if (priority === undefined) {
                return res.status(400).json({ message: 'Invalid priority filter. Allowed values: ' + VALID_PRIORITIES.join(', ') + '.' });
            }
        }

        if (status !== '') {
            status = findAllowedValue(status, VALID_STATUSES);
            if (status === undefined) {
                return res.status(400).json({ message: 'Invalid status filter. Allowed values: ' + VALID_STATUSES.join(', ') + '.' });
            }
        }

        if (deadlineFrom !== '' && !isValidDate(deadlineFrom)) {
            return res.status(400).json({ message: 'Invalid deadlineFrom. Please use a valid date in YYYY-MM-DD format.' });
        }

        if (deadlineTo !== '' && !isValidDate(deadlineTo)) {
            return res.status(400).json({ message: 'Invalid deadlineTo. Please use a valid date in YYYY-MM-DD format.' });
        }

        if (deadlineFrom !== '' && deadlineTo !== '' && deadlineFrom > deadlineTo) {
            return res.status(400).json({ message: 'deadlineFrom cannot be later than deadlineTo.' });
        }

        if (sortBy !== '') {
            sortBy = findAllowedValue(sortBy, VALID_SORT_FIELDS);
            if (sortBy === undefined) {
                return res.status(400).json({ message: 'Invalid sort field. Allowed values: ' + VALID_SORT_FIELDS.join(', ') + '.' });
            }
        }

        if (order !== '') {
            order = findAllowedValue(order, VALID_ORDERS);
            if (order === undefined) {
                return res.status(400).json({ message: 'Invalid sort order. Allowed values: asc, desc.' });
            }
        } else {
            order = 'asc';
        }

        // The category filter must be one of the categories that already exist
        if (category !== '') {
            const categories = await readRecords(CATEGORIES_FILE);
            const selectedCategory = categories.find(item => item.name.trim().toLowerCase() === category.toLowerCase());
            if (selectedCategory === undefined) {
                return res.status(400).json({ message: 'Invalid category filter. Please select an existing category.' });
            }
            category = selectedCategory.name;
        }

        const tasks = await readRecords(TASKS_FILE);

        // Check if the user used any filter (used to decide the "no results" response)
        const hasFilters = category !== '' || priority !== '' || status !== '' || deadlineFrom !== '' || deadlineTo !== '';

        // Keep only the tasks that match ALL the filters given
        let results = tasks.filter(task => {
            if (category !== '' && (task.category || '').toLowerCase() !== category.toLowerCase()) {
                return false;
            }
            if (priority !== '' && (task.priority || '').toLowerCase() !== priority.toLowerCase()) {
                return false;
            }
            if (status !== '' && (task.status || '').toLowerCase() !== status.toLowerCase()) {
                return false;
            }
            if ((deadlineFrom !== '' || deadlineTo !== '') && !task.deadline) {
                return false; // task has no deadline, so it cannot be in the range
            }
            if (deadlineFrom !== '' && task.deadline < deadlineFrom) {
                return false;
            }
            if (deadlineTo !== '' && task.deadline > deadlineTo) {
                return false;
            }
            return true;
        });

        // Filters were used but nothing matched
        if (results.length === 0 && hasFilters) {
            return res.status(404).json({ message: 'No tasks match the selected filters.' });
        }

        // Sort the results if a sort field was chosen
        if (sortBy !== '') {
            results.sort((a, b) => {
                let compare = 0;
                if (sortBy === 'priority') {
                    compare = (PRIORITY_RANK[a.priority] || 0) - (PRIORITY_RANK[b.priority] || 0);
                } else if (sortBy === 'status') {
                    compare = (STATUS_RANK[a.status] || 0) - (STATUS_RANK[b.status] || 0);
                } else {
                    compare = (a[sortBy] || '').localeCompare(b[sortBy] || '');
                }
                return order === 'desc' ? -compare : compare;
            });
        }

        return res.status(200).json(results);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: error.message });
    }
}

module.exports = { filterTasks };