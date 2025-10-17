// routes/book-add.js
const express = require('express');
const router = express.Router();
const { connectToDB } = require('../utils/db');

// Allowed lists (also used for validation and passed to the view)
const ALLOWED_CATEGORIES = [
  'Science','Technology','Engineering','Mathematics','Arts','Literature','History','Geography',
  'Philosophy','Psychology','Sociology','Economics','Business','Law','Medicine','Health',
  'Education','Politics','Religion','Environment'
];

const ALLOWED_LOCATIONS = [
  'Shelf A1','Shelf A2','Shelf A3',
  'Shelf B1','Shelf B2','Shelf B3',
  'Shelf C1','Shelf C2','Shelf C3'
];

// GET /book/add — render the add form
router.get('/add', async (req, res, next) => {
  try {
    res.render('book-add', {
      title: 'Add Book',
      active: 'books',
      form: {
        title: '',
        description: '',
        coverImage: '',
        author: '',
        isbn: '',
        publisher: '',
        year: '',
        category: '',
        location: '',
        isHighlighted: false
      },
      categories: ALLOWED_CATEGORIES,
      locations: ALLOWED_LOCATIONS,
      errors: []
    });
  } catch (err) {
    next(err);
  }
});

// POST /book/add — handle submission
router.post('/add', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const form = {
      title: (req.body.title || '').trim(),
      description: (req.body.description || '').trim(),
      coverImage: (req.body.coverImage || '').trim(),
      author: (req.body.author || '').trim(),
      isbn: (req.body.isbn || '').trim(),
      publisher: (req.body.publisher || '').trim(),
      year: (req.body.year || '').trim(),
      category: (req.body.category || '').trim(),
      location: (req.body.location || '').trim(),
      isHighlighted: req.body.isHighlighted === 'on' || req.body.isHighlighted === 'true'
    };

    const errors = [];
    if (!form.title) errors.push('Title is required.');

    if (form.year) {
      const y = Number(form.year);
      if (!Number.isInteger(y) || String(y).length !== 4 || y < 1000 || y > 2100) {
        errors.push('Year must be a 4-digit number between 1000 and 2100.');
      }
    }

    if (form.category && !ALLOWED_CATEGORIES.includes(form.category)) {
      errors.push('Invalid category.');
    }
    if (form.location && !ALLOWED_LOCATIONS.includes(form.location)) {
      errors.push('Invalid location.');
    }

    if (errors.length) {
      return res.status(400).render('book-add', {
        title: 'Add Book',
        active: 'books',
        form,
        categories: ALLOWED_CATEGORIES,
        locations: ALLOWED_LOCATIONS,
        errors
      });
    }

    const now = new Date();

    const doc = {
      title: form.title,
      description: form.description || null,
      coverImage: form.coverImage || null,
      author: form.author || null,
      isbn: form.isbn || null,
      publisher: form.publisher || null,
      year: form.year ? parseInt(form.year, 10) : null,
      category: form.category || null,
      location: form.location || null,
      isHighlighted: !!form.isHighlighted,
      createdAt: now,
      updatedAt: now
    };

    const result = await db.collection('books').insertOne(doc);
    return res.redirect(`/book/detail/${result.insertedId}`);
  } catch (err) {
    next(err);
  } finally {
    // If your DB helper uses a pool, do not close here.
    if (db && db.client && typeof db.client.close === 'function') {
      // await db.client.close(); // leave commented if using pooled connections
    }
  }
});

module.exports = router;