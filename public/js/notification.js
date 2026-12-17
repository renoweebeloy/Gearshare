import * as model from './model.js';

const SEEN_TOASTS_KEY = 'gearshare_seen_notifs_v1';
let selectGearCallback = null;
let dataChangedCallback = null;
let pollTimer = null;
let isPolling = false;
let latestTransactions = [];

function getSeenToastIds() {
  try {
    const raw = sessionStorage.getItem(SEEN_TOASTS_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveSeenToastIds(set) {
  try {
    sessionStorage.setItem(SEEN_TOASTS_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore storage quota errors
  }
}

function formatTimeAgo(isoString) {
  if (!isoString) return 'Just now';
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return 'Just now';
  const diffSec = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

function getActiveTransactions() {
  if (Array.isArray(model.state.transactions)) {
    return model.state.transactions;
  }
  return latestTransactions;
}

async function refreshTransactions() {
  if (typeof model.loadRentalTransactions !== 'function') {
    return getActiveTransactions();
  }

  try {
    const rows = await model.loadRentalTransactions();
    latestTransactions = Array.isArray(rows) ? rows : [];
    return latestTransactions;
  } catch (err) {
    console.warn('Skipped transactions refresh:', err.message);
    return getActiveTransactions();
  }
}

function ensureHeaderButtons() {
  const authLink = document.querySelector('#nav-auth-link');
  const nav =
    authLink?.parentElement ||
    document.querySelector('.main-nav, header nav, nav');
  if (!nav) return null;

  const isOnRequestsPage = window.location.pathname.endsWith('requests.html');

  let reqWrap = document.querySelector('#requests-nav-wrap');
  if (!reqWrap) {
    reqWrap = document.createElement('div');
    reqWrap.id = 'requests-nav-wrap';
    reqWrap.className = 'requests-nav-wrap';
    reqWrap.style.display = 'none';
    reqWrap.innerHTML = `
      <a
        href="./requests.html"
        id="nav-requests-btn"
        class="nav-link nav-requests-btn ${isOnRequestsPage ? 'active-nav-pill' : ''}"
        title="Open Rental Requests and History page"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        <span id="nav-requests-label">Rental Requests</span>
        <span id="nav-requests-badge" class="nav-requests-badge" style="display: none;">0</span>
      </a>
    `;

    if (authLink && authLink.parentNode === nav) {
      nav.insertBefore(reqWrap, authLink);
    } else {
      nav.appendChild(reqWrap);
    }

    reqWrap.querySelector('#nav-requests-btn').addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = './requests.html';
    });
  }

  let bellWrap = document.querySelector('#notif-nav-wrap');
  if (!bellWrap) {
    bellWrap = document.createElement('div');
    bellWrap.id = 'notif-nav-wrap';
    bellWrap.className = 'notif-nav-wrap';
    bellWrap.style.display = 'none';
    bellWrap.innerHTML = `
      <button
        type="button"
        id="nav-notif-btn"
        class="nav-bell-btn"
        aria-label="Notifications"
        aria-expanded="false"
        title="Notifications"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 2a2 2 0 0 0-2 2v.34A7.002 7.002 0 0 0 5 11v5l-2 2v1h18v-1l-2-2v-5a7.002 7.002 0 0 0-5-6.66V4a2 2 0 0 0-2-2zm-2.5 18a2.5 2.5 0 0 0 5 0h-5z"/>
        </svg>
        <span id="nav-notif-badge" class="nav-bell-badge" style="display: none;">0</span>
      </button>

      <div id="notif-dropdown" class="notif-dropdown hidden" role="region" aria-label="Notifications list">
        <div class="notif-dropdown-header">
          <strong>Notifications</strong>
          <div class="notif-header-actions">
            <button type="button" id="notif-mark-all-btn" class="notif-link-btn">Mark all read</button>
            <button type="button" id="notif-clear-btn" class="notif-link-btn">Clear</button>
          </div>
        </div>
        <div id="notif-list" class="notif-list"></div>
      </div>
    `;

    if (authLink && authLink.parentNode === nav) {
      nav.insertBefore(bellWrap, authLink);
    } else {
      nav.appendChild(bellWrap);
    }

    const bellBtn = bellWrap.querySelector('#nav-notif-btn');
    const dropdown = bellWrap.querySelector('#notif-dropdown');

    bellBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = dropdown.classList.contains('hidden');
      dropdown.classList.toggle('hidden', !willOpen);
      bellBtn.setAttribute('aria-expanded', String(willOpen));
    });

    bellWrap.querySelector('#notif-mark-all-btn').addEventListener('click', async (e) => {
      e.stopPropagation();
      await model.markAllNotificationsRead();
      await syncNotificationsUI({ showToasts: false });
    });

    bellWrap.querySelector('#notif-clear-btn').addEventListener('click', async (e) => {
      e.stopPropagation();
      await model.clearUserNotifications();
      await syncNotificationsUI({ showToasts: false });
    });

    document.addEventListener('click', (e) => {
      if (!bellWrap.contains(e.target)) {
        dropdown.classList.add('hidden');
        bellBtn.setAttribute('aria-expanded', 'false');
      }
    });
  }

  return { reqWrap, bellWrap };
}

function updateRequestsBadge() {
  const reqWrap = document.querySelector('#requests-nav-wrap');
  const user = model.state.currentUser;
  if (!reqWrap || !user) return;

  const isOwner = user.role === 'owner';
  const reqLabel = reqWrap.querySelector('#nav-requests-label');
  const reqBadge = reqWrap.querySelector('#nav-requests-badge');
  if (reqLabel) {
    reqLabel.textContent = isOwner ? 'Rental Requests' : 'My Requests';
  }

  const relevantTxns = getActiveTransactions().filter((t) =>
    isOwner ? String(t.ownerId) === String(user.id) : String(t.renterId) === String(user.id)
  );
  const pendingCount = relevantTxns.filter((t) => t.status === 'Pending').length;
  const totalCount = isOwner ? pendingCount : relevantTxns.length;

  if (reqBadge) {
    if (totalCount > 0) {
      reqBadge.textContent = totalCount > 9 ? '9+' : String(totalCount);
      reqBadge.style.display = 'inline-block';
    } else {
      reqBadge.style.display = 'none';
    }
  }
}

function showPopupToast(notif) {
  let container = document.querySelector('#notif-toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'notif-toast-container';
    container.className = 'notif-toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = 'notif-toast-card';
  toast.innerHTML = `
    <div class="notif-toast-icon" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2a2 2 0 0 0-2 2v.34A7.002 7.002 0 0 0 5 11v5l-2 2v1h18v-1l-2-2v-5a7.002 7.002 0 0 0-5-6.66V4a2 2 0 0 0-2-2zm-2.5 18a2.5 2.5 0 0 0 5 0h-5z"/>
      </svg>
    </div>
    <div class="notif-toast-body">
      <div class="notif-toast-title">${notif.title || 'GearShare Notification'}</div>
      <div class="notif-toast-msg">${notif.message}</div>
    </div>
    <button type="button" class="notif-toast-close" aria-label="Close notification">&times;</button>
  `;

  const dismiss = () => {
    toast.classList.add('notif-toast-hide');
    setTimeout(() => toast.remove(), 220);
  };

  toast.querySelector('.notif-toast-close').addEventListener('click', (e) => {
    e.stopPropagation();
    dismiss();
  });

  toast.addEventListener('click', async () => {
    await model.markNotificationRead(notif.id);
    await syncNotificationsUI({ showToasts: false });
    if (notif.gearId && typeof selectGearCallback === 'function') {
      selectGearCallback(notif.gearId);
    }
    dismiss();
  });

  container.appendChild(toast);
  setTimeout(dismiss, 5500);
}

export async function syncNotificationsUI({ showToasts = true } = {}) {
  const els = ensureHeaderButtons();
  if (!els) return;
  const { reqWrap, bellWrap } = els;

  const user = model.state.currentUser;
  if (!user) {
    reqWrap.style.display = 'none';
    bellWrap.style.display = 'none';
    return;
  }

  reqWrap.style.display = 'inline-flex';
  bellWrap.style.display = 'inline-flex';
  updateRequestsBadge();

  let items = [];
  try {
    items = await model.loadUserNotifications();
  } catch {
    items = [];
  }

  const unreadItems = items.filter((n) => !n.isRead);
  const badge = bellWrap.querySelector('#nav-notif-badge');
  const listEl = bellWrap.querySelector('#notif-list');

  if (badge) {
    if (unreadItems.length > 0) {
      badge.textContent = unreadItems.length > 9 ? '9+' : String(unreadItems.length);
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }
  }

  if (listEl) {
    if (items.length === 0) {
      listEl.innerHTML = `<p class="notif-empty">No notifications yet.</p>`;
    } else {
      listEl.innerHTML = items
        .map(
          (n) => `
          <button
            type="button"
            class="notif-item ${n.isRead ? '' : 'unread'}"
            data-notif-id="${n.id}"
            data-gear-id="${n.gearId ?? ''}"
          >
            <div class="notif-item-top">
              <span class="notif-item-title">${n.title || 'Update'}</span>
              <span class="notif-item-time">${formatTimeAgo(n.createdAt)}</span>
            </div>
            <p class="notif-item-msg">${n.message}</p>
          </button>
        `
        )
        .join('');

      listEl.querySelectorAll('.notif-item').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const notifId = btn.dataset.notifId;
          const gearId = btn.dataset.gearId;
          await model.markNotificationRead(notifId);
          await syncNotificationsUI({ showToasts: false });
          bellWrap.querySelector('#notif-dropdown')?.classList.add('hidden');
          if (gearId && typeof selectGearCallback === 'function') {
            selectGearCallback(gearId);
          }
        });
      });
    }
  }

  if (showToasts && unreadItems.length > 0) {
    const seen = getSeenToastIds();
    let updatedSeen = false;
    for (const item of unreadItems) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        updatedSeen = true;
        showPopupToast(item);
      }
    }
    if (updatedSeen) {
      saveSeenToastIds(seen);
    }
  }
}

export function initNotifications({ onSelectGear, onDataChanged } = {}) {
  selectGearCallback = onSelectGear || null;
  dataChangedCallback = onDataChanged || null;
  ensureHeaderButtons();

  if (model.state.currentUser) {
    Promise.allSettled([
      refreshTransactions(),
      syncNotificationsUI({ showToasts: true })
    ]).then(() => updateRequestsBadge());
  } else {
    syncNotificationsUI({ showToasts: false });
  }

  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    if (isPolling || !model.state.currentUser) return;
    isPolling = true;
    try {
      await Promise.allSettled([
        refreshTransactions(),
        syncNotificationsUI({ showToasts: true })
      ]);
      updateRequestsBadge();
      if (typeof dataChangedCallback === 'function') {
        await dataChangedCallback();
      }
    } finally {
      isPolling = false;
    }
  }, 12000);
}
