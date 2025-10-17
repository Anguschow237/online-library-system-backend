const express = require('express');
const router = express.Router();
const { connectToDB } = require('../utils/db');

// Accept only Picsum URLs like: https://picsum.photos/seed/<seed>/<width>/<height>
function getPicsumCover(raw) {
  if (typeof raw !== 'string') return null;
  const v = raw.trim();
  if (!v) return null;
  try {
    const u = new URL(v);
    if (u.protocol !== 'https:') return null;
    if (u.hostname !== 'picsum.photos') return null;
    return /^\/seed\/[^/]+\/\d+\/\d+$/i.test(u.pathname) ? u.toString() : null;
  } catch {
    return null;
  }
}

router.get('/', async function (req, res, next) {
  const db = await connectToDB();
  try {
    const perPage = 6;
    const rawPage = parseInt(req.query.page || '1', 10);
    const page = Number.isNaN(rawPage) ? 1 : Math.max(1, rawPage);

    const total = await db.collection('books').countDocuments();
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const currentPage = Math.min(page, totalPages);
    const skip = (currentPage - 1) * perPage;

    const books = await db.collection('books')
      .find()
      .skip(skip)
      .limit(perPage)
      .toArray();

    // Normalize image source for both old and new records
    const items = books.map(b => {
      const raw =
        (b.coverImage ?? b.coverimage ?? b.image ?? b.cover ?? '');
      const coverSrc = getPicsumCover(raw);
      return { ...b, coverSrc };
    });

    res.render('books', {
      title: 'Books',
      active: 'books',
      books: items,
      pagination: {
        total,
        perPage,
        totalPages,
        currentPage
      }
    });
  } catch (err) {
    next(err);
  } finally {
    await db.client.close();
  }
});

module.exports = router;