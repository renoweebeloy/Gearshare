const SUPABASE_URL = 'https://zymifvriwgzsamtmicyz.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp5bWlmdnJpd2d6c2FtdG1pY3l6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTczMDYyNjgsImV4cCI6MjExMjg4MjI2OH0.mQGdY6f5_nqD4WqAG9_DnzycXkfoKNtpL5KxxGihqkI';

const AUTH_STORAGE_KEY = 'gearshare_auth_v1';
const DEMO_GEARS_KEY = 'gearshare_demo_gears_v1';
const DEMO_TXNS_KEY = 'gearshare_demo_txns_v1';

let currentUser = null;
let allGears = [];
let allTransactions = [];
let activeTab = 'All';
let searchText = '';

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSavedUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.user || null;
  } catch {
    return null;
  }
}

async function supabaseRest(table, { method = 'GET', query = '', body = null } = {}) {
  const endpoint = `${SUPABASE_URL}/rest/v1/${table}${query ? `?${query}` : ''}`;
  const res = await fetch(endpoint, {
    method,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation'
    },
    body: body ? JSON.stringify(body) : null
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Database error (${res.status})`);
  }
  return data;
}

function showFeedback(message, isError = false) {
  const box = document.querySelector('#requests-page-feedback');
  if (!box) return;
  box.textContent = message;
  box.className = isError ? 'error-msg' : 'success-msg';
  box.classList.remove('hidden');
}

async function loadAllData() {
  // 1. Load gears from Supabase (with localStorage fallback)
  try {
    const gearRows = await supabaseRest('gears', {
      method: 'GET',
      query: 'select=*&order=id.asc'
    });
    allGears = (Array.isArray(gearRows) ? gearRows : []).map((row) => ({
      id: row.id,
      title: row.title,
      category: row.category || 'Campus Equipment',
      dailyRate: Number(row.daily_rate ?? row.dailyRate ?? 0),
      deposit: Number(row.deposit ?? 0),
      condition: row.condition || 'Good',
      availableFrom: row.available_from ?? row.availableFrom ?? '',
      imageUrl: row.image_url || row.imageUrl || './assets/camera-sample.jpeg',
      ownerId: row.owner_id ?? row.ownerId ?? 1,
      ownerName: row.owner_name ?? row.ownerName ?? 'Alice Santos',
      status: row.status || 'Available',
      renterId: row.renter_id ?? row.renterId ?? null,
      renterName: row.renter_name ?? row.renterName ?? null,
      rentalDays: row.rental_days ?? row.rentalDays ?? null,
      returnDate: row.return_date ?? row.returnDate ?? null,
      rentalTotal: row.rental_total != null ? Number(row.rental_total) : null
    }));
  } catch {
    try {
      const saved = JSON.parse(localStorage.getItem(DEMO_GEARS_KEY) || '[]');
      allGears = Array.isArray(saved) ? saved : [];
    } catch {
      allGears = [];
    }
  }

  // 2. Load rental_transactions from Supabase (with localStorage fallback)
  try {
    const txnRows = await supabaseRest('rental_transactions', {
      method: 'GET',
      query: 'select=*&order=created_at.desc&limit=100'
    });
    allTransactions = (Array.isArray(txnRows) ? txnRows : []).map((row) => {
      const days = Number(row.rental_days ?? row.rentalDays ?? 1);
      const rate = Number(row.daily_rate ?? row.dailyRate ?? 0);
      const deposit = Number(row.deposit ?? 0);
      const lateFee = Number(row.late_fee ?? row.lateFee ?? 0);
      const matchedGear = allGears.find((g) => String(g.id) === String(row.gear_id ?? row.gearId));

      return {
        id: row.id,
        receiptCode:
          row.receipt_code ||
          row.receiptCode ||
          `GS-${new Date().getFullYear()}-${String(row.id || 1).padStart(4, '0')}`,
        gearId: row.gear_id ?? row.gearId,
        gearTitle: row.gear_title || row.gearTitle || matchedGear?.title || `Equipment #${row.gear_id}`,
        renterId: row.renter_id ?? row.renterId,
        renterName: row.renter_name || row.renterName || matchedGear?.renterName || 'Student Renter',
        ownerId: row.owner_id ?? row.ownerId ?? matchedGear?.ownerId ?? 1,
        ownerName: row.owner_name || row.ownerName || matchedGear?.ownerName || 'Alice Santos',
        rentalDays: days,
        dailyRate: rate,
        deposit,
        lateFee,
        totalAmount: Number(row.total_amount ?? row.totalAmount ?? rate * days + deposit + lateFee),
        returnDate: row.return_date || row.returnDate || matchedGear?.returnDate || 'TBD',
        status: row.status || 'Pending',
        createdAt: row.created_at || row.createdAt || new Date().toISOString()
      };
    });
  } catch {
    try {
      const savedTxns = JSON.parse(localStorage.getItem(DEMO_TXNS_KEY) || '[]');
      allTransactions = Array.isArray(savedTxns) ? savedTxns : [];
    } catch {
      allTransactions = [];
    }
  }
}

function getDisplayRecords() {
  const isOwner = currentUser?.role === 'owner';
  const isRenter = currentUser?.role === 'renter';

  // Filter transactions based on logged-in role (if logged in)
  let records = allTransactions.filter((t) => {
    if (isOwner) return String(t.ownerId) === String(currentUser.id);
    if (isRenter) return String(t.renterId) === String(currentUser.id);
    return true;
  });

  // Also include any gear currently in Pending Request or Rented Out that is not yet in rental_transactions
  const requestedGears = allGears.filter((g) => {
    const isRequested = g.status === 'Pending Request' || g.status === 'Rented Out';
    if (!isRequested) return false;
    if (isOwner) return String(g.ownerId) === String(currentUser.id);
    if (isRenter) return String(g.renterId) === String(currentUser.id);
    return true;
  });

  for (const g of requestedGears) {
    const alreadyExists = records.some(
      (r) =>
        String(r.gearId) === String(g.id) &&
        (r.status === 'Pending' || r.status === 'Active')
    );
    if (!alreadyExists) {
      const days = Number(g.rentalDays || 1);
      const total =
        g.rentalTotal != null
          ? Number(g.rentalTotal)
          : Number(g.dailyRate) * days + Number(g.deposit || 0);
      records.unshift({
        id: `gear_${g.id}`,
        receiptCode: `GS-${new Date().getFullYear()}-${String(g.id).padStart(4, '0')}`,
        gearId: g.id,
        gearTitle: g.title,
        renterId: g.renterId,
        renterName: g.renterName || 'Student Renter',
        ownerId: g.ownerId,
        ownerName: g.ownerName || 'Alice Santos',
        rentalDays: days,
        dailyRate: Number(g.dailyRate),
        deposit: Number(g.deposit || 0),
        lateFee: 0,
        totalAmount: total,
        returnDate: g.returnDate || 'TBD',
        status: g.status === 'Pending Request' ? 'Pending' : 'Active',
        createdAt: new Date().toISOString()
      });
    }
  }

  return records;
}

async function sendNotification({ recipientId, title, message, gearId }) {
  if (!recipientId) return;
  await supabaseRest('notifications', {
    method: 'POST',
    body: {
      id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      recipient_id: String(recipientId),
      recipient_role: 'renter',
      sender_id: currentUser?.id ? Number(currentUser.id) : null,
      title,
      message,
      gear_id: gearId ? Number(gearId) : null,
      read_by: [],
      hidden_by: []
    }
  }).catch(() => { });
}

async function handleAction(action, gearId) {
  const gear = allGears.find((g) => String(g.id) === String(gearId));
  const txn = allTransactions.find(
    (t) =>
      String(t.gearId) === String(gearId) &&
      (t.status === 'Pending' || t.status === 'Active')
  );
  const title = gear?.title || txn?.gearTitle || `Equipment #${gearId}`;
  const renterId = gear?.renterId || txn?.renterId;
  const ownerName = currentUser?.name || gear?.ownerName || 'Equipment Owner';

  if (action === 'approve') {
    await supabaseRest('gears', {
      method: 'PATCH',
      query: `id=eq.${encodeURIComponent(gearId)}`,
      body: { status: 'Rented Out' }
    });
    await supabaseRest('rental_transactions', {
      method: 'PATCH',
      query: `gear_id=eq.${encodeURIComponent(gearId)}&status=eq.Pending`,
      body: { status: 'Active' }
    }).catch(() => { });

    await sendNotification({
      recipientId: renterId,
      title: 'Rental Request Approved!',
      message: `${ownerName} approved your request for "${title}". Your Official Receipt is ready.`,
      gearId
    });
    showFeedback(`Approved request for "${title}"! Status is now Rented Out.`);
  } else if (action === 'decline') {
    await supabaseRest('gears', {
      method: 'PATCH',
      query: `id=eq.${encodeURIComponent(gearId)}`,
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
      query: `gear_id=eq.${encodeURIComponent(gearId)}&status=eq.Pending`,
      body: { status: 'Declined' }
    }).catch(() => { });

    await sendNotification({
      recipientId: renterId,
      title: 'Rental Request Declined',
      message: `${ownerName} declined your rental request for "${title}".`,
      gearId
    });
    showFeedback(`Declined rental request for "${title}".`);
  } else if (action === 'return') {
    await supabaseRest('gears', {
      method: 'PATCH',
      query: `id=eq.${encodeURIComponent(gearId)}`,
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
      query: `gear_id=eq.${encodeURIComponent(gearId)}&status=eq.Active`,
      body: {
        status: 'Returned',
        actual_returned_at: new Date().toISOString()
      }
    }).catch(() => { });

    await sendNotification({
      recipientId: renterId,
      title: 'Equipment Return Confirmed',
      message: `${ownerName} confirmed the return of "${title}". Deposit clearance complete.`,
      gearId
    });
    showFeedback(`Return confirmed for "${title}"! Receipt updated.`);
  }

  await loadAllData();
  renderPage();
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

      <div class="gs-receipt-status-bar status-${escapeHtml(txn.status.toLowerCase())}">
        ${statusBadgeText}
      </div>

      <div class="gs-receipt-meta">
        <div><span>Receipt No.:</span> <strong>${escapeHtml(txn.receiptCode)}</strong></div>
        <div><span>Date Issued:</span> <strong>${new Date(txn.createdAt).toLocaleDateString()}</strong></div>
        <div><span>Equipment:</span> <strong>${escapeHtml(txn.gearTitle)}</strong></div>
        <div><span>Owner:</span> <strong>${escapeHtml(txn.ownerName)}</strong></div>
        <div><span>Renter:</span> <strong>${escapeHtml(txn.renterName)}</strong></div>
        <div><span>Rental Period:</span> <strong>${txn.rentalDays} day(s) (Due: ${escapeHtml(txn.returnDate || 'TBD')})</strong></div>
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

      <p class="gs-receipt-note">
        ${txn.status === 'Returned'
      ? 'Item returned in good condition and confirmed by the equipment owner.'
      : txn.status === 'Active'
        ? 'Present this digital receipt to the equipment owner during campus handoff and return.'
        : txn.status === 'Pending'
          ? 'Waiting for owner approval. Official receipt updates automatically once approved.'
          : 'This rental request was declined by the equipment owner.'
    }
      </p>

      <div class="gs-receipt-actions">
        <button type="button" class="btn btn-primary" id="btn-print-receipt">Print / Save PDF</button>
        <button type="button" class="btn btn-secondary" id="btn-close-receipt">Close</button>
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
  const isOwner = currentUser?.role === 'owner';
  const records = getDisplayRecords();

  const eyebrow = document.querySelector('#req-role-eyebrow');
  const heading = document.querySelector('#req-page-heading');
  const subtitle = document.querySelector('#req-page-subtitle');

  if (eyebrow) {
    eyebrow.textContent = isOwner
      ? `Equipment Owner Portal • ${currentUser.name}`
      : currentUser
        ? `Student Renter History • ${currentUser.name}`
        : 'Campus Rental Records';
  }
  if (heading) {
    heading.textContent = isOwner
      ? 'Incoming Rental Requests & History'
      : 'Rental Requests & History';
  }
  if (subtitle) {
    subtitle.textContent = isOwner
      ? 'Review users who requested to rent your equipment, approve or decline requests, confirm returns, and view receipts.'
      : 'View the equipment you requested to rent, check approval status, and open your official receipts.';
  }

  const pendingCount = records.filter((t) => t.status === 'Pending').length;
  const activeCount = records.filter((t) => t.status === 'Active').length;
  const returnedCount = records.filter((t) => t.status === 'Returned').length;
  const declinedCount = records.filter((t) => t.status === 'Declined').length;

  const statsEl = document.querySelector('#req-stats-grid');
  if (statsEl) {
    statsEl.innerHTML = `
      <div class="req-stat-card">
        <span class="req-stat-label">Total Records</span>
        <strong class="req-stat-value">${records.length}</strong>
      </div>
      <div class="req-stat-card stat-pending">
        <span class="req-stat-label">Pending Approval</span>
        <strong class="req-stat-value">${pendingCount}</strong>
      </div>
      <div class="req-stat-card stat-active">
        <span class="req-stat-label">Approved / Rented Out</span>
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
      { key: 'All', label: 'All History', count: records.length },
      { key: 'Pending', label: 'Pending', count: pendingCount },
      { key: 'Active', label: 'Approved / Rented', count: activeCount },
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
  const filtered = records.filter((t) => {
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
        <h3>No rental requests found</h3>
        <p>${records.length === 0
        ? 'No rental requests have been submitted yet.'
        : 'No records match your selected filter or search term.'
      }</p>
        <a href="./index.html" class="btn btn-primary">Browse Available Gear</a>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered
    .map((t) => {
      const matchedGear = allGears.find((g) => String(g.id) === String(t.gearId));
      const thumbUrl = matchedGear?.imageUrl || './assets/camera-sample.jpeg';
      const category = matchedGear?.category || 'Campus Equipment';
      const condition = matchedGear?.condition || 'Good';

      const statusLabel =
        t.status === 'Pending'
          ? 'Pending Owner Approval'
          : t.status === 'Active'
            ? 'Approved • Rented Out'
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
        <article class="req-history-card card-status-${escapeHtml(t.status.toLowerCase())}">
          <div class="req-card-media">
            <img src="${escapeHtml(thumbUrl)}" alt="${escapeHtml(t.gearTitle)}" class="req-item-thumb" />
            <span class="badge">${escapeHtml(category)}</span>
          </div>

          <div class="req-card-content">
            <div class="req-card-header">
              <div>
                <div class="req-badges-row">
                  <span class="status-pill ${statusClass}">${statusLabel}</span>
                  <span class="req-receipt-tag">${escapeHtml(t.receiptCode)}</span>
                </div>
                <h3 class="req-item-title">${escapeHtml(t.gearTitle)}</h3>
              </div>
              <div class="req-price-box">
                <span class="req-price-label">Total Payable</span>
                <strong class="req-price-amount">₱${Number(t.totalAmount).toFixed(2)}</strong>
              </div>
            </div>

            <div class="req-details-grid">
              <div class="req-detail-cell">
                <span class="cell-label">Requested By (User)</span>
                <strong>${escapeHtml(t.renterName)}</strong>
              </div>
              <div class="req-detail-cell">
                <span class="cell-label">Equipment Owner</span>
                <strong>${escapeHtml(t.ownerName)}</strong>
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
                <strong>${escapeHtml(t.returnDate || 'TBD')}</strong>
              </div>
              <div class="req-detail-cell">
                <span class="cell-label">Refundable Deposit</span>
                <strong>₱${Number(t.deposit).toFixed(2)} (${escapeHtml(condition)})</strong>
              </div>
            </div>

            <div class="req-card-footer">
              ${isOwner && t.status === 'Pending'
          ? `
                    <button type="button" class="btn-accept" data-req-action="approve" data-gear-id="${escapeHtml(t.gearId)}">
                      Approve Request
                    </button>
                    <button type="button" class="btn-decline" data-req-action="decline" data-gear-id="${escapeHtml(t.gearId)}">
                      Decline Request
                    </button>
                  `
          : ''
        }
              ${isOwner && t.status === 'Active'
          ? `
                    <button type="button" class="btn-confirm-return" data-req-action="return" data-gear-id="${escapeHtml(t.gearId)}">
                      Confirm Return
                    </button>
                  `
          : ''
        }
              <button
                type="button"
                class="${t.status === 'Active' || t.status === 'Returned' ? 'btn-receipt-primary' : 'btn-receipt-outline'}"
                data-view-receipt="${escapeHtml(t.id)}"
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
      const txn = records.find((item) => String(item.id) === String(btn.dataset.viewReceipt));
      if (txn) openReceiptModal(txn);
    });
  });

  listEl.querySelectorAll('[data-req-action]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const action = btn.dataset.reqAction;
      const gearId = btn.dataset.gearId;
      btn.disabled = true;
      try {
        await handleAction(action, gearId);
      } catch (err) {
        btn.disabled = false;
        showFeedback(err.message, true);
      }
    });
  });
}

async function init() {
  currentUser = getSavedUser();

  const searchInput = document.querySelector('#req-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchText = e.target.value;
      renderPage();
    });
  }

  try {
    await loadAllData();
    renderPage();
  } catch (err) {
    showFeedback(err.message, true);
  }
}

init();