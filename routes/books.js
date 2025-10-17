const express = require('express');
const router = express.Router();
const { connectToDB } = require('../utils/db');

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

    res.render('books', {
      title: 'Books',
      active: 'books',
      books,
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
