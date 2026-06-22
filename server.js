// server.js - main entry point for the FoodHub application
var express = require('express');
var helmet = require('helmet');
var cors = require('cors');
var path = require('path');
var fs = require('fs');
require('dotenv').config();

var app = express();
var PORT = process.env.PORT || 3000;

// make sure logs directory exists
if (!fs.existsSync('./logs')) {
    fs.mkdirSync('./logs');
}

// simple logger function - writes request info to a log file
function logRequest(req, res, next) {
    var logEntry = JSON.stringify({
        time: new Date().toISOString(),
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('User-Agent')
    }) + '\n';

    fs.appendFile('./logs/app.log', logEntry, function(err) {
        if (err) console.log('Log write error:', err.message);
    });

    next();
}

// security headers using helmet
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            scriptSrcAttr: ["'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com"],
            imgSrc: ["'self'", "data:", "https://*.amazonaws.com", "https:"],
            connectSrc: ["'self'"],
            upgradeInsecureRequests: null
        }
    },
    hsts: false
}));

// allow cross origin requests
app.use(cors());

// parse JSON request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// log every request
app.use(logRequest);

// apply general rate limiter to all routes
var { generalLimiter, sanitizeBody } = require('./src/middleware/security');
app.use(generalLimiter);
app.use(sanitizeBody);

// serve static files from the public folder
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/foods', require('./src/routes/food'));
app.use('/api/orders', require('./src/routes/orders'));
app.use('/api/admin', require('./src/routes/admin'));

// health check endpoint - useful for load balancer and monitoring
app.get('/health', function(req, res) {
    return res.status(200).json({
        status: 'ok',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        service: 'FoodHub API'
    });
});

// dev-only endpoint for testing rate limiting without exhausting the auth limiter
if (process.env.NODE_ENV !== 'production') {
    var rateLimit = require('express-rate-limit');
    var devPingLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 10,
        standardHeaders: true,
        legacyHeaders: false,
        message: { message: 'Rate limit exceeded on dev test endpoint' }
    });
    app.post('/api/dev/ping', devPingLimiter, function(req, res) {
        return res.json({ message: 'pong' });
    });
}

// serve index.html for any unknown routes (single page app fallback)
app.get('*', function(req, res) {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// global error handler
app.use(function(err, req, res, next) {
    console.log('Unhandled error:', err.message);
    return res.status(500).json({ message: 'An unexpected error occurred.' });
});

// start the server
app.listen(PORT, function() {
    console.log('FoodHub server is running on port ' + PORT);
    console.log('Open http://localhost:' + PORT + ' in your browser');
});

module.exports = app;
