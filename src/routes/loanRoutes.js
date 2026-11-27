const router = require("express").Router();
const Book = require("../models/Book");
const Loan = require("../models/Loan");
const { protect, authorize } = require("../middleware/authMiddleware");

router.post("/borrow/:bookId", protect, authorize("student"), async (req, res, next) => {
  try {
    const alreadyBorrowed = await Loan.exists({ user: req.user._id, book: req.params.bookId, status: "borrowed" });
    if (alreadyBorrowed) return res.status(409).json({ message: "You already have this book issued." });
    const book = await Book.findOneAndUpdate({ _id: req.params.bookId, availableCopies: { $gt: 0 } }, { $inc: { availableCopies: -1 } }, { new: true });
    if (!book) return res.status(404).json({ message: "Book not found or currently unavailable." });
    try {
      const loan = await Loan.create({ user: req.user._id, book: book._id, dueAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) });
      await loan.populate("book", "title author");
      res.status(201).json({ loan });
    } catch (error) {
      await Book.updateOne({ _id: book._id }, { $inc: { availableCopies: 1 } });
      throw error;
    }
  } catch (error) { next(error); }
});

router.patch("/:loanId/return", protect, async (req, res, next) => {
  try {
    const filter = { _id: req.params.loanId, status: "borrowed" };
    if (req.user.role !== "admin") filter.user = req.user._id;
    const loan = await Loan.findOne(filter);
    if (!loan) return res.status(404).json({ message: "Active loan not found or not permitted." });
    loan.status = "returned";
    loan.returnedAt = new Date();
    await loan.save();
    await Book.updateOne({ _id: loan.book, $expr: { $lt: ["$availableCopies", "$totalCopies"] } }, { $inc: { availableCopies: 1 } });
    res.json({ message: "Book returned successfully.", loan });
  } catch (error) { next(error); }
});

router.get("/my", protect, async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" && req.query.all === "true" ? {} : { user: req.user._id };
    const loans = await Loan.find(filter).populate("user", "name email").populate("book", "title author").sort({ createdAt: -1 });
    res.json({ loans });
  } catch (error) { next(error); }
});

router.get("/stats", protect, authorize("admin"), async (_req, res, next) => {
  try {
    const [books, users, activeLoans, overdueLoans] = await Promise.all([
      Book.countDocuments(), require("../models/User").countDocuments({ role: "student" }),
      Loan.countDocuments({ status: "borrowed" }), Loan.countDocuments({ status: "borrowed", dueAt: { $lt: new Date() } })
    ]);
    res.json({ stats: { books, students: users, activeLoans, overdueLoans } });
  } catch (error) { next(error); }
});
module.exports = router;
