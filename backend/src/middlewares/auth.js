const jwt = require('jsonwebtoken');

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Accès refusé. Token manquant.' });
  }

  try {
    const verified = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_key_sante_senegal_2026');
    req.user = verified;
    next();
  } catch (err) {
    res.status(403).json({ error: 'Token invalide ou expiré.' });
  }
};

const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ error: `Accès interdit. Rôle ${role} requis.` });
    }
    next();
  };
};

module.exports = { authenticateToken, requireRole };
