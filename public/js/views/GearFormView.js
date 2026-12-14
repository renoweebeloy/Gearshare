import View from './View.js';

class GearFormView extends View {
  get _parentElement() {
    return document.querySelector('#gear-form-container');
  }

  _generateMarkup() {
    const editing = this._data?.editingGear || null;
    const isEditing = Boolean(editing);
    const categories = ['Camera & Video', 'Audio & Lighting', 'Academic & Lab', 'Camping & Events', 'Tools & Tech'];
    const conditions = ['Like New', 'Good', 'Well Used'];

    return `
      <h2>${isEditing ? 'Edit Equipment Listing' : 'Post Equipment for Rent'}</h2>
      <div class="error-slot" aria-live="polite"></div>
      <form id="gear-form" novalidate>
        <div class="form-group">
          <label for="gear-title">Equipment Title</label>
          <input id="gear-title" name="title" type="text" placeholder="e.g. Sony A6000 Camera" value="${isEditing ? editing.title : ''}" />
        </div>

        <div class="form-row-2">
          <div class="form-group">
            <label for="gear-category">Category</label>
            <select id="gear-category" name="category">
              ${categories
                .map((c) => `<option value="${c}" ${isEditing && editing.category === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>

          <div class="form-group">
            <label for="gear-condition">Condition</label>
            <select id="gear-condition" name="condition">
              ${conditions
                .map((c) => `<option value="${c}" ${isEditing && editing.condition === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
        </div>

        <div class="form-row-2">
          <div class="form-group">
            <label for="gear-rate">Daily Rate (₱)</label>
            <input id="gear-rate" name="dailyRate" type="number" min="1" step="1" placeholder="350" value="${isEditing ? editing.dailyRate : ''}" />
          </div>

          <div class="form-group">
            <label for="gear-deposit">Refundable Deposit (₱)</label>
            <input id="gear-deposit" name="deposit" type="number" min="0" step="1" placeholder="500" value="${isEditing ? editing.deposit : '0'}" />
          </div>
        </div>

        <div class="form-group">
          <label for="gear-date">Available From</label>
          <input id="gear-date" name="availableFrom" type="date" value="${isEditing ? editing.availableFrom : '2026-12-18'}" />
        </div>

        <div class="form-group">
          <label for="gear-desc">Short Description</label>
          <textarea id="gear-desc" name="description" rows="2" placeholder="Includes charger, strap, and bag...">${isEditing ? editing.description || '' : ''}</textarea>
        </div>

        <div class="btn-row">
          <button type="submit" class="btn btn-primary">${isEditing ? 'Update Listing' : 'Save Listing'}</button>
          ${isEditing ? '<button type="button" class="btn btn-secondary btn-cancel-edit">Cancel</button>' : ''}
        </div>
      </form>
    `;
  }

  addHandlerSubmit(handler) {
    this._parentElement.addEventListener('submit', (e) => {
      const form = e.target.closest('#gear-form');
      if (!form) return;
      e.preventDefault();
      const fd = new FormData(form);
      handler({
        title: fd.get('title'),
        category: fd.get('category'),
        condition: fd.get('condition'),
        dailyRate: fd.get('dailyRate'),
        deposit: fd.get('deposit'),
        availableFrom: fd.get('availableFrom'),
        description: fd.get('description')
      });
    });
  }

  addHandlerCancel(handler) {
    this._parentElement.addEventListener('click', (e) => {
      if (e.target.closest('.btn-cancel-edit')) handler();
    });
  }
}

export default new GearFormView();
