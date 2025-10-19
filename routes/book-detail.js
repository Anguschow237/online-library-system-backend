const express = require('express');
const router = express.Router();
const { connectToDB } = require('../utils/db');
const { ObjectId } = require('mongodb');

router.get('/detail/:id', async (req, res, next) => {
  const id = req.params.id;
  if (!ObjectId.isValid(id)) return res.status(404).send('Invalid book id');

  const db = await connectToDB();
  try {
    const _id = new ObjectId(id);

    // Get the book
    const book = await db.collection('books').findOne({ _id });
    if (!book) return res.status(404).send('Book not found');

    const currentBorrow = await db.collection('borrows')
      .findOne({ bookId: _id, returnedAt: { $exists: false } });

    res.render('book-detail', {
      title: book.title || 'Book Detail',
      active: 'books',
      book,
      currentBorrow 
    });
  } catch (err) {
    next(err);
  } finally {
    await db.client?.close();
  }
});

module.exports = router;
