import {
    createTask,
    updateTask,
    deleteTask,
    taskBySubjectId,
    allTasks,
    completedTasks,
    pendingTasks,
    markTaskCompleted,
} from "../controllers/task.controller.js";
import {
    createTaskValidator,
    updateTaskValidator,
    deleteTaskValidator,
    taskBySubjectIdValidator,
    markTaskCompletedValidator,
} from "../validators/validator.js";
import { validate } from "../middlewares/validator.middleware.js";
import { Router } from "express";
import { verifyJwt } from "../middlewares/verifyJWT.js";

const TaskRouter = Router();

TaskRouter.route("/create-task").post(
    verifyJwt,
    createTaskValidator(),
    validate,
    createTask
);

TaskRouter.route("/update-task/:taskId").patch(
    verifyJwt,
    updateTaskValidator(),
    validate,
    updateTask,
);
TaskRouter.route("/delete-task/:taskId").delete(
    verifyJwt,
    deleteTaskValidator(),
    validate,
    deleteTask,
);
TaskRouter.route("/get-task-by-subject/:subjectId").get(
    verifyJwt,
    taskBySubjectIdValidator(),
    validate,
    taskBySubjectId,
);
TaskRouter.route("/all-tasks/").get(verifyJwt, allTasks);

TaskRouter.route("/completed-tasks").get(verifyJwt, completedTasks);
TaskRouter.route("/pending-tasks").get(verifyJwt, pendingTasks);
TaskRouter.route("/:taskId/complete").patch(
    verifyJwt,
    markTaskCompletedValidator(),
    validate,
    markTaskCompleted,
);
export { TaskRouter };
