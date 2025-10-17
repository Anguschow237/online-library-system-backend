const express = require('express');
const router = express.Router();
const { connectToDB, ObjectId } = require('../utils/db');

router.get('/', async function (req, res, next) {
  const db = await connectToDB();
  try {
    // Get ALL books from database
    let books = await db.collection("books").find().toArray();

    // Slice into categories (for demonstration, e.g. first 6 are "new")
    let newBooks = books.slice(0, 6);
    let trendingBooks = books.slice(6, 12);
    let hotBooks = books.slice(12, 18);

    // Carousel uses images from books
    let carouselImages = newBooks.map(book => book.coverimage);

    res.render('index', {
      title: 'Online Library',
      active: 'home',
      carouselImages,
      newBooks,
      trendingBooks,
      hotBooks
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  } finally {
    await db.client.close();
  }
});

module.exports = router;