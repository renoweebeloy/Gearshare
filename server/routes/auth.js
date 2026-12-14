import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { getDb } from '../db.js';

const router = Router();

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name = '', email = '', password = '' } = req.body;
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) return res.status(400).json({ error: 'Name must be at least 2 characters.' });
    if (!cleanEmail.includes('@')) return res.status(400).json({ error: 'Valid email is required.' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    const db = await getDb();
    const existing = await db.get('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing) return res.status(409).json({ error: 'Email is already registered.' });

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await db.run(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [cleanName, cleanEmail, passwordHash]
    );

    const user = { id: result.lastID, name: cleanName, email: cleanEmail };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '4h' });
    res.status(201).json({ token, user });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body;
    const cleanEmail = email.trim().toLowerCase();

    const db = await getDb();
    const row = await db.get('SELECT * FROM users WHERE email = ?', [cleanEmail]);
    if (!row) return res.status(401).json({ error: 'Invalid email or password.' });

    const valid = await bcrypt.compare(password, row.password_hash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password.' });

    const user = { id: row.id, name: row.name, email: row.email };
    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '4h' });
    res.status(200).json({ token, user });
  } catch (err) {
    next(err);
  }
});

export default router;
