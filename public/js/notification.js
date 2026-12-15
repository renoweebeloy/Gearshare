import * as model from './model.js';

const SEEN_TOASTS_KEY = 'gearshare_seen_notifs_v1';
let selectGearCallback = null;
let pollTimer = null;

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
    const diffSec = Math.max(1, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    return `${diffDay}d ago`;
}

function ensureBellElements() {
    const nav = document.querySelector('.main-nav');
    const authLink = document.querySelector('#nav-auth-link');
    if (!nav) return null;

    let wrap = document.querySelector('#notif-nav-wrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.id = 'notif-nav-wrap';
        wrap.className = 'notif-nav-wrap hidden';
        wrap.innerHTML = `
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
        <span id="nav-notif-badge" class="nav-bell-badge hidden">0</span>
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
            nav.insertBefore(wrap, authLink);
        } else {
            nav.appendChild(wrap);
        }

        const bellBtn = wrap.querySelector('#nav-notif-btn');
        const dropdown = wrap.querySelector('#notif-dropdown');

        bellBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const willOpen = dropdown.classList.contains('hidden');
            dropdown.classList.toggle('hidden', !willOpen);
            bellBtn.setAttribute('aria-expanded', String(willOpen));
        });

        wrap.querySelector('#notif-mark-all-btn').addEventListener('click', async (e) => {
            e.stopPropagation();
            await model.markAllNotificationsRead();
            await syncNotificationsUI({ showToasts: false });
        });

        wrap.querySelector('#notif-clear-btn').addEventListener('click', async (e) => {
            e.stopPropagation();
            await model.clearUserNotifications();
            await syncNotificationsUI({ showToasts: false });
        });

        document.addEventListener('click', (e) => {
            if (!wrap.contains(e.target)) {
                dropdown.classList.add('hidden');
                bellBtn.setAttribute('aria-expanded', 'false');
            }
        });
    }

    return wrap;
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
    const wrap = ensureBellElements();
    if (!wrap) return;

    const user = model.state.currentUser;
    if (!user) {
        wrap.classList.add('hidden');
        return;
    }

    wrap.classList.remove('hidden');

    let items = [];
    try {
        items = await model.loadUserNotifications();
    } catch {
        items = [];
    }

    const unreadItems = items.filter((n) => !n.isRead);
    const badge = wrap.querySelector('#nav-notif-badge');
    const listEl = wrap.querySelector('#notif-list');

    if (badge) {
        if (unreadItems.length > 0) {
            badge.textContent = unreadItems.length > 9 ? '9+' : String(unreadItems.length);
            badge.classList.remove('hidden');
        } else {
            badge.classList.add('hidden');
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
                    wrap.querySelector('#notif-dropdown')?.classList.add('hidden');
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

export function initNotifications({ onSelectGear } = {}) {
    selectGearCallback = onSelectGear || null;
    ensureBellElements();
    syncNotificationsUI({ showToasts: true });

    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(() => {
        if (model.state.currentUser) {
            syncNotificationsUI({ showToasts: true });
        }
    }, 5000);
}