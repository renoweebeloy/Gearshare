import View from './View.js';
import { formatPHP, formatDate } from '../logic.js';

class GearListView extends View {
  get _parentElement() {
    return document.querySelector('#gear-list-container');
  }

  _generateMarkup() {
    const {
      gears = [],
      selectedId = null,
      searchQuery = '',
      categoryFilter = 'All',
      statusFilter = 'All',
      currentUser = null
    } = this._data || {};

    const isOwnerOrAdmin =
      currentUser && (currentUser.role === 'admin' || currentUser.role === 'owner');
    const categories = ['All', 'Camera & Video', 'Audio & Lighting', 'Academic & Lab', 'Sports & Outdoor'];
    const statuses = ['All', 'Available', 'Rented Out'];

    const cardsMarkup = gears.length
      ? gears
          .map((item) => {
            const isSelected = String(item.id) === String(selectedId);
            const isRented = item.status === 'Rented Out';
            const btnLabel = isOwnerOrAdmin
              ? 'Manage / Edit'
              : isRented
              ? 'View Rental Status'
              : 'View & Rent';

            return `
              <article class="gear-card ${isSelected ? 'selected' : ''}" data-id="${item.id}">
                <img
                  src="${item.imageUrl || './assets/camera-sample.jpeg'}"
                  onerror="this.onerror=null;this.src='./assets/camera-sample.jpeg';"
                  alt="${item.title}"
                  class="gear-thumb"
                />
                <div class="gear-body">
                  <div class="tag-row">
                    <span class="badge ${isRented ? 'badge-rented' : 'badge-available'}">
                      ${isRented ? 'Rented Out' : 'Available'}
                    </span>
                    <span class="badge">${item.category}</span>
                  </div>
                  <h3 class="gear-title">${item.title}</h3>
                  <p class="gear-price">${formatPHP(item.dailyRate)} <small>/ day</small></p>
                  <p class="gear-meta">Deposit: ${formatPHP(item.deposit)} &bull; ${item.condition}</p>
                  <p class="gear-meta">
                    ${
                      isRented
                        ? `Rented by: <strong>${item.renterName || 'Student'}</strong>`
                        : `Available: ${formatDate(item.availableFrom)}`
                    }
                  </p>
                  <button type="button" class="btn btn-primary btn-select-gear" data-id="${item.id}">
                    ${btnLabel}
                  </button>
                </div>
              </article>
            `;
          })
          .join('')
      : `<p class="muted-note">No equipment matched your search or filter.</p>`;

    return `
      <div class="panel-header">
        <h2>Available Equipment (${gears.length})</h2>
        ${
          isOwnerOrAdmin
            ? `<button type="button" class="btn btn-primary btn-new-gear">+ Post New Gear</button>`
            : ''
        }
      </div>
      <div class="error-slot" aria-live="polite"></div>

      <div class="filter-bar">
        <input
          type="search"
          id="gear-search-input"
          aria-label="Search equipment"
          placeholder="Search camera, mic, calculator..."
          value="${searchQuery}"
        />
        <select id="gear-category-filter" aria-label="Filter by category">
          ${categories
            .map((cat) => `<option value="${cat}" ${categoryFilter === cat ? 'selected' : ''}>${cat}</option>`)
            .join('')}
        </select>
        <select id="gear-status-filter" aria-label="Filter by availability">
          ${statuses
            .map((st) => `<option value="${st}" ${statusFilter === st ? 'selected' : ''}>${st}</option>`)
            .join('')}
        </select>
      </div>

      <div class="gear-grid">${cardsMarkup}</div>
    `;
  }

  addHandlerSelect(handler) {
    this._parentElement.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-select-gear');
      if (!btn) return;
      handler(btn.dataset.id);
    });
  }

  addHandlerNewGear(handler) {
    this._parentElement.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-new-gear');
      if (!btn) return;
      handler();
    });
  }

  addHandlerFilter(handler) {
    const readFilters = () => ({
      searchQuery: this._parentElement.querySelector('#gear-search-input')?.value ?? '',
      categoryFilter: this._parentElement.querySelector('#gear-category-filter')?.value ?? 'All',
      statusFilter: this._parentElement.querySelector('#gear-status-filter')?.value ?? 'All'
    });

    this._parentElement.addEventListener('input', (e) => {
      if (e.target.matches('#gear-search-input')) {
        handler(readFilters());
      }
    });

    this._parentElement.addEventListener('change', (e) => {
      if (e.target.matches('#gear-category-filter') || e.target.matches('#gear-status-filter')) {
        handler(readFilters());
      }
    });
  }
}

export default new GearListView();