import { User } from "../models/user.model.js";
import { ApiError } from "../utils/api.error.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken";

const verifyJwt = asyncHandler(async (req, res, next) => {
    const accessToken = req.cookies?.accessToken;

    if (!accessToken) {
        throw new ApiError(401, "Unauthorized access");
    }
    let decodedToken;

    try {
        decodedToken = jwt.verify(accessToken, process.env.ACCESS_TOKEN_SECRET);
    } catch (err) {
        if (err instanceof jwt.TokenExpiredError) {
            throw new ApiError(401, "Token is expired");
        }

        if (err instanceof jwt.JsonWebTokenError) {
            throw new ApiError(401, "Invalid token");
        }

        throw err;
    }

    const user = await User.findById(decodedToken._id).select(
        "-refreshToken -password -isEmailVerified -forgotPasswordToken -forgotPasswordExpiry -emailVerificationToken -emailVerificationExpiry",
    );

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    req.user = user;
    next();
});

export { verifyJwt };
