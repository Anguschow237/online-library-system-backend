const express = require('express');
const router = express.Router();
const { connectToDB } = require('../utils/db');
const { ObjectId } = require('mongodb');

// method copied and modified from index.js
// GET /api/home - homepage data
router.get('/home', async (req, res, next) => {
  const db = await connectToDB();
  try {
    let books = await db.collection("books").find().toArray();

    let newBooks = books.slice(0, 6);
    let trendingBooks = books.slice(6, 12);
    let hotBooks = books.slice(12, 18);

    let carouselImages = newBooks.map(book => book.coverimage);

    res.json({
      title: 'Online Library',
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

// GET /api/books - paginated list
router.get('/', async (req, res, next) => {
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

    res.json({
      books,
      pagination: { total, perPage, totalPages, currentPage }
    });
  } catch (err) {
    next(err);
  } finally {
    await db.client.close();
  }
});

// ==============================================
// method copied and modified from book-detail.js
router.get('/:id', async (req, res, next) => {
  const id = req.params.id;
  if (!ObjectId.isValid(id)) {
    return res.status(400).json({ error: 'Invalid book id' });
  }

  const db = await connectToDB();
  try {
    const _id = new ObjectId(id);

    const book = await db.collection('books').findOne({ _id });
    if (!book) return res.status(404).json({ error: 'Book not found' });

    const currentBorrow = await db.collection('borrows')
      .findOne({ bookId: _id, returnedAt: { $exists: false } });

    res.json({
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

// ==============================================
// the method is copied and modified from book-add.js
// the ADD method is not needed since we are not rendering EJS forms
// POST /api/books - create a new book
router.post('/', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const {
      title,
      description,
      isbn,
      author,
      year,
      coverimage,
      publisher,
      category,
      location,
      isHighlighted
    } = req.body;

    const errors = [];
    if (!title || !title.trim()) errors.push('Title is required.');
    if (year && isNaN(Number(year))) errors.push('Year must be a number.');

    if (errors.length) {
      // ✅ MODIFIED: return JSON errors instead of res.render
      return res.status(400).json({ errors });
    }

    const now = new Date();
    const doc = {
      title: (title || '').trim(),
      description: (description || '').trim(),
      coverimage: (coverimage || '').trim(), // ✅ fixed key name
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

    const result = await db.collection('books').insertOne(doc);

    // ✅ MODIFIED: return JSON with the new book instead of redirect
    res.status(201).json({
      message: 'Book created successfully',
      book: { _id: result.insertedId, ...doc }
    });
  } catch (err) {
    next(err);
  } finally {
    await db.client.close();
  }
});

// ==============================================
// two methods copied and modified from book-edit.js
// PUT /api/books/:id - update a book
router.put('/:id', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const { title, description, isbn, author, year, coverimage, publisher, category, location, isHighlighted } = req.body;

    const errors = [];
    if (!title || !title.trim()) errors.push('Title is required.');
    if (year && isNaN(Number(year))) errors.push('Year must be a number.');

    if (errors.length) {
      // ✅ return JSON errors instead of rendering
      return res.status(400).json({ errors });
    }

    const update = {
      title: (title || '').trim(),
      description: (description || '').trim(),
      coverimage: (coverimage || '').trim(), // ✅ lowercase field name
      author: (author || '').trim(),
      isbn: (isbn || '').trim(),
      publisher: (publisher || '').trim(),
      year: year !== '' ? Number(year) : null,
      category: (category || '').trim(),
      location: (location || '').trim(),
      isHighlighted: !!isHighlighted,
      updatedAt: new Date()
    };

    const result = await db.collection('books').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: update }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({ message: 'Book updated successfully', bookId: req.params.id });
  } catch (e) {
    next(e);
  } finally {
    await db.client.close();
  }
});

// DELETE /api/books/:id - delete a book
router.delete('/:id', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const result = await db.collection('books').deleteOne({ _id: new ObjectId(req.params.id) });

    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({ message: 'Book deleted successfully', bookId: req.params.id });
  } catch (e) {
    next(e);
  } finally {
    await db.client.close();
  }
});

  // ==============================================
  // GET /api/books - list/search with filters + pagination
router.get('/', async (req, res, next) => {
  const db = await connectToDB();
  try {
    const {
      keyword,
      category,
      location,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 6
    } = req.query;

    // Build query object
    const query = {};
    if (keyword && keyword.trim()) {
      const rx = new RegExp(keyword.trim(), 'i');
      query.$or = [
        { title: rx },
        { author: rx },
        { isbn: rx },
        { description: rx }
      ];
    }
    if (category) query.category = category;
    if (location) query.location = location;

    // Sorting
    const allowedSortFields = ['title', 'author', 'year', 'createdAt'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
    const sortDirection = sortOrder === 'asc' ? 1 : -1;
    const sort = { [sortField]: sortDirection };

    // Pagination
    const perPage = Math.max(1, parseInt(limit, 10));
    const pageNum = Math.max(1, parseInt(page, 10));
    const total = await db.collection('books').countDocuments(query);
    const totalPages = Math.ceil(total / perPage);

    const books = await db.collection('books')
      .find(query)
      .sort(sort)
      .skip((pageNum - 1) * perPage)
      .limit(perPage)
      .toArray();

    res.json({
      books,
      pagination: { total, page: pageNum, totalPages, limit: perPage }
    });
  } catch (err) {
    console.error('Error in GET /api/books:', err);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    await db.client?.close();
  }
});

module.exports = router;
