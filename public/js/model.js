import { validateGearInput, computeRentalBreakdown, computeReturnDate } from './logic.js';
import { supabaseRest } from './supabaseClient.js';

const AUTH_STORAGE_KEY = 'gearshare_auth_v1';
const DEMO_GEARS_KEY = 'gearshare_demo_gears_v1';
const DEMO_USERS_KEY = 'gearshare_demo_users_v1';
const DEMO_NOTIFS_KEY = 'gearshare_demo_notifs_v1';
const DEMO_TXNS_KEY = 'gearshare_demo_txns_v1';

const SEED_DEMO_USERS = [
  {
    id: 1,
    name: 'Alice Santos',
    email: 'alice@gearshare.local',
    password: 'password123',
    role: 'owner'
  },
  {
    id: 2,
    name: 'Bob Reyes',
    email: 'bob@gearshare.local',
    password: 'password123',
    role: 'renter'
  }
];

const SEED_DEMO_GEARS = [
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
    ownerId: 1,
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
    ownerId: 1,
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
    ownerId: 1,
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
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 5,
    title: 'Sony ZV-1 Vlogging Camera',
    category: 'Camera & Video',
    dailyRate: 350,
    deposit: 1000,
    condition: 'Like New',
    availableFrom: '2026-12-16',
    description: 'Compact 4K video camera with directional windscreen for student vlogs and presentations.',
    imageUrl: './assets/camera-sample.jpeg',
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 6,
    title: 'GoPro HERO11 Black Action Cam',
    category: 'Camera & Video',
    dailyRate: 280,
    deposit: 800,
    condition: 'Good',
    availableFrom: '2026-12-16',
    description: 'Waterproof action camera with chest mount and extra rechargeable battery.',
    imageUrl: './assets/camera-sample.jpeg',
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 7,
    title: 'Ulanzi MT-44 Extendable Tripod',
    category: 'Camera & Video',
    dailyRate: 90,
    deposit: 200,
    condition: 'Like New',
    availableFrom: '2026-12-15',
    description: 'Lightweight phone and camera tripod extending up to 146cm with built-in phone holder.',
    imageUrl: './assets/tripod-sample.jpg',
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 8,
    title: 'LED Ring Light & Desk Stand Set',
    category: 'Audio & Lighting',
    dailyRate: 150,
    deposit: 300,
    condition: 'Like New',
    availableFrom: '2026-12-16',
    description: '10-inch dimmable ring light with adjustable stand for video shoots and demos.',
    imageUrl: './assets/mic-sample.jpg',
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 9,
    title: 'Casio fx-570EX ClassWiz Calculator',
    category: 'Academic & Lab',
    dailyRate: 50,
    deposit: 150,
    condition: 'Like New',
    availableFrom: '2026-12-15',
    description: 'High-resolution LCD scientific calculator with spreadsheet and matrix functions.',
    imageUrl: './assets/calculator-sample.jpg',
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 10,
    title: 'TI-84 Plus Graphing Calculator',
    category: 'Academic & Lab',
    dailyRate: 100,
    deposit: 400,
    condition: 'Good',
    availableFrom: '2026-12-17',
    description: 'Programmable graphing calculator with USB cable for calculus and statistics.',
    imageUrl: './assets/calculator-sample.jpg',
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 11,
    title: 'Arduino Uno R3 & Breadboard Starter Kit',
    category: 'Academic & Lab',
    dailyRate: 120,
    deposit: 350,
    condition: 'Like New',
    availableFrom: '2026-12-15',
    description: 'Includes Arduino Uno board, 830-point breadboard, jumper wires, LEDs, and sensors.',
    imageUrl: './assets/calculator-sample.jpg',
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  },
  {
    id: 12,
    title: 'Digital Multimeter & Soldering Lab Kit',
    category: 'Academic & Lab',
    dailyRate: 100,
    deposit: 300,
    condition: 'Good',
    availableFrom: '2026-12-16',
    description: 'Hardware troubleshooting kit with digital multimeter, 60W soldering iron, and stand.',
    imageUrl: './assets/calculator-sample.jpg',
    ownerId: 1,
    ownerName: 'Alice Santos',
    status: 'Available',
    renterId: null,
    renterName: null,
    rentalDays: null,
    returnDate: null,
    rentalTotal: null
  }
];

export const state = {
  gears: [],
  selectedId: null,
  editingId: null,
  isCreating: false,
  searchQuery: '',
  categoryFilter: 'All',
  statusFilter: 'All',
  calcInput: { rentalDays: 2, lateDays: 0 },
  currentUser: null,
  token: null,
  authMode: 'login'
};

function safeSetStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors (e.g., if an image URL stores large base64 data)
  }
}

function safeGetStorageArray(key) {
  try {
    const saved = localStorage.getItem(key);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function canManageGear(user, gear) {
  if (!user || user.role !== 'owner') return false;
  if (!gear) return true;
  return String(gear.ownerId) === String(user.id);
}

function mapDbRowToGear(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    dailyRate: Number(row.daily_rate ?? row.dailyRate ?? 0),
    deposit: Number(row.deposit ?? 0),
    condition: row.condition || 'Good',
    availableFrom: row.available_from ?? row.availableFrom ?? '2026-12-16',
    description: row.description || '',
    imageUrl: row.image_url || row.imageUrl || './assets/camera-sample.jpeg',
    ownerId: row.owner_id ?? row.ownerId ?? 1,
    ownerName: row.owner_name ?? row.ownerName ?? 'Alice Santos',
    status: row.status || 'Available',
    renterId: row.renter_id ?? row.renterId ?? null,
    renterName: row.renter_name ?? row.renterName ?? null,
    rentalDays: row.rental_days ?? row.rentalDays ?? null,
    returnDate: row.return_date ?? row.returnDate ?? null,
    rentalTotal:
      row.rental_total != null
        ? Number(row.rental_total)
        : row.rentalTotal != null
          ? Number(row.rentalTotal)
          : null
  };
}

function mapDbRowToNotif(row) {
  return {
    id: row.id,
    recipientId: row.recipient_id ?? row.recipientId ?? null,
    recipientRole: row.recipient_role ?? row.recipientRole ?? 'all',
    senderId: row.sender_id ?? row.senderId ?? null,
    title: row.title || 'GearShare Update',
    message: row.message || '',
    gearId: row.gear_id ?? row.gearId ?? null,
    readBy: Array.isArray(row.read_by) ? row.read_by : Array.isArray(row.readBy) ? row.readBy : [],
    hiddenBy: Array.isArray(row.hidden_by)
      ? row.hidden_by
      : Array.isArray(row.hiddenBy)
        ? row.hiddenBy
        : [],
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString()
  };
}

function mapDbRowToTxn(row) {
  const days = Number(row.rental_days ?? row.rentalDays ?? 1);
  const rate = Number(row.daily_rate ?? row.dailyRate ?? 0);
  const deposit = Number(row.deposit ?? 0);
  const lateDays = Number(row.late_days ?? row.lateDays ?? 0);
  const lateFee = Number(row.late_fee ?? row.lateFee ?? 0);
  const matchedGear = state.gears.find(
    (g) => String(g.id) === String(row.gear_id ?? row.gearId)
  );

  return {
    id: row.id,
    receiptCode:
      row.receipt_code ||
      row.receiptCode ||
      `GS-${new Date().getFullYear()}-${String(row.id || 1).padStart(4, '0')}`,
    gearId: row.gear_id ?? row.gearId ?? null,
    gearTitle:
      row.gear_title ||
      row.gearTitle ||
      matchedGear?.title ||
      `Equipment #${row.gear_id ?? row.gearId ?? ''}`,
    renterId: row.renter_id ?? row.renterId ?? null,
    renterName:
      row.renter_name ||
      row.renterName ||
      matchedGear?.renterName ||
      'Student Renter',
    ownerId: row.owner_id ?? row.ownerId ?? matchedGear?.ownerId ?? 1,
    ownerName:
      row.owner_name ||
      row.ownerName ||
      matchedGear?.ownerName ||
      'Alice Santos',
    rentalDays: days,
    lateDays,
    dailyRate: rate,
    deposit,
    lateFee,
    totalAmount: Number(
      row.total_amount ?? row.totalAmount ?? rate * days + deposit + lateFee
    ),
    startDate: row.start_date ?? row.startDate ?? null,
    returnDate: row.return_date ?? row.returnDate ?? matchedGear?.returnDate ?? 'TBD',
    actualReturnedAt: row.actual_returned_at ?? row.actualReturnedAt ?? null,
    status: row.status || 'Active',
    createdAt: row.created_at ?? row.createdAt ?? new Date().toISOString()
  };
}

// --- SUPABASE RENTAL TRANSACTIONS ---
export async function loadRentalTransactions() {
  try {
    const rows = await supabaseRest('rental_transactions', {
      method: 'GET',
      query: 'select=*&order=created_at.desc&limit=100'
    });
    const list = (Array.isArray(rows) ? rows : []).map(mapDbRowToTxn);
    safeSetStorage(DEMO_TXNS_KEY, list);
    return list;
  } catch {
    return safeGetStorageArray(DEMO_TXNS_KEY).map(mapDbRowToTxn);
  }
}

// --- SUPABASE NOTIFICATIONS HELPERS ---
async function fetchRawNotifications() {
  try {
    const rows = await supabaseRest('notifications', {
      method: 'GET',
      query: 'select=*&order=created_at.desc&limit=60'
    });
    const list = (Array.isArray(rows) ? rows : []).map(mapDbRowToNotif);
    safeSetStorage(DEMO_NOTIFS_KEY, list);
    return list;
  } catch {
    return safeGetStorageArray(DEMO_NOTIFS_KEY).map(mapDbRowToNotif);
  }
}

async function pushNotification({ recipientId, recipientRole, title, message, gearId }) {
  const payload = {
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    recipient_id: recipientId != null ? String(recipientId) : null,
    recipient_role: recipientRole || 'all',
    sender_id: state.currentUser?.id != null ? Number(state.currentUser.id) : null,
    title: title || 'GearShare Update',
    message,
    gear_id: gearId != null ? Number(gearId) : null,
    read_by: [],
    hidden_by: []
  };

  const cached = safeGetStorageArray(DEMO_NOTIFS_KEY).map(mapDbRowToNotif);

  try {
    const inserted = await supabaseRest('notifications', {
      method: 'POST',
      body: payload
    });
    const created =
      Array.isArray(inserted) && inserted[0]
        ? mapDbRowToNotif(inserted[0])
        : mapDbRowToNotif(payload);
    safeSetStorage(DEMO_NOTIFS_KEY, [created, ...cached].slice(0, 60));
    return created;
  } catch {
    const fallback = mapDbRowToNotif({ ...payload, created_at: new Date().toISOString() });
    safeSetStorage(DEMO_NOTIFS_KEY, [fallback, ...cached].slice(0, 60));
    return fallback;
  }
}

function isNotificationForUser(notif, user) {
  if (!notif || !user) return false;
  const hiddenBy = Array.isArray(notif.hiddenBy) ? notif.hiddenBy : [];
  if (hiddenBy.some((id) => String(id) === String(user.id))) return false;
  if (String(notif.senderId) === String(user.id)) return false;

  if (user.role === 'owner') {
    return String(notif.recipientId) === String(user.id);
  }

  return (
    String(notif.recipientId) === String(user.id) ||
    notif.recipientId === 'all_renters'
  );
}

export async function loadUserNotifications() {
  const user = state.currentUser;
  if (!user) return [];
  const all = await fetchRawNotifications();
  return all
    .filter((n) => isNotificationForUser(n, user))
    .map((n) => {
      const readBy = Array.isArray(n.readBy) ? n.readBy : [];
      return {
        ...n,
        isRead: readBy.some((id) => String(id) === String(user.id))
      };
    });
}

export async function markNotificationRead(notifId) {
  const user = state.currentUser;
  if (!user || !notifId) return;
  const all = await fetchRawNotifications();
  const target = all.find((n) => String(n.id) === String(notifId));
  if (!target) return;

  const readBy = Array.isArray(target.readBy) ? [...target.readBy] : [];
  if (!readBy.some((id) => String(id) === String(user.id))) {
    readBy.push(user.id);
    await supabaseRest('notifications', {
      method: 'PATCH',
      query: `id=eq.${encodeURIComponent(notifId)}`,
      body: { read_by: readBy }
    }).catch(() => {});
  }
}

export async function markAllNotificationsRead() {
  const user = state.currentUser;
  if (!user) return;
  const all = await fetchRawNotifications();
  const updates = [];

  for (const n of all) {
    if (isNotificationForUser(n, user)) {
      const readBy = Array.isArray(n.readBy) ? [...n.readBy] : [];
      if (!readBy.some((id) => String(id) === String(user.id))) {
        readBy.push(user.id);
        updates.push(
          supabaseRest('notifications', {
            method: 'PATCH',
            query: `id=eq.${encodeURIComponent(n.id)}`,
            body: { read_by: readBy }
          }).catch(() => {})
        );
      }
    }
  }

  await Promise.allSettled(updates);
}

export async function clearUserNotifications() {
  const user = state.currentUser;
  if (!user) return;
  const all = await fetchRawNotifications();
  const updates = [];

  for (const n of all) {
    if (isNotificationForUser(n, user)) {
      const hiddenBy = Array.isArray(n.hiddenBy) ? [...n.hiddenBy] : [];
      if (!hiddenBy.some((id) => String(id) === String(user.id))) {
        hiddenBy.push(user.id);
        updates.push(
          supabaseRest('notifications', {
            method: 'PATCH',
            query: `id=eq.${encodeURIComponent(n.id)}`,
            body: { hidden_by: hiddenBy }
          }).catch(() => {})
        );
      }
    }
  }

  await Promise.allSettled(updates);
}

// --- SUPABASE GEARS & USERS HELPERS ---
async function fetchSyncedGears() {
  try {
    const rows = await supabaseRest('gears', {
      method: 'GET',
      query: 'select=*&order=id.asc'
    });
    const list = (Array.isArray(rows) ? rows : []).map(mapDbRowToGear);
    if (list.length > 0) {
      safeSetStorage(DEMO_GEARS_KEY, list);
      return list;
    }
  } catch {
    const cached = safeGetStorageArray(DEMO_GEARS_KEY);
    if (cached.length > 0) {
      return cached.map(mapDbRowToGear);
    }
  }

  safeSetStorage(DEMO_GEARS_KEY, SEED_DEMO_GEARS);
  return SEED_DEMO_GEARS.map(mapDbRowToGear);
}

async function fetchSyncedUsers() {
  try {
    const rows = await supabaseRest('users', {
      method: 'GET',
      query: 'select=*&order=id.asc'
    });
    const list = Array.isArray(rows) ? rows : [];
    if (list.length > 0) {
      safeSetStorage(DEMO_USERS_KEY, list);
      return list;
    }
  } catch {
    const cached = safeGetStorageArray(DEMO_USERS_KEY);
    if (cached.length > 0) {
      return cached;
    }
  }

  safeSetStorage(DEMO_USERS_KEY, SEED_DEMO_USERS);
  return SEED_DEMO_USERS;
}

export function getFilteredGears() {
  const q = state.searchQuery.trim().toLowerCase();
  return state.gears.filter((item) => {
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    const matchesCat =
      state.categoryFilter === 'All' || item.category === state.categoryFilter;
    const matchesStatus =
      state.statusFilter === 'All' || (item.status || 'Available') === state.statusFilter;
    return matchesSearch && matchesCat && matchesStatus;
  });
}

export function getSelectedGear() {
  return state.gears.find((g) => String(g.id) === String(state.selectedId)) || null;
}

export function getEditingGear() {
  return state.gears.find((g) => String(g.id) === String(state.editingId)) || null;
}

export function computeSelectedEstimate() {
  const gear = getSelectedGear();
  if (!gear) return null;
  const breakdown = computeRentalBreakdown({
    dailyRate: gear.dailyRate,
    deposit: gear.deposit,
    rentalDays: state.calcInput.rentalDays,
    lateDays: state.calcInput.lateDays
  });
  const returnDate = computeReturnDate(gear.availableFrom, state.calcInput.rentalDays);
  return { ...breakdown, returnDate };
}

export async function loadGears() {
  state.gears = await fetchSyncedGears();
  if (state.gears.length > 0 && !getSelectedGear()) {
    state.selectedId = state.gears[0].id;
  }
  return state.gears;
}

export async function createGear(rawInput) {
  if (!state.currentUser) {
    throw new Error('Authentication required. Please log in as Equipment Owner.');
  }
  if (state.currentUser.role !== 'owner') {
    throw new Error('Only Equipment Owner accounts can post equipment.');
  }

  const clean = validateGearInput(rawInput);
  const imageUrl = String(rawInput.imageUrl || '').trim() || './assets/camera-sample.jpeg';

  const dbPayload = {
    title: clean.title,
    category: clean.category,
    daily_rate: Number(clean.dailyRate),
    deposit: Number(clean.deposit || 0),
    condition: clean.condition,
    available_from: clean.availableFrom,
    description: clean.description || '',
    image_url: imageUrl,
    owner_id: Number(state.currentUser.id),
    owner_name: state.currentUser.name,
    status: 'Available'
  };

  const inserted = await supabaseRest('gears', {
    method: 'POST',
    body: dbPayload
  });

  const created = mapDbRowToGear(Array.isArray(inserted) ? inserted[0] : inserted);
  state.gears.unshift(created);
  safeSetStorage(DEMO_GEARS_KEY, state.gears);
  state.selectedId = created.id;
  state.isCreating = false;

  await pushNotification({
    recipientId: 'all_renters',
    recipientRole: 'renter',
    title: 'New Equipment Posted',
    message: `${state.currentUser.name} posted "${created.title}" for ₱${created.dailyRate}/day.`,
    gearId: created.id
  });

  return created;
}

export async function updateGear(id, rawInput) {
  if (!state.currentUser) {
    throw new Error('Authentication required. Please log in first.');
  }

  const clean = validateGearInput(rawInput);
  const existing = state.gears.find((g) => String(g.id) === String(id));
  if (!existing) throw new Error('Gear listing not found.');

  if (!canManageGear(state.currentUser, existing)) {
    throw new Error('Forbidden (403): only the equipment owner can edit this listing.');
  }

  const imageUrl =
    String(rawInput.imageUrl || '').trim() ||
    existing.imageUrl ||
    './assets/camera-sample.jpeg';

  const dbPayload = {
    title: clean.title,
    category: clean.category,
    daily_rate: Number(clean.dailyRate),
    deposit: Number(clean.deposit || 0),
    condition: clean.condition,
    available_from: clean.availableFrom,
    description: clean.description || '',
    image_url: imageUrl
  };

  const updatedRows = await supabaseRest('gears', {
    method: 'PATCH',
    query: `id=eq.${encodeURIComponent(id)}`,
    body: dbPayload
  });

  const updated = mapDbRowToGear(
    Array.isArray(updatedRows) && updatedRows[0] ? updatedRows[0] : { ...existing, ...dbPayload }
  );
  const idx = state.gears.findIndex((g) => String(g.id) === String(id));
  if (idx !== -1) {
    state.gears[idx] = updated;
    safeSetStorage(DEMO_GEARS_KEY, state.gears);
  }
  state.editingId = null;

  const targetRenterId = updated.renterId || 'all_renters';
  await pushNotification({
    recipientId: targetRenterId,
    recipientRole: 'renter',
    title: 'Equipment Updated by Owner',
    message: `${state.currentUser.name} updated "${updated.title}".`,
    gearId: updated.id
  });

  return updated;
}

export async function deleteGear(id) {
  if (!state.currentUser) {
    throw new Error('Authentication required. Please log in first.');
  }

  const target = state.gears.find((g) => String(g.id) === String(id));
  if (!target) throw new Error('Gear listing not found.');

  if (!canManageGear(state.currentUser, target)) {
    throw new Error('Forbidden (403): only the equipment owner can delete this listing.');
  }

  await supabaseRest('gears', {
    method: 'DELETE',
    query: `id=eq.${encodeURIComponent(id)}`
  });

  state.gears = state.gears.filter((g) => String(g.id) !== String(id));
  safeSetStorage(DEMO_GEARS_KEY, state.gears);

  if (String(state.selectedId) === String(id)) {
    state.selectedId = state.gears[0]?.id ?? null;
  }
  if (String(state.editingId) === String(id)) {
    state.editingId = null;
  }
}

export async function rentGear(id) {
  if (!state.currentUser) throw new Error('Please log in first to rent equipment.');

  const days = Number(state.calcInput.rentalDays);
  if (!Number.isInteger(days) || days < 1 || days > 30) {
    throw new Error('Rental days must be between 1 and 30.');
  }

  const freshRows = await supabaseRest('gears', {
    method: 'GET',
    query: `id=eq.${encodeURIComponent(id)}&select=*`
  });
  const freshRow = Array.isArray(freshRows) ? freshRows[0] : null;
  if (!freshRow) throw new Error('Equipment listing not found.');
  const gear = mapDbRowToGear(freshRow);

  if (String(gear.ownerId) === String(state.currentUser.id)) {
    throw new Error('You cannot rent your own equipment.');
  }
  if (gear.status === 'Rented Out') {
    throw new Error('This equipment was just rented out by another student.');
  }

  const estimate = computeSelectedEstimate();
  const rentalTotal =
    estimate?.totalDue ??
    estimate?.totalPayable ??
    estimate?.grandTotal ??
    Number(gear.dailyRate) * days + Number(gear.deposit || 0);
  const returnDate = computeReturnDate(gear.availableFrom, days);

  const updatedRows = await supabaseRest('gears', {
    method: 'PATCH',
    query: `id=eq.${encodeURIComponent(id)}`,
    body: {
      status: 'Rented Out',
      renter_id: Number(state.currentUser.id),
      renter_name: state.currentUser.name,
      rental_days: days,
      return_date: returnDate,
      rental_total: Number(rentalTotal)
    }
  });

  await supabaseRest('rental_transactions', {
    method: 'POST',
    body: {
      gear_id: Number(gear.id),
      renter_id: Number(state.currentUser.id),
      owner_id: Number(gear.ownerId),
      rental_days: days,
      late_days: 0,
      daily_rate: Number(gear.dailyRate),
      deposit: Number(gear.deposit || 0),
      late_fee: 0,
      total_amount: Number(rentalTotal),
      start_date: gear.availableFrom || new Date().toISOString().slice(0, 10),
      return_date: returnDate,
      status: 'Active'
    }
  }).catch(() => {});

  const updated = mapDbRowToGear(
    Array.isArray(updatedRows) && updatedRows[0] ? updatedRows[0] : gear
  );
  const idx = state.gears.findIndex((g) => String(g.id) === String(id));
  if (idx !== -1) {
    state.gears[idx] = updated;
    safeSetStorage(DEMO_GEARS_KEY, state.gears);
  }

  await pushNotification({
    recipientId: gear.ownerId,
    recipientRole: 'owner',
    title: 'New Rental Request',
    message: `${state.currentUser.name} requested to rent "${gear.title}" for ${days} day(s) (Return: ${returnDate}).`,
    gearId: gear.id
  });

  return updated;
}

export async function returnGear(id) {
  if (!state.currentUser) throw new Error('Please log in first.');

  const gear = state.gears.find((g) => String(g.id) === String(id));
  if (!gear) throw new Error('Equipment listing not found.');

  if (!canManageGear(state.currentUser, gear)) {
    throw new Error('Forbidden (403): only the equipment owner can mark this item as returned.');
  }

  const previousRenterId = gear.renterId;
  const gearTitle = gear.title;
  const gearId = gear.id;

  const updatedRows = await supabaseRest('gears', {
    method: 'PATCH',
    query: `id=eq.${encodeURIComponent(id)}`,
    body: {
      status: 'Available',
      renter_id: null,
      renter_name: null,
      rental_days: null,
      return_date: null,
      rental_total: null
    }
  });

  await supabaseRest('rental_transactions', {
    method: 'PATCH',
    query: `gear_id=eq.${encodeURIComponent(id)}&status=eq.Active`,
    body: {
      status: 'Returned',
      actual_returned_at: new Date().toISOString()
    }
  }).catch(() => {});

  const updated = mapDbRowToGear(
    Array.isArray(updatedRows) && updatedRows[0] ? updatedRows[0] : gear
  );
  const idx = state.gears.findIndex((g) => String(g.id) === String(id));
  if (idx !== -1) {
    state.gears[idx] = updated;
    safeSetStorage(DEMO_GEARS_KEY, state.gears);
  }

  if (previousRenterId) {
    await pushNotification({
      recipientId: previousRenterId,
      recipientRole: 'renter',
      title: 'Equipment Return Confirmed',
      message: `${state.currentUser.name} confirmed the return of "${gearTitle}". Deposit clearance complete.`,
      gearId
    });
  }

  return updated;
}

export function restoreSession() {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    state.token = parsed.token || null;
    state.currentUser = parsed.user || null;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

export async function authenticate({ mode, role = 'renter', name, email, password }) {
  const cleanEmail = String(email ?? '').trim().toLowerCase();
  const cleanPassword = String(password ?? '');

  if (!cleanEmail.includes('@')) {
    throw new Error('Valid email is required.');
  }
  if (cleanPassword.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  if (mode === 'register') {
    const cleanName = String(name ?? '').trim();
    if (cleanName.length < 2) {
      throw new Error('Full name must be at least 2 characters.');
    }

    const existing = await supabaseRest('users', {
      method: 'GET',
      query: `email=eq.${encodeURIComponent(cleanEmail)}&select=id`
    });

    if (Array.isArray(existing) && existing.length > 0) {
      throw new Error('Email is already registered.');
    }

    const cleanRole = role === 'owner' ? 'owner' : 'renter';
    const inserted = await supabaseRest('users', {
      method: 'POST',
      body: {
        name: cleanName,
        email: cleanEmail,
        password: cleanPassword,
        role: cleanRole
      }
    });

    const createdUser = Array.isArray(inserted) ? inserted[0] : inserted;
    const publicUser = {
      id: createdUser.id,
      name: createdUser.name,
      email: createdUser.email,
      role: createdUser.role
    };
    const data = { token: 'supabase-session-token', user: publicUser };
    state.token = data.token;
    state.currentUser = publicUser;
    safeSetStorage(AUTH_STORAGE_KEY, data);
    return data;
  }

  let found = null;
  try {
    const rows = await supabaseRest('users', {
      method: 'GET',
      query: `email=eq.${encodeURIComponent(cleanEmail)}&select=id,name,email,password,role&limit=1`
    });
    const matched = Array.isArray(rows) ? rows[0] : null;
    if (matched && matched.password === cleanPassword) {
      found = matched;
    } else if (!matched) {
      // Fall back to seed demo accounts only when Supabase users table is completely empty
      const anyUser = await supabaseRest('users', {
        method: 'GET',
        query: 'select=id&limit=1'
      });
      if (Array.isArray(anyUser) && anyUser.length === 0) {
        found = SEED_DEMO_USERS.find(
          (u) => String(u.email).toLowerCase() === cleanEmail && u.password === cleanPassword
        );
      }
    }
  } catch {
    const users = await fetchSyncedUsers();
    found = users.find(
      (u) => String(u.email).toLowerCase() === cleanEmail && u.password === cleanPassword
    );
  }

  if (!found) {
    throw new Error('Invalid email or password. Please register first if you have no account.');
  }

  const publicUser = {
    id: found.id,
    name: found.name,
    email: found.email,
    role: found.role === 'owner' ? 'owner' : 'renter'
  };
  const data = { token: 'supabase-session-token', user: publicUser };
  state.token = data.token;
  state.currentUser = publicUser;
  safeSetStorage(AUTH_STORAGE_KEY, data);
  return data;
}

export function logout() {
  state.token = null;
  state.currentUser = null;
  state.editingId = null;
  state.isCreating = false;
  localStorage.removeItem(AUTH_STORAGE_KEY);
}
