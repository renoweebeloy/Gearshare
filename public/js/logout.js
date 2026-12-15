export function showLogoutConfirm(onConfirm) {
  const existing = document.querySelector('#logout-confirm-modal');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'logout-confirm-modal';
  overlay.className = 'logout-modal-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-labelledby', 'logout-modal-title');

  overlay.innerHTML = `
    <div class="logout-modal-card">
      <div class="logout-modal-icon" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
          <polyline points="16 17 21 12 16 7"/>
          <line x1="21" y1="12" x2="9" y2="12"/>
        </svg>
      </div>
      <h3 id="logout-modal-title">Confirm Log Out</h3>
      <p class="logout-modal-text">Are you sure you want to log out?</p>
      <div class="logout-modal-actions">
        <button type="button" id="logout-cancel-btn" class="btn btn-secondary">
          Cancel
        </button>
        <button type="button" id="logout-confirm-btn" class="btn btn-danger">
          Yes, Log Out
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const cancelBtn = overlay.querySelector('#logout-cancel-btn');
  const confirmBtn = overlay.querySelector('#logout-confirm-btn');

  const closeModal = () => {
    document.removeEventListener('keydown', handleKeyDown);
    overlay.remove();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') closeModal();
  };

  document.addEventListener('keydown', handleKeyDown);

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  cancelBtn.addEventListener('click', closeModal);

  confirmBtn.addEventListener('click', () => {
    closeModal();
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
  });

  confirmBtn.focus();
}