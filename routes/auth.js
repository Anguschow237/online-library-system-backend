const express = require("express");
const router = express.Router();
const { connectToDB } = require("../utils/db");
const { generateToken, extractToken, authenticate, removeToken } = require("../utils/auth");

// login
router.post("/login", async (req, res) => {
  const { email, password } = req.body
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" })
  }

  const db = await connectToDB()
  try {
    const user = await db.collection("users").findOne({ email })
    if (!user) return res.status(401).json({ message: "User not found" })

    // ⚠️ For production you should use bcrypt.compare, but for now:
    if (user.password !== password) {
      return res.status(401).json({ message: "Wrong password" })
    }

    const token = await generateToken(user)
    res.json({
      token,
      user: {
        _id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role
      }
    })
  } finally {
    await db.client.close()
  }
})

// logout
router.post("/logout", async (req, res) => {
  const token = extractToken(req);
  if (!token) return res.status(400).json({ message: "Bad Request: No token provided" });

  await removeToken(token);
  res.status(204).send();
});

// protected test route
router.get("/test", authenticate, (req, res) => {
  res.json({ message: "Protected route", user: req.user });
});

module.exports = router;