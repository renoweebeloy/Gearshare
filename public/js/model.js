import { validateGearInput, computeRentalBreakdown, computeReturnDate } from './logic.js';

const AUTH_STORAGE_KEY = 'gearshare_auth_v1';
const DEMO_GEARS_KEY = 'gearshare_demo_gears_v1';
const IS_STATIC_DEMO =
  window.location.hostname.includes('github.io') ||
  window.location.port === '5500' ||
  window.location.port === '5501' ||
  window.location.protocol === 'file:';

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
    ownerId: 1,
    ownerName: 'Alice Santos'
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
    imageUrl: './assets/camera-sample.jpg',
    ownerId: 1,
    ownerName: 'Alice Santos'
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
    imageUrl: './assets/camera-sample.jpg',
    ownerId: 2,
    ownerName: 'Bob Reyes'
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
    imageUrl: './assets/camera-sample.jpg',
    ownerId: 2,
    ownerName: 'Bob Reyes'
  }
];

export const state = {
  gears: [],
  selectedId: null,
  editingId: null,
  searchQuery: '',
  categoryFilter: 'All',
  calcInput: { rentalDays: 2, lateDays: 0 },
  currentUser: null,
  token: null,
  authMode: 'login'
};

function getDemoGears() {
  const saved = localStorage.getItem(DEMO_GEARS_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem(DEMO_GEARS_KEY);
    }
  }
  localStorage.setItem(DEMO_GEARS_KEY, JSON.stringify(SEED_DEMO_GEARS));
  return [...SEED_DEMO_GEARS];
}

function saveDemoGears(list) {
  localStorage.setItem(DEMO_GEARS_KEY, JSON.stringify(list));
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
    return matchesSearch && matchesCat;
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
    state.gears = getDemoGears();
  } else {
    state.gears = await apiFetch('/api/gears');
  }

  if (state.gears.length > 0 && !getSelectedGear()) {
    state.selectedId = state.gears[0].id;
  }
  return state.gears;
}

export async function createGear(rawInput) {
  const clean = validateGearInput(rawInput);

  if (IS_STATIC_DEMO) {
    if (!state.currentUser) {
      throw new Error('Authentication required. Please log in first.');
    }
    const created = {
      id: Date.now(),
      ...clean,
      imageUrl: './assets/camera-sample.jpg',
      ownerId: state.currentUser.id,
      ownerName: state.currentUser.name
    };
    state.gears.unshift(created);
    saveDemoGears(state.gears);
    state.selectedId = created.id;
    return created;
  }

  const created = await apiFetch('/api/gears', {
    method: 'POST',
    body: JSON.stringify(clean)
  });
  state.gears.unshift(created);
  state.selectedId = created.id;
  return created;
}

export async function updateGear(id, rawInput) {
  const clean = validateGearInput(rawInput);

  if (IS_STATIC_DEMO) {
    if (!state.currentUser) {
      throw new Error('Authentication required. Please log in first.');
    }
    const idx = state.gears.findIndex((g) => String(g.id) === String(id));
    if (idx === -1) throw new Error('Gear listing not found.');
    if (String(state.gears[idx].ownerId) !== String(state.currentUser.id)) {
      throw new Error('Forbidden (403): you can only edit your own equipment listings.');
    }
    state.gears[idx] = { ...state.gears[idx], ...clean };
    saveDemoGears(state.gears);
    state.editingId = null;
    return state.gears[idx];
  }

  const updated = await apiFetch(`/api/gears/${id}`, {
    method: 'PUT',
    body: JSON.stringify(clean)
  });
  const idx = state.gears.findIndex((g) => String(g.id) === String(id));
  if (idx !== -1) state.gears[idx] = updated;
  state.editingId = null;
  return updated;
}

export async function deleteGear(id) {
  if (IS_STATIC_DEMO) {
    if (!state.currentUser) {
      throw new Error('Authentication required. Please log in first.');
    }
    const target = state.gears.find((g) => String(g.id) === String(id));
    if (!target) throw new Error('Gear listing not found.');
    if (String(target.ownerId) !== String(state.currentUser.id)) {
      throw new Error('Forbidden (403): you can only delete your own equipment listings.');
    }
    state.gears = state.gears.filter((g) => String(g.id) !== String(id));
    saveDemoGears(state.gears);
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

export async function authenticate({ mode, name, email, password }) {
  if (IS_STATIC_DEMO) {
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    if (!cleanEmail.includes('@')) {
      throw new Error('Valid email is required.');
    }
    if (String(password ?? '').length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    let user;
    if (cleanEmail === 'alice@gearshare.local') {
      user = { id: 1, name: 'Alice Santos', email: cleanEmail };
    } else if (cleanEmail === 'bob@gearshare.local') {
      user = { id: 2, name: 'Bob Reyes', email: cleanEmail };
    } else {
      const displayName =
        mode === 'register' && String(name ?? '').trim().length >= 2
          ? String(name).trim()
          : cleanEmail.split('@')[0];
      user = { id: Date.now(), name: displayName, email: cleanEmail };
    }

    const data = { token: 'demo-static-token', user };
    state.token = data.token;
    state.currentUser = data.user;
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
    return data;
  }

  const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
  const payload = mode === 'register' ? { name, email, password } : { email, password };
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
  localStorage.removeItem(AUTH_STORAGE_KEY);
}