const express = require("express");
const cors = require("cors");
const fs = require("fs-extra");
const path = require("path");

const app = express();
const PORT = 3000;

// =====================================
// DATABASE FILE
// =====================================

const DATA_FILE = path.join(__dirname, "tasks.json");

// =====================================
// MIDDLEWARE
// =====================================

app.use(cors());
app.use(express.json());

// =====================================
// INITIALIZE DATABASE
// =====================================

async function initializeDatabase() {

    const exists = await fs.pathExists(DATA_FILE);

    if (!exists) {

        await fs.writeJson(DATA_FILE, []);
    }
}

initializeDatabase();

// =====================================
// HELPER FUNCTIONS
// =====================================

async function getTasks() {

    return await fs.readJson(DATA_FILE);
}

async function saveTasks(tasks) {

    await fs.writeJson(DATA_FILE, tasks, { spaces: 2 });
}

// =====================================
// ROUTES
// =====================================

// TEST ROUTE
app.get("/", (req, res) => {

    res.json({
        success: true,
        message: "Task Manager API Running"
    });
});

// =====================================
// GET ALL TASKS
// =====================================

app.get("/api/tasks", async (req, res) => {

    try {

        const tasks = await getTasks();

        res.json({
            success: true,
            count: tasks.length,
            data: tasks
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to fetch tasks",
            error: error.message
        });
    }
});

// =====================================
// GET SINGLE TASK
// =====================================

app.get("/api/tasks/:id", async (req, res) => {

    try {

        const tasks = await getTasks();

        const task = tasks.find(
            t => t.id === Number(req.params.id)
        );

        if (!task) {

            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        res.json({
            success: true,
            data: task
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Error fetching task",
            error: error.message
        });
    }
});

// =====================================
// CREATE TASK
// =====================================

app.post("/api/tasks", async (req, res) => {

    try {

        const {
            text,
            category,
            minutes
        } = req.body;

        // VALIDATION
        if (!text || text.trim() === "") {

            return res.status(400).json({
                success: false,
                message: "Task text is required"
            });
        }

        const tasks = await getTasks();

        const newTask = {

            id: Date.now(),

            text,

            category: category || "Personal",

            completed: false,

            originalTime: (minutes || 1) * 60,

            timeLeft: (minutes || 1) * 60,

            createdAt: new Date()
        };

        tasks.push(newTask);

        await saveTasks(tasks);

        res.status(201).json({
            success: true,
            message: "Task created successfully",
            data: newTask
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to create task",
            error: error.message
        });
    }
});

// =====================================
// UPDATE TASK
// =====================================

app.put("/api/tasks/:id", async (req, res) => {

    try {

        const tasks = await getTasks();

        const taskIndex = tasks.findIndex(
            t => t.id === Number(req.params.id)
        );

        if (taskIndex === -1) {

            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        tasks[taskIndex] = {

            ...tasks[taskIndex],

            ...req.body,

            updatedAt: new Date()
        };

        await saveTasks(tasks);

        res.json({
            success: true,
            message: "Task updated successfully",
            data: tasks[taskIndex]
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to update task",
            error: error.message
        });
    }
});

// =====================================
// TOGGLE COMPLETE TASK
// =====================================

app.patch("/api/tasks/:id/complete", async (req, res) => {

    try {

        const tasks = await getTasks();

        const task = tasks.find(
            t => t.id === Number(req.params.id)
        );

        if (!task) {

            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        task.completed = !task.completed;

        await saveTasks(tasks);

        res.json({
            success: true,
            message: "Task completion toggled",
            data: task
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to toggle task",
            error: error.message
        });
    }
});

// =====================================
// DELETE TASK
// =====================================

app.delete("/api/tasks/:id", async (req, res) => {

    try {

        const tasks = await getTasks();

        const filteredTasks = tasks.filter(
            t => t.id !== Number(req.params.id)
        );

        if (tasks.length === filteredTasks.length) {

            return res.status(404).json({
                success: false,
                message: "Task not found"
            });
        }

        await saveTasks(filteredTasks);

        res.json({
            success: true,
            message: "Task deleted successfully"
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to delete task",
            error: error.message
        });
    }
});

// =====================================
// SEARCH TASKS
// =====================================

app.get("/api/search", async (req, res) => {

    try {

        const query = req.query.q?.toLowerCase() || "";

        const tasks = await getTasks();

        const results = tasks.filter(task =>
            task.text.toLowerCase().includes(query)
        );

        res.json({
            success: true,
            count: results.length,
            data: results
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Search failed",
            error: error.message
        });
    }
});

// =====================================
// FILTER BY CATEGORY
// =====================================

app.get("/api/category/:category", async (req, res) => {

    try {

        const category = req.params.category;

        const tasks = await getTasks();

        const filtered = tasks.filter(
            task => task.category === category
        );

        res.json({
            success: true,
            count: filtered.length,
            data: filtered
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Filter failed",
            error: error.message
        });
    }
});

// =====================================
// TASK STATS
// =====================================

app.get("/api/stats", async (req, res) => {

    try {

        const tasks = await getTasks();

        const completed = tasks.filter(
            t => t.completed
        ).length;

        const pending = tasks.length - completed;

        res.json({
            success: true,
            data: {
                total: tasks.length,
                completed,
                pending
            }
        });

    } catch (error) {

        res.status(500).json({
            success: false,
            message: "Failed to fetch stats",
            error: error.message
        });
    }
});

// =====================================
// START SERVER
// =====================================

app.listen(PORT, () => {

    console.log(`
=====================================
TASK MANAGER API RUNNING
=====================================

Server:
http://localhost:${PORT}

Routes:
GET    /api/tasks
GET    /api/tasks/:id
POST   /api/tasks
PUT    /api/tasks/:id
PATCH  /api/tasks/:id/complete
DELETE /api/tasks/:id

=====================================
`);
});