import { Task } from "../models/task.model.js";
import { ApiError } from "../utils/api.error.js";
import { ApiResponse } from "../utils/api.response.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Subject } from "../models/subject.model.js";

const createTask = asyncHandler(async (req, res) => {
    const { title, description, deadLine } = req.body;
    const subject = req.body.subject ?? null;
    const createdBy = req.user._id;

    if (subject) {
        const existingSubject = await Subject.findOne({
            _id: subject,
            createdBy: req.user._id,
        });

        if (!existingSubject) {
            throw new ApiError(404, "Subject not found");
        }
    }

    const existingTask = await Task.findOne({
        "task.title": title,
        createdBy: createdBy,
        subject: subject,
    });
    if (existingTask) {
        throw new ApiError(409, "Task already exist");
    }
    try {
        const createdTask = await Task.create({
            task: {
                title,
                description,
            },
            subject,
            createdBy,
            deadLine,
        });

        return res.status(201).json(
            new ApiResponse(
                201,
                {
                    createdTask,
                },
                "Task is created successfully.",
            ),
        );
    } catch (err) {
        if (err.code === 11000) {
            throw new ApiError(409, "Task already exist");
        }
        throw err;
    }
});

const updateTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    if (req.body === undefined || Object.keys(req.body).length === 0) {
        throw new ApiError(400, "No update fields provided");
    }
    let { title, description, subject, deadLine } = req.body;
    let updationFields = {};
    if (title !== undefined) {
        updationFields["task.title"] = title;
    }
    if (description !== undefined) {
        updationFields["task.description"] = description;
    }
    if (subject) {
        const subjectExists = await Subject.findOne({
            _id: subject,
            createdBy: req.user._id,
        });
        if (!subjectExists) {
            throw new ApiError(404, "Subject not found");
        }
        updationFields.subject = subject;
    } else {
        updationFields.subject = subject;
    }

    if (deadLine !== undefined) {
        updationFields.deadLine = deadLine;
    }

    const task = await Task.findOne({
        _id: taskId,
        createdBy: req.user._id,
    });
    if (!task) {
        throw new ApiError(404, "Task doesn't exist");
    }
    if (
        (title === undefined || task.task.title === title) &&
        (description === undefined || task.task.description === description) &&
        (subject === undefined ||
            (task.subject?.toString() ?? null) === subject) &&
        (deadLine === undefined ||
            new Date(task.deadLine).getTime() === new Date(deadLine).getTime())
    ) {
        throw new ApiError(409, "No changes detected");
    }
    let updatedTask;
    try {
        updatedTask = await Task.findOneAndUpdate(
            {
                _id: taskId,
                createdBy: req.user._id,
            },
            {
                $set: updationFields,
            },
            {
                returnDocument: "after",
                runValidators: true,
            },
        );
        if (!updatedTask) {
            throw new ApiError(404, "Task not found");
        }
    } catch (err) {
        if (err.code === 11000) {
            throw new ApiError(409, "Task already exist");
        }
        throw err;
    }
    return res.status(200).json(
        new ApiResponse(
            200,
            {
                task: updatedTask,
            },
            "Task is updated",
        ),
    );
});

const deleteTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const createdBy = req.user._id;

    const deletedTask = await Task.findOneAndDelete({
        _id: taskId,
        createdBy,
    });
    if (!deletedTask) {
        throw new ApiError(404, "Task not found");
    }
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { task: deletedTask },
                "Task is deleted successfully",
            ),
        );
});

const taskBySubjectId = asyncHandler(async (req, res) => {
    const { subjectId } = req.params;
    const createdBy = req.user._id;

    const tasks = await Task.find({
        subject: subjectId,
        createdBy,
    });
    const msg =
        tasks.length === 0 ? "No task found" : "Tasks fetched successfully";

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                tasks,
            },
            msg,
        ),
    );
});
const allTasks = asyncHandler(async (req, res) => {
    const createdBy = req.user._id;

    const tasks = await Task.find({ createdBy })
        .select("task isCompleted deadLine subject")
        .populate("subject", "subjectName");
    const msg =
        tasks.length === 0 ? "No task found" : "Tasks fetched successfully";

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                tasks,
            },
            msg,
        ),
    );
});
const completedTasks = asyncHandler(async (req, res) => {
    const createdBy = req.user._id;

    const tasks = await Task.find({
        createdBy,
        isCompleted: true,
    });
    const msg =
        tasks.length === 0 ? "No task found" : "Tasks fetched successfully";

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                tasks,
            },
            msg,
        ),
    );
});
const pendingTasks = asyncHandler(async (req, res) => {
    const createdBy = req.user._id;

    const tasks = await Task.find({
        createdBy,
        isCompleted: false,
    });
    const msg =
        tasks.length === 0 ? "No task found" : "Tasks fetched successfully";

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                tasks,
            },
            msg,
        ),
    );
});
const markTaskCompleted = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    const task = await Task.findOneAndUpdate(
        {
            _id: taskId,
            createdBy: req.user._id,
            isCompleted: false,
        },
        {
            $set: {
                isCompleted: true,
            },
        },
        {
            returnDocument: "after",
        },
    );

    if (!task) {
        throw new ApiError(404, "Task not found or already completed");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, { task }, "Task marked as completed"));
});
export {
    createTask,
    updateTask,
    deleteTask,
    taskBySubjectId,
    allTasks,
    completedTasks,
    pendingTasks,
    markTaskCompleted,
};
