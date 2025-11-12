const express = require('express');
const router = express.Router();
const { connectToDB } = require('../utils/db');
const { ObjectId } = require('mongodb');

// method copied and modified from index.js
// GET /api/home - homepage data
// GET /api/books/home
router.get('/home', async (req, res, next) => {
  const db = await connectToDB();
  try {
    // Highlighted books for carousel
    const highlightedBooks = await db.collection("books")
      .find({ isHighlighted: true })
      .sort({ updatedAt: -1 })
      .toArray();
    const carouselImages = highlightedBooks.map(book => book.coverimage);

    // Newest 6 books
    const newBooks = await db.collection("books")
      .find({})
      .sort({ createdAt: -1 })
      .limit(6)
      .toArray();

    // Random 6 books (for "Trending" and "Hot")
    const randomBooks = await db.collection("books")
      .aggregate([{ $sample: { size: 6 } }])
      .toArray();

    res.json({
      carouselImages,
      newBooks,
      trendingBooks: randomBooks,
      hotBooks: randomBooks
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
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

    if (category) query.category = category;   // must match field name in DB
    if (location) query.location = location;   // must match field name in DB

    console.log('Incoming filters:', { keyword, category, location });
    console.log('Mongo query:', query);

    const perPage = parseInt(limit, 10);
    const pageNum = parseInt(page, 10);

    const total = await db.collection('books').countDocuments(query); // ✅ use query here
    const totalPages = Math.ceil(total / perPage);

    const books = await db.collection('books')
      .find(query)
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage)
      .toArray();

    res.json({ books, pagination: { total, perPage, totalPages, currentPage: pageNum } });
  } catch (err) {
    console.error('Error fetching books:', err.message, err.stack);  // Added for debugging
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
    if (!description || !description.trim()) errors.push('Description is required.');
    if (!coverimage || !coverimage.trim()) errors.push('Cover image is required.');
    if (!author || !author.trim()) errors.push('Author is required.');
    if (!isbn || !isbn.trim()) errors.push('ISBN is required.');
    if (!publisher || !publisher.trim()) errors.push('Publisher is required.');
    if (year === undefined || year === null || year === '') {
      errors.push('Year is required.');
    } else if (isNaN(Number(year))) {
      errors.push('Year must be a number.');
    }
    if (!category || !category.trim()) errors.push('Category is required.');
    if (!location || !location.trim()) errors.push('Location is required.');

    if (errors.length) {
      return res.status(400).json({ errors });
    }

    const now = new Date();
    const doc = {
      title: title.trim(),
      description: description.trim(),
      coverimage: coverimage.trim(),
      author: author.trim(),
      isbn: isbn.trim(),
      publisher: publisher.trim(),
      year: Number(year),
      category: category.trim(),
      location: location.trim(),
      isHighlighted: !!isHighlighted,
      viewCount: 0, // ✅ default
      createdAt: now,
      updatedAt: now
    };

    const result = await db.collection('books').insertOne(doc);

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
    if (!description || !description.trim()) errors.push('Description is required.');
    if (!coverimage || !coverimage.trim()) errors.push('Cover image is required.');
    if (!author || !author.trim()) errors.push('Author is required.');
    if (!isbn || !isbn.trim()) errors.push('ISBN is required.');
    if (!publisher || !publisher.trim()) errors.push('Publisher is required.');
    if (year === undefined || year === null || year === '') {
      errors.push('Year is required.');
    } else if (isNaN(Number(year))) {
      errors.push('Year must be a number.');
    }
    if (!category || !category.trim()) errors.push('Category is required.');
    if (!location || !location.trim()) errors.push('Location is required.');

    if (errors.length) {
      return res.status(400).json({ errors });
    }

    const update = {
      title: title.trim(),
      description: description.trim(),
      coverimage: coverimage.trim(), // ✅ lowercase field name
      author: author.trim(),
      isbn: isbn.trim(),
      publisher: publisher.trim(),
      year: Number(year),
      category: category.trim(),
      location: location.trim(),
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

    res.json({
      message: 'Book updated successfully',
      bookId: req.params.id,
      updatedFields: update
    });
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

module.exports = router;