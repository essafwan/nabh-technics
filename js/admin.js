/* ================================
   NABHT-Technics — Admin Panel JS
   ================================ */

const ADMIN_USER_DEFAULT = 'admin';
const ADMIN_PASS_DEFAULT = 'nabh2024';
const KEY_RDV            = 'nabh_rdvs';
const KEY_BLOCKED        = 'nabh_blocked';
const KEY_PASS           = 'nabh_admin_pass';
const KEY_USER           = 'nabh_admin_user';

function getAdminPass() { return localStorage.getItem(KEY_PASS) || ADMIN_PASS_DEFAULT; }
function getAdminUser() { return localStorage.getItem(KEY_USER) || ADMIN_USER_DEFAULT; }

// ── Helpers ──────────────────────────────────────────────────────────────────

function getRDVs() {
  return JSON.parse(localStorage.getItem(KEY_RDV) || '[]');
}
function saveRDVs(data) {
  localStorage.setItem(KEY_RDV, JSON.stringify(data));
}
function getBlocked() {
  return JSON.parse(localStorage.getItem(KEY_BLOCKED) || '[]');
}
function saveBlocked(data) {
  localStorage.setItem(KEY_BLOCKED, JSON.stringify(data));
}

function toast(msg, type = 'success') {
  const wrap = document.getElementById('toastWrap');
  const el = document.createElement('div');
  el.className = 'toast' + (type === 'error' ? ' toast--error' : '');
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function fmtDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function statusBadge(status) {
  const map = {
    pending:   ['badge--pending',   'En attente'],
    confirmed: ['badge--confirmed', 'Confirmé'],
    cancelled: ['badge--cancelled', 'Annulé'],
  };
  const [cls, label] = map[status] || map.pending;
  return `<span class="badge ${cls}">${label}</span>`;
}

function actionBtns(id, status) {
  let html = '';
  if (status !== 'confirmed')
    html += `<button class="action-btn action-btn--confirm" onclick="changeStatus('${id}','confirmed')">✓ Confirmer</button>`;
  if (status !== 'cancelled')
    html += `<button class="action-btn action-btn--cancel" onclick="changeStatus('${id}','cancelled')">✗ Annuler</button>`;
  html += `<button class="action-btn action-btn--delete" onclick="deleteRDV('${id}')">🗑</button>`;
  return `<div class="action-btns">${html}</div>`;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

const loginPage   = document.getElementById('loginPage');
const adminLayout = document.getElementById('adminLayout');

function checkAuth() {
  return sessionStorage.getItem('nabh_admin') === '1';
}
function showAdmin() {
  loginPage.style.display  = 'none';
  adminLayout.style.display = 'flex';
  initAdmin();
}
function showLogin() {
  loginPage.style.display  = 'flex';
  adminLayout.style.display = 'none';
  sessionStorage.removeItem('nabh_admin');
}

if (checkAuth()) showAdmin();

document.getElementById('loginForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const u = document.getElementById('loginUser').value.trim();
  const p = document.getElementById('loginPass').value;
  const err = document.getElementById('loginError');
  if (u === getAdminUser() && p === getAdminPass()) {
    sessionStorage.setItem('nabh_admin', '1');
    err.classList.remove('show');
    showAdmin();
  } else {
    err.classList.add('show');
  }
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  showLogin();
  toast('Déconnecté avec succès.', 'success');
});

// ── Navigation ────────────────────────────────────────────────────────────────

const sectionTitles = {
  dashboard: 'Tableau de bord',
  rdvs:      'Rendez-vous',
  calendar:  'Calendrier',
  settings:  'Paramètres',
};

document.querySelectorAll('.sidebar__link').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const target = link.dataset.section;
    document.querySelectorAll('.sidebar__link').forEach(l => l.classList.remove('active'));
    link.classList.add('active');
    document.querySelectorAll('.admin-section').forEach(s => s.classList.remove('active'));
    document.getElementById('section-' + target).classList.add('active');
    document.getElementById('topbarTitle').textContent = sectionTitles[target];
    if (target === 'rdvs')     renderRDVTable('all');
    if (target === 'calendar') renderCalendar();
    if (target === 'dashboard') renderDashboard();
    if (target === 'settings') setupSettingsForm();
  });
});

// ── Init ──────────────────────────────────────────────────────────────────────

function initAdmin() {
  // Topbar date
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  document.getElementById('topbarDate').textContent =
    now.toLocaleDateString('fr-FR', opts).replace(/^\w/, c => c.toUpperCase());

  renderDashboard();
  setupFilterTabs();
  setupCalendarNav();
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

function renderDashboard() {
  const rdvs = getRDVs();
  const pending   = rdvs.filter(r => r.status === 'pending').length;
  const confirmed = rdvs.filter(r => r.status === 'confirmed').length;
  const cancelled = rdvs.filter(r => r.status === 'cancelled').length;

  document.getElementById('statTotal').textContent     = rdvs.length;
  document.getElementById('statPending').textContent   = pending;
  document.getElementById('statConfirmed').textContent = confirmed;
  document.getElementById('statCancelled').textContent = cancelled;
  document.getElementById('pendingBadge').textContent  = pending;

  // Recent: last 5
  const recent = [...rdvs].reverse().slice(0, 5);
  const tbody = document.getElementById('dashRecentBody');
  if (!recent.length) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-state__icon">📭</div><p>Aucune demande de RDV pour le moment</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = recent.map(r => `
    <tr>
      <td>
        <div class="client-name">${escHtml(r.prenom)} ${escHtml(r.nom)}</div>
        <div class="client-phone">${escHtml(r.telephone)}</div>
      </td>
      <td>${escHtml(r.service)}</td>
      <td>${fmtDate(r.date)}</td>
      <td>${escHtml(r.creneau || '—')}</td>
      <td>${statusBadge(r.status)}</td>
      <td>${actionBtns(r.id, r.status)}</td>
    </tr>
  `).join('');
}

// ── RDV Table ─────────────────────────────────────────────────────────────────

let currentFilter = 'all';

function renderRDVTable(filter) {
  currentFilter = filter;
  const rdvs = getRDVs();
  const filtered = filter === 'all' ? rdvs : rdvs.filter(r => r.status === filter);
  const reversed = [...filtered].reverse();
  const tbody = document.getElementById('rdvTableBody');

  if (!reversed.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-state__icon">📭</div><p>Aucun rendez-vous${filter !== 'all' ? ' dans cette catégorie' : ''}</p></div></td></tr>`;
    return;
  }
  tbody.innerHTML = reversed.map(r => `
    <tr>
      <td>
        <div class="client-name">${escHtml(r.prenom)} ${escHtml(r.nom)}</div>
        <div class="client-phone">${escHtml(r.telephone)} · ${escHtml(r.email)}</div>
      </td>
      <td>${escHtml(r.service)}</td>
      <td>${fmtDate(r.date)}</td>
      <td>${escHtml(r.creneau || '—')}</td>
      <td style="font-size:0.82rem; color: var(--text-muted);">${escHtml(r.adresse || '—')}</td>
      <td>${statusBadge(r.status)}</td>
      <td>${actionBtns(r.id, r.status)}</td>
    </tr>
  `).join('');
}

function setupFilterTabs() {
  document.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderRDVTable(tab.dataset.filter);
    });
  });
}

// ── RDV Actions ───────────────────────────────────────────────────────────────

window.changeStatus = function(id, status) {
  const rdvs = getRDVs();
  const idx = rdvs.findIndex(r => r.id === id);
  if (idx === -1) return;
  rdvs[idx].status = status;
  saveRDVs(rdvs);
  const labels = { confirmed: 'confirmé', cancelled: 'annulé' };
  toast(`RDV ${labels[status] || status} avec succès.`);
  renderDashboard();
  renderRDVTable(currentFilter);
};

window.deleteRDV = function(id) {
  if (!confirm('Supprimer définitivement ce RDV ?')) return;
  const rdvs = getRDVs().filter(r => r.id !== id);
  saveRDVs(rdvs);
  toast('RDV supprimé.', 'error');
  renderDashboard();
  renderRDVTable(currentFilter);
};

// ── Calendar ──────────────────────────────────────────────────────────────────

let calYear, calMonth, selectedDate = null;

function setupCalendarNav() {
  const now = new Date();
  calYear  = now.getFullYear();
  calMonth = now.getMonth();
  renderCalendar();

  document.getElementById('calPrev').addEventListener('click', () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });
  document.getElementById('calNext').addEventListener('click', () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });
  document.getElementById('blockBtn').addEventListener('click', () => {
    if (!selectedDate) return;
    const blocked = getBlocked();
    if (!blocked.includes(selectedDate)) blocked.push(selectedDate);
    saveBlocked(blocked);
    toast('Jour bloqué : ' + fmtDate(selectedDate));
    renderCalendar();
    selectDay(selectedDate);
    renderBlockedList();
  });
  document.getElementById('unblockBtn').addEventListener('click', () => {
    if (!selectedDate) return;
    const blocked = getBlocked().filter(d => d !== selectedDate);
    saveBlocked(blocked);
    toast('Jour débloqué : ' + fmtDate(selectedDate));
    renderCalendar();
    selectDay(selectedDate);
    renderBlockedList();
  });
}

function renderCalendar() {
  const months = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
  document.getElementById('calMonthLabel').textContent = `${months[calMonth]} ${calYear}`;

  const grid = document.getElementById('calGrid');
  const days = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
  const blocked = getBlocked();
  const rdvs = getRDVs();
  const today = new Date().toISOString().split('T')[0];

  // Day name headers
  let html = days.map(d => `<div class="calendar__day-name">${d}</div>`).join('');

  // First day offset (Monday-based)
  const firstDay = new Date(calYear, calMonth, 1);
  let offset = firstDay.getDay() - 1;
  if (offset < 0) offset = 6;

  for (let i = 0; i < offset; i++) {
    html += `<div class="calendar__day calendar__day--empty"></div>`;
  }

  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${calYear}-${String(calMonth + 1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isBlocked  = blocked.includes(iso);
    const isToday    = iso === today;
    const isPast     = iso < today;
    const hasRdv     = rdvs.some(r => r.date === iso && r.status !== 'cancelled');
    const isSelected = iso === selectedDate;

    let cls = 'calendar__day';
    if (isToday)    cls += ' calendar__day--today';
    if (isBlocked)  cls += ' calendar__day--blocked';
    if (hasRdv)     cls += ' calendar__day--has-rdv';
    if (isPast)     cls += ' calendar__day--past';
    if (isSelected) cls += ' calendar__day--selected';

    html += `<div class="${cls}" data-date="${iso}" onclick="selectDay('${iso}')">${d}</div>`;
  }

  grid.innerHTML = html;
  renderBlockedList();
}

window.selectDay = function(iso) {
  selectedDate = iso;

  const blocked = getBlocked();
  const isBlocked = blocked.includes(iso);
  const isPast = iso < new Date().toISOString().split('T')[0];

  document.getElementById('calSelectedDate').textContent = fmtDate(iso);
  document.getElementById('calSelectedSub').textContent  = isBlocked ? 'Ce jour est bloqué' : (isPast ? 'Jour passé' : 'Disponible');

  const blockBtn   = document.getElementById('blockBtn');
  const unblockBtn = document.getElementById('unblockBtn');

  if (isPast) {
    blockBtn.style.display   = 'none';
    unblockBtn.style.display = 'none';
  } else if (isBlocked) {
    blockBtn.style.display   = 'none';
    unblockBtn.style.display = 'block';
  } else {
    blockBtn.style.display   = 'block';
    unblockBtn.style.display = 'none';
  }

  // RDVs for this day
  const dayRdvs = getRDVs().filter(r => r.date === iso && r.status !== 'cancelled');
  const listEl  = document.getElementById('dayRdvList');
  if (!dayRdvs.length) {
    listEl.innerHTML = '';
    return;
  }
  listEl.innerHTML = `<div style="font-size:0.78rem; font-weight:700; text-transform:uppercase; letter-spacing:0.06em; color:var(--text-muted); margin-top:16px; margin-bottom:4px;">RDV ce jour</div>` +
    dayRdvs.map(r => `
      <div class="day-rdv-item">
        <strong>${escHtml(r.prenom)} ${escHtml(r.nom)}</strong>
        <span>${escHtml(r.service)} · ${escHtml(r.creneau || '—')}</span>
      </div>
    `).join('');

  renderCalendar();
};

function renderBlockedList() {
  const blocked = getBlocked().sort();
  const el = document.getElementById('blockedList');
  if (!blocked.length) {
    el.innerHTML = '<p style="font-size:0.82rem; color:var(--text-muted);">Aucun jour bloqué</p>';
    return;
  }
  el.innerHTML = blocked.map(iso => `
    <div style="display:flex; align-items:center; justify-content:space-between; padding:8px 0; border-bottom:1px solid var(--border); font-size:0.82rem;">
      <span style="color:var(--red); font-weight:600;">🔒 ${fmtDate(iso)}</span>
      <button onclick="unblockDate('${iso}')" style="background:none; border:none; font-size:0.75rem; color:var(--text-muted); cursor:pointer; text-decoration:underline;">Débloquer</button>
    </div>
  `).join('');
}

window.unblockDate = function(iso) {
  const blocked = getBlocked().filter(d => d !== iso);
  saveBlocked(blocked);
  if (selectedDate === iso) selectDay(iso);
  renderCalendar();
  toast('Jour débloqué : ' + fmtDate(iso));
};

// ── Settings ──────────────────────────────────────────────────────────────────

function setupSettingsForm() {
  // Prefill current username display
  const display = document.getElementById('currentUserDisplay');
  if (display) display.value = getAdminUser();

  // Username form
  const userForm = document.getElementById('changeUserForm');
  if (userForm && !userForm.dataset.bound) {
    userForm.dataset.bound = '1';
    userForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const newUser = document.getElementById('newUser').value.trim();
      const errEl   = document.getElementById('userError');
      errEl.style.display = 'none';

      if (!newUser || newUser.length < 3) {
        errEl.textContent = "L'identifiant doit contenir au moins 3 caractères.";
        errEl.style.display = 'block';
        return;
      }

      localStorage.setItem(KEY_USER, newUser);
      document.getElementById('currentUserDisplay').value = newUser;
      userForm.reset();
      document.getElementById('currentUserDisplay').value = newUser;
      toast('Identifiant mis à jour : ' + newUser + ' ✅');
    });
  }

  // Password form
  const form = document.getElementById('changePassForm');
  if (!form || form.dataset.bound) return;
  form.dataset.bound = '1';

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const current  = document.getElementById('currentPass').value;
    const newPass  = document.getElementById('newPass').value;
    const confirm  = document.getElementById('confirmPass').value;
    const errEl    = document.getElementById('passError');

    errEl.style.display = 'none';

    if (current !== getAdminPass()) {
      errEl.textContent = 'Le mot de passe actuel est incorrect.';
      errEl.style.display = 'block';
      return;
    }
    if (newPass.length < 6) {
      errEl.textContent = 'Le nouveau mot de passe doit contenir au moins 6 caractères.';
      errEl.style.display = 'block';
      return;
    }
    if (newPass !== confirm) {
      errEl.textContent = 'Les deux mots de passe ne correspondent pas.';
      errEl.style.display = 'block';
      return;
    }

    localStorage.setItem(KEY_PASS, newPass);
    form.reset();
    toast('Mot de passe mis à jour avec succès ! ✅');
  });
}

// ── Security helper ───────────────────────────────────────────────────────────

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
