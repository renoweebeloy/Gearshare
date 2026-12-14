import View from './View.js';

class AuthView extends View {
  get _parentElement() {
    return document.querySelector('#auth-container');
  }

  _generateMarkup() {
    const { currentUser = null, mode = 'login' } = this._data || {};

    if (currentUser) {
      return `
        <h2>Account Session</h2>
        <div class="error-slot" aria-live="polite"></div>
        <p>Signed in as <strong>${currentUser.name}</strong> (${currentUser.email})</p>
        <div class="btn-row">
          <button type="button" class="btn btn-secondary btn-logout">Logout</button>
        </div>
      `;
    }

    const isRegister = mode === 'register';
    return `
      <h2>${isRegister ? 'Create Owner Account' : 'Owner Login'}</h2>
      <div class="error-slot" aria-live="polite"></div>
      <form id="auth-form" data-mode="${mode}" novalidate>
        ${
          isRegister
            ? `
          <div class="form-group">
            <label for="auth-name">Full Name</label>
            <input id="auth-name" name="name" type="text" placeholder="Juan Dela Cruz" />
          </div>`
            : ''
        }
        <div class="form-group">
          <label for="auth-email">Email</label>
          <input id="auth-email" name="email" type="email" placeholder="alice@gearshare.local" />
        </div>
        <div class="form-group">
          <label for="auth-password">Password</label>
          <input id="auth-password" name="password" type="password" placeholder="••••••••" />
        </div>
        <div class="btn-row">
          <button type="submit" class="btn btn-accent">${isRegister ? 'Register' : 'Login'}</button>
          <button type="button" class="btn btn-secondary btn-switch-auth">
            ${isRegister ? 'Have an account? Login' : 'Need an account? Register'}
          </button>
        </div>
      </form>
    `;
  }

  addHandlerAuthSubmit(handler) {
    this._parentElement.addEventListener('submit', (e) => {
      const form = e.target.closest('#auth-form');
      if (!form) return;
      e.preventDefault();
      const fd = new FormData(form);
      handler({
        mode: form.dataset.mode,
        name: fd.get('name'),
        email: fd.get('email'),
        password: fd.get('password')
      });
    });
  }

  addHandlerToggleMode(handler) {
    this._parentElement.addEventListener('click', (e) => {
      if (e.target.closest('.btn-switch-auth')) handler();
    });
  }

  addHandlerLogout(handler) {
    this._parentElement.addEventListener('click', (e) => {
      if (e.target.closest('.btn-logout')) handler();
    });
  }
}

export default new AuthView();
