import { Router } from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { validateGearInput, computeRentalBreakdown, computeReturnDate } from '../../public/js/logic.js';

const router = Router();

const mapRow = (row) => ({
  id: row.id,
  title: row.title,
  category: row.category,
  dailyRate: row.daily_rate,
  deposit: row.deposit,
  condition: row.condition,
  availableFrom: row.available_from,
  description: row.description,
  imageUrl: row.image_url,
  ownerId: row.owner_id,
  ownerName: row.owner_name,
  status: row.status || 'Available',
  renterId: row.renter_id ?? null,
  renterName: row.renter_name ?? null,
  rentalDays: row.rental_days ?? null,
  returnDate: row.return_date ?? null,
  rentalTotal: row.rental_total ?? null
});

// GET /api/gears (public)
router.get('/', async (req, res, next) => {
  try {
    const db = await getDb();
    const rows = await db.all(`
      SELECT g.*, u.name AS owner_name
      FROM gears g
      JOIN users u ON g.owner_id = u.id
      ORDER BY g.id DESC
    `);
    res.status(200).json(rows.map(mapRow));
  } catch (err) {
    next(err);
  }
});

// GET /api/gears/:id (public)
router.get('/:id', async (req, res, next) => {
  try {
    const db = await getDb();
    const row = await db.get(
      `SELECT g.*, u.name AS owner_name
       FROM gears g JOIN users u ON g.owner_id = u.id
       WHERE g.id = ?`,
      [req.params.id]
    );
    if (!row) return res.status(404).json({ error: 'Gear listing not found.' });
    res.status(200).json(mapRow(row));
  } catch (err) {
    next(err);
  }
});

// POST /api/gears (protected)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const clean = validateGearInput(req.body);
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO gears (title, category, daily_rate, deposit, condition, available_from, description, owner_id, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Available')`,
      [
        clean.title,
        clean.category,
        clean.dailyRate,
        clean.deposit,
        clean.condition,
        clean.availableFrom,
        clean.description,
        req.user.id
      ]
    );

    const created = await db.get(
      `SELECT g.*, u.name AS owner_name FROM gears g JOIN users u ON g.owner_id = u.id WHERE g.id = ?`,
      [result.lastID]
    );
    res.status(201).json(mapRow(created));
  } catch (err) {
    err.status = err.status || 400;
    next(err);
  }
});

// POST /api/gears/:id/rent (protected — borrower rents an available gear)
router.post('/:id/rent', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const existing = await db.get('SELECT * FROM gears WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Gear listing not found.' });

    if (existing.owner_id === req.user.id) {
      return res.status(400).json({ error: 'You cannot rent your own equipment.' });
    }
    if (existing.status === 'Rented Out') {
      return res.status(409).json({ error: 'This equipment is already rented out.' });
    }

    const days = Number(req.body?.rentalDays || 1);
    if (!Number.isInteger(days) || days < 1 || days > 30) {
      return res.status(400).json({ error: 'Rental days must be between 1 and 30.' });
    }

    const breakdown = computeRentalBreakdown({
      dailyRate: existing.daily_rate,
      deposit: existing.deposit,
      rentalDays: days,
      lateDays: 0
    });
    const rentalTotal =
      breakdown.totalDue ??
      breakdown.totalPayable ??
      breakdown.grandTotal ??
      existing.daily_rate * days + existing.deposit;
    const returnDate = computeReturnDate(existing.available_from, days);

    await db.run(
      `UPDATE gears
       SET status = 'Rented Out', renter_id = ?, renter_name = ?, rental_days = ?, return_date = ?, rental_total = ?
       WHERE id = ?`,
      [req.user.id, req.user.name, days, returnDate, rentalTotal, req.params.id]
    );

    const updated = await db.get(
      `SELECT g.*, u.name AS owner_name FROM gears g JOIN users u ON g.owner_id = u.id WHERE g.id = ?`,
      [req.params.id]
    );
    res.status(200).json(mapRow(updated));
  } catch (err) {
    next(err);
  }
});

// POST /api/gears/:id/return (protected — owner marks gear as returned)
router.post('/:id/return', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const existing = await db.get('SELECT * FROM gears WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Gear listing not found.' });

    if (existing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: only the equipment owner can mark this item as returned.' });
    }

    await db.run(
      `UPDATE gears
       SET status = 'Available', renter_id = NULL, renter_name = NULL, rental_days = NULL, return_date = NULL, rental_total = NULL
       WHERE id = ?`,
      [req.params.id]
    );

    const updated = await db.get(
      `SELECT g.*, u.name AS owner_name FROM gears g JOIN users u ON g.owner_id = u.id WHERE g.id = ?`,
      [req.params.id]
    );
    res.status(200).json(mapRow(updated));
  } catch (err) {
    next(err);
  }
});

// PUT /api/gears/:id (protected — owner ONLY, 403 otherwise)
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const existing = await db.get('SELECT * FROM gears WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Gear listing not found.' });

    if (existing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: you can only edit your own equipment listings.' });
    }

    const clean = validateGearInput(req.body);
    await db.run(
      `UPDATE gears
       SET title = ?, category = ?, daily_rate = ?, deposit = ?, condition = ?, available_from = ?, description = ?
       WHERE id = ?`,
      [
        clean.title,
        clean.category,
        clean.dailyRate,
        clean.deposit,
        clean.condition,
        clean.availableFrom,
        clean.description,
        req.params.id
      ]
    );

    const updated = await db.get(
      `SELECT g.*, u.name AS owner_name FROM gears g JOIN users u ON g.owner_id = u.id WHERE g.id = ?`,
      [req.params.id]
    );
    res.status(200).json(mapRow(updated));
  } catch (err) {
    err.status = err.status || 400;
    next(err);
  }
});

// DELETE /api/gears/:id (protected — owner ONLY, 403 otherwise)
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const db = await getDb();
    const existing = await db.get('SELECT * FROM gears WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Gear listing not found.' });

    if (existing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Forbidden: you can only delete your own equipment listings.' });
    }

    await db.run('DELETE FROM gears WHERE id = ?', [req.params.id]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;