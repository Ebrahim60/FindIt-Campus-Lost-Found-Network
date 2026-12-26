// Build an error with an HTTP status (used inside transactions where we must throw)
export const createError = (statusCode, message, errors) => {
    const error = new Error(message);
    error.statusCode = statusCode;

    if (errors) {
        error.errors = errors;
    }

    return error;
};

export const notFoundHandler = (req, res) => {
    res.status(404).json({
        message: "Route not found",
    });
};

// Handle errors passed through the application
export const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";

    // SQL Server duplicate key
    if (err.number === 2627 || err.number === 2601) {
        statusCode = 409;
        message = "That record already exists";
    }

    // SQL Server foreign key / check constraint
    if (err.number === 547) {
        statusCode = 409;
        message = "Blocked by a database constraint (related records exist or a value is invalid)";
    }

    // Database not reachable
    if (["ESOCKET", "ELOGIN", "ETIMEOUT", "ECONNCLOSED", "ENOTOPEN"].includes(err.code)) {
        statusCode = 503;
        message = "Database is unavailable, please try again shortly";
    }

    if (statusCode >= 500) {
        console.error("Error:", err);

        if (statusCode === 500) {
            message = "Internal server error";
        }
    }

    res.status(statusCode).json({
        message,
        ...(err.errors ? { errors: err.errors } : {}),
    });
};
