
const express = require("express");
const mongoose = require("mongoose");
const Task = require("../models/Task");
const authMiddleware = require("../middleware/authMiddleware");
const ApiError = require("../utils/ApiError");
const {
  PRIORITIES,
  STATUSES,
  validateTaskDescription,
  validateTaskTitle
} = require("../utils/validation");

const router = express.Router();

// Protect all task routes
router.use(authMiddleware);

// CREATE TASK
router.post("/", async (req, res, next) => {
  try {
    const { title, description, priority, dueDate, status } = req.body;

    if (!validateTaskTitle(title)) {
      return res.status(400).json({
        message: "Task title must be between 1 and 120 characters"
      });
    }

    if (description !== undefined &&
        !validateTaskDescription(description)) {
      return res.status(400).json({
        message: "Task description must be no more than 2000 characters"
      });
    }

    if (priority !== undefined && !PRIORITIES.includes(priority)) {
      return res.status(400).json({
        message: "Priority must be Low, Medium, or High"
      });
    }

    if (status !== undefined && !STATUSES.includes(status)) {
      return res.status(400).json({
        message: "Status must be Pending, In Progress, or Completed"
      });
    }

    const task = await Task.create({
      user: req.user.id,
      title: title.trim(),
      description,
      priority,
      dueDate: dueDate || null,
      completedAt: status === "Completed" ? new Date() : null,
      status
    });

    res.status(201).json(task);

  } catch (error) {
    return next(error);
  }
});

// GET ALL LOGGED-IN USER TASKS
router.get("/", async (req, res, next) => {
  try {
    const tasks = await Task.find({
      user: req.user.id
    }).sort({ createdAt: -1 });

    res.status(200).json(tasks);

  } catch (error) {
    return next(error);
  }
});

// GET SINGLE TASK
router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(new ApiError(400, "Invalid task ID"));
    }

    const task = await Task.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!task) {
      return next(new ApiError(404, "Task not found"));
    }

    res.status(200).json(task);

  } catch (error) {
    return next(error);
  }
});

// UPDATE TASK
router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(new ApiError(400, "Invalid task ID"));
    }

    const { title, description, priority, dueDate, status } = req.body;

    const updates = {};

    if (title !== undefined) {
      if (!validateTaskTitle(title)) {
        return res.status(400).json({
          message: "Task title must be between 1 and 120 characters"
        });
      }
      updates.title = title.trim();
    }

    if (description !== undefined) {
      if (!validateTaskDescription(description)) {
        return res.status(400).json({
          message: "Task description must be no more than 2000 characters"
        });
      }
      updates.description = description;
    }

    if (priority !== undefined && !PRIORITIES.includes(priority)) {
      return res.status(400).json({
        message: "Priority must be Low, Medium, or High"
      });
    }

    if (status !== undefined && !STATUSES.includes(status)) {
      return res.status(400).json({
        message: "Status must be Pending, In Progress, or Completed"
      });
    }

    if (priority !== undefined) updates.priority = priority;
    if (dueDate !== undefined) updates.dueDate = dueDate || null;
    if (status !== undefined) {
      const currentTask = await Task.findOne({
        _id: req.params.id,
        user: req.user.id
      });

      if (!currentTask) {
        return next(new ApiError(404, "Task not found"));
      }

      updates.status = status;
      if (status === "Completed") {
        if (currentTask.status !== "Completed") {
          updates.completedAt = new Date();
        }
      } else {
        updates.completedAt = null;
      }
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id
      },
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!task) {
      return next(new ApiError(404, "Task not found"));
    }

    res.status(200).json(task);

  } catch (error) {
    return next(error);
  }
});

// DELETE TASK
router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return next(new ApiError(400, "Invalid task ID"));
    }

    const task = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!task) {
      return next(new ApiError(404, "Task not found"));
    }

    res.status(200).json({
      message: "Task deleted successfully"
    });

  } catch (error) {
    return next(error);
  }
});

module.exports = router;
