const router = require("express").Router();
const Book = require("../models/Book");
const Loan = require("../models/Loan");
const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/", protect, async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const filter = {};
    if (req.query.q) filter.$or = ["title", "author", "category", "isbn"].map(k => ({ [k]: { $regex: String(req.query.q).trim(), $options: "i" } }));
    if (req.query.category) filter.category = req.query.category;
    const [books, total] = await Promise.all([
      Book.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Book.countDocuments(filter)
    ]);
    res.json({ books, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
});

router.get("/:id", protect, async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found." });
    res.json({ book });
  } catch (error) { next(error); }
});

router.post("/", protect, authorize("admin"), async (req, res, next) => {
  try {
    const { title, author, isbn, category, description, totalCopies } = req.body;
    if (!title || !author) return res.status(400).json({ message: "Title and author are required." });
    const copies = Number(totalCopies ?? 1);
    if (!Number.isInteger(copies) || copies < 1) return res.status(400).json({ message: "Total copies must be a positive integer." });
    const book = await Book.create({ title, author, isbn, category, description, totalCopies: copies, availableCopies: copies });
    res.status(201).json({ book });
  } catch (error) { next(error); }
});

router.put("/:id", protect, authorize("admin"), async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found." });
    const { title, author, isbn, category, description, totalCopies } = req.body;
    if (title !== undefined) book.title = title;
    if (author !== undefined) book.author = author;
    if (isbn !== undefined) book.isbn = isbn;
    if (category !== undefined) book.category = category;
    if (description !== undefined) book.description = description;
    if (totalCopies !== undefined) {
      const copies = Number(totalCopies);
      const currentlyIssued = book.totalCopies - book.availableCopies;
      if (!Number.isInteger(copies) || copies < currentlyIssued || copies < 1) return res.status(400).json({ message: "Total copies cannot be less than currently issued copies." });
      book.totalCopies = copies;
      book.availableCopies = copies - currentlyIssued;
    }
    await book.save();
    res.json({ book });
  } catch (error) { next(error); }
});

router.delete("/:id", protect, authorize("admin"), async (req, res, next) => {
  try {
    const activeLoan = await Loan.exists({ book: req.params.id, status: "borrowed" });
    if (activeLoan) return res.status(409).json({ message: "This book has active loans and cannot be deleted." });
    const book = await Book.findByIdAndDelete(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found." });
    res.json({ message: "Book deleted successfully." });
  } catch (error) { next(error); }
});
module.exports = router;
