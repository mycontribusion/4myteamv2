import './style.css'
import { getPatients, getWards, seedWards, addPatient, updatePatient, deletePatient } from './src/db.js'
import { registerSW } from 'virtual:pwa-register'

// Register Service Worker for Offline Support
registerSW({ immediate: true })

// App State
let currentPage = 'dashboard';
let patients = [];
let wards = [];

// DOM Elements
const contentEl = document.getElementById('content');
const navButtons = document.querySelectorAll('#main-nav button');
const syncStatusEl = document.getElementById('sync-status');

// Initialize App
async function init() {
  await seedWards();
  await refreshData();
  render();
  
  // Navigation
  navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      currentPage = btn.dataset.page;
      navButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render();
    });
  });

  // Online/Offline status
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();
}

async function refreshData() {
  patients = await getPatients();
  wards = await getWards();
}

function updateOnlineStatus() {
  const isOnline = navigator.onLine;
  syncStatusEl.innerHTML = `
    <span class="status-dot" style="background: ${isOnline ? '#10b981' : '#ef4444'}; display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px;"></span>
    ${isOnline ? 'Online' : 'Offline Mode'}
  `;
}

// Rendering Logic
function render() {
  contentEl.innerHTML = '';
  const pageContainer = document.createElement('div');
  pageContainer.className = 'animate-fade-in';

  switch (currentPage) {
    case 'dashboard':
      renderDashboard(pageContainer);
      break;
    case 'patients':
      renderPatients(pageContainer);
      break;
    case 'wards':
      renderWards(pageContainer);
      break;
    case 'add-patient':
      renderAddPatient(pageContainer);
      break;
  }

  contentEl.appendChild(pageContainer);
}

function renderDashboard(container) {
  const stats = {
    total: patients.length,
    critical: patients.filter(p => p.status === 'Critical').length,
    stable: patients.filter(p => p.status === 'Stable').length,
    occupancy: Math.round((patients.length / wards.reduce((acc, w) => acc + w.capacity, 0)) * 100) || 0
  };

  container.innerHTML = `
    <h1>Dashboard</h1>
    <div class="grid">
      <div class="card glass">
        <h3 class="text-muted">Total Patients</h3>
        <p style="font-size: 2.5rem; font-weight: 700;">${stats.total}</p>
      </div>
      <div class="card glass">
        <h3 class="text-muted">Critical Status</h3>
        <p style="font-size: 2.5rem; font-weight: 700; color: var(--danger);">${stats.critical}</p>
      </div>
      <div class="card glass">
        <h3 class="text-muted">Total Occupancy</h3>
        <p style="font-size: 2.5rem; font-weight: 700; color: var(--primary);">${stats.occupancy}%</p>
      </div>
    </div>
    <h2 style="margin-top: 2rem;">Recent Activity</h2>
    <div class="card glass">
      ${patients.length === 0 ? '<p class="text-muted">No recent patients added.</p>' : 
        patients.slice(-3).reverse().map(p => `
          <div style="display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid var(--surface-border);">
            <span>${p.name} - ${p.ward}</span>
            <span class="text-muted">${new Date(p.createdAt).toLocaleTimeString()}</span>
          </div>
        `).join('')
      }
    </div>
  `;
}

function renderPatients(container) {
  container.innerHTML = `
    <h1>All Patients</h1>
    <div class="card glass">
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="text-align: left; border-bottom: 1px solid var(--surface-border);">
            <th style="padding: 1rem;">Name</th>
            <th style="padding: 1rem;">Ward</th>
            <th style="padding: 1rem;">Status</th>
            <th style="padding: 1rem;">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${patients.length === 0 ? '<tr><td colspan="4" style="padding: 2rem; text-align: center;" class="text-muted">No patients found.</td></tr>' : 
            patients.map(p => `
            <tr style="border-bottom: 1px solid var(--surface-border);">
              <td style="padding: 1rem;">${p.name}</td>
              <td style="padding: 1rem;">${p.ward}</td>
              <td style="padding: 1rem;">
                <span style="background: ${getStatusColor(p.status)}; padding: 0.2rem 0.6rem; border-radius: 10px; font-size: 0.75rem;">${p.status}</span>
              </td>
              <td style="padding: 1rem;">
                <button onclick="window.deletePatientHandler(${p.id})" style="background: none; border: none; color: var(--danger); cursor: pointer;">Delete</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function renderWards(container) {
  container.innerHTML = `
    <h1>Wards Overview</h1>
    <div class="grid">
      ${wards.map(w => {
        const wardPatients = patients.filter(p => p.ward === w.name);
        const occupancy = Math.round((wardPatients.length / w.capacity) * 100);
        return `
          <div class="card glass">
            <h3>${w.name}</h3>
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.5rem;">
              <span class="text-muted">Occupancy</span>
              <span>${wardPatients.length} / ${w.capacity}</span>
            </div>
            <div style="width: 100%; height: 8px; background: var(--surface-border); border-radius: 4px; overflow: hidden;">
              <div style="width: ${occupancy}%; height: 100%; background: ${occupancy > 80 ? 'var(--danger)' : 'var(--primary)'}; transition: width 0.3s;"></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderAddPatient(container) {
  container.innerHTML = `
    <h1>New Patient Registration</h1>
    <div class="card glass" style="max-width: 600px;">
      <form id="patient-form">
        <label>Full Name</label>
        <input type="text" id="p-name" placeholder="John Doe" required>
        
        <label>Ward</label>
        <select id="p-ward">
          ${wards.map(w => `<option value="${w.name}">${w.name}</option>`).join('')}
        </select>

        <label>Status</label>
        <select id="p-status">
          <option value="Stable">Stable</option>
          <option value="Observation">Observation</option>
          <option value="Critical">Critical</option>
        </select>

        <label>Notes</label>
        <textarea id="p-notes" rows="4" placeholder="Additional details..."></textarea>

        <button type="submit" class="btn-primary" style="width: 100%;">Register Patient</button>
      </form>
    </div>
  `;

  container.querySelector('#patient-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const newPatient = {
      name: container.querySelector('#p-name').value,
      ward: container.querySelector('#p-ward').value,
      status: container.querySelector('#p-status').value,
      notes: container.querySelector('#p-notes').value,
    };
    await addPatient(newPatient);
    await refreshData();
    currentPage = 'patients';
    render();
    
    // Update nav active state
    navButtons.forEach(b => b.classList.remove('active'));
    document.querySelector('[data-page="patients"]').classList.add('active');
  });
}

function getStatusColor(status) {
  switch (status) {
    case 'Stable': return 'var(--success)';
    case 'Observation': return 'var(--warning)';
    case 'Critical': return 'var(--danger)';
    default: return 'var(--text-muted)';
  }
}

// Global Handlers
window.deletePatientHandler = async (id) => {
  if (confirm('Are you sure you want to delete this patient record?')) {
    await deletePatient(id);
    await refreshData();
    render();
  }
};

// Start the app
init();
