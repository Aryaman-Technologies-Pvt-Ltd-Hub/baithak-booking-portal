/* ==========================================================
   ADMIN MODULE — Login, Appointment Actions, Slot Blocking & WA Config
   ========================================================== */
(function () {
  let adminSession = { user: '', pass: '' };
  let remoteAppts = [];
  let remoteBlocked = {};

  window.openAdminModal = function () {
    window.openModal('adminModal');
  };

  window.adminLogin = async function () {
    const u = document.getElementById('adminUser').value.trim();
    const p = document.getElementById('adminPass').value.trim();
    const loginBtn = document.getElementById('adminLoginBtn');
    const origText = loginBtn ? loginBtn.textContent : '';

    if (window.SheetsAPI && window.SheetsAPI.isConfigured()) {
      if (loginBtn) {
        loginBtn.disabled = true;
        loginBtn.textContent = window.currentLang === 'mr' ? 'लॉगिन होत आहे...' : 'Logging in...';
      }
      try {
        const res = await window.SheetsAPI.post({ action: 'admin_list', user: u, pass: p });
        if (!res || !res.ok) {
          alert(window.currentLang === 'mr' ? 'चुकीचे युझरनेम किंवा पासवर्ड.' : 'Invalid username or password.');
          return;
        }
        adminSession = { user: u, pass: p };
        remoteAppts = res.appointments || [];
        remoteBlocked = res.blocked || {};
        if (typeof res.waNumber === 'string') {
          localStorage.setItem('sm_wa_number', res.waNumber.trim());
        }
      } catch (err) {
        alert('Unable to reach Google Sheets backend.');
        console.error(err);
        return;
      } finally {
        if (loginBtn) {
          loginBtn.disabled = false;
          loginBtn.textContent = origText;
        }
      }
    } else {
      if (u !== 'admin' || p !== 'shankar123') {
        alert(window.currentLang === 'mr' ? 'चुकीचे युझरनेम किंवा पासवर्ड.' : 'Invalid username or password.');
        return;
      }
      adminSession = { user: u, pass: p };
    }

    document.getElementById('adminLoginView').style.display = 'none';
    document.getElementById('adminDashView').style.display = 'block';
    const box = document.querySelector('#adminModal .modal-box');
    if (box) box.classList.add('is-dashboard');
    document.getElementById('adminBlockDate').value = window.getNextThursdayISO();
    document.getElementById('adminWaNumber').value = window.getWaNumber();
    window.renderAdminAppts();
    window.renderAdminBlockSlots();
  };

  window.adminLogout = function () {
    adminSession = { user: '', pass: '' };
    const box = document.querySelector('#adminModal .modal-box');
    if (box) box.classList.remove('is-dashboard');
    document.getElementById('adminDashView').style.display = 'none';
    document.getElementById('adminLoginView').style.display = 'block';
  };

  window.switchAdminTab = function (tab, btn) {
    document.querySelectorAll('.admin-tab').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.admin-tab-pane').forEach((p) => {
      p.style.display = 'none';
    });
    document.getElementById('tab-' + tab).style.display = 'block';
  };

  window.refreshAdminData = async function () {
    if (!window.SheetsAPI || !window.SheetsAPI.isConfigured() || !adminSession.user) {
      window.renderAdminAppts();
      window.renderAdminBlockSlots();
      return;
    }
    const btn = document.getElementById('adminRefreshBtn');
    if (btn) btn.disabled = true;
    try {
      const res = await window.SheetsAPI.post({ action: 'admin_list', ...adminSession });
      if (res && res.ok) {
        remoteAppts = res.appointments || [];
        remoteBlocked = res.blocked || {};
        window.renderAdminAppts();
        window.renderAdminBlockSlots();
      }
    } finally {
      if (btn) btn.disabled = false;
    }
  };

  function formatAdminDate(val) {
    if (!val) return '—';
    const d = new Date(val);
    if (!isNaN(d.getTime()) && String(val).includes('GMT')) {
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }
    return String(val);
  }

  function formatAdminTime(val) {
    if (!val) return '—';
    const s = String(val);
    if (s.includes('GMT')) {
      const d = new Date(s);
      if (!isNaN(d.getTime())) {
        return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      }
    }
    return s;
  }

  window.renderAdminAppts = function () {
    const tbody = document.getElementById('adminApptRows');
    const statsEl = document.getElementById('adminStats');
    if (!tbody) return;
    const usingSheets = window.SheetsAPI && window.SheetsAPI.isConfigured();
    const list = usingSheets ? remoteAppts : window.getAppointments();

    if (statsEl) {
      const counts = {
        Total: list.length,
        Pending: list.filter((a) => a.status === 'Pending').length,
        Approved: list.filter((a) => a.status === 'Approved').length,
        Completed: list.filter((a) => a.status === 'Completed').length
      };
      statsEl.innerHTML = Object.entries(counts).map(([label, val]) => `
        <div class="admin-stat-card">
          <div class="admin-stat-label">${label}</div>
          <div class="admin-stat-value">${val}</div>
        </div>
      `).join('');
    }

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6b574e;padding:2rem;">No appointments booked yet.</td></tr>';
      return;
    }
    tbody.innerHTML = list.map((a, idx) => `
      <tr>
        <td class="nowrap-cell"><strong>${a.token}</strong></td>
        <td class="nowrap-cell">${a.name}</td>
        <td class="nowrap-cell"><a href="tel:${a.phone}" style="color:var(--maroon);text-decoration:none;font-weight:500;">${a.phone}</a></td>
        <td class="nowrap-cell">${formatAdminDate(a.date)}<br/><small style="color:var(--text-muted);">${formatAdminTime(a.slot)}</small></td>
        <td class="note-cell">${a.note || '—'}</td>
        <td class="nowrap-cell"><span class="badge badge-${a.status.toLowerCase()}">${a.status}</span></td>
        <td class="nowrap-cell">
          <div class="action-icon-group">
            <button type="button" class="icon-action-btn btn-approve" data-tooltip="Approve" aria-label="Approve" onclick="updateStatus(${idx}, 'Approved')">
              <i class="bi bi-check-lg" aria-hidden="true"></i>
            </button>
            <button type="button" class="icon-action-btn btn-done" data-tooltip="Done" aria-label="Done" onclick="updateStatus(${idx}, 'Completed')">
              <i class="bi bi-check2-all" aria-hidden="true"></i>
            </button>
            <button type="button" class="icon-action-btn btn-cancel" data-tooltip="Cancel" aria-label="Cancel" onclick="updateStatus(${idx}, 'Cancelled')">
              <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  };

  window.updateStatus = async function (idx, status) {
    const usingSheets = window.SheetsAPI && window.SheetsAPI.isConfigured();
    if (usingSheets) {
      const target = remoteAppts[idx];
      if (!target) return;
      const res = await window.SheetsAPI.post({
        action: 'update_status',
        ...adminSession,
        token: target.token,
        status
      });
      if (res && res.ok) {
        target.status = status;
        window.renderAdminAppts();
        window.renderSlots();
      }
      return;
    }

    const list = window.getAppointments();
    if (!list[idx]) return;
    list[idx].status = status;
    window.saveAppointments(list);
    window.renderAdminAppts();
    window.renderSlots();
  };

  window.renderAdminBlockSlots = function () {
    const d = document.getElementById('adminBlockDate').value;
    const grid = document.getElementById('adminBlockGrid');
    if (!grid) return;

    const usingSheets = window.SheetsAPI && window.SheetsAPI.isConfigured();
    const map = usingSheets ? remoteBlocked : window.getBlockedSlots();
    const set = new Set(map[d] || []);
    grid.innerHTML = '';

    window.SM_SLOTS.forEach((slot) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot-pill' + (set.has(slot) ? ' selected' : '');
      b.innerHTML = set.has(slot) ? `<i class="bi bi-slash-circle"></i> ${slot}` : slot;
      b.addEventListener('click', async () => {
        if (usingSheets) {
          const res = await window.SheetsAPI.post({
            action: 'toggle_block',
            ...adminSession,
            date: d,
            slot
          });
          if (res && res.ok) {
            if (res.blocked) set.add(slot);
            else set.delete(slot);
            remoteBlocked[d] = Array.from(set);
            window.renderAdminBlockSlots();
            window.renderSlots();
          }
          return;
        }

        if (set.has(slot)) set.delete(slot);
        else set.add(slot);
        map[d] = Array.from(set);
        window.saveBlockedSlots(map);
        window.renderAdminBlockSlots();
        window.renderSlots();
      });
      grid.appendChild(b);
    });
  };

  window.saveWaSettings = async function () {
    const val = document.getElementById('adminWaNumber').value.trim();
    if (window.SheetsAPI && window.SheetsAPI.isConfigured()) {
      await window.SheetsAPI.post({
        action: 'save_wa',
        ...adminSession,
        waNumber: val
      });
    }
    localStorage.setItem('sm_wa_number', val);
    const statusEl = document.getElementById('waSaveStatus');
    if (statusEl) {
      statusEl.textContent = val
        ? `Saved! Active WhatsApp number: ${val}`
        : 'Cleared! WhatsApp button will show the coming-soon notice.';
    }
  };

  window.clearWaSettings = async function () {
    const input = document.getElementById('adminWaNumber');
    if (input) input.value = '';
    await window.saveWaSettings();
  };
})();
