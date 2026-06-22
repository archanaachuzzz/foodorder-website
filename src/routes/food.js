// food.js - handles getting food items and admin food management
var express = require('express');
var router = express.Router();
var db = require('../config/database');
var { verifyToken, verifyAdmin } = require('../middleware/auth');
var { uploadToS3 } = require('../config/aws');
var multer = require('multer');

// store uploaded files in memory temporarily before sending to S3
var storage = multer.memoryStorage();
var upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // max 5MB
    fileFilter: function(req, file, cb) {
        // only allow image files
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed'), false);
        }
    }
});

// GET /api/foods - get all food items (anyone can see the menu)
router.get('/', async function(req, res) {
    try {
        var category = req.query.category;
        var searchTerm = req.query.search;

        var query = 'SELECT * FROM foods';
        var params = [];

        // filter by category if provided
        if (category && category !== 'all') {
            query += ' WHERE category = ?';
            params.push(category);
        }

        // search by name if provided
        if (searchTerm) {
            if (params.length > 0) {
                query += ' AND name LIKE ?';
            } else {
                query += ' WHERE name LIKE ?';
            }
            params.push('%' + searchTerm + '%');
        }

        query += ' ORDER BY created_at DESC';

        var [foods] = await db.query(query, params);

        return res.status(200).json({ foods: foods });

    } catch (error) {
        console.log('Get foods error:', error.message);
        return res.status(500).json({ message: 'Could not load food items.' });
    }
});

// GET /api/foods/:id - get one food item by id
router.get('/:id', async function(req, res) {
    try {
        var foodId = req.params.id;
        var [foods] = await db.query('SELECT * FROM foods WHERE id = ?', [foodId]);

        if (foods.length === 0) {
            return res.status(404).json({ message: 'Food item not found.' });
        }

        return res.status(200).json({ food: foods[0] });

    } catch (error) {
        console.log('Get food error:', error.message);
        return res.status(500).json({ message: 'Could not load food item.' });
    }
});

// POST /api/foods - add a new food item (admin only)
router.post('/', verifyAdmin, upload.single('image'), async function(req, res) {
    try {
        var name = req.body.name;
        var description = req.body.description;
        var price = req.body.price;
        var category = req.body.category || 'Main Course';
        var imageUrl = req.body.image_url || '';

        if (!name || !price) {
            return res.status(400).json({ message: 'Food name and price are required.' });
        }

        // if an image file was uploaded, send it to S3
        if (req.file) {
            var fileName = Date.now() + '-' + req.file.originalname.replace(/\s/g, '-');
            await new Promise(function(resolve, reject) {
                uploadToS3(fileName, req.file.buffer, req.file.mimetype, function(err, url) {
                    if (err) reject(err);
                    else {
                        imageUrl = url;
                        resolve();
                    }
                });
            });
        }

        var [result] = await db.query(
            'INSERT INTO foods (name, description, price, image_url, category) VALUES (?, ?, ?, ?, ?)',
            [name, description, price, imageUrl, category]
        );

        console.log('New food added:', name);

        return res.status(201).json({
            message: 'Food item added successfully!',
            foodId: result.insertId
        });

    } catch (error) {
        console.log('Add food error:', error.message);
        return res.status(500).json({ message: 'Could not add food item.' });
    }
});

// PUT /api/foods/:id - update a food item (admin only)
router.put('/:id', verifyAdmin, upload.single('image'), async function(req, res) {
    try {
        var foodId = req.params.id;
        var name = req.body.name;
        var description = req.body.description;
        var price = req.body.price;
        var category = req.body.category;
        var imageUrl = req.body.image_url;

        // check if food exists first
        var [existing] = await db.query('SELECT * FROM foods WHERE id = ?', [foodId]);
        if (existing.length === 0) {
            return res.status(404).json({ message: 'Food item not found.' });
        }

        // upload new image to S3 if provided
        if (req.file) {
            var fileName = Date.now() + '-' + req.file.originalname.replace(/\s/g, '-');
            await new Promise(function(resolve, reject) {
                uploadToS3(fileName, req.file.buffer, req.file.mimetype, function(err, url) {
                    if (err) reject(err);
                    else {
                        imageUrl = url;
                        resolve();
                    }
                });
            });
        }

        // use existing values if not provided in request
        var updatedName = name || existing[0].name;
        var updatedDescription = description || existing[0].description;
        var updatedPrice = price || existing[0].price;
        var updatedCategory = category || existing[0].category;
        var updatedImage = imageUrl || existing[0].image_url;

        await db.query(
            'UPDATE foods SET name = ?, description = ?, price = ?, image_url = ?, category = ? WHERE id = ?',
            [updatedName, updatedDescription, updatedPrice, updatedImage, updatedCategory, foodId]
        );

        return res.status(200).json({ message: 'Food item updated successfully!' });

    } catch (error) {
        console.log('Update food error:', error.message);
        return res.status(500).json({ message: 'Could not update food item.' });
    }
});

// DELETE /api/foods/:id - delete a food item (admin only)
router.delete('/:id', verifyAdmin, async function(req, res) {
    try {
        var foodId = req.params.id;

        var [existing] = await db.query('SELECT * FROM foods WHERE id = ?', [foodId]);
        if (existing.length === 0) {
            return res.status(404).json({ message: 'Food item not found.' });
        }

        await db.query('DELETE FROM foods WHERE id = ?', [foodId]);

        console.log('Food deleted, id:', foodId);

        return res.status(200).json({ message: 'Food item deleted successfully!' });

    } catch (error) {
        console.log('Delete food error:', error.message);
        return res.status(500).json({ message: 'Could not delete food item.' });
    }
});

module.exports = router;
