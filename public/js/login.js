
import * as model from './model.js';

const authForm =
  document.querySelector('#login-page-form') ||
  document.querySelector('#auth-form') ||
  document.querySelector('form');
const modeTabs = document.querySelectorAll('[data-mode]');
const toggleModeBtn = document.querySelector('#toggle-auth-mode');

const nameGroup =
  document.querySelector('#name-field') ||
  document.querySelector('#name-group') ||
  document.querySelector('#auth-name-group');
const roleGroup =
  document.querySelector('#role-field') ||
  document.querySelector('#role-group') ||
  document.querySelector('#auth-role-group');

const nameInput =
  document.querySelector('#auth-name') || authForm?.querySelector('[name="name"]');
const emailInput =
  document.querySelector('#auth-email') || authForm?.querySelector('[name="email"]');
const passwordInput =
  document.querySelector('#auth-password') || authForm?.querySelector('[name="password"]');

const headingEl = document.querySelector('#auth-heading');
const submitBtn =
  document.querySelector('#auth-submit-btn') || authForm?.querySelector('button[type="submit"]');
const messageBox =
  document.querySelector('#auth-feedback') ||
  document.querySelector('#auth-message') ||
  document.querySelector('#auth-error') ||
  document.querySelector('.error-slot');

const sessionBanner = document.querySelector('#session-banner');
const demoFillBtns = document.querySelectorAll('[data-demo-email]');

let currentMode = 'login';

function showMessage(text, type = 'error') {
  if (!messageBox) return;
  if (!text) {
    messageBox.innerHTML = '';
    messageBox.className = messageBox.className.replace(/\b(error-msg|success-msg)\b/g, '').trim();
    return;
  }
  const cls = type === 'success' ? 'success-msg' : 'error-msg';
  messageBox.innerHTML = `<p class="${cls}" role="alert">${text}</p>`;
}

function getSelectedRole() {
  if (!authForm) return 'renter';
  const radioChecked = authForm.querySelector('input[name="role"]:checked');
  if (radioChecked) return radioChecked.value;
  const selectEl = authForm.querySelector('select[name="role"], #auth-role');
  if (selectEl) return selectEl.value;
  return 'renter';
}

function updateModeUI(mode) {
  currentMode = mode === 'register' ? 'register' : 'login';
  model.state.authMode = currentMode;
  const isRegister = currentMode === 'register';

  modeTabs.forEach((tab) => {
    const isActive = tab.dataset.mode === currentMode;
    tab.classList.toggle('active', isActive);
    tab.setAttribute('aria-selected', String(isActive));
  });

  if (nameGroup) {
    nameGroup.classList.toggle('hidden', !isRegister);
    nameGroup.style.display = isRegister ? '' : 'none';
  }
  if (nameInput) {
    nameInput.required = isRegister;
  }

  if (roleGroup) {
    roleGroup.classList.toggle('hidden', !isRegister);
    roleGroup.style.display = isRegister ? '' : 'none';
  }

  if (headingEl) {
    headingEl.textContent = isRegister ? 'Create GearShare Account' : 'Sign In to GearShare';
  }

  if (submitBtn) {
    submitBtn.textContent = isRegister ? 'Create Account' : 'Log In';
  }

  if (toggleModeBtn) {
    toggleModeBtn.textContent = isRegister
      ? 'Already have an account? Log In'
      : "Don't have an account? Register";
  }

  showMessage('');
}

function renderActiveSessionBanner() {
  if (!sessionBanner) return;
  if (!model.state.currentUser) {
    sessionBanner.innerHTML = '';
    return;
  }

  const { name, email, role } = model.state.currentUser;
  const roleLabel =
    role === 'admin' ? 'Admin' : role === 'owner' ? 'Equipment Owner' : 'Student Renter';

  sessionBanner.innerHTML = `
    <div class="rental-status-box owner-alert" style="margin-bottom: 1rem;">
      <p>Currently signed in as <strong>${name}</strong> (${email} &bull; ${roleLabel})</p>
      <div class="btn-group" style="margin-top: 0.6rem;">
        <a href="./index.html" class="btn btn-primary" style="text-decoration: none;">
          Continue to GearShare
        </a>
        <button type="button" id="btn-switch-account" class="btn btn-secondary">
          Log Out / Switch Account
        </button>
      </div>
    </div>
  `;

  sessionBanner.querySelector('#btn-switch-account')?.addEventListener('click', () => {
    model.logout();
    renderActiveSessionBanner();
    showMessage('Signed out. You can log in with another account.', 'success');
  });
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  showMessage('');

  const name = nameInput?.value ?? '';
  const email = emailInput?.value ?? '';
  const password = passwordInput?.value ?? '';
  const role = getSelectedRole();

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent =
      currentMode === 'register' ? 'Creating Account...' : 'Signing In...';
  }

  try {
    const result = await model.authenticate({
      mode: currentMode,
      role,
      name,
      email,
      password
    });

    const userName = result?.user?.name || email;
    showMessage(`Welcome, ${userName}! Redirecting to GearShare...`, 'success');

    setTimeout(() => {
      window.location.href = './index.html';
    }, 500);
  } catch (err) {
    showMessage(err.message || 'Authentication failed. Please check your credentials.', 'error');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = currentMode === 'register' ? 'Create Account' : 'Log In';
    }
  }
}

function init() {
  model.restoreSession();
  renderActiveSessionBanner();
  updateModeUI('login');

  modeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      updateModeUI(tab.dataset.mode);
    });
  });

  if (toggleModeBtn) {
    toggleModeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      updateModeUI(currentMode === 'login' ? 'register' : 'login');
    });
  }

  demoFillBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      updateModeUI('login');
      if (emailInput) emailInput.value = btn.dataset.demoEmail || '';
      if (passwordInput) passwordInput.value = btn.dataset.demoPassword || 'password123';
      showMessage('Demo credentials filled. Click Log In to continue.', 'success');
    });
  });

  if (authForm) {
    authForm.addEventListener('submit', handleAuthSubmit);
  }
}

init();