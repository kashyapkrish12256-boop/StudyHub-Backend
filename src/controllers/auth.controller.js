import { User } from "../models/user.model.js";
import { ApiResponse } from "../utils/api.response.js";
import { ApiError } from "../utils/api.error.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
    sendEmail,
    emailVerificationMailGenContent,
    forgotPasswordMailGenContent,
} from "../utils/email.js";
import crypto from "crypto";
import { verifyJwtToken } from "../utils/verify.jwt.js";

const generateAccessAndRefreshToken = async (userId) => {
    try {
        const user = await User.findById(userId);
        if (!user) {
            throw new ApiError(404, "User not found");
        }
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();
        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (err) {
        if (err instanceof ApiError) {
            throw err;
        }
        throw new ApiError(
            500,
            "Something went wrong while generating access and refresh token",
        );
    }
};

const createAccount = asyncHandler(async (req, res) => {
    const { email, username, fullName, password } = req.body;

    const userExist = await User.findOne({
        $or: [{ email }, { username }],
    });
    if (userExist) {
        throw new ApiError(
            409,
            "Given username or email already exist in database",
        );
    }
    let user;
    try {
        user = await User.create({
            email,
            username,
            fullName,
            password,
        });
    } catch (err) {
        if (err.code === 11000) {
            throw new ApiError(
                409,
                "Given username or email already exist in database",
            );
        }
        throw err;
    }

    const { unhashedToken, hashedToken, tokenExpiry } =
        user.generateTemporaryToken();
    user.emailVerificationToken = hashedToken;
    user.emailVerificationExpiry = tokenExpiry;
    await user.save({ validateBeforeSave: false });

    await sendEmail({
        emailContent: emailVerificationMailGenContent(
            user.username,
            `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${unhashedToken}`,
        ),
        email: user.email,
        subject: "Please verify your email",
    });

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken -forgotPasswordExpiry -emailVerificationToken -emailVerificationExpiry",
    );

    if (!createdUser) {
        throw new ApiError(
            500,
            "Something went wrong while registering a user",
        );
    }
    res.status(201).json(
        new ApiResponse(201, createdUser, "account created successfully"),
    );
});

const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body ?? {};

    const user = await User.findOne({
        email: email,
    });

    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }

    const isPasswordCorrect = await user.isPasswordCorrect(password);
    if (!isPasswordCorrect) {
        throw new ApiError(401, "Invalid email or password");
    }

    if (!user.isEmailVerified) {
        throw new ApiError(403, "Please verify your email before logging in");
    }
    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
        user._id,
    );

    const loggedInUser = await User.findById(
        user._id,
        "-password -refreshToken -forgotPasswordExpiry -emailVerificationToken -emailVerificationExpiry",
    );
    const options = {
        httpOnly: true,
        secure: true,
        sameSite: "none",
    };

    res.status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(
                200,
                {
                    user: loggedInUser,
                },
                "user logged in successfully",
            ),
        );
});

const verifyEmail = asyncHandler(async (req, res) => {
    const { verificationToken } = req.params;
    const hashedToken = crypto
        .createHash("sha256")
        .update(verificationToken)
        .digest("hex");

    const user = await User.findOne({
        emailVerificationToken: hashedToken,
        emailVerificationExpiry: { $gt: Date.now() },
    });
    if (!user) {
        throw new ApiError(
            404,
            "Email verification token is expired or invalid email verification token.",
        );
    }
    if (user.isEmailVerified) {
        throw new ApiError(400, "Email is already verified");
    }
    user.emailVerificationExpiry = null;
    user.emailVerificationToken = null;
    user.isEmailVerified = true;
    await user.save({ validateBeforeSave: false });

    res.status(200).json(
        new ApiResponse(
            200,
            {},
            "Email verfication is successfully completed.",
        ),
    );
});

const resendEmailVerification = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const createdUser = await User.findOne({
        email,
    });

    if (!createdUser) {
        throw new ApiError(
            404,
            "No any user exist with this email verify ypu email",
        );
    }
    if (createdUser.isEmailVerified) {
        throw new ApiError(400, "Email is already verified");
    }
    const { unhashedToken, hashedToken, tokenExpiry } =
        createdUser.generateTemporaryToken();
    createdUser.emailVerificationExpiry = tokenExpiry;
    createdUser.emailVerificationToken = hashedToken;
    await createdUser.save({ validateBeforeSave: false });
    await sendEmail({
        emailContent: emailVerificationMailGenContent(
            createdUser.username,
            `${req.protocol}://${req.get("host")}/api/v1/auth/verify-email/${unhashedToken}`,
        ),
        email: createdUser.email,
        subject: "Please verify your email",
    });
    res.status(200).json(
        new ApiResponse(
            200,
            {},
            "New email verification token is sent to your email",
        ),
    );
});

const refreshAccessToken = asyncHandler(async (req, res) => {
    const incommingRefreshToken = req.cookies?.refreshToken;

    if (!incommingRefreshToken) {
        throw new ApiError(401, "Unauthorized access");
    }

    const decodedToken = verifyJwtToken(
        incommingRefreshToken,
        process.env.REFRESH_TOKEN_SECRET,
    );
    const user = await User.findById(decodedToken?._id);
    if (!user) {
        throw new ApiError(401, "Invalid refresh token");
    }
    if (user.refreshToken !== incommingRefreshToken) {
        throw new ApiError(401, "Refresh token is expired or not valid");
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshToken(
        user._id,
    );

    const options = {
        httpOnly: true,
        secure: true,
        sameSite: "none",
    };

    return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", refreshToken, options)
        .json(
            new ApiResponse(
                200,
                {},
                "access and refresh token created successfully",
            ),
        );
});

const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) {
        throw new ApiError(404, "User not found");
    }
    const { unhashedToken, hashedToken, tokenExpiry } =
        user.generateTemporaryToken();

    user.forgotPasswordExpiry = tokenExpiry;
    user.forgotPasswordToken = hashedToken;
    await user.save({ validateBeforeSave: false });

    await sendEmail({
        emailContent: forgotPasswordMailGenContent(
            user.username,
            `${req.protocol}://localhost:5500/reset-passoword/rest-password.html?resetToken=${unhashedToken}`,
            //`${req.protocol}://${req.get("host")}/api/v1/auth/reset-password/${unhashedToken}`,
        ),
        email: user.email,
        subject: "Password reset request",
    });
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {},
                "Password reset link is sent to the registered email.",
            ),
        );
});

const resetForgotPassword = asyncHandler(async (req, res) => {
    const { resetToken } = req.params;
    const { newPassword } = req.body;
    if (!resetToken) {
        throw new ApiError(401, "Unauthorized access.");
    }
    const hashedToken = crypto
        .createHash("sha256")
        .update(resetToken)
        .digest("hex");

    const user = await User.findOne({
        forgotPasswordToken: hashedToken,
        forgotPasswordExpiry: { $gt: Date.now() },
    });

    if (!user) {
        throw new ApiError(404, "Invalid or expired password reset token");
    }

    user.forgotPasswordToken = null;
    user.forgotPasswordExpiry = null;
    user.password = newPassword;
    await user.save();

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password reset successfully"));
});

const currentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                { user: req.user },
                "User fetched successfully",
            ),
        );
});
const changePassword = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (!user) {
        throw new ApiError(404, "User not found");
    }
    const { oldPassword, newPassword } = req.body;
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword);
    if (!isPasswordCorrect) {
        throw new ApiError(401, "Invalid password");
    }

    user.password = newPassword;
    await user.save();

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Password changed successfully"));
});

const logout = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    user.refreshToken = null;
    await user.save({ validateBeforeSave: false });

    return res
        .clearCookie("accessToken")
        .clearCookie("refreshToken")
        .status(200)
        .json(new ApiResponse(200, {}, "User logged out successfully"));
});
export {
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
};