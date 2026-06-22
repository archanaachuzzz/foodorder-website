// auth.js - handles user registration and login
var express = require('express');
var router = express.Router();
var bcrypt = require('bcryptjs');
var jwt = require('jsonwebtoken');
var db = require('../config/database');
var { authLimiter } = require('../middleware/security');
require('dotenv').config();

// POST /api/auth/register - create a new user account
router.post('/register', authLimiter, async function(req, res) {
    try {
        var name = req.body.name;
        var email = req.body.email;
        var password = req.body.password;

        // basic validation
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email and password are required.' });
        }

        // check email format
        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Please enter a valid email address.' });
        }

        // password must be at least 6 characters
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
        }

        // check if email already exists - using parameterized query to prevent SQL injection
        var [existingUsers] = await db.query('SELECT id FROM users WHERE email = ?', [email]);

        if (existingUsers.length > 0) {
            return res.status(400).json({ message: 'An account with this email already exists.' });
        }

        // hash the password before saving
        var saltRounds = 10;
        var passwordHash = await bcrypt.hash(password, saltRounds);

        // insert the new user into database
        var [result] = await db.query(
            'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [name, email, passwordHash, 'user']
        );

        console.log('New user registered:', email);

        return res.status(201).json({
            message: 'Account created successfully! Please login.',
            userId: result.insertId
        });

    } catch (error) {
        console.log('Registration error:', error.message);
        return res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// POST /api/auth/login - login with email and password
router.post('/login', authLimiter, async function(req, res) {
    try {
        var email = req.body.email;
        var password = req.body.password;

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' });
        }

        // find user by email
        var [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

        if (users.length === 0) {
            // don't tell them which field is wrong for security
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        var user = users[0];

        // compare the entered password with the stored hash
        var passwordMatch = await bcrypt.compare(password, user.password_hash);

        if (!passwordMatch) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        // create a JWT token that expires in 24 hours
        var token = jwt.sign(
            {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        console.log('User logged in:', email);

        return res.status(200).json({
            message: 'Login successful!',
            token: token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.log('Login error:', error.message);
        return res.status(500).json({ message: 'Something went wrong. Please try again.' });
    }
});

// GET /api/auth/me - get info about logged in user
router.get('/me', require('../middleware/auth').verifyToken, async function(req, res) {
    try {
        var [users] = await db.query('SELECT id, name, email, role, profile_pic, created_at FROM users WHERE id = ?', [req.user.id]);

        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found.' });
        }

        return res.status(200).json({ user: users[0] });

    } catch (error) {
        console.log('Get user error:', error.message);
        return res.status(500).json({ message: 'Something went wrong.' });
    }
});

// PUT /api/auth/profile - update name and profile picture
router.put('/profile', require('../middleware/auth').verifyToken, async function(req, res) {
    try {
        var userId = req.user.id;
        var name = req.body.name;
        var profilePic = req.body.profile_pic || null;

        if (!name || name.trim().length < 2) {
            return res.status(400).json({ message: 'Name must be at least 2 characters.' });
        }

        name = name.trim().substring(0, 100);
        if (profilePic) {
            profilePic = String(profilePic).trim().substring(0, 500);
        }

        await db.query('UPDATE users SET name = ?, profile_pic = ? WHERE id = ?', [name, profilePic, userId]);

        var [users] = await db.query('SELECT id, name, email, role, profile_pic FROM users WHERE id = ?', [userId]);

        return res.status(200).json({
            message: 'Profile updated successfully!',
            user: users[0]
        });

    } catch (error) {
        console.log('Update profile error:', error.message);
        return res.status(500).json({ message: 'Could not update profile.' });
    }
});

// PUT /api/auth/change-password - change password (requires current password)
router.put('/change-password', require('../middleware/auth').verifyToken, async function(req, res) {
    try {
        var userId = req.user.id;
        var currentPassword = req.body.current_password;
        var newPassword = req.body.new_password;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Current and new password are required.' });
        }

        if (newPassword.length < 6) {
            return res.status(400).json({ message: 'New password must be at least 6 characters.' });
        }

        var [users] = await db.query('SELECT password_hash FROM users WHERE id = ?', [userId]);

        if (users.length === 0) {
            return res.status(404).json({ message: 'User not found.' });
        }

        var passwordMatch = await bcrypt.compare(currentPassword, users[0].password_hash);

        if (!passwordMatch) {
            return res.status(401).json({ message: 'Current password is incorrect.' });
        }

        var newHash = await bcrypt.hash(newPassword, 10);
        await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, userId]);

        return res.status(200).json({ message: 'Password changed successfully!' });

    } catch (error) {
        console.log('Change password error:', error.message);
        return res.status(500).json({ message: 'Could not change password.' });
    }
});

module.exports = router;
