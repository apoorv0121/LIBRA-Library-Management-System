const mongoose = require("mongoose");
const loanSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  book: { type: mongoose.Schema.Types.ObjectId, ref: "Book", required: true },
  issuedAt: { type: Date, default: Date.now },
  dueAt: { type: Date, required: true },
  returnedAt: { type: Date, default: null },
  status: { type: String, enum: ["borrowed", "returned"], default: "borrowed" }
}, { timestamps: true });
loanSchema.index({ user: 1, status: 1 });
loanSchema.index({ user: 1, book: 1 }, {
  unique: true,
  partialFilterExpression: { status: "borrowed" }
});
module.exports = mongoose.model("Loan", loanSchema);
