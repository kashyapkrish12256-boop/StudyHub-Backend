import { Router } from "express";

import {
    createSubject,
    allSubjects,
    updateSubject,
    deleteSubject,
} from "../controllers/subject.controller.js";
import { verifyJwt } from "../middlewares/verifyJWT.js";
import { validate } from "../middlewares/validator.middleware.js";
import {
    createSubjectValidator,
    updateSubjectValidator,
    deleteSubjectValidator,
} from "../validators/validator.js";

const subjectRouter = Router();

subjectRouter
    .route("/create-subject")
    .post(verifyJwt, createSubjectValidator(), validate, createSubject);

subjectRouter.route("/all-subjects").get(verifyJwt, allSubjects);
subjectRouter
    .route("/update-subject/:subjectId")
    .patch(verifyJwt, updateSubjectValidator(), validate, updateSubject);
subjectRouter
    .route("/delete-subject/:subjectId")
    .delete(verifyJwt, deleteSubjectValidator(), validate, deleteSubject);

export { subjectRouter };
