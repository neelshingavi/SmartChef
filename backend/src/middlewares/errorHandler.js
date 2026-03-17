/**
 * Global error-handling middleware.
 * Catches all errors thrown in route handlers / services.
 */
const errorHandler = (err, _req, res, _next) => {
    console.error('🔴 Error:', err.message);
    console.error(err.stack);

    // Joi validation errors
    if (err.isJoi) {
        return res.status(400).json({
            success: false,
            error: 'Validation Error',
            details: err.details.map((d) => d.message),
        });
    }

    const statusCode = err.statusCode || 500;
    res.status(statusCode).json({
        success: false,
        error: err.message || 'Internal Server Error',
    });
};

module.exports = errorHandler;
