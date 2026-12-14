export default class View {
  _data;
  _errorMessage = 'Something went wrong. Please check your input.';

  render(data) {
    this._data = data;
    const markup = this._generateMarkup();
    this._clear();
    this._parentElement.insertAdjacentHTML('afterbegin', markup);
  }

  _clear() {
    this._parentElement.innerHTML = '';
  }

  renderSpinner(label = 'Loading...') {
    const markup = `<div class="spinner" role="status">${label}</div>`;
    this._clear();
    this._parentElement.insertAdjacentHTML('afterbegin', markup);
  }

  // Targeted DOM update: injects into .error-slot so form inputs are NOT wiped out
  renderError(message = this._errorMessage) {
    const markup = `
      <div class="error-banner" role="alert">
        <strong>Error:</strong> ${message}
      </div>
    `;
    const slot = this._parentElement.querySelector('.error-slot');
    if (slot) {
      slot.innerHTML = markup;
    } else {
      this._clear();
      this._parentElement.insertAdjacentHTML('afterbegin', markup);
    }
  }

  renderSuccess(message) {
    const slot = this._parentElement.querySelector('.error-slot');
    const markup = `<div class="success-banner" role="status">${message}</div>`;
    if (slot) slot.innerHTML = markup;
  }

  clearFeedback() {
    const slot = this._parentElement.querySelector('.error-slot');
    if (slot) slot.innerHTML = '';
  }
}
