import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { ApiError } from "./utils/api.error.js";
import dotenv from "dotenv";

dotenv.config({
    path: "./.env",
});

const { connectDb } = await import("./db/connection.js");
const port = process.env.PORT || 8000;

const app = express();


//basic configuration
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));
app.use(express.static("public"));
app.use(cookieParser());
console.log(process.env.CORS_ORIGIN);
//cors configuration
app.use(
    cors({
        origin: process.env.CORS_ORIGIN,
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
        allowedHeaders: ["Content-Type", "Authorization"],
    }),
);

// healthcheck route
import healthCheckRouter from "./routes/healthCheck.route.js";

app.use("/api/v1/healthcheck", healthCheckRouter);

//auth route
import { authRouter } from "./routes/auth.route.js";
app.use("/api/v1/auth/", authRouter);

//subject route
import { subjectRouter } from "./routes/subject.route.js";
app.use("/api/v1/subjects", subjectRouter);

//Task route
import { TaskRouter } from "./routes/task.route.js";
app.use("/api/v1/tasks", TaskRouter);

import { dashboardRouter } from "./routes/dashboard.route.js";
app.use("/api/v1/dashboard", dashboardRouter);

app.get("/", (req, res) => {
    res.send("my first webpage");
});

app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    const apiError = err instanceof ApiError;
    const statusCode = apiError ? err.statusCode : 500;

    if (statusCode === 500) {
        console.error(err);
    }

    return res.status(statusCode).json({
        statusCode,
        success: false,
        message: apiError ? err.message : "Internal Server Error",
        errors: apiError ? err.errors : [],
    });
});
connectDb();

// .then(() => {
//     app.listen(port, () => {
//         console.log("server is listening on : http://localhost:" + port);
//     });
// });
export default app;
