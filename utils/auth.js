const { connectToDB, ObjectId } = require("./db");
const jwt = require("jsonwebtoken");

const generateToken = async (user) => {
  // remove sensitive fields
  delete user.password;
  delete user.tokens;

  // 🔧 CHANGE HERE: use the same secret name as middleware (JWT_SECRET)
  // and ensure role is included in the payload
  const payload = {
    _id: user._id,
    email: user.email,
    role: user.role   // make sure role is present
  };

  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "1d" });

  const db = await connectToDB();
  try {
    await db.collection("users").updateOne(
      { _id: new ObjectId(user._id) },
      { $set: { tokens: token } }
    );
    return token;
  } finally {
    await db.client.close();
  }
};

// extract bearer token
const extractToken = (req) => {
  const authHeader = req.headers.authorization;
  return authHeader && authHeader.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : null;
};

// authenticate by DB lookup
const authenticate = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).send("Unauthorised: No token provided");

  const db = await connectToDB();
  try {
    const user = await db.collection("users").findOne({ tokens: token });
    if (!user) return res.status(401).send("Unauthorised: Invalid token");
    req.user = user;
    req.token = token;
    next();
  } finally {
    await db.client.close();
  }
};

function authorizeRole(requiredRole) {
  return (req, res, next) => {
    if (req.user && req.user.role === requiredRole) {
      next()
    } else {
      res.status(403).json({ error: 'Forbidden: insufficient role' })
    }
  }
}

// remove token from DB
const removeToken = async (token) => {
  const db = await connectToDB();
  try {
    await db.collection("users").updateOne(
      { tokens: token },
      { $pull: { tokens: token } }
    );
  } finally {
    await db.client.close();
  }
};

module.exports = { generateToken, extractToken, authenticate, authorizeRole, removeToken };