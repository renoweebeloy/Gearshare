import { validateGearInput, computeRentalBreakdown, computeReturnDate } from './logic.js';

const CLOUD_DB_URL = 'https://gearshare-sync-default-rtdb.asia-southeast1.firebasedatabase.app';

const AUTH_STORAGE_KEY = 'gearshare_auth_v1';
const DEMO_GEARS_KEY = 'gearshare_demo_gears_v1';
const DEMO_USERS_KEY = 'gearshare_demo_users_v1';
const DEMO_NOTIFS_KEY = 'gearshare_demo_notifs_v1';

const HAS_CLOUD_SYNC =
  CLOUD_DB_URL.startsWith('https://') && !CLOUD_DB_URL.includes('PASTE_YOUR_FIREBASE_URL');

const IS_STATIC_DEMO =
  HAS_CLOUD_SYNC ||
  window.location.hostname.includes('github.io') ||
  window.location.port === '5500' ||
  window.location.port === '5501' ||
  window.location.protocol === 'file:';

const SEED_DEMO_USERS = [
  {
    id: 1,
    name: 'Admin GearShare',
    email: 'admin@gearshare.local',
    password: 'admin123',
    role: 'admin'
  },
  {
    id: 2,
    name: 'Alice Santos',
    email: 'alice@gearshare.local',
    password: 'password123',
    role: 'owner'
  },
  {
    id: 3,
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
    imageUrl: './assets/camera-sample.jpg',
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
    imageUrl: './assets/camera-sample.jpg',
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
    id: 6,
    title: 'GoPro HERO11 Black Action Cam',
    category: 'Camera & Video',
    dailyRate: 280,
    deposit: 800,
    condition: 'Good',
    availableFrom: '2026-12-16',
    description: 'Waterproof action camera with chest mount and extra rechargeable battery.',
    imageUrl: './assets/camera-sample.jpg',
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
    id: 7,
    title: 'Ulanzi MT-44 Extendable Tripod',
    category: 'Camera & Video',
    dailyRate: 90,
    deposit: 200,
    condition: 'Like New',
    availableFrom: '2026-12-15',
    description: 'Lightweight phone and camera tripod extending up to 146cm with built-in phone holder.',
    imageUrl: './assets/tripod-sample.jpg',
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
    id: 8,
    title: 'LED Ring Light & Desk Stand Set',
    category: 'Audio & Lighting',
    dailyRate: 150,
    deposit: 300,
    condition: 'Like New',
    availableFrom: '2026-12-16',
    description: '10-inch dimmable ring light with adjustable stand for video shoots and demos.',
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
    id: 9,
    title: 'Casio fx-570EX ClassWiz Calculator',
    category: 'Academic & Lab',
    dailyRate: 50,
    deposit: 150,
    condition: 'Like New',
    availableFrom: '2026-12-15',
    description: 'High-resolution LCD scientific calculator with spreadsheet and matrix functions.',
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
    id: 10,
    title: 'TI-84 Plus Graphing Calculator',
    category: 'Academic & Lab',
    dailyRate: 100,
    deposit: 400,
    condition: 'Good',
    availableFrom: '2026-12-17',
    description: 'Programmable graphing calculator with USB cable for calculus and statistics.',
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
    id: 11,
    title: 'Arduino Uno R3 & Breadboard Starter Kit',
    category: 'Academic & Lab',
    dailyRate: 120,
    deposit: 350,
    condition: 'Like New',
    availableFrom: '2026-12-15',
    description: 'Includes Arduino Uno board, 830-point breadboard, jumper wires, LEDs, and sensors.',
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
    id: 12,
    title: 'Digital Multimeter & Soldering Lab Kit',
    category: 'Academic & Lab',
    dailyRate: 100,
    deposit: 300,
    condition: 'Good',
    availableFrom: '2026-12-16',
    description: 'Hardware troubleshooting kit with digital multimeter, 60W soldering iron, and stand.',
    imageUrl: './assets/calculator-sample.jpg',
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

export function canManageGear(user, gear) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!gear) return user.role === 'owner';
  return String(gear.ownerId) === String(user.id);
}

function normalizeGear(item) {
  return {
    ...item,
    imageUrl: item.imageUrl || './assets/camera-sample.jpg',
    status: item.status || 'Available',
    renterId: item.renterId ?? null,
    renterName: item.renterName ?? null,
    rentalDays: item.rentalDays ?? null,
    returnDate: item.returnDate ?? null,
    rentalTotal: item.rentalTotal ?? null
  };
}

async function cloudGet(path) {
  const cleanBase = CLOUD_DB_URL.replace(/\/+$/, '');
  const res = await fetch(`${cleanBase}/${path}.json`);
  if (!res.ok) throw new Error(`Cloud sync read error (${res.status})`);
  return res.json();
}

async function cloudPut(path, payload) {
  const cleanBase = CLOUD_DB_URL.replace(/\/+$/, '');
  const res = await fetch(`${cleanBase}/${path}.json`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`Cloud sync write error (${res.status})`);
  return res.json();
}

async function fetchRawNotifications() {
  if (HAS_CLOUD_SYNC) {
    try {
      const data = await cloudGet('notifications');
      if (!data) return [];
      const list = (Array.isArray(data) ? data : Object.values(data)).filter(Boolean);
      localStorage.setItem(DEMO_NOTIFS_KEY, JSON.stringify(list));
      return list;
    } catch {
      // Fallback to localStorage if offline
    }
  }
  try {
    const saved = localStorage.getItem(DEMO_NOTIFS_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function persistRawNotifications(list) {
  const trimmed = list.slice(0, 60);
  localStorage.setItem(DEMO_NOTIFS_KEY, JSON.stringify(trimmed));
  if (HAS_CLOUD_SYNC) {
    try {
      await cloudPut('notifications', trimmed);
    } catch {
      // Keep local cache if offline
    }
  }
}

async function pushNotification({ recipientId, recipientRole, title, message, gearId }) {
  const list = await fetchRawNotifications();
  const entry = {
    id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    recipientId: recipientId ?? null,
    recipientRole: recipientRole || 'all',
    senderId: state.currentUser?.id ?? null,
    title: title || 'GearShare Update',
    message,
    gearId: gearId ?? null,
    createdAt: new Date().toISOString(),
    readBy: [],
    hiddenBy: []
  };
  list.unshift(entry);
  await persistRawNotifications(list);
  return entry;
}

function isNotificationForUser(notif, user) {
  if (!notif || !user) return false;
  const hiddenBy = Array.isArray(notif.hiddenBy) ? notif.hiddenBy : [];
  if (hiddenBy.some((id) => String(id) === String(user.id))) return false;
  if (String(notif.senderId) === String(user.id)) return false;

  if (user.role === 'admin') {
    return (
      String(notif.recipientId) === String(user.id) ||
      notif.recipientRole === 'owner' ||
      notif.recipientRole === 'admin'
    );
  }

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
  let changed = false;
  for (const n of all) {
    if (String(n.id) === String(notifId)) {
      const readBy = Array.isArray(n.readBy) ? n.readBy : [];
      if (!readBy.some((id) => String(id) === String(user.id))) {
        readBy.push(user.id);
        n.readBy = readBy;
        changed = true;
      }
    }
  }
  if (changed) {
    await persistRawNotifications(all);
  }
}

export async function markAllNotificationsRead() {
  const user = state.currentUser;
  if (!user) return;
  const all = await fetchRawNotifications();
  let changed = false;
  for (const n of all) {
    if (isNotificationForUser(n, user)) {
      const readBy = Array.isArray(n.readBy) ? n.readBy : [];
      if (!readBy.some((id) => String(id) === String(user.id))) {
        readBy.push(user.id);
        n.readBy = readBy;
        changed = true;
      }
    }
  }
  if (changed) {
    await persistRawNotifications(all);
  }
}

export async function clearUserNotifications() {
  const user = state.currentUser;
  if (!user) return;
  const all = await fetchRawNotifications();
  let changed = false;
  for (const n of all) {
    if (isNotificationForUser(n, user)) {
      const hiddenBy = Array.isArray(n.hiddenBy) ? n.hiddenBy : [];
      if (!hiddenBy.some((id) => String(id) === String(user.id))) {
        hiddenBy.push(user.id);
        n.hiddenBy = hiddenBy;
        changed = true;
      }
    }
  }
  if (changed) {
    await persistRawNotifications(all);
  }
}

async function fetchSyncedGears() {
  if (HAS_CLOUD_SYNC) {
    const data = await cloudGet('gears');
    if (!data) {
      const seeded = SEED_DEMO_GEARS.map(normalizeGear);
      await cloudPut('gears', seeded);
      return seeded;
    }

    const list = (Array.isArray(data) ? data : Object.values(data))
      .filter(Boolean)
      .map(normalizeGear);

    let added = false;
    for (const seedItem of SEED_DEMO_GEARS) {
      if (!list.some((g) => String(g.id) === String(seedItem.id))) {
        list.push(normalizeGear(seedItem));
        added = true;
      }
    }

    if (added) {
      await cloudPut('gears', list);
    }

    return list;
  }

  let localList = [];
  const saved = localStorage.getItem(DEMO_GEARS_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        localList = parsed.map(normalizeGear);
      }
    } catch {
      localStorage.removeItem(DEMO_GEARS_KEY);
    }
  }

  let added = false;
  for (const seedItem of SEED_DEMO_GEARS) {
    if (!localList.some((g) => String(g.id) === String(seedItem.id))) {
      localList.push(normalizeGear(seedItem));
      added = true;
    }
  }

  if (added) {
    localStorage.setItem(DEMO_GEARS_KEY, JSON.stringify(localList));
  }

  return localList;
}

async function persistSyncedGears(list) {
  const clean = list.map(normalizeGear);
  if (HAS_CLOUD_SYNC) {
    await cloudPut('gears', clean);
  } else {
    localStorage.setItem(DEMO_GEARS_KEY, JSON.stringify(clean));
  }
}

async function fetchSyncedUsers() {
  let users = [];
  if (HAS_CLOUD_SYNC) {
    const data = await cloudGet('users');
    if (data) {
      users = (Array.isArray(data) ? data : Object.values(data)).filter(Boolean);
    }
  } else {
    const saved = localStorage.getItem(DEMO_USERS_KEY);
    if (saved) {
      try {
        users = JSON.parse(saved);
        if (!Array.isArray(users)) users = [];
      } catch {
        users = [];
      }
    }
  }

  let updated = false;
  for (const seedUser of SEED_DEMO_USERS) {
    if (!users.some((u) => u.email === seedUser.email)) {
      users.push(seedUser);
      updated = true;
    }
  }

  if (updated) {
    await persistSyncedUsers(users);
  }
  return users;
}

async function persistSyncedUsers(users) {
  if (HAS_CLOUD_SYNC) {
    await cloudPut('users', users);
  } else {
    localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));
  }
}

async function apiFetch(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;

  const res = await fetch(url, { ...options, headers });
  if (res.status === 204) return null;

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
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
  if (IS_STATIC_DEMO) {
    state.gears = await fetchSyncedGears();
  } else {
    const rows = await apiFetch('/api/gears');
    state.gears = rows.map(normalizeGear);
  }

  if (state.gears.length > 0 && !getSelectedGear()) {
    state.selectedId = state.gears[0].id;
  }
  return state.gears;
}

export async function createGear(rawInput) {
  if (!state.currentUser) {
    throw new Error('Authentication required. Please log in as Admin or Owner.');
  }
  if (state.currentUser.role === 'renter') {
    throw new Error('Student Renter accounts cannot post equipment.');
  }

  const clean = validateGearInput(rawInput);
  const imageUrl = String(rawInput.imageUrl || '').trim() || './assets/camera-sample.jpg';

  if (IS_STATIC_DEMO) {
    const latest = await fetchSyncedGears();
    const created = normalizeGear({
      id: Date.now(),
      ...clean,
      imageUrl,
      ownerId: state.currentUser.id,
      ownerName: state.currentUser.name,
      status: 'Available'
    });
    latest.unshift(created);
    await persistSyncedGears(latest);
    state.gears = latest;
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

  const created = await apiFetch('/api/gears', {
    method: 'POST',
    body: JSON.stringify({ ...clean, imageUrl })
  });
  const normalized = normalizeGear(created);
  state.gears.unshift(normalized);
  state.selectedId = normalized.id;
  state.isCreating = false;
  return normalized;
}

export async function updateGear(id, rawInput) {
  if (!state.currentUser) {
    throw new Error('Authentication required. Please log in first.');
  }

  const clean = validateGearInput(rawInput);

  if (IS_STATIC_DEMO) {
    const latest = await fetchSyncedGears();
    const idx = latest.findIndex((g) => String(g.id) === String(id));
    if (idx === -1) throw new Error('Gear listing not found.');

    if (!canManageGear(state.currentUser, latest[idx])) {
      throw new Error('Forbidden (403): only Admin or the equipment owner can edit this listing.');
    }

    const imageUrl =
      String(rawInput.imageUrl || '').trim() ||
      latest[idx].imageUrl ||
      './assets/camera-sample.jpg';

    latest[idx] = { ...latest[idx], ...clean, imageUrl };
    await persistSyncedGears(latest);
    state.gears = latest;
    state.editingId = null;

    const targetRenterId = latest[idx].renterId || 'all_renters';
    await pushNotification({
      recipientId: targetRenterId,
      recipientRole: 'renter',
      title: 'Equipment Updated by Owner',
      message: `${state.currentUser.name} updated "${latest[idx].title}".`,
      gearId: latest[idx].id
    });

    return state.gears[idx];
  }

  const idx = state.gears.findIndex((g) => String(g.id) === String(id));
  if (idx === -1) throw new Error('Gear listing not found.');
  const imageUrl =
    String(rawInput.imageUrl || '').trim() ||
    state.gears[idx].imageUrl ||
    './assets/camera-sample.jpg';

  const updated = await apiFetch(`/api/gears/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ ...clean, imageUrl })
  });
  state.gears[idx] = normalizeGear(updated);
  state.editingId = null;
  return state.gears[idx];
}

export async function deleteGear(id) {
  if (!state.currentUser) {
    throw new Error('Authentication required. Please log in first.');
  }

  if (IS_STATIC_DEMO) {
    const latest = await fetchSyncedGears();
    const target = latest.find((g) => String(g.id) === String(id));
    if (!target) throw new Error('Gear listing not found.');

    if (!canManageGear(state.currentUser, target)) {
      throw new Error('Forbidden (403): only Admin or the equipment owner can delete this listing.');
    }

    const remaining = latest.filter((g) => String(g.id) !== String(id));
    await persistSyncedGears(remaining);
    state.gears = remaining;
  } else {
    await apiFetch(`/api/gears/${id}`, { method: 'DELETE' });
    state.gears = state.gears.filter((g) => String(g.id) !== String(id));
  }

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

  if (IS_STATIC_DEMO) {
    const latest = await fetchSyncedGears();
    const idx = latest.findIndex((g) => String(g.id) === String(id));
    if (idx === -1) throw new Error('Equipment listing not found.');
    const gear = latest[idx];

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

    latest[idx] = {
      ...gear,
      status: 'Rented Out',
      renterId: state.currentUser.id,
      renterName: state.currentUser.name,
      rentalDays: days,
      returnDate,
      rentalTotal
    };
    await persistSyncedGears(latest);
    state.gears = latest;

    await pushNotification({
      recipientId: gear.ownerId,
      recipientRole: 'owner',
      title: 'New Rental Request',
      message: `${state.currentUser.name} requested to rent "${gear.title}" for ${days} day(s) (Return: ${returnDate}).`,
      gearId: gear.id
    });

    return state.gears[idx];
  }

  const updated = await apiFetch(`/api/gears/${id}/rent`, {
    method: 'POST',
    body: JSON.stringify({ rentalDays: days })
  });
  const idx = state.gears.findIndex((g) => String(g.id) === String(id));
  if (idx !== -1) state.gears[idx] = normalizeGear(updated);
  return state.gears[idx];
}

export async function returnGear(id) {
  if (!state.currentUser) throw new Error('Please log in first.');

  if (IS_STATIC_DEMO) {
    const latest = await fetchSyncedGears();
    const idx = latest.findIndex((g) => String(g.id) === String(id));
    if (idx === -1) throw new Error('Equipment listing not found.');

    if (!canManageGear(state.currentUser, latest[idx])) {
      throw new Error('Forbidden (403): only Admin or the equipment owner can mark this item as returned.');
    }

    const previousRenterId = latest[idx].renterId;
    const gearTitle = latest[idx].title;
    const gearId = latest[idx].id;

    latest[idx] = {
      ...latest[idx],
      status: 'Available',
      renterId: null,
      renterName: null,
      rentalDays: null,
      returnDate: null,
      rentalTotal: null
    };
    await persistSyncedGears(latest);
    state.gears = latest;

    if (previousRenterId) {
      await pushNotification({
        recipientId: previousRenterId,
        recipientRole: 'renter',
        title: 'Equipment Return Confirmed',
        message: `${state.currentUser.name} confirmed the return of "${gearTitle}". Deposit clearance complete.`,
        gearId
      });
    }

    return state.gears[idx];
  }

  const updated = await apiFetch(`/api/gears/${id}/return`, {
    method: 'POST'
  });
  const idx = state.gears.findIndex((g) => String(g.id) === String(id));
  if (idx !== -1) state.gears[idx] = normalizeGear(updated);
  return state.gears[idx];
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
  if (IS_STATIC_DEMO) {
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    const cleanPassword = String(password ?? '');
    if (!cleanEmail.includes('@')) {
      throw new Error('Valid email is required.');
    }
    if (cleanPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const users = await fetchSyncedUsers();

    if (mode === 'register') {
      const cleanName = String(name ?? '').trim();
      if (cleanName.length < 2) {
        throw new Error('Full name must be at least 2 characters.');
      }
      if (users.some((u) => u.email === cleanEmail)) {
        throw new Error('Email is already registered.');
      }
      const cleanRole = role === 'admin' ? 'admin' : role === 'owner' ? 'owner' : 'renter';
      const newUser = {
        id: Date.now(),
        name: cleanName,
        email: cleanEmail,
        password: cleanPassword,
        role: cleanRole
      };
      users.push(newUser);
      await persistSyncedUsers(users);

      const publicUser = {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role
      };
      const data = { token: 'demo-static-token', user: publicUser };
      state.token = data.token;
      state.currentUser = publicUser;
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
      return data;
    }

    const found = users.find(
      (u) => u.email === cleanEmail && u.password === cleanPassword
    );
    if (!found) {
      throw new Error('Invalid email or password. Please register first if you have no account.');
    }

    const publicUser = {
      id: found.id,
      name: found.name,
      email: found.email,
      role: found.role || 'renter'
    };
    const data = { token: 'demo-static-token', user: publicUser };
    state.token = data.token;
    state.currentUser = publicUser;
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
    return data;
  }

  const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
  const payload = mode === 'register' ? { name, email, password, role } : { email, password };
  const data = await apiFetch(endpoint, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  state.token = data.token;
  state.currentUser = data.user;
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
  return data;
}

export function logout() {
  state.token = null;
  state.currentUser = null;
  state.editingId = null;
  state.isCreating = false;
  localStorage.removeItem(AUTH_STORAGE_KEY);
}