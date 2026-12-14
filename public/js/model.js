import { validateGearInput, computeRentalBreakdown, computeReturnDate } from './logic.js';

const AUTH_STORAGE_KEY = 'gearshare_auth_v1';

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
    const matchesSearch = !q || item.title.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
    const matchesCat = state.categoryFilter === 'All' || item.category === state.categoryFilter;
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
  state.gears = await apiFetch('/api/gears');
  if (state.gears.length > 0 && !getSelectedGear()) {
    state.selectedId = state.gears[0].id;
  }
  return state.gears;
}

export async function createGear(rawInput) {
  const clean = validateGearInput(rawInput);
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
  await apiFetch(`/api/gears/${id}`, { method: 'DELETE' });
  state.gears = state.gears.filter((g) => String(g.id) !== String(id));
  if (String(state.selectedId) === String(id)) state.selectedId = state.gears[0]?.id ?? null;
  if (String(state.editingId) === String(id)) state.editingId = null;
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
