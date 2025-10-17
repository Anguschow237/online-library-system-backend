const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');
const { connectToDB } = require('../utils/db');

// Accept only Picsum URLs of the form:
// https://picsum.photos/seed/<seed>/<width>/<height>
function getPicsumCover(raw) {
  if (typeof raw !== 'string') return null;
  const v = raw.trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== 'https:') return null;
    if (u.hostname !== 'picsum.photos') return null;
    // Must match /seed/<seed>/<width>/<height>
    const ok = /^\/seed\/[^/]+\/\d+\/\d+$/i.test(u.pathname);
    return ok ? u.toString() : null;
  } catch {
    return null;
  }
}

// GET /book/detail/:id — show a single book
router.get('/detail/:id', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const id = req.params.id;
    if (!ObjectId.isValid(id)) {
      return res.status(404).render('error', { message: 'Invalid book id', error: {} });
    }

    const book = await db.collection('books').findOne({ _id: new ObjectId(id) });
    if (!book) {
      return res.status(404).render('error', { message: 'Book not found', error: {} });
    }

    // Only allow valid Picsum URL; otherwise, show fallback in the view
    const coverSrc = getPicsumCover(book.coverImage);

    res.render('book-detail', {
      title: book.title || 'Book Detail',
      active: 'books',
      book,
      coverSrc
    });
  } catch (err) {
    next(err);
  } finally {
    if (db && db.client && typeof db.client.close === 'function') {
      // await db.client.close(); // keep pooled connections open
    }
  }
});

module.exports = router;