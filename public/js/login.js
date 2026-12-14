import * as model from './model.js';

// Kung naka-login na daan, balik diretso sa main board
model.restoreSession();
if (model.state.currentUser) {
  window.location.replace('./index.html');
}

let mode = 'login';

const tabs = document.querySelectorAll('.auth-tab');
const roleField = document.querySelector('#role-field');
const nameField = document.querySelector('#name-field');
const subtitle = document.querySelector('#auth-subtitle');
const submitBtn = document.querySelector('#auth-submit-btn');
const feedback = document.querySelector('#auth-feedback');
const form = document.querySelector('#login-page-form');

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    mode = tab.dataset.mode;
    tabs.forEach((t) => t.classList.toggle('active', t === tab));

    const isRegister = mode === 'register';
    roleField.classList.toggle('hidden', !isRegister);
    nameField.classList.toggle('hidden', !isRegister);

    subtitle.textContent = isRegister
      ? 'Create a Student Renter or Equipment Owner account'
      : 'Sign in as a Student Renter or Equipment Owner';
    submitBtn.textContent = isRegister ? 'Create Account' : 'Sign In';
    feedback.innerHTML = '';

    form.addEventListener('submit', async (e) => {
  e.preventDefault();
  feedback.innerHTML = '';

  
  const fd = new FormData(form);
  try {
    await model.authenticate({
      mode,
      role: fd.get('role') || 'renter',
      name: fd.get('name'),
      email: fd.get('email'),
      password: fd.get('password')
    });
    window.location.href = './index.html';
  } catch (err) {
    feedback.innerHTML = `
      <div class="error-banner" role="alert">
        <strong>Error:</strong> ${err.message}
      </div>
    `;
  }
});
  });
});

