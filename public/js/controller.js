import * as model from './model.js';
import gearListView from './views/GearListView.js';
import gearDetailView from './views/GearDetailView.js';

// Default mode sa Owner/Admin pag log in kay 'create' (Post Equipment for Rent)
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
  const isOwnerOrAdmin =
    model.state.currentUser &&
    (model.state.currentUser.role === 'owner' || model.state.currentUser.role === 'admin');

  gearDetailView.render({
    gear: selectedGear,
    estimate,
    calcInput: model.state.calcInput,
    currentUser: model.state.currentUser,
    ownerViewMode
  });

  if (calcError && !isOwnerOrAdmin) {
    gearDetailView.renderError(calcError);
  }
}

function renderAuthOnly() {
  const navAuthLink = document.querySelector('#nav-auth-link');
  if (!navAuthLink) return;

  if (model.state.currentUser) {
    const firstName = model.state.currentUser.name.split(' ')[0];
    const roleMap = { admin: 'Admin', owner: 'Owner', renter: 'Renter' };
    const roleTag = roleMap[model.state.currentUser.role] || 'User';
    navAuthLink.textContent = `Logout (${firstName} • ${roleTag})`;
    navAuthLink.href = '#';
    navAuthLink.onclick = (e) => {
      e.preventDefault();
      controlLogout();
    };
  } else {
    navAuthLink.textContent = 'Login / Register';
    navAuthLink.href = './login.html';
    navAuthLink.onclick = null;
  }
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
    gearDetailView.renderSuccess('Rental request confirmed! Status updated to Rented Out.');
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

async function controlReturnGear(id) {
  try {
    await model.returnGear(id);
    renderListOnly();
    renderDetailOnly();
    gearDetailView.renderSuccess('Equipment marked as returned and is now Available.');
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
      gearDetailView.renderSuccess('Equipment & picture updated successfully!');
    } else {
      await model.createGear(formData);
      ownerViewMode = 'create';
      renderListOnly();
      renderDetailOnly();
      gearDetailView.renderSuccess('New equipment posted for rent!');
    }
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
  model.logout();
  ownerViewMode = 'create';
  renderAll();
}

async function init() {
  gearListView.renderSpinner('Loading equipment listings...');
  try {
    model.restoreSession();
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
    controlReturnGear
  );
}
setInterval(async () => {
    const isTypingSearch = document.activeElement?.id === 'gear-search-input';
    if (isTypingSearch) return;
    try {
      await model.loadGears();
      renderListOnly();
      if (ownerViewMode !== 'edit' && ownerViewMode !== 'create') {
        renderDetailOnly();
      }
    } catch {
    }
  }, 5000);

init();S