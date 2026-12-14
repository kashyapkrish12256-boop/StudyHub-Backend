import { Task } from "../models/task.model.js";
import { ApiResponse } from "../utils/api.response.js";
import { ApiError } from "../utils/api.error.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { Subject } from "../models/subject.model.js";

const dashboard = asyncHandler(async (req, res) => {
    const user = req.user._id;

    // 1. Overall task statistics
    let result = await Task.aggregate([
        {
            $match: {
                createdBy: user,
            },
        },
        {
            $group: {
                _id: null,
                totalTasks: { $sum: 1 },
                completed: {
                    $sum: { $cond: ["$isCompleted", 1, 0] },
                },
                pending: {
                    $sum: { $cond: ["$isCompleted", 0, 1] },
                },
            },
        },
    ]);

    const total = result[0] ?? {
        totalTasks: 0,
        completed: 0,
        pending: 0,
    };
    total.completionPercentage = total.totalTasks
        ? Number(((total.completed / total.totalTasks) * 100).toFixed(2))
        : 0;

    // 2. IST date boundaries
    const time = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(new Date());

    const startOfDay = new Date(`${time}T00:00:00+05:30`);

    const nextDay = new Date(startOfDay);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    // 3. Today's task statistics
    result = await Task.aggregate([
        {
            $match: {
                createdBy: user,
                deadLine: {
                    $gte: startOfDay,
                    $lt: nextDay,
                },
            },
        },
        {
            $group: {
                _id: null,
                totalTasks: { $sum: 1 },
                completed: {
                    $sum: { $cond: ["$isCompleted", 1, 0] },
                },
                pending: {
                    $sum: { $cond: ["$isCompleted", 0, 1] },
                },
            },
        },
    ]);

    const today = result[0] ?? {
        totalTasks: 0,
        completed: 0,
        pending: 0,
    };

    today.completionPercentage = today.totalTasks
        ? Number(((today.completed / today.totalTasks) * 100).toFixed(2))
        : 0;

    // 4. Subject-wise progress
    

    const percentageOfEachSub = await Subject.aggregate([
    {
        $match: {
            createdBy: user
        }
    },
    {
        $lookup: {
            from: "tasks",
            let: { subjectId: "$_id" },
            pipeline: [
                {
                    $match: {
                        $expr: {
                            $and: [
                                { $eq: ["$subject", "$$subjectId"] },
                                { $eq: ["$createdBy", user] }
                            ]
                        }
                    }
                }
            ],
            as: "tasks"
        }
    },
    {
        $project: {
            _id: 0,
            subjectId: "$_id",
            subjectName: "$subjectName",

            totalTask: {
                $size: "$tasks"
            },

            completed: {
                $size: {
                    $filter: {
                        input: "$tasks",
                        as: "task",
                        cond: { $eq: ["$$task.isCompleted", true] }
                    }
                }
            },

            pending: {
                $size: {
                    $filter: {
                        input: "$tasks",
                        as: "task",
                        cond: { $eq: ["$$task.isCompleted", false] }
                    }
                }
            }
        }
    },
    {
        $addFields: {
            progress: {
                $cond: [
                    { $gt: ["$totalTask", 0] },
                    {
                        $round: [
                            {
                                $multiply: [
                                    { $divide: ["$completed", "$totalTask"] },
                                    100
                                ]
                            },
                            0
                        ]
                    },
                    0
                ]
            }
        }
    }
]);
    // 5. Overdue and upcoming tasks
    result = await Task.aggregate([
        {
            $match: {
                createdBy: user,
                isCompleted: false,
            },
        },
        {
            $group: {
                _id: null,
                overdue: {
                    $sum: {
                        $cond: [{ $lt: ["$deadLine", startOfDay] }, 1, 0],
                    },
                },
                upcoming: {
                    $sum: {
                        $cond: [{ $gte: ["$deadLine", nextDay] }, 1, 0],
                    },
                },
            },
        },
    ]);

    const overdue = result[0]?.overdue ?? 0;
    const upcoming = result[0]?.upcoming ?? 0;

    // 6. Send response
    return res.status(200).json(
        new ApiResponse(
            200,
            {
                total,
                today,
                subjectProgress: percentageOfEachSub,
                overdue,
                upcoming,
            },
            "Dashboard fetched successfully",
        ),
    );
});


export {dashboard};