// auth.js - middleware to check if the user is logged in using JWT
var jwt = require('jsonwebtoken');
require('dotenv').config();

// this middleware checks the token in the Authorization header
function verifyToken(req, res, next) {
    var authHeader = req.headers['authorization'];

    // check if header exists
    if (!authHeader) {
        return res.status(401).json({ message: 'No token provided. Please login first.' });
    }

    // token comes as "Bearer <token>"
    var token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Token is missing.' });
    }

    // verify the token with our secret
    jwt.verify(token, process.env.JWT_SECRET, function(err, decoded) {
        if (err) {
            console.log('Token verification failed:', err.message);
            return res.status(401).json({ message: 'Invalid or expired token. Please login again.' });
        }

        // attach user info to request
        req.user = decoded;
        next();
    });
}

// this middleware checks if the user has admin role
function verifyAdmin(req, res, next) {
    verifyToken(req, res, function() {
        if (req.user && req.user.role === 'admin') {
            next();
        } else {
            return res.status(403).json({ message: 'Access denied. Admin only.' });
        }
    });
}

module.exports = { verifyToken, verifyAdmin };
