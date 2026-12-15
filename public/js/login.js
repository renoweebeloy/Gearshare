import * as model from './model.js';

const REMEMBER_EMAIL_KEY = 'gearshare_remembered_email';

const authForm =
  document.querySelector('#login-page-form') ||
  document.querySelector('#auth-form') ||
  document.querySelector('form');
const modeTabs = document.querySelectorAll('[data-mode]');
const toggleModeBtn = document.querySelector('#toggle-auth-mode');
const switchText = document.querySelector('#switch-text');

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

const togglePasswordBtn = document.querySelector('#toggle-password-btn');
const rememberRow = document.querySelector('#remember-row');
const rememberCheckbox = document.querySelector('#remember-email');

const headingEl = document.querySelector('#auth-heading');
const subtitleEl = document.querySelector('#auth-subtitle');
const submitBtn =
  document.querySelector('#auth-submit-btn') || authForm?.querySelector('button[type="submit"]');
const messageBox =
  document.querySelector('#auth-feedback') ||
  document.querySelector('#auth-message') ||
  document.querySelector('#auth-error') ||
  document.querySelector('.error-slot');

const leftEyebrowEl = document.querySelector('#left-eyebrow');
const leftHeroTitleEl = document.querySelector('#left-hero-title');
const leftHeroDescEl = document.querySelector('#left-hero-desc');
const leftCardTitleEl = document.querySelector('#left-card-title');
const leftCardDescEl = document.querySelector('#left-card-desc');

const sessionBanner = document.querySelector('#session-banner');
const demoFillBtns = document.querySelectorAll('[data-demo-email]');

let currentMode = 'login';

function triggerStaggerAnimations() {
  const leftItems = document.querySelectorAll('.split-left-inner [data-stagger]');
  const rightItems = Array.from(
    document.querySelectorAll('.split-form-box [data-stagger]')
  ).filter((el) => !el.classList.contains('hidden') && el.style.display !== 'none');

  leftItems.forEach((el, idx) => {
    el.classList.remove('pop-stagger-item');
    el.style.opacity = '0';
    void el.offsetWidth;
    el.style.animationDelay = `${0.06 + idx * 0.14}s`;
    el.classList.add('pop-stagger-item');
  });

  rightItems.forEach((el, idx) => {
    el.classList.remove('slide-stagger-item');
    el.style.opacity = '0';
    void el.offsetWidth;
    el.style.animationDelay = `${0.06 + idx * 0.075}s`;
    el.classList.add('slide-stagger-item');
  });
}

function showMessage(text, type = 'error') {
  if (!messageBox) return;
  if (!text) {
    messageBox.innerHTML = '';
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

  if (rememberRow) {
    rememberRow.classList.toggle('hidden', isRegister);
  }

  if (passwordInput) {
    passwordInput.autocomplete = isRegister ? 'new-password' : 'current-password';
  }

  if (headingEl) {
    headingEl.textContent = isRegister ? 'Create GearShare Account' : 'Welcome to GearShare';
  }

  if (subtitleEl) {
    subtitleEl.textContent = isRegister
      ? 'Register as a Student Renter or Equipment Owner.'
      : 'Enter your credentials to access your rental portal.';
  }

  if (leftEyebrowEl) {
    leftEyebrowEl.textContent = 'Campus & Local Equipment Rental Board';
  }

  if (leftHeroTitleEl) {
    leftHeroTitleEl.textContent = 'GearShare';
  }

  if (leftHeroDescEl) {
    leftHeroDescEl.textContent =
      'Borrow cameras, tripods, calculators, and lab kits from verified fellow students with transparent daily rates and refundable deposits.';
  }

  if (leftCardTitleEl) {
    leftCardTitleEl.textContent = 'Verified Campus Rentals';
  }

  if (leftCardDescEl) {
    leftCardDescEl.textContent =
      'Instant rental & late-fee estimates, live availability status, and role-based access for Student Renters, Equipment Owners, and Admins.';
  }

  if (submitBtn) {
    submitBtn.textContent = isRegister ? 'CREATE ACCOUNT' : 'LOG IN';
  }

  if (switchText) {
    switchText.textContent = isRegister ? 'Already have an account?' : 'New to GearShare?';
  }

  if (toggleModeBtn) {
    toggleModeBtn.textContent = isRegister ? 'Log In' : 'Create an Account';
  }

  showMessage('');
  triggerStaggerAnimations();
}

function togglePasswordVisibility() {
  if (!passwordInput || !togglePasswordBtn) return;
  const isHidden = passwordInput.type === 'password';
  passwordInput.type = isHidden ? 'text' : 'password';
  togglePasswordBtn.textContent = isHidden ? 'Hide' : 'Show';
  togglePasswordBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
}

function loadRememberedEmail() {
  const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
  if (savedEmail && emailInput && rememberCheckbox) {
    emailInput.value = savedEmail;
    rememberCheckbox.checked = true;
  }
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

  const name = nameInput?.value.trim() ?? '';
  const email = emailInput?.value.trim() ?? '';
  const password = passwordInput?.value ?? '';
  const role = getSelectedRole();

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent =
      currentMode === 'register' ? 'CREATING ACCOUNT...' : 'SIGNING IN...';
  }

  try {
    const result = await model.authenticate({
      mode: currentMode,
      role,
      name,
      email,
      password
    });

    if (rememberCheckbox?.checked && email) {
      localStorage.setItem(REMEMBER_EMAIL_KEY, email);
    } else {
      localStorage.removeItem(REMEMBER_EMAIL_KEY);
    }

    const userName = result?.user?.name || email;
    showMessage(`Welcome, ${userName}! Redirecting to GearShare...`, 'success');

    setTimeout(() => {
      window.location.href = './index.html';
    }, 500);
  } catch (err) {
    const rawMsg = String(err?.message || '');
    const isOffline =
      !navigator.onLine ||
      rawMsg === 'Failed to fetch' ||
      rawMsg.includes('NetworkError') ||
      rawMsg.includes('network-request-failed') ||
      err?.code === 'auth/network-request-failed';

    const friendlyMessage = isOffline
      ? 'No internet connection or server is unreachable. Please check your Wi-Fi or mobile data and try again.'
      : rawMsg || 'Authentication failed. Please check your credentials.';

    showMessage(friendlyMessage, 'error');
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = currentMode === 'register' ? 'CREATE ACCOUNT' : 'LOG IN';
    }
  }
}

function init() {
  model.restoreSession();
  loadRememberedEmail();
  renderActiveSessionBanner();

  const params = new URLSearchParams(window.location.search);
  const initialMode = params.get('mode') === 'register' ? 'register' : 'login';
  updateModeUI(initialMode);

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

  if (togglePasswordBtn) {
    togglePasswordBtn.addEventListener('click', togglePasswordVisibility);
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

window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    triggerStaggerAnimations();
  }
});

init();