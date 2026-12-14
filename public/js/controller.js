import * as model from './model.js';
import gearListView from './views/GearListView.js';
import gearDetailView from './views/GearDetailView.js';
import gearFormView from './views/GearFormView.js';
import authView from './views/AuthView.js';

function renderListOnly() {
  gearListView.render({
    gears: model.getFilteredGears(),
    selectedId: model.state.selectedId,
    searchQuery: model.state.searchQuery,
    categoryFilter: model.state.categoryFilter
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

  gearDetailView.render({
    gear: model.getSelectedGear(),
    estimate,
    calcInput: model.state.calcInput,
    currentUser: model.state.currentUser
  });

  if (calcError) gearDetailView.renderError(calcError);
}

function renderFormOnly() {
  gearFormView.render({ editingGear: model.getEditingGear() });
}

function renderAuthOnly() {
  authView.render({
    currentUser: model.state.currentUser,
    mode: model.state.authMode
  });
}

function renderAll() {
  renderListOnly();
  renderDetailOnly();
  renderFormOnly();
  renderAuthOnly();
}

function controlSelectGear(id) {
  model.state.selectedId = id;
  model.state.calcInput = { rentalDays: 2, lateDays: 0 };
  renderListOnly();
  renderDetailOnly();
}

function controlFilterGears({ searchQuery, categoryFilter }) {
  model.state.searchQuery = searchQuery;
  model.state.categoryFilter = categoryFilter;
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

async function controlSaveGear(formData) {
  try {
    gearFormView.clearFeedback();
    if (model.state.editingId) {
      await model.updateGear(model.state.editingId, formData);
    } else {
      await model.createGear(formData);
    }
    renderListOnly();
    renderDetailOnly();
    renderFormOnly();
    gearFormView.renderSuccess('Equipment listing saved successfully.');
  } catch (err) {
    gearFormView.renderError(err.message);
  }
}

function controlStartEdit(id) {
  model.state.editingId = id;
  renderFormOnly();
  document.querySelector('#form-section').scrollIntoView({ behavior: 'smooth' });
}

function controlCancelEdit() {
  model.state.editingId = null;
  renderFormOnly();
}

async function controlDeleteGear(id) {
  try {
    await model.deleteGear(id);
    renderListOnly();
    renderDetailOnly();
    renderFormOnly();
  } catch (err) {
    gearDetailView.renderError(err.message);
  }
}

function controlToggleAuthMode() {
  model.state.authMode = model.state.authMode === 'login' ? 'register' : 'login';
  renderAuthOnly();
}

async function controlAuthSubmit(credentials) {
  try {
    await model.authenticate(credentials);
    renderAll();
    authView.renderSuccess('Authentication successful.');
  } catch (err) {
    authView.renderError(err.message);
  }
}

function controlLogout() {
  model.logout();
  renderAll();
}

async function init() {
  gearListView.renderSpinner('Loading equipment listings...');
  try {
    model.restoreSession();
    await model.loadGears();
    renderAll();
  } catch (err) {
    gearListView.renderError(err.message);
  }

  gearListView.addHandlerSelect(controlSelectGear);
  gearListView.addHandlerFilter(controlFilterGears);
  gearDetailView.addHandlerEstimate(controlEstimate);
  gearDetailView.addHandlerActions(controlStartEdit, controlDeleteGear);
  gearFormView.addHandlerSubmit(controlSaveGear);
  gearFormView.addHandlerCancel(controlCancelEdit);
  authView.addHandlerAuthSubmit(controlAuthSubmit);
  authView.addHandlerToggleMode(controlToggleAuthMode);
  authView.addHandlerLogout(controlLogout);
}

init();
