const mysql = require('mysql2');

const pool = mysql.createPool({
    host: 'localhost',
    user: 'Ye',
    password: '12345',
    database: 'vinyl_shop_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool.promise();