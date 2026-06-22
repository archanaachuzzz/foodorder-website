// admin.js - routes only for admin users
var express = require('express');
var router = express.Router();
var db = require('../config/database');
var { verifyAdmin } = require('../middleware/auth');

// GET /api/admin/dashboard - get dashboard stats
router.get('/dashboard', verifyAdmin, async function(req, res) {
    try {
        // get total users count
        var [usersCount] = await db.query('SELECT COUNT(*) as total FROM users WHERE role = ?', ['user']);

        // get total foods count
        var [foodsCount] = await db.query('SELECT COUNT(*) as total FROM foods');

        // get total orders count
        var [ordersCount] = await db.query('SELECT COUNT(*) as total FROM orders');

        // get total revenue
        var [revenue] = await db.query('SELECT SUM(total_price) as total FROM orders');

        // get pending orders count
        var [pendingCount] = await db.query('SELECT COUNT(*) as total FROM orders WHERE status = ?', ['pending']);

        return res.status(200).json({
            stats: {
                totalUsers: usersCount[0].total,
                totalFoods: foodsCount[0].total,
                totalOrders: ordersCount[0].total,
                totalRevenue: revenue[0].total || 0,
                pendingOrders: pendingCount[0].total
            }
        });

    } catch (error) {
        console.log('Dashboard error:', error.message);
        return res.status(500).json({ message: 'Could not load dashboard stats.' });
    }
});

// GET /api/admin/orders - get all orders with user details
router.get('/orders', verifyAdmin, async function(req, res) {
    try {
        var status = req.query.status;

        var query = 'SELECT o.*, u.name as user_name, u.email as user_email FROM orders o JOIN users u ON o.user_id = u.id';
        var params = [];

        if (status) {
            query += ' WHERE o.status = ?';
            params.push(status);
        }

        query += ' ORDER BY o.created_at DESC';

        var [orders] = await db.query(query, params);

        // get items for each order
        for (var i = 0; i < orders.length; i++) {
            var [items] = await db.query(
                'SELECT oi.*, f.name as food_name FROM order_items oi JOIN foods f ON oi.food_id = f.id WHERE oi.order_id = ?',
                [orders[i].id]
            );
            orders[i].items = items;
        }

        return res.status(200).json({ orders: orders });

    } catch (error) {
        console.log('Admin get orders error:', error.message);
        return res.status(500).json({ message: 'Could not load orders.' });
    }
});

// PUT /api/admin/orders/:id/status - update order status
router.put('/orders/:id/status', verifyAdmin, async function(req, res) {
    try {
        var orderId = req.params.id;
        var newStatus = req.body.status;

        var allowedStatuses = ['pending', 'confirmed', 'preparing', 'delivered', 'cancelled'];
        if (!allowedStatuses.includes(newStatus)) {
            return res.status(400).json({ message: 'Invalid status value.' });
        }

        var [existing] = await db.query('SELECT id FROM orders WHERE id = ?', [orderId]);
        if (existing.length === 0) {
            return res.status(404).json({ message: 'Order not found.' });
        }

        await db.query('UPDATE orders SET status = ? WHERE id = ?', [newStatus, orderId]);

        console.log('Order', orderId, 'status updated to', newStatus);

        return res.status(200).json({ message: 'Order status updated successfully!' });

    } catch (error) {
        console.log('Update order status error:', error.message);
        return res.status(500).json({ message: 'Could not update order status.' });
    }
});

// GET /api/admin/users - get all registered users
router.get('/users', verifyAdmin, async function(req, res) {
    try {
        var [users] = await db.query(
            'SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC'
        );

        return res.status(200).json({ users: users });

    } catch (error) {
        console.log('Admin get users error:', error.message);
        return res.status(500).json({ message: 'Could not load users.' });
    }
});

// PUT /api/admin/users/:id/role - change a user's role
router.put('/users/:id/role', verifyAdmin, async function(req, res) {
    try {
        var userId = parseInt(req.params.id);
        var newRole = req.body.role;

        if (!['user', 'admin'].includes(newRole)) {
            return res.status(400).json({ message: 'Role must be user or admin.' });
        }

        if (userId === req.user.id) {
            return res.status(403).json({ message: 'You cannot change your own role.' });
        }

        var [existing] = await db.query('SELECT id FROM users WHERE id = ?', [userId]);
        if (existing.length === 0) {
            return res.status(404).json({ message: 'User not found.' });
        }

        await db.query('UPDATE users SET role = ? WHERE id = ?', [newRole, userId]);

        return res.status(200).json({ message: 'User role updated to ' + newRole + '.' });

    } catch (error) {
        console.log('Update role error:', error.message);
        return res.status(500).json({ message: 'Could not update user role.' });
    }
});

// DELETE /api/admin/users/:id - delete a user
router.delete('/users/:id', verifyAdmin, async function(req, res) {
    try {
        var userId = req.params.id;

        // don't allow deleting admin accounts
        var [user] = await db.query('SELECT role FROM users WHERE id = ?', [userId]);
        if (user.length === 0) {
            return res.status(404).json({ message: 'User not found.' });
        }
        if (user[0].role === 'admin') {
            return res.status(403).json({ message: 'Cannot delete admin accounts.' });
        }

        await db.query('DELETE FROM users WHERE id = ?', [userId]);

        return res.status(200).json({ message: 'User deleted successfully.' });

    } catch (error) {
        console.log('Delete user error:', error.message);
        return res.status(500).json({ message: 'Could not delete user.' });
    }
});

module.exports = router;
