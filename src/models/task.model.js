import mongoose, { Schema } from "mongoose";

const DEADLINE_ADJUSTMENT_MS = 60 * 1000;

const deadlineAtNextMidnightIST = (value) => {
    let year;
    let month;
    let day;

    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) {
            return value;
        }

        year = value.getUTCFullYear();
        month = value.getUTCMonth() + 1;
        day = value.getUTCDate();
    } else if (typeof value === "string") {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
        if (!match) {
            return value;
        }

        year = Number(match[1]);
        month = Number(match[2]);
        day = Number(match[3]);
    } else {
        return value;
    }

    const deadline = new Date(0);
    deadline.setUTCFullYear(year, month - 1, day);
    deadline.setUTCHours(0, 0, 0, 0);

    if (
        deadline.getUTCFullYear() !== year ||
        deadline.getUTCMonth() !== month - 1 ||
        deadline.getUTCDate() !== day
    ) {
        return value;
    }

    deadline.setUTCDate(deadline.getUTCDate() + 1);
    return new Date(
        deadline.getTime() - 330 * 60 * 1000 - DEADLINE_ADJUSTMENT_MS,
    );
};

const taskSchema = new mongoose.Schema(
    {
        task: {
            title: {
                type: String,
                required: true,
                trim: true,
                lowercase: true,
            },
            description: {
                type: String,
                trim: true,
                default: "",
            },
        },
        isCompleted: {
            type: Boolean,
            default: false,
        },
        deadLine: {
            type: Date,
            default: () => {
                const now = new Date();
                now.toDateString();

                return new Date(
                    Date.UTC(
                        now.getUTCFullYear(),
                        now.getUTCMonth(),
                        now.getUTCDate(),
                        18,
                        30,
                    ) - DEADLINE_ADJUSTMENT_MS,
                );
            },
        },
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        subject: {
            type: Schema.Types.ObjectId,
            ref: "Subject",
            default: null,
        },
    },
    {
        timestamps: true,
    },
);
taskSchema.pre("save", function () {
    if (!this.isModified("deadLine") || !(this.deadLine instanceof Date)) {
        return;
    }

    this.deadLine = deadlineAtNextMidnightIST(this.deadLine);
});

taskSchema.pre("findOneAndUpdate", function () {
    const update = this.getUpdate();
    if (!update) {
        return;
    }

    if (update.deadLine !== undefined) {
        update.deadLine = deadlineAtNextMidnightIST(update.deadLine);
    }
    if (update.$set?.deadLine !== undefined) {
        update.$set.deadLine = deadlineAtNextMidnightIST(update.$set.deadLine);
    }

    this.setUpdate(update);
});
taskSchema.index(
    {
        subject: 1,
        createdBy: 1,
        "task.title": 1,
    },
    {
        unique: true,
    },
);

export const Task = mongoose.model("Task", taskSchema);
