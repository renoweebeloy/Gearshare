import * as model from './model.js';
import gearListView from './views/GearListView.js';
import gearDetailView from './views/GearDetailView.js';
import { showLogoutConfirm } from './logout.js';
import { initNotifications, syncNotificationsUI } from './notification.js';

let ownerViewMode = 'create';

function renderListOnly() {
  gearListView.render({
    gears: model.getFilteredGears(),
    selectedId: model.state.selectedId,
    searchQuery: model.state.searchQuery,
    categoryFilter: model.state.categoryFilter,
    statusFilter: model.state.statusFilter,
    currentUser: model.state.currentUser
  });
}

function renderDetailOnly() {
  let estimate = null;
  let calcError = null;
  try {
    estimate = model.computeSelectedEstimate();
  } catch (err) {
    calcError = err.message;
  }

  const selectedGear = model.getSelectedGear();
  const isOwner = model.state.currentUser && model.state.currentUser.role === 'owner';

  gearDetailView.render({
    gear: selectedGear,
    estimate,
    calcInput: model.state.calcInput,
    currentUser: model.state.currentUser,
    ownerViewMode,
    transactions: model.state.transactions
  });

  if (calcError && !isOwner) {
    gearDetailView.renderError(calcError);
  }
}

function renderAuthOnly() {
  const navAuthLink = document.querySelector('#nav-auth-link');
  const navRegisterLink = document.querySelector('#nav-register-link');
  if (!navAuthLink) return;

  if (model.state.currentUser) {
    const firstName = model.state.currentUser.name.split(' ')[0];
    const roleTag = model.state.currentUser.role === 'owner' ? 'Owner' : 'Renter';
    navAuthLink.innerHTML = `<span>Logout (${firstName} &bull; ${roleTag})</span>`;
    navAuthLink.href = '#';
    navAuthLink.onclick = (e) => {
      e.preventDefault();
      controlLogout();
    };
    if (navRegisterLink) {
      navRegisterLink.classList.add('hidden');
      navRegisterLink.style.display = 'none';
    }
  } else {
    navAuthLink.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
        <polyline points="10 17 15 12 10 7"/>
        <line x1="15" y1="12" x2="3" y2="12"/>
      </svg>
      <span>Login</span>
    `;
    navAuthLink.href = './login.html?mode=login';
    navAuthLink.onclick = null;
    if (navRegisterLink) {
      navRegisterLink.classList.remove('hidden');
      navRegisterLink.style.display = '';
    }
  }

  syncNotificationsUI({ showToasts: true });
}

function renderAll() {
  renderListOnly();
  renderDetailOnly();
  renderAuthOnly();
}

function controlSelectGear(id) {
  model.state.selectedId = id;
  model.state.editingId = null;
  model.state.calcInput = { rentalDays: 2, lateDays: 0 };
  ownerViewMode = 'manage';
  renderListOnly();
  renderDetailOnly();
  document.querySelector('#detail-section')?.scrollIntoView({ behavior: 'smooth' });
}

function controlFilterGears({ searchQuery, categoryFilter, statusFilter }) {
  model.state.searchQuery = searchQuery;
  model.state.categoryFilter = categoryFilter;
  model.state.statusFilter = statusFilter;
  renderListOnly();
  const input = document.querySelector('#gear-search-input');
  if (input && searchQuery) {
    input.focus();
    input.setSelectionRange(searchQuery.length, searchQuery.length);
  }
}

function controlEstimate({ rentalDays, lateDays }) {
  try {
    model.state.calcInput = { rentalDays: Number(rentalDays), lateDays: Number(lateDays) };
    model.computeSelectedEstimate();
    renderDetailOnly();
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

async function controlRentGear(id) {
  try {
    await model.rentGear(id);
    renderListOnly();
    renderDetailOnly();
    gearDetailView.renderSuccess('Rental request sent! Waiting for Owner approval.');
    await syncNotificationsUI({ showToasts: false });
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

async function controlApproveRequest(id) {
  try {
    await model.approveRentRequest(id);
    renderListOnly();
    renderDetailOnly();
    gearDetailView.renderSuccess('Rental request accepted! Renter can now view their Official Receipt.');
    await syncNotificationsUI({ showToasts: false });
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

async function controlDeclineRequest(id) {
  try {
    await model.declineRentRequest(id);
    renderListOnly();
    renderDetailOnly();
    gearDetailView.renderSuccess('Rental request declined and renter has been notified.');
    await syncNotificationsUI({ showToasts: false });
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

async function controlReturnGear(id) {
  try {
    await model.returnGear(id);
    renderListOnly();
    renderDetailOnly();
    gearDetailView.renderSuccess('Return confirmed! Receipt updated and renter notified.');
    await syncNotificationsUI({ showToasts: false });
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

function controlStartCreate() {
  model.state.editingId = null;
  ownerViewMode = 'create';
  renderDetailOnly();
  document.querySelector('#detail-section')?.scrollIntoView({ behavior: 'smooth' });
}

function controlStartEdit(id) {
  model.state.selectedId = id;
  model.state.editingId = id;
  ownerViewMode = 'edit';
  renderDetailOnly();
}

function controlCancelEdit() {
  model.state.editingId = null;
  ownerViewMode = model.state.selectedId ? 'manage' : 'create';
  renderDetailOnly();
}

async function controlSaveGear(formData) {
  try {
    if (model.state.editingId) {
      await model.updateGear(model.state.editingId, formData);
      ownerViewMode = 'manage';
      renderListOnly();
      renderDetailOnly();
      gearDetailView.renderSuccess('Equipment & picture updated! Notification sent.');
    } else {
      await model.createGear(formData);
      ownerViewMode = 'create';
      renderListOnly();
      renderDetailOnly();
      gearDetailView.renderSuccess('New equipment posted! Students have been notified.');
    }
    await syncNotificationsUI({ showToasts: false });
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

async function controlDeleteGear(id) {
  try {
    await model.deleteGear(id);
    ownerViewMode = 'create';
    renderListOnly();
    renderDetailOnly();
    gearDetailView.renderSuccess('Equipment listing deleted.');
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

function controlLogout() {
  showLogoutConfirm(() => {
    model.logout();
    ownerViewMode = 'create';
    renderAll();
  });
}

async function init() {
  model.restoreSession();
  initNotifications({ onSelectGear: controlSelectGear, onDataChanged: renderAll });
  renderAuthOnly();
  gearListView.renderSpinner('Loading equipment listings...');
  try {
    ownerViewMode = 'create';
    await model.loadGears();
    renderAll();
  } catch (err) {
    gearListView.renderError(err.message);
  }

  gearListView.addHandlerSelect(controlSelectGear);
  gearListView.addHandlerNewGear(controlStartCreate);
  gearListView.addHandlerFilter(controlFilterGears);
  gearDetailView.addHandlerEstimate(controlEstimate);
  gearDetailView.addHandlerInlineForm(controlSaveGear, controlCancelEdit, controlStartCreate);
  gearDetailView.addHandlerActions(
    controlStartEdit,
    controlDeleteGear,
    controlRentGear,
    controlReturnGear,
    controlApproveRequest,
    controlDeclineRequest
  );
}

init();