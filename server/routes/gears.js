import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  validateGearInput,
  computeRentalBreakdown,
  computeReturnDate
} from '../../public/js/logic.js';

const router = Router();

const CLOUD_DB_URL =
  process.env.FIREBASE_DB_URL ||
  'https://gearshare-sync-default-rtdb.asia-southeast1.firebasedatabase.app';

const SEED_GEARS = [
  {
    id: 1,
    title: 'Canon EOS M50 DSLR Camera Kit',
    category: 'Camera & Video',
    dailyRate: 450,
    deposit: 1000,
    condition: 'Like New',
    availableFrom: '2026-12-16',
    description: 'Includes kit lens, 2 batteries, and 64GB SD card.',
    imageUrl: './assets/camera-sample.jpeg',
    ownerId: 2,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 2,
    title: 'Boya Wireless Lapel Mic Set',
    category: 'Audio & Lighting',
    dailyRate: 180,
    deposit: 300,
    condition: 'Good',
    availableFrom: '2026-12-17',
    description: 'Dual wireless microphone for campus interviews.',
    imageUrl: './assets/mic-sample.jpg',
    ownerId: 2,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 3,
    title: 'Casio fx-991EX Scientific Calculator',
    category: 'Academic & Lab',
    dailyRate: 50,
    deposit: 150,
    condition: 'Good',
    availableFrom: '2026-12-15',
    description: 'Solar + battery scientific calculator.',
    imageUrl: './assets/calculator-sample.jpg',
    ownerId: 2,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 4,
    title: 'Heavy-Duty Aluminum Tripod',
    category: 'Camera & Video',
    dailyRate: 120,
    deposit: 250,
    condition: 'Like New',
    availableFrom: '2026-12-18',
    description: 'Extends up to 170cm with phone mount included.',
    imageUrl: './assets/tripod-sample.jpg',
    ownerId: 2,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  }
];

const normalizeGear = (row) => ({
  id: row.id,
  title: row.title,
  category: row.category,
  dailyRate: Number(row.dailyRate ?? row.daily_rate ?? 0),
  deposit: Number(row.deposit ?? 0),
  condition: row.condition,
  availableFrom: row.availableFrom ?? row.available_from,
  description: row.description ?? '',
  imageUrl: row.imageUrl || row.image_url || './assets/camera-sample.jpeg',
  ownerId: row.ownerId ?? row.owner_id,
  ownerName: row.ownerName ?? row.owner_name ?? 'Owner',
  status: row.status || 'Available',
  renterId: row.renterId ?? row.renter_id ?? null,
  renterName: row.renterName ?? row.renter_name ?? null,
  rentalDays: row.rentalDays ?? row.rental_days ?? null,
  returnDate: row.returnDate ?? row.return_date ?? null,
  rentalTotal: row.rentalTotal ?? row.rental_total ?? null
});

async function getGears() {
  const res = await fetch(`${CLOUD_DB_URL}/gears.json`);
  if (!res.ok) throw new Error('Failed to fetch equipment listings from database.');
  const data = await res.json();
  if (!data) {
    await saveGears(SEED_GEARS);
    return SEED_GEARS.map(normalizeGear);
  }
  const list = Array.isArray(data) ? data : Object.values(data);
  return list.filter(Boolean).map(normalizeGear);
}

async function saveGears(list) {
  const clean = list.map(normalizeGear);
  const res = await fetch(`${CLOUD_DB_URL}/gears.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(clean)
  });
  if (!res.ok) throw new Error('Failed to save equipment listings to database.');
}

// GET /api/gears (public)
router.get('/', async (_req, res, next) => {
  try {
    const gears = await getGears();
    res.status(200).json(gears);
  } catch (err) {
    next(err);
  }
});

// GET /api/gears/:id (public)
router.get('/:id', async (req, res, next) => {
  try {
    const gears = await getGears();
    const found = gears.find((g) => String(g.id) === String(req.params.id));
    if (!found) return res.status(404).json({ error: 'Gear listing not found.' });
    res.status(200).json(found);
  } catch (err) {
    next(err);
  }
});

// POST /api/gears (protected)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    if (req.user.role === 'renter') {
      return res.status(403).json({ error: 'Forbidden: Student Renters cannot post equipment.' });
    }

    const clean = validateGearInput(req.body);
    const imageUrl = String(req.body?.imageUrl || '').trim() || './assets/camera-sample.jpeg';
    const gears = await getGears();

    const created = normalizeGear({
      id: Date.now(),
      ...clean,
      imageUrl,
      ownerId: req.user.id,
      ownerName: req.user.name,
      status: 'Available'
    });

    gears.unshift(created);
    await saveGears(gears);
    res.status(201).json(created);
  } catch (err) {
    err.status = err.status || 400;
    next(err);
  }
});

// POST /api/gears/:id/rent (protected — borrower rents an available gear)
router.post('/:id/rent', requireAuth, async (req, res, next) => {
  try {
    const gears = await getGears();
    const idx = gears.findIndex((g) => String(g.id) === String(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Gear listing not found.' });

    const existing = gears[idx];
    if (String(existing.ownerId) === String(req.user.id)) {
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
      dailyRate: existing.dailyRate,
      deposit: existing.deposit,
      rentalDays: days,
      lateDays: 0
    });
    const rentalTotal =
      breakdown.totalDue ??
      breakdown.totalPayable ??
      breakdown.grandTotal ??
      existing.dailyRate * days + existing.deposit;
    const returnDate = computeReturnDate(existing.availableFrom, days);

    gears[idx] = normalizeGear({
      ...existing,
      status: 'Rented Out',
      renterId: req.user.id,
      renterName: req.user.name,
      rentalDays: days,
      returnDate,
      rentalTotal
    });

    await saveGears(gears);
    res.status(200).json(gears[idx]);
  } catch (err) {
    next(err);
  }
});

// POST /api/gears/:id/return (protected — owner or admin marks gear as returned)
router.post('/:id/return', requireAuth, async (req, res, next) => {
  try {
    const gears = await getGears();
    const idx = gears.findIndex((g) => String(g.id) === String(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Gear listing not found.' });

    const existing = gears[idx];
    if (req.user.role !== 'admin' && String(existing.ownerId) !== String(req.user.id)) {
      return res.status(403).json({
        error: 'Forbidden: only Admin or the equipment owner can mark this item as returned.'
      });
    }

    gears[idx] = normalizeGear({
      ...existing,
      status: 'Available',
      renterId: null,
      renterName: null,
      rentalDays: null,
      returnDate: null,
      rentalTotal: null
    });

    await saveGears(gears);
    res.status(200).json(gears[idx]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/gears/:id (protected — owner or admin, 403 otherwise)
router.put('/:id', requireAuth, async (req, res, next) => {
  try {
    const gears = await getGears();
    const idx = gears.findIndex((g) => String(g.id) === String(req.params.id));
    if (idx === -1) return res.status(404).json({ error: 'Gear listing not found.' });

    const existing = gears[idx];
    if (req.user.role !== 'admin' && String(existing.ownerId) !== String(req.user.id)) {
      return res.status(403).json({
        error: 'Forbidden: you can only edit your own equipment listings.'
      });
    }

    const clean = validateGearInput(req.body);
    const imageUrl = String(req.body?.imageUrl || '').trim() || existing.imageUrl;

    gears[idx] = normalizeGear({
      ...existing,
      ...clean,
      imageUrl
    });

    await saveGears(gears);
    res.status(200).json(gears[idx]);
  } catch (err) {
    err.status = err.status || 400;
    next(err);
  }
});

// DELETE /api/gears/:id (protected — owner or admin, 403 otherwise)
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const gears = await getGears();
    const existing = gears.find((g) => String(g.id) === String(req.params.id));
    if (!existing) return res.status(404).json({ error: 'Gear listing not found.' });

    if (req.user.role !== 'admin' && String(existing.ownerId) !== String(req.user.id)) {
      return res.status(403).json({
        error: 'Forbidden: you can only delete your own equipment listings.'
      });
    }

    const remaining = gears.filter((g) => String(g.id) !== String(req.params.id));
    await saveGears(remaining);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;