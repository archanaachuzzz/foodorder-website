// security.js - sets up rate limiting and other security middleware
var rateLimit = require('express-rate-limit');

// use higher limits in development so testing is not blocked
var isDev = process.env.NODE_ENV !== 'production';

// general rate limiter for all routes
var generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: isDev ? 1000 : 100,
    message: {
        message: 'Too many requests from this IP, please try again after 15 minutes.'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// stricter limiter for login and register routes to stop brute force attacks
var authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: isDev ? 50 : 5,
    message: {
        message: 'Too many login attempts. Please wait 15 minutes and try again.'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// simple function to clean up user input and prevent XSS
function sanitizeInput(value) {
    if (typeof value !== 'string') {
        return value;
    }
    // remove html tags from input
    var cleaned = value.replace(/<[^>]*>/g, '');
    // trim extra whitespace
    cleaned = cleaned.trim();
    return cleaned;
}

// middleware to sanitize all request body fields
function sanitizeBody(req, res, next) {
    if (req.body) {
        for (var key in req.body) {
            if (typeof req.body[key] === 'string') {
                req.body[key] = sanitizeInput(req.body[key]);
            }
        }
    }
    next();
}

module.exports = { generalLimiter, authLimiter, sanitizeBody };
