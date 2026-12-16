const mongoose = require('mongoose');

const registrationSchema = new mongoose.Schema(
  {
    workshop: { type: mongoose.Schema.Types.ObjectId, ref: 'Workshop', required: [true, 'workshop is required'] },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, 'user is required'] },
    name: { type: String, required: [true, 'name is required'], trim: true, minlength: [3, 'name must be at least 3 characters'], maxlength: 80 },
    email: { type: String, required: [true, 'email is required'], trim: true, lowercase: true, match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'email is not valid'] },
    phone: { type: String, trim: true, match: [/^[0-9+\-\s]{7,15}$/, 'phone is not valid'] },
    seats: { type: Number, required: [true, 'seats is required'], min: [1, 'seats must be between 1 and 5'], max: [5, 'seats must be between 1 and 5'] },
    totalPrice: { type: Number, required: true, min: 0 }
  },
  { timestamps: true }
);

// A user can book the same workshop only once (the database enforces it, even under race conditions).
registrationSchema.index({ workshop: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Registration', registrationSchema);
