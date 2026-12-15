import * as model from './model.js';
import { showLogoutConfirm } from './logout.js';
import { initNotifications, syncNotificationsUI } from './notification.js';

let activeTab = 'All';
let searchText = '';

function renderHeaderAuth() {
    const navAuthLink = document.querySelector('#nav-auth-link');
    if (!navAuthLink) return;

    if (model.state.currentUser) {
        const firstName = model.state.currentUser.name.split(' ')[0];
        const roleTag = model.state.currentUser.role === 'owner' ? 'Owner' : 'Renter';
        navAuthLink.innerHTML = `<span>Logout (${firstName} &bull; ${roleTag})</span>`;
        navAuthLink.href = '#';
        navAuthLink.onclick = (e) => {
            e.preventDefault();
            showLogoutConfirm(() => {
                model.logout();
                window.location.href = './login.html?mode=login';
            });
        };
    }
}

function showFeedback(message, isError = false) {
    const box = document.querySelector('#requests-page-feedback');
    if (!box) return;
    box.textContent = message;
    box.className = `feedback-banner ${isError ? 'feedback-error' : 'feedback-success'}`;
    box.classList.remove('hidden');
}

function openReceiptModal(txn) {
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
    modal.innerHTML = `
    <div class="gs-receipt-sheet" role="dialog" aria-modal="true" aria-labelledby="receipt-heading">
      <div class="gs-receipt-header">
        <div>
          <span class="gs-receipt-brand">GearShare Campus Rental</span>
          <h3 id="receipt-heading">Official Rental Receipt</h3>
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
        ${Number(txn.lateFee) > 0
            ? `<div class="receipt-line"><span>Late Return Fee</span><span>₱${Number(txn.lateFee).toFixed(2)}</span></div>`
            : ''
        }
        <div class="receipt-line receipt-grand-total">
          <span>Total Amount</span>
          <span>₱${Number(txn.totalAmount).toFixed(2)}</span>
        </div>
      </div>

      <p class="gs-receipt-note">
        ${txn.status === 'Returned'
            ? 'Item returned in good condition and confirmed by the equipment owner.'
            : txn.status === 'Active'
                ? 'Present this digital receipt to the equipment owner during campus handoff and return.'
                : txn.status === 'Pending'
                    ? 'This is a temporary request slip. Official confirmation updates automatically once accepted by the owner.'
                    : 'This rental request was declined by the equipment owner.'
        }
      </p>

      <div class="gs-receipt-actions">
        <button type="button" class="btn-primary" id="btn-print-receipt">Print / Save PDF</button>
        <button type="button" class="btn-secondary" id="btn-close-receipt">Close</button>
      </div>
    </div>
  `;

    const closeModal = () => modal.remove();
    modal.querySelector('.gs-receipt-close').addEventListener('click', closeModal);
    modal.querySelector('#btn-close-receipt').addEventListener('click', closeModal);
    modal.querySelector('#btn-print-receipt').addEventListener('click', () => window.print());
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });

    document.body.appendChild(modal);
}

function renderPage() {
    const user = model.state.currentUser;
    if (!user) return;

    const isOwner = user.role === 'owner';

    const eyebrow = document.querySelector('#req-role-eyebrow');
    const heading = document.querySelector('#req-page-heading');
    const subtitle = document.querySelector('#req-page-subtitle');

    if (eyebrow) eyebrow.textContent = isOwner ? 'Equipment Owner Portal' : 'Student Renter History';
    if (heading) heading.textContent = isOwner ? 'Incoming Rental Requests & History' : 'My Rental Requests & History';
    if (subtitle) {
        subtitle.textContent = isOwner
            ? 'Review every student who requested your gear, accept or decline pending requests, confirm returns, and print receipts.'
            : 'Track all equipment you requested to rent, check approval status, and view or print your official receipts.';
    }

    const userTxns = (model.state.transactions || []).filter((t) =>
        isOwner ? String(t.ownerId) === String(user.id) : String(t.renterId) === String(user.id)
    );

    const pendingCount = userTxns.filter((t) => t.status === 'Pending').length;
    const activeCount = userTxns.filter((t) => t.status === 'Active').length;
    const returnedCount = userTxns.filter((t) => t.status === 'Returned').length;
    const declinedCount = userTxns.filter((t) => t.status === 'Declined').length;

    const statsEl = document.querySelector('#req-stats-grid');
    if (statsEl) {
        statsEl.innerHTML = `
      <div class="req-stat-card">
        <span class="req-stat-label">Total Records</span>
        <strong class="req-stat-value">${userTxns.length}</strong>
      </div>
      <div class="req-stat-card stat-pending">
        <span class="req-stat-label">Pending Approval</span>
        <strong class="req-stat-value">${pendingCount}</strong>
      </div>
      <div class="req-stat-card stat-active">
        <span class="req-stat-label">Currently Rented Out</span>
        <strong class="req-stat-value">${activeCount}</strong>
      </div>
      <div class="req-stat-card stat-returned">
        <span class="req-stat-label">Returned &amp; Cleared</span>
        <strong class="req-stat-value">${returnedCount}</strong>
      </div>
    `;
    }

    const tabsEl = document.querySelector('#req-page-tabs');
    if (tabsEl) {
        const tabConfig = [
            { key: 'All', label: 'All History', count: userTxns.length },
            { key: 'Pending', label: 'Pending', count: pendingCount },
            { key: 'Active', label: 'Rented Out', count: activeCount },
            { key: 'Returned', label: 'Returned', count: returnedCount },
            { key: 'Declined', label: 'Declined', count: declinedCount }
        ];

        tabsEl.innerHTML = tabConfig
            .map(
                (tab) => `
        <button
          type="button"
          class="gs-req-tab ${activeTab === tab.key ? 'active' : ''}"
          data-tab="${tab.key}"
        >
          ${tab.label} (${tab.count})
        </button>
      `
            )
            .join('');

        tabsEl.querySelectorAll('[data-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                activeTab = btn.dataset.tab;
                renderPage();
            });
        });
    }

    const q = searchText.trim().toLowerCase();
    const filtered = userTxns.filter((t) => {
        const matchesTab = activeTab === 'All' || t.status === activeTab;
        const matchesQuery =
            !q ||
            String(t.gearTitle).toLowerCase().includes(q) ||
            String(t.renterName).toLowerCase().includes(q) ||
            String(t.ownerName).toLowerCase().includes(q) ||
            String(t.receiptCode).toLowerCase().includes(q);
        return matchesTab && matchesQuery;
    });

    const listEl = document.querySelector('#requests-history-list');
    if (!listEl) return;

    if (filtered.length === 0) {
        listEl.innerHTML = `
      <div class="req-empty-state">
        <h3>No rental records found</h3>
        <p>${userTxns.length === 0
                ? 'There are no rental requests or transactions recorded yet.'
                : 'No records match your selected filter or search term.'
            }</p>
        <a href="./index.html" class="btn-primary">Browse Available Gear</a>
      </div>
    `;
        return;
    }

    listEl.innerHTML = filtered
        .map((t) => {
            const matchedGear = model.state.gears.find((g) => String(g.id) === String(t.gearId));
            const thumbUrl = matchedGear?.imageUrl || './assets/camera-sample.jpg';
            const category = matchedGear?.category || 'Campus Equipment';
            const condition = matchedGear?.condition || 'Good';

            const statusLabel =
                t.status === 'Pending'
                    ? 'Pending Owner Approval'
                    : t.status === 'Active'
                        ? 'Rented Out (Approved)'
                        : t.status === 'Returned'
                            ? 'Returned • Deposit Cleared'
                            : 'Declined by Owner';

            const statusClass =
                t.status === 'Pending'
                    ? 'status-pending'
                    : t.status === 'Active'
                        ? 'status-rented'
                        : t.status === 'Returned'
                            ? 'status-available'
                            : 'status-declined';

            const requestedDate = new Date(t.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });

            return `
        <article class="req-history-card card-status-${t.status.toLowerCase()}">
          <div class="req-card-media">
            <img src="${thumbUrl}" alt="${t.gearTitle}" class="req-item-thumb" />
            <span class="badge-category">${category}</span>
          </div>

          <div class="req-card-content">
            <div class="req-card-header">
              <div>
                <div class="req-badges-row">
                  <span class="status-pill ${statusClass}">${statusLabel}</span>
                  <span class="req-receipt-tag">${t.receiptCode}</span>
                </div>
                <h3 class="req-item-title">${t.gearTitle}</h3>
              </div>
              <div class="req-price-box">
                <span class="req-price-label">Total Payable</span>
                <strong class="req-price-amount">₱${Number(t.totalAmount).toFixed(2)}</strong>
              </div>
            </div>

            <div class="req-details-grid">
              <div class="req-detail-cell">
                <span class="cell-label">${isOwner ? 'Requested By (Renter)' : 'Equipment Owner'}</span>
                <strong>${isOwner ? t.renterName : t.ownerName}</strong>
              </div>
              <div class="req-detail-cell">
                <span class="cell-label">Date Requested</span>
                <strong>${requestedDate}</strong>
              </div>
              <div class="req-detail-cell">
                <span class="cell-label">Rental Duration</span>
                <strong>${t.rentalDays} day(s) &bull; ₱${Number(t.dailyRate).toFixed(2)}/day</strong>
              </div>
              <div class="req-detail-cell">
                <span class="cell-label">Expected Return Date</span>
                <strong>${t.returnDate || 'TBD'}</strong>
              </div>
              <div class="req-detail-cell">
                <span class="cell-label">Refundable Deposit</span>
                <strong>₱${Number(t.deposit).toFixed(2)}</strong>
              </div>
              <div class="req-detail-cell">
                <span class="cell-label">Item Condition</span>
                <strong>${condition}</strong>
              </div>
            </div>

            <div class="req-card-footer">
              ${isOwner && t.status === 'Pending'
                    ? `
                    <button type="button" class="btn-accept" data-req-action="approve" data-gear-id="${t.gearId}">
                      Accept Request
                    </button>
                    <button type="button" class="btn-decline" data-req-action="decline" data-gear-id="${t.gearId}">
                      Decline Request
                    </button>
                  `
                    : ''
                }
              ${isOwner && t.status === 'Active'
                    ? `
                    <button type="button" class="btn-confirm-return" data-req-action="return" data-gear-id="${t.gearId}">
                      Confirm Return
                    </button>
                  `
                    : ''
                }
              <button
                type="button"
                class="${t.status === 'Active' || t.status === 'Returned' ? 'btn-receipt-primary' : 'btn-receipt-outline'}"
                data-view-receipt="${t.id}"
              >
                ${t.status === 'Active' || t.status === 'Returned' ? 'View Official Receipt' : 'View Request Slip'}
              </button>
            </div>
          </div>
        </article>
      `;
        })
        .join('');

    listEl.querySelectorAll('[data-view-receipt]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const txn = userTxns.find((item) => String(item.id) === String(btn.dataset.viewReceipt));
            if (txn) openReceiptModal(txn);
        });
    });

    listEl.querySelectorAll('[data-req-action]').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const action = btn.dataset.reqAction;
            const gearId = btn.dataset.gearId;
            btn.disabled = true;
            try {
                if (action === 'approve') {
                    await model.approveRentRequest(gearId);
                    showFeedback('Rental request accepted! Renter has been notified and Official Receipt is active.');
                } else if (action === 'decline') {
                    await model.declineRentRequest(gearId);
                    showFeedback('Rental request declined and renter has been notified.');
                } else if (action === 'return') {
                    await model.returnGear(gearId);
                    showFeedback('Equipment return confirmed! Deposit cleared and receipt updated.');
                }
                renderPage();
                await syncNotificationsUI({ showToasts: false });
            } catch (err) {
                btn.disabled = false;
                showFeedback(err.message, true);
            }
        });
    });
}

async function init() {
    model.restoreSession();
    if (!model.state.currentUser) {
        window.location.href = './login.html?mode=login';
        return;
    }

    renderHeaderAuth();
    initNotifications({
        onSelectGear: () => {
            window.location.href = './index.html';
        },
        onDataChanged: renderPage
    });

    const searchInput = document.querySelector('#req-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            searchText = e.target.value;
            renderPage();
        });
    }

    try {
        await model.loadGears();
        renderPage();
        await syncNotificationsUI({ showToasts: true });
    } catch (err) {
        showFeedback(err.message, true);
    }
}

init();