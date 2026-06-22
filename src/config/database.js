// database.js - connects to MySQL using environment variables
var mysql = require('mysql2');
require('dotenv').config();

// create a connection pool so we can handle multiple requests at the same time
var pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// promisify the pool so we can use async/await
var promisePool = pool.promise();

// test the connection when the server starts
pool.getConnection(function(err, connection) {
    if (err) {
        console.log('Database connection failed:', err.message);
        return;
    }
    console.log('Connected to MySQL database successfully');
    connection.release();
});

module.exports = promisePool;
