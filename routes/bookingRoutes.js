const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Booking = require('../models/Booking');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://ali:ali@cluster0.o8bu9nt.mongodb.net/spiritual-dealer?retryWrites=true&w=majority';

// Ensure MongoDB is connected (handles serverless cold start / delayed connect)
async function ensureConnection() {
  if (mongoose.connection.readyState === 1) return true;
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });
    return mongoose.connection.readyState === 1;
  } catch (err) {
    console.error('ensureConnection error:', err.message);
    return false;
  }
}

// POST /api/bookings - Create a new booking
router.post('/', async (req, res) => {
  try {
    const connected = await ensureConnection();
    if (!connected) {
      console.error('MongoDB not connected. readyState:', mongoose.connection.readyState);
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please try again later.'
      });
    }

    const { name, email, sessionType, preferredDate, preferredTime, message } = req.body;

    // Basic validation
    if (!name || !email || !sessionType || !preferredDate || !preferredTime) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please fill in all required fields' 
      });
    }

    // Create booking
    const booking = new Booking({
      name,
      email,
      sessionType,
      preferredDate,
      preferredTime,
      message: message || ''
    });

    await booking.save();

    res.status(201).json({
      success: true,
      message: 'Booking request received successfully. We will contact you soon.',
      booking: {
        id: booking._id,
        name: booking.name,
        email: booking.email
      }
    });
  } catch (error) {
    console.error('Booking error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name
    });
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing your booking. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// GET /api/bookings - Get all bookings (newest first)
router.get('/', async (req, res) => {
  try {
    const connected = await ensureConnection();
    if (!connected) {
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please try again later.',
      });
    }
    const bookings = await Booking.find().sort({ createdAt: -1 });
    res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    console.error('Fetch bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to load bookings right now.',
    });
  }
});

// DELETE /api/bookings/:id - Delete a booking by id
router.delete('/:id', async (req, res) => {
  try {
    const connected = await ensureConnection();
    if (!connected) {
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please try again later.',
      });
    }
    const { id } = req.params;
    const deleted = await Booking.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    res.json({
      success: true,
      message: 'Booking deleted successfully.',
      id,
    });
  } catch (error) {
    console.error('Delete booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to delete this booking right now.',
    });
  }
});

module.exports = router;

