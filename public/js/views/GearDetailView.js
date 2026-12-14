import View from './View.js';
import { formatPHP, formatDate } from '../logic.js';

class GearDetailView extends View {
  get _parentElement() {
    return document.querySelector('#gear-detail-container');
  }

  _generateMarkup() {
    const { gear, estimate, calcInput, currentUser } = this._data || {};

    if (!gear) {
      return `
        <h2>Equipment Details &amp; Rental Estimator</h2>
        <p>Select any item from the list above to inspect its condition and compute total rent.</p>
      `;
    }

    const canModify = !currentUser || !gear.ownerId || String(currentUser.id) === String(gear.ownerId);

    return `
      <h2>${gear.title}</h2>
      <div class="error-slot" aria-live="polite"></div>
      <p>
        <span class="badge">${gear.category}</span>
        <span class="badge">${gear.condition}</span>
        ${gear.ownerName ? `<span class="badge">Owner: ${gear.ownerName}</span>` : ''}
      </p>
      <p style="margin: 0.6rem 0;">${gear.description || 'Well-maintained student equipment available for campus pickup.'}</p>
      <p><small>Available starting: <strong>${formatDate(gear.availableFrom)}</strong></small></p>

      <figure class="media-figure" style="margin: 0.75rem 0;">
        <video controls preload="metadata" class="detail-video" poster="${gear.imageUrl || './assets/camera-sample.jpg'}">
          <source src="./assets/gear-condition.mp4" type="video/mp4" />
          Your browser does not support HTML5 video playback.
        </video>
        <figcaption>Condition clip for ${gear.title}.</figcaption>
      </figure>

      <div class="btn-row" style="margin: 0.75rem 0;">
        <button type="button" class="btn btn-secondary btn-edit-gear" data-id="${gear.id}">
          Edit Listing
        </button>
        <button type="button" class="btn btn-danger btn-delete-gear" data-id="${gear.id}">
          Delete Listing
        </button>
        ${!canModify ? `<small style="color: var(--muted); align-self: center;">(Owned by another user — server returns 403)</small>` : ''}
      </div>

      <hr style="margin: 1rem 0; border: none; border-top: 1px solid var(--border);" />

      <h3>Rental &amp; Late-Penalty Estimator</h3>
      <form id="calc-form" class="form-row-2" style="margin-top: 0.6rem;" novalidate>
        <div class="form-group">
          <label for="calc-days">Rental Days (1–30)</label>
          <input id="calc-days" name="rentalDays" type="number" min="1" max="30" value="${calcInput.rentalDays}" />
        </div>
        <div class="form-group">
          <label for="calc-late">Simulated Late Days (25%/day)</label>
          <input id="calc-late" name="lateDays" type="number" min="0" value="${calcInput.lateDays}" />
        </div>
        <div class="form-group" style="grid-column: 1 / -1;">
          <button type="submit" class="btn btn-accent">Recalculate Rental Cost</button>
        </div>
      </form>

      ${
        estimate
          ? `
        <div class="summary-box">
          <div class="summary-row"><span>Base Rent (${calcInput.rentalDays} day/s):</span><span>${formatPHP(estimate.baseCost)}</span></div>
          <div class="summary-row"><span>Refundable Deposit:</span><span>${formatPHP(estimate.deposit)}</span></div>
          <div class="summary-row"><span>Total Cash Upfront:</span><strong>${formatPHP(estimate.totalUpfront)}</strong></div>
          <div class="summary-row"><span>Late Penalty (${calcInput.lateDays} late day/s):</span><span>${formatPHP(estimate.latePenalty)}</span></div>
          <div class="summary-row"><span>Deposit Returned After Penalty:</span><span>${formatPHP(estimate.netRefundableDeposit)}</span></div>
          <div class="summary-row"><span>Expected Return Date:</span><span>${formatDate(estimate.returnDate)}</span></div>
          <div class="summary-row total"><span>Final Rental Cost:</span><span>${formatPHP(estimate.grandTotal)}</span></div>
        </div>`
          : ''
      }
    `;
  }

  addHandlerEstimate(handler) {
    this._parentElement.addEventListener('submit', (e) => {
      const form = e.target.closest('#calc-form');
      if (!form) return;
      e.preventDefault();
      const fd = new FormData(form);
      handler({
        rentalDays: fd.get('rentalDays'),
        lateDays: fd.get('lateDays')
      });
    });
  }

  addHandlerActions(onEdit, onDelete) {
    this._parentElement.addEventListener('click', (e) => {
      const editBtn = e.target.closest('.btn-edit-gear');
      if (editBtn) return onEdit(editBtn.dataset.id);

      const delBtn = e.target.closest('.btn-delete-gear');
      if (delBtn) return onDelete(delBtn.dataset.id);
    });
  }
}

export default new GearDetailView();
