/**
 * Generic Joi validation middleware factory.
 * Usage: router.post('/path', validate(schema), controller)
 */
const validate = (schema) => (req, _res, next) => {
    const { error, value } = schema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
    });

    if (error) {
        error.statusCode = 400;
        error.isJoi = true;
        return next(error);
    }

    req.body = value; // use sanitised value
    next();
};

module.exports = validate;
