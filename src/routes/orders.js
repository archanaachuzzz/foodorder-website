// orders.js - handles placing orders and viewing order history
var express = require('express');
var router = express.Router();
var db = require('../config/database');
var { verifyToken } = require('../middleware/auth');

// POST /api/orders - place a new order (must be logged in)
router.post('/', verifyToken, async function(req, res) {
    try {
        var userId = req.user.id;
        var items = req.body.items; // array of { food_id, quantity }
        var paymentInfo = req.body.payment_info || null;
        var deliveryAddress = req.body.delivery_address || null;

        // sanitize payment_info: letters, numbers, spaces only, max 50 chars
        if (paymentInfo) {
            paymentInfo = String(paymentInfo).replace(/[^a-zA-Z0-9 ]/g, '').substring(0, 50);
        }
        // sanitize delivery_address: basic trim and length cap
        if (deliveryAddress) {
            deliveryAddress = String(deliveryAddress).trim().substring(0, 300);
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ message: 'Your cart is empty.' });
        }

        if (items.length > 20) {
            return res.status(400).json({ message: 'Too many items in cart.' });
        }

        // calculate total price by looking up each food item
        var totalPrice = 0;
        var orderItems = [];

        for (var i = 0; i < items.length; i++) {
            var item = items[i];

            // force integers to prevent type confusion attacks
            var foodId = parseInt(item.food_id);
            var qty = parseInt(item.quantity);

            if (!foodId || isNaN(foodId) || foodId < 1) {
                return res.status(400).json({ message: 'Invalid food item in cart.' });
            }
            if (!qty || isNaN(qty) || qty < 1 || qty > 50) {
                return res.status(400).json({ message: 'Quantity must be between 1 and 50.' });
            }

            // get the current price from the database - never trust client price
            var [foods] = await db.query('SELECT id, name, price FROM foods WHERE id = ?', [foodId]);

            if (foods.length === 0) {
                return res.status(400).json({ message: 'Food item not found: ' + item.food_id });
            }

            var food = foods[0];
            var itemTotal = food.price * qty;
            totalPrice += itemTotal;

            orderItems.push({
                food_id: food.id,
                quantity: qty,
                price: food.price
            });
        }

        // create the order record
        var [orderResult] = await db.query(
            'INSERT INTO orders (user_id, total_price, status, payment_info, delivery_address) VALUES (?, ?, ?, ?, ?)',
            [userId, totalPrice, 'pending', paymentInfo, deliveryAddress]
        );

        var orderId = orderResult.insertId;

        // insert each order item
        for (var j = 0; j < orderItems.length; j++) {
            var oi = orderItems[j];
            await db.query(
                'INSERT INTO order_items (order_id, food_id, quantity, price) VALUES (?, ?, ?, ?)',
                [orderId, oi.food_id, oi.quantity, oi.price]
            );
        }

        console.log('New order placed, id:', orderId, 'by user:', userId);

        return res.status(201).json({
            message: 'Order placed successfully!',
            orderId: orderId,
            total: totalPrice
        });

    } catch (error) {
        console.log('Place order error:', error.message);
        return res.status(500).json({ message: 'Could not place order. Please try again.' });
    }
});

// GET /api/orders - get all orders for the logged in user
router.get('/', verifyToken, async function(req, res) {
    try {
        var userId = req.user.id;

        // get all orders for this user
        var [orders] = await db.query(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
            [userId]
        );

        // for each order, get the items
        for (var i = 0; i < orders.length; i++) {
            var [items] = await db.query(
                'SELECT oi.*, f.name as food_name, f.image_url FROM order_items oi JOIN foods f ON oi.food_id = f.id WHERE oi.order_id = ?',
                [orders[i].id]
            );
            orders[i].items = items;
        }

        return res.status(200).json({ orders: orders });

    } catch (error) {
        console.log('Get orders error:', error.message);
        return res.status(500).json({ message: 'Could not load orders.' });
    }
});

// GET /api/orders/:id - get one order by id
router.get('/:id', verifyToken, async function(req, res) {
    try {
        var orderId = req.params.id;
        var userId = req.user.id;

        // users can only see their own orders, admins can see all
        var query = 'SELECT * FROM orders WHERE id = ?';
        var params = [orderId];

        if (req.user.role !== 'admin') {
            query += ' AND user_id = ?';
            params.push(userId);
        }

        var [orders] = await db.query(query, params);

        if (orders.length === 0) {
            return res.status(404).json({ message: 'Order not found.' });
        }

        var order = orders[0];

        var [items] = await db.query(
            'SELECT oi.*, f.name as food_name, f.image_url FROM order_items oi JOIN foods f ON oi.food_id = f.id WHERE oi.order_id = ?',
            [orderId]
        );

        order.items = items;

        return res.status(200).json({ order: order });

    } catch (error) {
        console.log('Get order error:', error.message);
        return res.status(500).json({ message: 'Could not load order.' });
    }
});

module.exports = router;
