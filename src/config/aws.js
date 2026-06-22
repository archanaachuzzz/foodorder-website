// aws.js - sets up the S3 connection for storing food images
var AWS = require('aws-sdk');
require('dotenv').config();

// configure AWS with credentials from environment
AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-east-1'
});

var s3 = new AWS.S3();

var BUCKET_NAME = process.env.S3_BUCKET_NAME;

// function to upload a file buffer to S3
function uploadToS3(fileName, fileBuffer, mimeType, callback) {
    var params = {
        Bucket: BUCKET_NAME,
        Key: 'food-images/' + fileName,
        Body: fileBuffer,
        ContentType: mimeType
    };

    s3.upload(params, function(err, data) {
        if (err) {
            console.log('S3 upload error:', err);
            callback(err, null);
        } else {
            console.log('File uploaded to S3:', data.Location);
            callback(null, data.Location);
        }
    });
}

// function to delete a file from S3
function deleteFromS3(fileKey, callback) {
    var params = {
        Bucket: BUCKET_NAME,
        Key: fileKey
    };

    s3.deleteObject(params, function(err, data) {
        if (err) {
            console.log('S3 delete error:', err);
            callback(err);
        } else {
            callback(null);
        }
    });
}

module.exports = { s3, uploadToS3, deleteFromS3, BUCKET_NAME };
