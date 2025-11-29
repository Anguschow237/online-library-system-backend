const express = require('express');
const router = express.Router();
const { connectToDB } = require('../utils/db');
const { ObjectId } = require('mongodb');
const { authenticate, authorizeRole } = require('../utils/auth');

// ==============================================
// GET /api/users - list users with pagination + filters (admin only)
router.get('/', authenticate, authorizeRole('admin'), async (req, res, next) => {
  const db = await connectToDB();
  try {
    const {
      page = 1,
      limit = 10,
      role,
      keyword,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = {};
    if (role) query.role = role;
    if (keyword && keyword.trim()) {
      const escaped = keyword.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(escaped, 'i');
      query.$or = [
        { email: rx },
        { firstName: rx },
        { lastName: rx }
      ];
    }

    const perPage = parseInt(limit, 10);
    const pageNum = parseInt(page, 10);

    const total = await db.collection('users').countDocuments(query);
    const totalPages = Math.ceil(total / perPage);

    const users = await db.collection('users')
      .find(query, { projection: { password: 0 } }) // exclude password
      .sort({ [sortBy]: sortOrder === 'asc' ? 1 : -1 })
      .skip((pageNum - 1) * perPage)
      .limit(perPage)
      .toArray();

    res.json({ users, pagination: { total, totalPages, currentPage: pageNum, perPage } });
  } catch (err) {
    console.error('🔥 GET /api/users error:', err.message)
    res.status(500).json({ error: 'Internal Server Error' })
  } finally {
    await db.client.close();
  }
});

// ==============================================
// GET /api/users/:id - get user by ID (admin only)
router.get('/:id', authenticate, authorizeRole('admin'), async (req, res, next) => {
  const db = await connectToDB();
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid user id' });

    const user = await db.collection('users').findOne(
      { _id: new ObjectId(req.params.id) },
      { projection: { password: 0 } }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json(user);
  } catch (err) {
    next(err);
  } finally {
    await db.client.close();
  }
});

// ==============================================
// PUT /api/users/:id - update user info (admin only)
router.put('/:id', authenticate, authorizeRole('admin'), async (req, res, next) => {
  const db = await connectToDB();
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid user id' });

    const { email, firstName, lastName, role } = req.body;
    const update = {};
    if (email) update.email = email.trim();
    if (firstName) update.firstName = firstName.trim();
    if (lastName) update.lastName = lastName.trim();
    if (role) update.role = role;

    const result = await db.collection('users').updateOne(
      { _id: new ObjectId(req.params.id) },
      { $set: update }
    );

    if (result.matchedCount === 0) return res.status(404).json({ error: 'User not found' });

    const updatedUser = await db.collection('users').findOne(
      { _id: new ObjectId(req.params.id) },
      { projection: { password: 0 } }
    );

    res.json({ message: 'User updated successfully', user: updatedUser });
  } catch (err) {
    next(err);
  } finally {
    await db.client.close();
  }
});

// ==============================================
// DELETE /api/users/:id - delete user (admin only)
router.delete('/:id', authenticate, authorizeRole('admin'), async (req, res, next) => {
  const db = await connectToDB();
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid user id' });

    const result = await db.collection('users').deleteOne({ _id: new ObjectId(req.params.id) });
    if (result.deletedCount === 0) return res.status(404).json({ error: 'User not found' });

    res.json({ message: 'User deleted successfully', userId: req.params.id });
  } catch (err) {
    next(err);
  } finally {
    await db.client.close();
  }
});

// POST /api/users - create new user (admin only)
router.post('/', authenticate, authorizeRole('admin'), async (req, res, next) => {
  const db = await connectToDB()
  try {
    const { email, firstName, lastName, password, role } = req.body

    const errors = []
    if (!email || !email.trim()) errors.push('Email is required')
    if (!firstName || !firstName.trim()) errors.push('First name is required')
    if (!lastName || !lastName.trim()) errors.push('Last name is required')
    if (!password || !password.trim()) errors.push('Password is required')
    else if (password.length < 6) errors.push('Password must be at least 6 characters')
    if (!role || !['user', 'admin'].includes(role)) errors.push('Role must be user or admin')

    if (errors.length) {
      return res.status(400).json({ errors })
    }

    // check duplicate email
    const existing = await db.collection('users').findOne({ email })
    if (existing) {
      return res.status(400).json({ error: 'Email already exists' })
    }

    const now = new Date()
    const newUser = {
      email: email.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      password: password.trim(), // ⚠️ use bcrypt.hash in production
      role,
      createdAt: now,
      updatedAt: now
    }

    const result = await db.collection('users').insertOne(newUser)

    res.status(201).json({
      message: 'User created successfully',
      user: { _id: result.insertedId, ...newUser, password: undefined }
    })
  } catch (err) {
    next(err)
  } finally {
    await db.client.close()
  }
})

router.get('/:id/borrow-history', authenticate, authorizeRole('admin'), async (req, res) => {
  const db = await connectToDB()
  const userId = req.params.id
  const page = parseInt(req.query.page) || 1
  const pageSize = 5

  try {
    // query borrows collection
    const totalRecords = await db.collection('borrows').countDocuments({ userId: new ObjectId(userId) })

    const records = await db.collection('borrows')
      .find({ userId: new ObjectId(userId) })
      .sort({ borrowDate: -1 })
      .skip((page - 1) * pageSize)
      .limit(pageSize)
      .toArray()

    // you’ll need to join bookId -> books collection to get title
    const bookIds = records.map(r => new ObjectId(r.bookId))
    const books = await db.collection('books').find({ _id: { $in: bookIds } }).toArray()
    const bookMap = Object.fromEntries(books.map(b => [b._id.toString(), b.title]))

    const formatted = records.map(r => ({
      title: bookMap[r.bookId.toString()] || '(unknown)',
      borrowDate: r.borrowDate,
      returnDate: r.returnDate
    }))

    res.json({
      records: formatted,
      currentPage: page,
      totalPages: Math.ceil(totalRecords / pageSize)
    })
  } catch (err) {
    res.status(500).json({ error: 'Failed to load borrow history' })
  } finally {
    await db.client.close()
  }
})

module.exports = router;