const express = require('express');
const router = express.Router();
const { connectToDB } = require('../utils/db');

// GET Add Book page
router.get('/add', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const categories = await db.collection('books').distinct('category');
    const locations = await db.collection('books').distinct('location');

    res.render('book-add', {
      title: 'Add Book',
      active: 'books',
      categories: categories.filter(Boolean).sort(),
      locations: locations.filter(Boolean).sort(),
      errors: [],
      form: {
        title: '',
        description: '',
        isbn: '',
        author: '',
        year: '',
        coverImage: '', 
        publisher: '',
        category: '',
        location: '',
        isHighlighted: false
      }
    });
  } catch (err) {
    next(err);
  } finally {
    await db.client.close();
  }
});

// POST Create Book
router.post('/add', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const {
      title,
      description,
      isbn,
      author,
      year,
      coverImage, 
      publisher,
      category,
      location,
      isHighlighted
    } = req.body;

    const errors = [];
    if (!title || !title.trim()) errors.push('Title is required.');
    if (year && isNaN(Number(year))) errors.push('Year must be a number.');

    if (errors.length) {
      // Re-render form with errors and previous input
      const categories = await db.collection('books').distinct('category');
      const locations = await db.collection('books').distinct('location');
      return res.render('book-add', {
        title: 'Add Book',
        active: 'books',
        categories: categories.filter(Boolean).sort(),
        locations: locations.filter(Boolean).sort(),
        errors,
        form: {
          title: title || '',
          description: description || '',
          isbn: isbn || '',
          author: author || '',
          year: year || '',
          coverImage: coverImage || '', 
          publisher: publisher || '',
          category: category || '',
          location: location || '',
          isHighlighted: !!isHighlighted
        }
      });
    }

    const now = new Date();
    const doc = {
      title: (title || '').trim(),
      description: (description || '').trim(),
      coverimage: (coverImage || '').trim(),
      author: (author || '').trim(),
      isbn: (isbn || '').trim(),
      publisher: (publisher || '').trim(),
      year: year !== undefined && year !== null && year !== '' ? Number(year) : null,
      category: (category || '').trim(),
      location: (location || '').trim(),
      isHighlighted: !!isHighlighted,
      createdAt: now,
      updatedAt: now
    };

    await db.collection('books').insertOne(doc);
    res.redirect('/books');
  } catch (err) {
    next(err);
  } finally {
    await db.client.close();
  }
});

module.exports = router;