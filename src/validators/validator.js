import { body, param } from "express-validator";

//auth validators
const userRegisterValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is not valid")
            .toLowerCase(),

        body("username")
            .trim()
            .notEmpty()
            .withMessage("Username is required")
            .isLowercase()
            .withMessage("Username must be lowercase")
            .isLength({ min: 3 })
            .withMessage("Username must be at least 3 characters long"),
        body("password").notEmpty().withMessage("password is required"),
        body("fullName").trim().optional(),
    ];
};

const userLoginValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is not valid")
            .toLowerCase(),
        body("password").notEmpty().withMessage("Password is required"),
    ];
};

const userResendEmailVerificationValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is not valid")
            .toLowerCase(),
    ];
};

const forgotPasswordValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is not valid")
            .toLowerCase(),
    ];
};

const changePasswordValidator = () => {
    return [
        body("oldPassword").notEmpty().withMessage("password is required"),
        body("newPassword").notEmpty().withMessage("password is required"),
    ];
};

// subject validator
const createSubjectValidator = () => {
    return [
        body("subjectName")
            .trim()
            .notEmpty()
            .withMessage("Subject name is required"),
    ];
};
const updateSubjectValidator = () => {
    return [
        body("subjectName")
            .trim()
            .notEmpty()
            .withMessage("Subject name is required"),
        param("subjectId").isMongoId().withMessage("Invalid subject ID"),
    ];
};
const deleteSubjectValidator = () => {
    return [param("subjectId").isMongoId().withMessage("Invalid subject ID")];
};

//Task vlidators
const createTaskValidator = () => {
    return [
        body("subject")
            .optional({ nullable: true })
            .isMongoId()
            .withMessage("Invalid subject id"),
        body("title")
            .trim()
            .notEmpty()
            .withMessage("Title is required")
            .toLowerCase(),
        body("description")
            .optional()
            .isString()
            .withMessage("Description must be a string")
            .trim()
            .customSanitizer(
                (value) => value.charAt(0).toUpperCase() + value.slice(1),
            ),
        body("deadLine").optional().isDate().withMessage("Invalid date object"),
    ];
};

const updateTaskValidator = () => {
    return [
        param("taskId").isMongoId().withMessage("Invalid task id"),
        body("title")
            .optional()
            .isString()
            .withMessage("Title must be a string")
            .trim()
            .notEmpty()
            .withMessage("Title cannot be empty")
            .toLowerCase(),
        body("description")
            .optional()
            .isString()
            .withMessage("Description must be a string")
            .trim()
            .notEmpty()
            .withMessage("Description cannot be empty")
            .customSanitizer(
                (value) => value.charAt(0).toUpperCase() + value.slice(1),
            ),
        body("deadLine").optional().isDate().withMessage("Invalid date object"),
        body("subject")
            .optional({ nullable: true })
            .isMongoId()
            .withMessage("Invalid subject id"),
    ];
};
const deleteTaskValidator = () => {
    return [param("taskId").isMongoId().withMessage("Invalid task id")];
};
const taskBySubjectIdValidator = () => {
    return [param("subjectId").isMongoId().withMessage("Invalid subject ID")];
};
const markTaskCompletedValidator = () => {
    return [param("taskId").isMongoId().withMessage("Invalid task id")];
};
export {
    userRegisterValidator,
    userLoginValidator,
    userResendEmailVerificationValidator,
    forgotPasswordValidator,
    changePasswordValidator,
    createSubjectValidator,
    updateSubjectValidator,
    deleteSubjectValidator,
    createTaskValidator,
    updateTaskValidator,
    deleteTaskValidator,
    taskBySubjectIdValidator,
    markTaskCompletedValidator,
};
