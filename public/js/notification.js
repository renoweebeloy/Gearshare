import * as model from './model.js';

const SEEN_TOASTS_KEY = 'gearshare_seen_notifs_v1';
let selectGearCallback = null;
let dataChangedCallback = null;
let pollTimer = null;
let activeModalFilter = 'All';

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

function ensureHeaderButtons() {
  const authLink = document.querySelector('#nav-auth-link');
  const nav =
    authLink?.parentElement ||
    document.querySelector('.main-nav, header nav, nav');
  if (!nav) return null;

  // 1. NEW BUTTON: View All Rental Requests & Renters
  let reqWrap = document.querySelector('#requests-nav-wrap');
  if (!reqWrap) {
    reqWrap = document.createElement('div');
    reqWrap.id = 'requests-nav-wrap';
    reqWrap.className = 'requests-nav-wrap';
    reqWrap.style.display = 'none';
    reqWrap.innerHTML = `
      <button
        type="button"
        id="nav-requests-btn"
        class="nav-requests-btn"
        title="View all rental requests and renters"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        <span id="nav-requests-label">Rental Requests</span>
        <span id="nav-requests-badge" class="nav-requests-badge" style="display: none;">0</span>
      </button>
    `;

    if (authLink && authLink.parentNode === nav) {
      nav.insertBefore(reqWrap, authLink);
    } else {
      nav.appendChild(reqWrap);
    }

    reqWrap.querySelector('#nav-requests-btn').addEventListener('click', async () => {
      await model.loadRentalTransactions();
      openAllRequestsModal();
    });
  }

  // 2. CIRCULAR NOTIFICATION BELL BUTTON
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

function openReceiptFromModal(txn) {
  document.querySelector('#gs-receipt-modal')?.remove();

  const rentalSubtotal = Number(txn.dailyRate) * Number(txn.rentalDays);
  const statusBadgeText =
    txn.status === 'Pending'
      ? 'PENDING OWNER APPROVAL'
      : txn.status === 'Active'
        ? 'APPROVED • OFFICIAL RECEIPT'
        : txn.status === 'Returned'
          ? 'RETURNED • DEPOSIT CLEARED'
          : 'REQUEST DECLINED';

  const modal = document.createElement('div');
  modal.id = 'gs-receipt-modal';
  modal.className = 'gs-receipt-backdrop';
  modal.style.zIndex = '10050';
  modal.innerHTML = `
    <div class="gs-receipt-sheet" role="dialog" aria-modal="true">
      <div class="gs-receipt-header">
        <div>
          <span class="gs-receipt-brand">GearShare Campus Rental</span>
          <h3>Official Rental Receipt</h3>
        </div>
        <button type="button" class="gs-receipt-close" aria-label="Close receipt">&times;</button>
      </div>
      <div class="gs-receipt-status-bar status-${txn.status.toLowerCase()}">
        ${statusBadgeText}
      </div>
      <div class="gs-receipt-meta">
        <div><span>Receipt No.:</span> <strong>${txn.receiptCode}</strong></div>
        <div><span>Date Issued:</span> <strong>${new Date(txn.createdAt).toLocaleDateString()}</strong></div>
        <div><span>Equipment:</span> <strong>${txn.gearTitle}</strong></div>
        <div><span>Owner:</span> <strong>${txn.ownerName}</strong></div>
        <div><span>Renter:</span> <strong>${txn.renterName}</strong></div>
        <div><span>Rental Period:</span> <strong>${txn.rentalDays} day(s) (Due: ${txn.returnDate || 'TBD'})</strong></div>
      </div>
      <div class="gs-receipt-breakdown">
        <div class="receipt-line">
          <span>Daily Rate (₱${Number(txn.dailyRate).toFixed(2)} &times; ${txn.rentalDays} day/s)</span>
          <span>₱${rentalSubtotal.toFixed(2)}</span>
        </div>
        <div class="receipt-line">
          <span>Refundable Security Deposit</span>
          <span>₱${Number(txn.deposit).toFixed(2)}</span>
        </div>
        <div class="receipt-line receipt-grand-total">
          <span>Total Amount</span>
          <span>₱${Number(txn.totalAmount).toFixed(2)}</span>
        </div>
      </div>
      <div class="gs-receipt-actions">
        <button type="button" class="btn-primary" id="btn-print-receipt-modal">Print / Save PDF</button>
        <button type="button" class="btn-secondary" id="btn-close-receipt-modal">Close</button>
      </div>
    </div>
  `;

  const close = () => modal.remove();
  modal.querySelector('.gs-receipt-close').addEventListener('click', close);
  modal.querySelector('#btn-close-receipt-modal').addEventListener('click', close);
  modal.querySelector('#btn-print-receipt-modal').addEventListener('click', () => window.print());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  document.body.appendChild(modal);
}

export function openAllRequestsModal() {
  const user = model.state.currentUser;
  if (!user) return;

  document.querySelector('#gs-all-requests-modal')?.remove();

  const isOwner = user.role === 'owner';
  const allTxns = (model.state.transactions || []).filter((t) =>
    isOwner ? String(t.ownerId) === String(user.id) : String(t.renterId) === String(user.id)
  );

  const filteredTxns =
    activeModalFilter === 'All'
      ? allTxns
      : allTxns.filter((t) => t.status === activeModalFilter);

  const modal = document.createElement('div');
  modal.id = 'gs-all-requests-modal';
  modal.className = 'gs-requests-backdrop';
  modal.innerHTML = `
    <div class="gs-requests-dialog" role="dialog" aria-modal="true" aria-labelledby="all-req-title">
      <div class="gs-requests-header">
        <div>
          <span class="gs-receipt-brand">${isOwner ? 'Owner Management' : 'Student Renter Log'}</span>
          <h3 id="all-req-title">${isOwner ? 'All Rental Requests & Renters' : 'My Rental Requests & Receipts'}</h3>
        </div>
        <button type="button" class="gs-receipt-close" id="btn-close-all-req">&times;</button>
      </div>

      <div class="gs-req-tabs">
        ${['All', 'Pending', 'Active', 'Returned', 'Declined']
          .map((tab) => {
            const label = tab === 'Active' ? 'Rented Out' : tab;
            const count = tab === 'All' ? allTxns.length : allTxns.filter((t) => t.status === tab).length;
            return `
              <button
                type="button"
                class="gs-req-tab ${activeModalFilter === tab ? 'active' : ''}"
                data-filter-tab="${tab}"
              >
                ${label} (${count})
              </button>
            `;
          })
          .join('')}
      </div>

      <div id="gs-req-modal-feedback" class="gs-req-feedback hidden"></div>

      <div class="gs-req-modal-list">
        ${
          filteredTxns.length === 0
            ? `<p class="notif-empty">No rental records found under "${activeModalFilter === 'Active' ? 'Rented Out' : activeModalFilter}".</p>`
            : filteredTxns
                .map((t) => {
                  const statusText =
                    t.status === 'Pending'
                      ? 'Pending Approval'
                      : t.status === 'Active'
                        ? 'Rented Out (Approved)'
                        : t.status === 'Returned'
                          ? 'Returned • Cleared'
                          : 'Declined';
                  const statusClass =
                    t.status === 'Pending'
                      ? 'status-pending'
                      : t.status === 'Active'
                        ? 'status-rented'
                        : t.status === 'Returned'
                          ? 'status-available'
                          : 'status-declined';

                  return `
                    <div class="gs-req-modal-card">
                      <div class="req-card-top">
                        <div>
                          <span class="status-pill ${statusClass}">${statusText}</span>
                          <h4 class="req-gear-title">${t.gearTitle}</h4>
                        </div>
                        <span class="req-receipt-tag">${t.receiptCode}</span>
                      </div>
                      <div class="req-meta-grid">
                        <div><strong>${isOwner ? 'Renter' : 'Owner'}:</strong> ${isOwner ? t.renterName : t.ownerName}</div>
                        <div><strong>Duration:</strong> ${t.rentalDays} day(s)</div>
                        <div><strong>Return Due:</strong> ${t.returnDate || 'TBD'}</div>
                        <div><strong>Total:</strong> ₱${Number(t.totalAmount).toFixed(2)}</div>
                      </div>
                      <div class="req-card-actions">
                        ${
                          isOwner && t.status === 'Pending'
                            ? `
                              <button type="button" class="btn-accept" data-modal-action="approve" data-gear-id="${t.gearId}">Accept Request</button>
                              <button type="button" class="btn-decline" data-modal-action="decline" data-gear-id="${t.gearId}">Decline</button>
                            `
                            : ''
                        }
                        ${
                          isOwner && t.status === 'Active'
                            ? `<button type="button" class="btn-confirm-return" data-modal-action="return" data-gear-id="${t.gearId}">Confirm Return</button>`
                            : ''
                        }
                        <button type="button" class="btn-receipt-outline" data-modal-receipt="${t.id}">
                          ${t.status === 'Active' || t.status === 'Returned' ? 'View Official Receipt' : 'View Request Slip'}
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>
    </div>
  `;

  const closeModal = () => modal.remove();
  modal.querySelector('#btn-close-all-req').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  modal.querySelectorAll('[data-filter-tab]').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      activeModalFilter = tabBtn.dataset.filterTab;
      openAllRequestsModal();
    });
  });

  modal.querySelectorAll('[data-modal-receipt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const txn = allTxns.find((item) => String(item.id) === String(btn.dataset.modalReceipt));
      if (txn) openReceiptFromModal(txn);
    });
  });

  modal.querySelectorAll('[data-modal-action]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const action = btn.dataset.modalAction;
      const gearId = btn.dataset.gearId;
      btn.disabled = true;
      try {
        if (action === 'approve') await model.approveRentRequest(gearId);
        if (action === 'decline') await model.declineRentRequest(gearId);
        if (action === 'return') await model.returnGear(gearId);

        await syncNotificationsUI({ showToasts: false });
        if (typeof dataChangedCallback === 'function') {
          dataChangedCallback();
        }
        openAllRequestsModal();
      } catch (err) {
        btn.disabled = false;
        const fb = modal.querySelector('#gs-req-modal-feedback');
        if (fb) {
          fb.textContent = err.message;
          fb.classList.remove('hidden');
        }
      }
    });
  });

  document.body.appendChild(modal);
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

  const isOwner = user.role === 'owner';
  const reqLabel = reqWrap.querySelector('#nav-requests-label');
  const reqBadge = reqWrap.querySelector('#nav-requests-badge');
  if (reqLabel) {
    reqLabel.textContent = isOwner ? 'Rental Requests' : 'My Requests';
  }

  const relevantTxns = (model.state.transactions || []).filter((t) =>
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
  syncNotificationsUI({ showToasts: true });

  if (pollTimer) clearInterval(pollTimer);
  pollTimer = setInterval(async () => {
    if (model.state.currentUser) {
      await model.loadRentalTransactions();
      await syncNotificationsUI({ showToasts: true });
    }
  }, 5000);
}