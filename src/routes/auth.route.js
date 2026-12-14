import {
    userRegisterValidator,
    userLoginValidator,
    userResendEmailVerificationValidator,
    forgotPasswordValidator,
    changePasswordValidator,
} from "../validators/validator.js";

import { validate } from "../middlewares/validator.middleware.js";

import {
    login,
    verifyEmail,
    resendEmailVerification,
    createAccount,
    refreshAccessToken,
    forgotPassword,
    resetForgotPassword,
    currentUser,
    changePassword,
    logout,
} from "../controllers/auth.controller.js";
import { verifyJwt } from "../middlewares/verifyJWT.js";

import { Router } from "express";

const authRouter = Router();

//unsecured routes
authRouter
    .route("/register")
    .post(userRegisterValidator(), validate, createAccount);
authRouter.route("/login").post(userLoginValidator(), validate, login);
authRouter
    .route("/resend-email-verification")
    .post(
        userResendEmailVerificationValidator(),
        validate,
        resendEmailVerification,
    );
authRouter.route("/verify-email/:verificationToken").get(verifyEmail);
authRouter.route("/refresh-access-token").post(refreshAccessToken);
authRouter
    .route("/forgot-password")
    .post(forgotPasswordValidator(), validate, forgotPassword);
authRouter.route("/reset-password/:resetToken").post(resetForgotPassword);

//secured routes
authRouter.route("/current-user").get(verifyJwt, currentUser);
authRouter
    .route("/change-password")
    .post(verifyJwt, changePasswordValidator(), validate, changePassword);
authRouter.route("/logout").post(verifyJwt, logout);

export { authRouter };
