import jwt from "jsonwebtoken";
import { ApiError } from "./api.error.js";

const verifyJwtToken = (token, secret) => {
    try {
        return jwt.verify(token, secret);
    } catch (error) {
        if (
            error instanceof jwt.TokenExpiredError ||
            error instanceof jwt.JsonWebTokenError ||
            error instanceof jwt.NotBeforeError
        ) {
            throw new ApiError(401, "Token is expired or not valid");
        }

        throw error;
    }
};

export { verifyJwtToken };
