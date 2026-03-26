const db = require("../db");

// ---------------- VALIDATION FUNCTION ----------------
const validateBooking = (data, isUpdate = false) => {
  const {
    customer_name,
    contact_number,
    email,
    table_number,
    number_of_guests,
    booking_date,
    booking_time,
    advance_payment,
    status
  } = data;

  if (!isUpdate || customer_name !== undefined) {
    if (!customer_name || customer_name.trim() === "") {
      return "Customer name is required";
    }
  }

  if (!isUpdate || contact_number !== undefined) {
    const phoneRegex = /^[0-9]{10,15}$/;
    if (!contact_number || !phoneRegex.test(contact_number)) {
      return "Valid contact number is required";
    }
  }

  if (email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return "Invalid email format";
    }
  }

  if (!isUpdate || table_number !== undefined) {
    if (!table_number || table_number <= 0) {
      return "Table number must be greater than 0";
    }
  }

  if (!isUpdate || number_of_guests !== undefined) {
    if (!number_of_guests || number_of_guests <= 0) {
      return "Number of guests must be greater than 0";
    }
  }

  if (!isUpdate || booking_date !== undefined) {
    if (!booking_date) {
      return "Booking date is required";
    }

    const today = new Date().toISOString().split("T")[0];
    if (booking_date < today) {
      return "Booking date cannot be in the past";
    }
  }

  if (!isUpdate || booking_time !== undefined) {
    if (!booking_time) {
      return "Booking time is required";
    }
  }

  if (!isUpdate || advance_payment !== undefined) {
    if (advance_payment < 0) {
      return "Advance payment cannot be negative";
    }
  }

  const allowedStatuses = ["Booked", "Seated", "Completed", "Cancelled"];
  if (status && !allowedStatuses.includes(status)) {
    return "Invalid status value";
  }

  return null;
};

// ---------------- CREATE BOOKING ----------------
exports.createBooking = (req, res) => {
  const validationError = validateBooking(req.body);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const {
    customer_name,
    contact_number,
    email,
    table_number,
    number_of_guests,
    booking_date,
    booking_time,
    special_request,
    status,
    advance_payment
  } = req.body;

  const checkQuery = `
    SELECT * FROM table_booking 
    WHERE table_number = ? 
    AND booking_date = ? 
    AND booking_time = ?
    AND status != 'Cancelled'
  `;

  db.query(checkQuery, [table_number, booking_date, booking_time], (err, existing) => {
    if (err) {
      return res.status(500).json({ message: "Database error", error: err.message });
    }

    if (existing.length > 0) {
      return res.status(400).json({ message: "Table already booked for this date and time" });
    }

    const insertQuery = `
      INSERT INTO table_booking 
      (customer_name, contact_number, email, table_number, number_of_guests, booking_date, booking_time, special_request, status, advance_payment)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
      insertQuery,
      [
        customer_name,
        contact_number,
        email || null,
        table_number,
        number_of_guests,
        booking_date,
        booking_time,
        special_request || null,
        status || "Booked",
        advance_payment || 0
      ],
      (err, result) => {
        if (err) {
          return res.status(500).json({ message: "Failed to create booking", error: err.message });
        }

        res.status(201).json({
          message: "Booking created successfully",
          booking_id: result.insertId
        });
      }
    );
  });
};

// ---------------- GET ALL BOOKINGS ----------------
exports.getAllBookings = (req, res) => {
  const query = `SELECT * FROM table_booking ORDER BY booking_date ASC, booking_time ASC`;

  db.query(query, (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Failed to fetch bookings", error: err.message });
    }

    res.status(200).json(results);
  });
};

// ---------------- GET SINGLE BOOKING ----------------
exports.getBookingById = (req, res) => {
  const { id } = req.params;

  const query = `SELECT * FROM table_booking WHERE booking_id = ?`;

  db.query(query, [id], (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Failed to fetch booking", error: err.message });
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.status(200).json(results[0]);
  });
};

// ---------------- SEARCH BOOKINGS ----------------
exports.searchBookings = (req, res) => {
  const { customer_name, table_number, booking_date, status } = req.query;

  let query = `SELECT * FROM table_booking WHERE 1=1`;
  let values = [];

  if (customer_name) {
    query += ` AND customer_name LIKE ?`;
    values.push(`%${customer_name}%`);
  }

  if (table_number) {
    query += ` AND table_number = ?`;
    values.push(table_number);
  }

  if (booking_date) {
    query += ` AND booking_date = ?`;
    values.push(booking_date);
  }

  if (status) {
    query += ` AND status = ?`;
    values.push(status);
  }

  query += ` ORDER BY booking_date ASC, booking_time ASC`;

  db.query(query, values, (err, results) => {
    if (err) {
      return res.status(500).json({ message: "Search failed", error: err.message });
    }

    res.status(200).json(results);
  });
};

// ---------------- UPDATE BOOKING ----------------
exports.updateBooking = (req, res) => {
  const { id } = req.params;

  const validationError = validateBooking(req.body, true);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const {
    customer_name,
    contact_number,
    email,
    table_number,
    number_of_guests,
    booking_date,
    booking_time,
    special_request,
    status,
    advance_payment
  } = req.body;

  const checkBookingQuery = `SELECT * FROM table_booking WHERE booking_id = ?`;

  db.query(checkBookingQuery, [id], (err, existingBooking) => {
    if (err) {
      return res.status(500).json({ message: "Database error", error: err.message });
    }

    if (existingBooking.length === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const current = existingBooking[0];

    const finalTableNumber = table_number ?? current.table_number;
    const finalBookingDate = booking_date ?? current.booking_date;
    const finalBookingTime = booking_time ?? current.booking_time;

    const conflictQuery = `
      SELECT * FROM table_booking 
      WHERE table_number = ? 
      AND booking_date = ? 
      AND booking_time = ?
      AND booking_id != ?
      AND status != 'Cancelled'
    `;

    db.query(
      conflictQuery,
      [finalTableNumber, finalBookingDate, finalBookingTime, id],
      (err, conflicts) => {
        if (err) {
          return res.status(500).json({ message: "Database error", error: err.message });
        }

        if (conflicts.length > 0) {
          return res.status(400).json({
            message: "Another booking already exists for this table, date, and time"
          });
        }

        const updateQuery = `
          UPDATE table_booking SET
            customer_name = ?,
            contact_number = ?,
            email = ?,
            table_number = ?,
            number_of_guests = ?,
            booking_date = ?,
            booking_time = ?,
            special_request = ?,
            status = ?,
            advance_payment = ?
          WHERE booking_id = ?
        `;

        db.query(
          updateQuery,
          [
            customer_name ?? current.customer_name,
            contact_number ?? current.contact_number,
            email ?? current.email,
            finalTableNumber,
            number_of_guests ?? current.number_of_guests,
            finalBookingDate,
            finalBookingTime,
            special_request ?? current.special_request,
            status ?? current.status,
            advance_payment ?? current.advance_payment,
            id
          ],
          (err) => {
            if (err) {
              return res.status(500).json({ message: "Failed to update booking", error: err.message });
            }

            res.status(200).json({ message: "Booking updated successfully" });
          }
        );
      }
    );
  });
};

// ---------------- DELETE BOOKING ----------------
exports.deleteBooking = (req, res) => {
  const { id } = req.params;

  const query = `DELETE FROM table_booking WHERE booking_id = ?`;

  db.query(query, [id], (err, result) => {
    if (err) {
      return res.status(500).json({ message: "Failed to delete booking", error: err.message });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.status(200).json({ message: "Booking deleted successfully" });
  });
};