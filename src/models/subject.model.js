import mongoose, { Schema } from "mongoose";
const subjectSchema = new mongoose.Schema(
    {
        subjectName: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
        },
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    },
);

subjectSchema.index(
    {
        subjectName: 1,
        createdBy: 1,
    },
    {
        unique: true,
    },
);

export const Subject = mongoose.model("Subject", subjectSchema);
