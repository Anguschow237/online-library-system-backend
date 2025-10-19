const express = require('express');
const router = express.Router();
const { ObjectId } = require('mongodb');
const { connectToDB } = require('../utils/db');

function buildIdQuery(id) {
  if (ObjectId.isValid(id)) return { _id: new ObjectId(id) };
  return { id: /^\d+$/.test(id) ? Number(id) : id };
}

// GET /book/edit/:id
router.get('/edit/:id', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const book = await db.collection('books').findOne(buildIdQuery(req.params.id));
    if (!book) return res.status(404).send('Book not found');

    const categories = await db.collection('books').distinct('category');
    const locations = await db.collection('books').distinct('location');

    res.render('book-edit', {
      title: 'Edit Book',
      active: 'books',
      idParam: req.params.id,
      categories: categories.filter(Boolean).sort(),
      locations: locations.filter(Boolean).sort(),
      errors: [],
      form: {
        title: book.title || '',
        description: book.description || '',
        isbn: book.isbn || '',
        author: book.author || '',
        year: book.year ?? '',
        coverImage: book.coverimage || book.coverImage || '',
        publisher: book.publisher || '',
        category: book.category || '',
        location: book.location || '',
        isHighlighted: !!book.isHighlighted
      }
    });
  } catch (e) { next(e); } finally { await db.client.close(); }
});

// POST /book/edit/:id
router.post('/edit/:id', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const { title, description, isbn, author, year, coverImage, publisher, category, location, isHighlighted } = req.body;
    const errors = [];
    if (!title || !title.trim()) errors.push('Title is required.');
    if (year && isNaN(Number(year))) errors.push('Year must be a number.');

    const categories = await db.collection('books').distinct('category');
    const locations = await db.collection('books').distinct('location');

    if (errors.length) {
      return res.render('book-edit', {
        title: 'Edit Book',
        active: 'books',
        idParam: req.params.id,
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

    const update = {
      title: (title || '').trim(),
      description: (description || '').trim(),
      coverimage: (coverImage || '').trim(),
      author: (author || '').trim(),
      isbn: (isbn || '').trim(),
      publisher: (publisher || '').trim(),
      year: year !== '' ? Number(year) : null,
      category: (category || '').trim(),
      location: (location || '').trim(),
      isHighlighted: !!isHighlighted,
      updatedAt: new Date()
    };

    await db.collection('books').updateOne(buildIdQuery(req.params.id), { $set: update });
    res.redirect(`/book/detail/${req.params.id}`);
  } catch (e) { next(e); } finally { await db.client.close(); }
});

// POST /book/delete/:id
router.post('/delete/:id', async (req, res, next) => {
  const db = await connectToDB();
  try {
    await db.collection('books').deleteOne(buildIdQuery(req.params.id));
    res.redirect('/books');
  } catch (e) { next(e); } finally { await db.client.close(); }
});

module.exports = router;