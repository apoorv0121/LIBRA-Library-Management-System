const mongoose = require("mongoose");
const bookSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  author: { type: String, required: true, trim: true, maxlength: 100 },
  isbn: { type: String, trim: true, unique: true, sparse: true },
  category: { type: String, default: "General", trim: true },
  description: { type: String, default: "", maxlength: 1000 },
  totalCopies: { type: Number, required: true, min: 1, default: 1 },
  availableCopies: { type: Number, required: true, min: 0, default: 1 }
}, { timestamps: true });
bookSchema.index({ title: "text", author: "text", category: "text" });
module.exports = mongoose.model("Book", bookSchema);
