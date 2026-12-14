import { ApiError } from "../utils/api.error.js";
import { ApiResponse } from "../utils/api.response.js";
import { Subject } from "../models/subject.model.js";
import { Task } from "../models/task.model.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import mongoose from "mongoose";

const createSubject = asyncHandler(async (req, res) => {
    const user = req.user;
    const { subjectName } = req.body ?? {};

    let createdSubject;
    try {
        createdSubject = await Subject.create({
            subjectName,
            createdBy: user._id,
        });
    } catch (err) {
        if (err.code === 11000) {
            throw new ApiError(409, "Subject is already created");
        }
        throw err;
    }

    return res.status(201).json(
        new ApiResponse(
            201,
            {
                subject: createdSubject,
            },
            "Subject is created successfully.",
        ),
    );
});

const allSubjects = asyncHandler(async (req, res) => {
    const subjects = await Subject.find({
        createdBy: req.user._id,
    }).sort({ createdAt: -1 });
    return res.status(200).json(
        new ApiResponse(
            200,
            {
                subjects,
            },
            "All subject fetched successfully",
        ),
    );
});

const updateSubject = asyncHandler(async (req, res) => {
    const { subjectId } = req.params;
    const { subjectName } = req.body;

    try {
        const subject = await Subject.findOneAndUpdate(
            {
                _id: subjectId,
                createdBy: req.user._id,
            },
            {
                $set: {
                    subjectName: subjectName,
                },
            },
            {
                returnDocument: "after",
                runValidators: true,
            },
        );

        if (!subject) {
            throw new ApiError(404, "Subject not found");
        }

        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    { subject },
                    "Subject updated successfully",
                ),
            );
    } catch (err) {
        if (err.code === 11000) {
            throw new ApiError(409, "Subject name already exist");
        }
        throw err;
    }
});

const deleteSubject = asyncHandler(async (req, res) => {
    const { subjectId } = req.params;

    const session = await mongoose.startSession();

    try {
        session.startTransaction();
        const subject = await Subject.findOneAndDelete(
            {
                _id: subjectId,
                createdBy: req.user._id,
            },
            { session },
        );
        if (!subject) {
            throw new ApiError(404, "Subject is not found.");
        }
        await Task.updateMany(
            {
                subject: subject._id,
                createdBy: req.user._id,
            },
            {
                $set: { subject: null },
            },
            { session },
        );
        await session.commitTransaction();

        return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    { subject },
                    `The subject ${subject.subjectName} is deleted successfully.`,
                ),
            );
    } catch (err) {
        if (session.inTransaction()) {
            await session.abortTransaction();
        }

        throw err;
    } finally {
        await session.endSession();
    }
});

export { createSubject, allSubjects, updateSubject, deleteSubject };
