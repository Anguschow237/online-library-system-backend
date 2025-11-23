const mongoose = require('mongoose');

const borrowSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bookId: { type: mongoose.Schema.Types.ObjectId, ref: 'Book', required: true },
  borrowDate: { type: Date, default: Date.now },
  returnDate: { type: Date },
  dueDate: { type: Date },
  comments: { type: String },
  status: { type: String, enum: ['active', 'returned'], default: 'active' },
}, { timestamps: true });

module.exports = mongoose.model('Borrow', borrowSchema);