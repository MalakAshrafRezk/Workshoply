const mongoose = require('mongoose');

const CATEGORIES = ['Technology', 'Design', 'Business', 'Creative'];
const LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'All levels'];

const workshopSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'title is required'], trim: true, minlength: [3, 'title must be at least 3 characters'], maxlength: [120, 'title is too long (max 120)'] },
    category: { type: String, required: [true, 'category is required'], enum: { values: CATEGORIES, message: 'category must be one of: ' + CATEGORIES.join(', ') } },
    instructor: { type: String, required: [true, 'instructor is required'], trim: true, minlength: [2, 'instructor name is too short'], maxlength: 80 },
    date: { type: Date, required: [true, 'date is required'] },
    time: { type: String, trim: true, default: '10:00 AM', match: [/^(1[0-2]|0?[1-9]):[0-5][0-9]\s?(AM|PM)$/i, 'time must look like 10:00 AM'] },
    price: { type: Number, required: [true, 'price is required'], min: [0, 'price cannot be negative'], max: [100000, 'price is too high'] },
    seats: { type: Number, required: [true, 'seats is required'], min: [1, 'seats must be at least 1'], max: [1000, 'seats is too high'], validate: { validator: Number.isInteger, message: 'seats must be a whole number' } }, // capacity
    booked: { type: Number, default: 0, min: 0 },                                                          // seats already reserved
    level: { type: String, enum: { values: LEVELS, message: 'level must be one of: ' + LEVELS.join(', ') }, default: 'All levels' },
    image: { type: String, trim: true, default: 'assets/gallery/tech.png', match: [/^(https?:\/\/\S+|assets\/\S+)$/, 'image must be an http(s) URL or an assets/ path'] },
    description: { type: String, required: [true, 'description is required'], trim: true, minlength: [10, 'description must be at least 10 characters'], maxlength: [2000, 'description is too long (max 2000)'] },
    learn: { type: [{ type: String, trim: true, maxlength: 120 }], default: [], validate: { validator: (a) => a.length <= 10, message: 'learn can have at most 10 items' } }
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

workshopSchema.virtual('seatsLeft').get(function () { return Math.max(0, this.seats - this.booked); });

module.exports = mongoose.model('Workshop', workshopSchema);
module.exports.CATEGORIES = CATEGORIES;
