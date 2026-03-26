const express = require("express");
const router = express.Router();
const bookingController = require("./bookingController");

// Create booking
router.post("/", bookingController.createBooking);

// Get all bookings
router.get("/", bookingController.getAllBookings);

// Search bookings
router.get("/search", bookingController.searchBookings);

// Get single booking
router.get("/:id", bookingController.getBookingById);

// Update booking
router.put("/:id", bookingController.updateBooking);

// Delete booking
router.delete("/:id", bookingController.deleteBooking);

module.exports = router;