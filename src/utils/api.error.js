class ApiError extends Error {
    constructor(
        statusCode,
        message = "something went wrong",
        errors = [],
        stackTrace = "",
    ) {
        super(message);
        this.statusCode = statusCode;
        this.errors = errors;
        if (stackTrace) {
            this.stackTrace = stackTrace;
        } else {
            Error.captureStackTrace(this, this.constructor);
        }
    }
}

export { ApiError };
