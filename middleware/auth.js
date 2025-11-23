const jwt = require('jsonwebtoken');

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    // 🔧 Ensure the secret matches the one used in generateToken
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // decoded now contains _id, email, role
    next();
  } catch (err) {
    return res.status(403).json({ message: 'Invalid token' });
  }
}

function authorizeRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: `Forbidden: ${role}s only` });
    }
    next();
  };
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden: Admins only' });
  }
  next();
}

module.exports = { authenticateToken, authorizeRole, requireAdmin };