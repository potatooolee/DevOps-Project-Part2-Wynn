
const fs = require('fs').promises;
const path = require('path');

const TASKS_FILE = path.join('utils', 'tasks.json');

async function editResource(req, res) {
    try {
        const { id } = req.params;
        const { title, category, priority, deadline, status } = req.body;

        let tasks = [];

        try {
            const data = await fs.readFile(TASKS_FILE, 'utf8');
            tasks = JSON.parse(data);
        } catch (err) {
            if (err.code === 'ENOENT') {
                return res.status(404).json({
                    message: 'No tasks found to edit.'
                });
            } else {
                throw err;
            }
        }

        const taskIndex = tasks.findIndex(task => task.id == id);

        if (taskIndex === -1) {
            return res.status(404).json({
                message: 'Task not found.'
            });
        }

        // Update task fields
        tasks[taskIndex] = {
            ...tasks[taskIndex],
            title: title || tasks[taskIndex].title,
            category: category || tasks[taskIndex].category,
            priority: priority || tasks[taskIndex].priority,
            deadline: deadline || tasks[taskIndex].deadline,
            status: status || tasks[taskIndex].status
        };

        await fs.writeFile(
            TASKS_FILE,
            JSON.stringify(tasks, null, 2),
            'utf8'
        );

        return res.status(200).json({
            message: 'Task updated successfully!',
            task: tasks[taskIndex]
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: error.message
        });
    }
}

module.exports = { editResource };
