// migrate-images-to-s3.js
// run this once after deploying to AWS to move all food images into S3
// usage: node scripts/migrate-images-to-s3.js

require('dotenv').config();
var https = require('https');
var http = require('http');
var path = require('path');
var AWS = require('aws-sdk');
var mysql = require('mysql2/promise');

var s3 = new AWS.S3({
    region: process.env.AWS_REGION || 'us-east-1'
});

var BUCKET = process.env.S3_BUCKET_NAME;
var REGION = process.env.AWS_REGION || 'us-east-1';

if (!BUCKET) {
    console.log('ERROR: S3_BUCKET_NAME not set in .env');
    process.exit(1);
}

// download a URL and return a Buffer
function downloadImage(url) {
    return new Promise(function(resolve, reject) {
        var client = url.startsWith('https') ? https : http;
        client.get(url, function(res) {
            // follow redirects
            if (res.statusCode === 301 || res.statusCode === 302) {
                return downloadImage(res.headers.location).then(resolve).catch(reject);
            }
            if (res.statusCode !== 200) {
                return reject(new Error('HTTP ' + res.statusCode + ' for ' + url));
            }
            var chunks = [];
            res.on('data', function(chunk) { chunks.push(chunk); });
            res.on('end', function() { resolve(Buffer.concat(chunks)); });
            res.on('error', reject);
        }).on('error', reject);
    });
}

// upload a buffer to S3 and return the public URL
async function uploadToS3(buffer, filename, contentType) {
    var key = 'foods/' + filename;
    await s3.putObject({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: contentType || 'image/jpeg'
    }).promise();

    return 'https://' + BUCKET + '.s3.' + REGION + '.amazonaws.com/' + key;
}

// guess content type from URL
function getContentType(url) {
    if (url.includes('.png')) return 'image/png';
    if (url.includes('.gif')) return 'image/gif';
    if (url.includes('.webp')) return 'image/webp';
    return 'image/jpeg';
}

async function main() {
    console.log('Connecting to database...');
    var db = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        port: process.env.DB_PORT || 3306,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
    });

    console.log('Fetching food items...');
    var [foods] = await db.query('SELECT id, name, image_url FROM foods');

    console.log('Found ' + foods.length + ' food items\n');

    var success = 0;
    var skipped = 0;
    var failed = 0;

    for (var i = 0; i < foods.length; i++) {
        var food = foods[i];

        // skip if already an S3 URL
        if (food.image_url && food.image_url.includes('.amazonaws.com')) {
            console.log('[SKIP] ' + food.name + ' - already on S3');
            skipped++;
            continue;
        }

        // skip if no image
        if (!food.image_url) {
            console.log('[SKIP] ' + food.name + ' - no image URL');
            skipped++;
            continue;
        }

        try {
            console.log('[' + (i + 1) + '/' + foods.length + '] Downloading: ' + food.name);
            var buffer = await downloadImage(food.image_url);

            // build a clean filename from food id and name
            var safeName = food.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
            var filename = 'food-' + food.id + '-' + safeName + '.jpg';
            var contentType = getContentType(food.image_url);

            console.log('       Uploading to S3...');
            var s3Url = await uploadToS3(buffer, filename, contentType);

            await db.query('UPDATE foods SET image_url = ? WHERE id = ?', [s3Url, food.id]);
            console.log('       Done: ' + s3Url);
            success++;

        } catch (err) {
            console.log('       FAILED: ' + err.message);
            failed++;
        }
    }

    await db.end();

    console.log('\n--- Migration complete ---');
    console.log('Success: ' + success);
    console.log('Skipped: ' + skipped);
    console.log('Failed:  ' + failed);
}

main().catch(function(err) {
    console.log('Fatal error:', err.message);
    process.exit(1);
});
