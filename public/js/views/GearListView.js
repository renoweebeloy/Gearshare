import View from './View.js';
import { formatPHP, formatDate } from '../logic.js';

class GearListView extends View {
  get _parentElement() {
    return document.querySelector('#gear-list-container');
  }

  _generateMarkup() {
    const { gears = [], selectedId = null, searchQuery = '', categoryFilter = 'All' } = this._data || {};
    const categories = ['All', 'Camera & Video', 'Audio & Lighting', 'Academic & Lab', 'Camping & Events', 'Tools & Tech'];

    const cardsMarkup = gears.length
      ? gears
          .map(
            (item) => `
        <article class="gear-card ${String(item.id) === String(selectedId) ? 'active' : ''}" data-id="${item.id}">
          <img src="${item.imageUrl || './assets/camera-sample.jpg'}" alt="${item.title}" class="gear-thumb" />
          <span class="badge">${item.category}</span>
          <h3>${item.title}</h3>
          <p class="price-text">${formatPHP(item.dailyRate)} / day</p>
          <small>Deposit: ${formatPHP(item.deposit)} &bull; ${item.condition}</small>
          <small>Available: ${formatDate(item.availableFrom)}</small>
          <div class="btn-row">
            <button type="button" class="btn btn-primary btn-view" data-id="${item.id}">View &amp; Estimate</button>
          </div>
        </article>`
          )
          .join('')
      : `<p class="muted">No equipment matched your search. Try another filter or post a new item.</p>`;

    return `
      <h2>Available Campus Gear (${gears.length})</h2>
      <div class="error-slot" aria-live="polite"></div>
      <div class="toolbar">
        <input
          type="search"
          id="gear-search-input"
          aria-label="Search gear"
          placeholder="Search gear (e.g., Camera, Calculator)..."
          value="${searchQuery}"
          style="flex: 2;"
        />
        <select id="gear-category-filter" aria-label="Filter by category" style="flex: 1;">
          ${categories
            .map((cat) => `<option value="${cat}" ${categoryFilter === cat ? 'selected' : ''}>${cat}</option>`)
            .join('')}
        </select>
      </div>
      <div class="gear-grid">${cardsMarkup}</div>
    `;
  }

  addHandlerSelect(handler) {
    this._parentElement.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-view');
      if (!btn) return;
      handler(btn.dataset.id);
    });
  }

  addHandlerFilter(handler) {
    this._parentElement.addEventListener('input', (e) => {
      if (!e.target.matches('#gear-search-input')) return;
      const category = this._parentElement.querySelector('#gear-category-filter').value;
      handler({ searchQuery: e.target.value, categoryFilter: category });
    });

    this._parentElement.addEventListener('change', (e) => {
      if (!e.target.matches('#gear-category-filter')) return;
      const searchQuery = this._parentElement.querySelector('#gear-search-input').value;
      handler({ searchQuery, categoryFilter: e.target.value });
    });
  }
}

export default new GearListView();
