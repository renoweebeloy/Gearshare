import View from './View.js';
import { formatPHP, formatDate } from '../logic.js';

function compressImageToDataUrl(file, maxWidth = 800, quality = 0.8) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(1, maxWidth / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.onerror = () => reject(new Error('Invalid image file selected.'));
            img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
    });
}

class GearDetailView extends View {
    get _parentElement() {
        return document.querySelector('#gear-detail-container');
    }

    _generateFormMarkup(item = null) {
        const isNew = !item;
        const categories = ['Camera & Video', 'Audio & Lighting', 'Academic & Lab', 'Sports & Outdoor'];
        const conditions = ['Like New', 'Good', 'Fair'];
        const defaultImg = item?.imageUrl || './assets/camera-sample.jpg';

        return `
      <div class="panel-header">
        <h2>${isNew ? 'Post Equipment for Rent' : 'Edit Equipment & Picture'}</h2>
      </div>
      <div class="error-slot" aria-live="polite"></div>

      <form id="inline-gear-form" novalidate>
        <div class="form-group">
          <label for="edit-title">Equipment Title</label>
          <input
            id="edit-title"
            name="title"
            type="text"
            placeholder="e.g. Sony A6000 Camera"
            value="${item?.title || ''}"
            required
          />
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label for="edit-category">Category</label>
            <select id="edit-category" name="category">
              ${categories
                .map((c) => `<option value="${c}" ${item?.category === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="edit-condition">Condition</label>
            <select id="edit-condition" name="condition">
              ${conditions
                .map((c) => `<option value="${c}" ${item?.condition === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
        </div>

        <div class="form-grid-2">
          <div class="form-group">
            <label for="edit-rate">Daily Rate (₱)</label>
            <input
              id="edit-rate"
              name="dailyRate"
              type="number"
              min="1"
              placeholder="350"
              value="${item?.dailyRate || ''}"
              required
            />
          </div>
          <div class="form-group">
            <label for="edit-deposit">Refundable Deposit (₱)</label>
            <input
              id="edit-deposit"
              name="deposit"
              type="number"
              min="0"
              value="${item?.deposit ?? 0}"
              required
            />
          </div>
        </div>

        <div class="form-group">
          <label for="edit-available">Available From</label>
          <input
            id="edit-available"
            name="availableFrom"
            type="date"
            value="${item?.availableFrom || '2026-12-18'}"
            required
          />
        </div>

        <div class="form-group">
          <label for="edit-desc">Short Description</label>
          <textarea
            id="edit-desc"
            name="description"
            rows="3"
            placeholder="Includes charger, strap, and bag..."
          >${item?.description || ''}</textarea>
        </div>

        <div class="image-preview-box">
          <label for="edit-image-file">Equipment Picture</label>
          <img
            id="edit-image-preview"
            src="${defaultImg}"
            onerror="this.onerror=null;this.src='./assets/camera-sample.jpg';"
            alt="Equipment preview"
            class="detail-hero-img"
          />
          <div class="form-group" style="margin-top:0.5rem;">
            <input id="edit-image-file" type="file" accept="image/*" />
          </div>
          <div class="form-group" style="margin-bottom:0;">
            <label for="edit-image-url">Or Picture File Path / URL</label>
            <input
              id="edit-image-url"
              name="imageUrl"
              type="text"
              value="${defaultImg}"
              placeholder="./assets/camera-sample.jpg or https://..."
            />
          </div>
        </div>

        <div class="btn-group">
          <button type="submit" class="btn btn-primary">
            ${isNew ? 'Save Listing' : 'Save Changes'}
          </button>
          ${!isNew
                ? `<button type="button" class="btn btn-secondary btn-cancel-edit">Cancel</button>`
                : ''
            }
        </div>
      </form>
    `;
    }

    _generateOwnerManageMarkup(gear, currentUser) {
        const isRented = gear.status === 'Rented Out';
        const canManage =
            currentUser.role === 'admin' || String(currentUser.id) === String(gear.ownerId);

        return `
      <div class="panel-header">
        <h2>Manage Equipment</h2>
        <button type="button" class="btn btn-primary btn-back-to-post">+ Post Equipment for Rent</button>
      </div>

      <div class="error-slot" aria-live="polite"></div>

      <div class="tag-row" style="margin-bottom:0.5rem;">
        <span class="badge ${isRented ? 'badge-rented' : 'badge-available'}">
          ${isRented ? 'Rented Out' : 'Available'}
        </span>
        <span class="badge">${gear.category}</span>
        <span class="badge">${gear.condition}</span>
        ${gear.ownerName ? `<span class="badge">Owner: ${gear.ownerName}</span>` : ''}
      </div>

      <h3 style="margin-top:0.4rem;">${gear.title}</h3>
      <img
        src="${gear.imageUrl || './assets/camera-sample.jpg'}"
        onerror="this.onerror=null;this.src='./assets/camera-sample.jpg';"
        alt="${gear.title}"
        class="detail-hero-img"
      />

      <p style="margin-top:0.75rem;">${gear.description || 'Well-maintained equipment.'}</p>
      <p style="margin-top:0.35rem;">
        Daily Rate: <strong>${formatPHP(gear.dailyRate)}</strong> &bull;
        Deposit: <strong>${formatPHP(gear.deposit)}</strong>
      </p>
      <p style="margin-top:0.25rem;">Available starting: <strong>${formatDate(gear.availableFrom)}</strong></p>

      ${isRented
                ? `<div class="rental-status-box owner-alert">
               <p><strong>Currently Rented Out</strong></p>
               <p>Rented by: <strong>${gear.renterName || 'Student'}</strong> (${gear.rentalDays || 1} day/s)</p>
               <p>Expected Return Date: <strong>${gear.returnDate || 'N/A'}</strong></p>
               ${gear.rentalTotal ? `<p>Total Rental + Deposit: <strong>${formatPHP(gear.rentalTotal)}</strong></p>` : ''}
               ${canManage
                    ? `<div class="btn-group" style="margin-top:0.65rem;">
                        <button type="button" class="btn btn-primary btn-return-gear" data-id="${gear.id}">
                          Mark as Returned
                        </button>
                      </div>`
                    : ''
                }
             </div>`
                : `<p class="muted-note" style="margin-top:0.65rem;">This item is currently available for students to rent.</p>`
            }

      ${canManage
                ? `<div class="btn-group" style="margin-top:0.9rem;">
               <button type="button" class="btn btn-secondary btn-edit-gear" data-id="${gear.id}">
                 Edit Listing / Picture
               </button>
               <button type="button" class="btn btn-danger btn-delete-gear" data-id="${gear.id}">
                 Delete Listing
               </button>
             </div>`
                : `<p class="muted-note" style="margin-top:0.75rem;">Posted by another owner (${gear.ownerName}).</p>`
            }
    `;
    }

    _generateMarkup() {
        const {
            gear,
            estimate,
            calcInput,
            currentUser,
            ownerViewMode = 'create'
        } = this._data || {};

        const isOwnerOrAdmin =
            currentUser && (currentUser.role === 'owner' || currentUser.role === 'admin');

        // OWNER / ADMIN VIEW: Direktang "Post Equipment for Rent" pag log in!
        if (isOwnerOrAdmin) {
            if (ownerViewMode === 'edit' && gear) {
                return this._generateFormMarkup(gear);
            }
            if (ownerViewMode === 'manage' && gear) {
                return this._generateOwnerManageMarkup(gear, currentUser);
            }
            return this._generateFormMarkup(null);
        }

        // STUDENT RENTER / GUEST VIEW: Details + Request to Rent + Estimator
        if (!gear) {
            return `
        <h2>Equipment Details &amp; Rental</h2>
        <p class="muted-note">Select any equipment card on the left to view details, calculate costs, or request a rental.</p>
      `;
        }

        const isRenter = currentUser && String(currentUser.id) === String(gear.renterId);
        const isRented = gear.status === 'Rented Out';

        const baseRentAmount =
            estimate?.rentalCost ??
            estimate?.baseRent ??
            Number(gear.dailyRate) * Number(calcInput.rentalDays || 1);
        const latePenaltyAmount = estimate?.lateFee ?? estimate?.latePenalty ?? 0;
        const totalPayable =
            estimate?.totalDue ??
            estimate?.totalPayable ??
            estimate?.grandTotal ??
            baseRentAmount + Number(gear.deposit || 0) + latePenaltyAmount;

        let rentalActionMarkup = '';
        if (isRented) {
            rentalActionMarkup = `
        <div class="rental-status-box rented-alert">
          <p><strong>Status: Rented Out</strong></p>
          <p>Rented by: <strong>${gear.renterName || 'Student'}</strong> (${gear.rentalDays || 1} day/s)</p>
          <p>Expected Return Date: <strong>${gear.returnDate || 'N/A'}</strong></p>
          ${isRenter
                    ? `<p class="muted-note" style="margin-top:0.4rem;">Active booking under your account. Please return the gear on time.</p>`
                    : `<p class="muted-note" style="margin-top:0.4rem;">This item is currently unavailable until returned.</p>`
                }
        </div>
      `;
        } else if (!currentUser) {
            rentalActionMarkup = `
        <div class="rental-action-bar">
          <a href="./login.html" class="btn btn-primary" style="display:inline-block;text-decoration:none;">
            Log in to Request Rent
          </a>
        </div>
      `;
        } else {
            rentalActionMarkup = `
        <div class="rental-action-bar">
          <button type="button" class="btn btn-primary btn-rent-gear" data-id="${gear.id}">
            Request to Rent (${calcInput.rentalDays} day/s &bull; ${formatPHP(totalPayable)})
          </button>
        </div>
      `;
        }

        return `
      <div class="panel-header">
        <h2>${gear.title}</h2>
        <div class="tag-row">
          <span class="badge ${isRented ? 'badge-rented' : 'badge-available'}">
            ${isRented ? 'Rented Out' : 'Available'}
          </span>
          <span class="badge">${gear.category}</span>
          <span class="badge">${gear.condition}</span>
          ${gear.ownerName ? `<span class="badge">Owner: ${gear.ownerName}</span>` : ''}
        </div>
      </div>

      <div class="error-slot" aria-live="polite"></div>

      <img
        src="${gear.imageUrl || './assets/camera-sample.jpg'}"
        onerror="this.onerror=null;this.src='./assets/camera-sample.jpg';"
        alt="${gear.title}"
        class="detail-hero-img"
      />

      <p style="margin-top:0.75rem;">${gear.description || 'Well-maintained student equipment ready for campus rental.'}</p>
      <p style="margin-top:0.35rem;">Available starting: <strong>${formatDate(gear.availableFrom)}</strong></p>

      ${rentalActionMarkup}

      <hr style="margin: 1rem 0; border: none; border-top: 1px solid #e2e8f0;" />

      <h3>Rental &amp; Late-Penalty Estimator</h3>
      <form id="rental-estimator-form" class="form-grid-2" style="margin-top:0.6rem;" novalidate>
        <div class="form-group">
          <label for="est-days">Rental Days</label>
          <input id="est-days" name="rentalDays" type="number" min="1" max="30" value="${calcInput.rentalDays}" />
        </div>
        <div class="form-group">
          <label for="est-late">Simulated Late Days</label>
          <input id="est-late" name="lateDays" type="number" min="0" max="30" value="${calcInput.lateDays}" />
        </div>
        <div class="form-group" style="grid-column: 1 / -1;">
          <button type="submit" class="btn btn-accent">Calculate Estimate</button>
        </div>
      </form>

      ${estimate
                ? `
        <div class="estimate-box">
          <div class="est-row"><span>Base Rental (${calcInput.rentalDays} day/s):</span><span>${formatPHP(baseRentAmount)}</span></div>
          <div class="est-row"><span>Refundable Deposit:</span><span>${formatPHP(gear.deposit)}</span></div>
          <div class="est-row"><span>Late Return Penalty:</span><span>${formatPHP(latePenaltyAmount)}</span></div>
          <div class="est-row"><span>Expected Return Date:</span><strong>${estimate.returnDate}</strong></div>
          <div class="est-row total"><span>Total Due at Pickup:</span><span>${formatPHP(totalPayable)}</span></div>
        </div>`
                : ''
            }
    `;
    }

    addHandlerEstimate(handler) {
        this._parentElement.addEventListener('submit', (e) => {
            const form = e.target.closest('#rental-estimator-form');
            if (!form) return;
            e.preventDefault();
            const fd = new FormData(form);
            handler({
                rentalDays: fd.get('rentalDays'),
                lateDays: fd.get('lateDays')
            });
        });
    }

    addHandlerInlineForm(onSave, onCancel, onBackToPost) {
        this._parentElement.addEventListener('change', async (e) => {
            if (!e.target.matches('#edit-image-file')) return;
            const file = e.target.files?.[0];
            if (!file) return;
            try {
                const dataUrl = await compressImageToDataUrl(file);
                const urlInput = this._parentElement.querySelector('#edit-image-url');
                const previewImg = this._parentElement.querySelector('#edit-image-preview');
                if (urlInput) urlInput.value = dataUrl;
                if (previewImg) previewImg.src = dataUrl;
            } catch (err) {
                this.renderError(err.message);
            }
        });

        this._parentElement.addEventListener('input', (e) => {
            if (!e.target.matches('#edit-image-url')) return;
            const previewImg = this._parentElement.querySelector('#edit-image-preview');
            if (previewImg && e.target.value.trim()) {
                previewImg.src = e.target.value.trim();
            }
        });

        this._parentElement.addEventListener('submit', (e) => {
            const form = e.target.closest('#inline-gear-form');
            if (!form) return;
            e.preventDefault();
            const fd = new FormData(form);
            onSave({
                title: fd.get('title'),
                category: fd.get('category'),
                condition: fd.get('condition'),
                dailyRate: Number(fd.get('dailyRate')),
                deposit: Number(fd.get('deposit')),
                availableFrom: fd.get('availableFrom'),
                description: fd.get('description'),
                imageUrl: fd.get('imageUrl')
            });
        });

        this._parentElement.addEventListener('click', (e) => {
            if (e.target.closest('.btn-cancel-edit')) {
                onCancel();
            }
            if (e.target.closest('.btn-back-to-post')) {
                onBackToPost();
            }
        });
    }

    addHandlerActions(onEdit, onDelete, onRent, onReturn) {
        this._parentElement.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.btn-edit-gear');
            if (editBtn) return onEdit(editBtn.dataset.id);

            const delBtn = e.target.closest('.btn-delete-gear');
            if (delBtn) return onDelete(delBtn.dataset.id);

            const rentBtn = e.target.closest('.btn-rent-gear');
            if (rentBtn) return onRent(rentBtn.dataset.id);

            const returnBtn = e.target.closest('.btn-return-gear');
            if (returnBtn) return onReturn(returnBtn.dataset.id);
        });
    }
}

export default new GearDetailView();