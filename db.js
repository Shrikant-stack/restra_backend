const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "1234",
  database: "rtbs_db",
});

db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err.message);
  } else {
    console.log("MySQL Connected...");
  }
});

module.exports = db;


// CREATE DATABASE IF NOT EXISTS rtbs_db;
// USE rtbs_db;

// CREATE TABLE IF NOT EXISTS table_booking (
//     booking_id INT PRIMARY KEY AUTO_INCREMENT,
//     customer_name VARCHAR(255) NOT NULL,
//     contact_number VARCHAR(20) NOT NULL,
//     email VARCHAR(255),
//     table_number INT NOT NULL,
//     number_of_guests INT NOT NULL,
//     booking_date DATE NOT NULL,
//     booking_time TIME NOT NULL,
//     special_request VARCHAR(500),
//     status ENUM('Booked', 'Seated', 'Completed', 'Cancelled') DEFAULT 'Booked',
//     advance_payment DECIMAL(10,2) DEFAULT 0,
//     created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
//     updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
//     CHECK (table_number > 0),
//     CHECK (number_of_guests > 0),
//     CHECK (advance_payment >= 0)
// );