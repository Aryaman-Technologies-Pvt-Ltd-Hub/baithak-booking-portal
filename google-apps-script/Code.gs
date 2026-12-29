/**
 * Google Apps Script — Shankar Maharaj Baithak Booking Backend
 *
 * Setup:
 * 1. Open a Google Sheet -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs and save.
 * 3. In Project Settings -> Script Properties, add:
 *      ADMIN_USER = <your-admin-username>
 *      ADMIN_PASS = <your-admin-password>
 * 4. Deploy -> New deployment -> Web app:
 *      Execute as: Me
 *      Who has access: Anyone
 * 5. Copy the Web App URL (.../exec) into js/sheets-api.js -> SHEETS_WEBAPP_URL.
 */

const SHEET_APPTS = 'Appointments';
const SHEET_BLOCKED = 'BlockedSlots';
const SHEET_SETTINGS = 'Settings';

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    if (headers && headers.length) {
      sheet.appendRow(headers);
    }
  }
  return sheet;
}

function initSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return {
    appts: getOrCreateSheet(ss, SHEET_APPTS, ['Token', 'Name', 'Phone', 'Date', 'Slot', 'Note', 'Status', 'CreatedAt']),
    blocked: getOrCreateSheet(ss, SHEET_BLOCKED, ['Date', 'Slot']),
    settings: getOrCreateSheet(ss, SHEET_SETTINGS, ['Key', 'Value'])
  };
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifyAdmin(user, pass) {
  const props = PropertiesService.getScriptProperties();
  const expectedUser = (props.getProperty('ADMIN_USER') || 'admin').trim();
  const expectedPass = (props.getProperty('ADMIN_PASS') || 'shankar123').trim();
  return String(user || '').trim() === expectedUser && String(pass || '').trim() === expectedPass;
}

function getSetting(settingsSheet, key) {
  const data = settingsSheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === key) return String(data[i][1] || '');
  }
  return '';
}

function setSetting(settingsSheet, key, value) {
  const data = settingsSheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][0]) === key) {
      settingsSheet.getRange(i + 1, 2).setValue(value);
      return;
    }
  }
  settingsSheet.appendRow([key, value]);
}

function doGet(e) {
  const action = (e.parameter && e.parameter.action) || 'availability';
  const sheets = initSheets();

  if (action === 'availability') {
    const date = (e.parameter.date || '').trim();
    const apptsData = sheets.appts.getDataRange().getValues();
    const blockedData = sheets.blocked.getDataRange().getValues();

    const booked = [];
    for (let i = 1; i < apptsData.length; i++) {
      const rowDate = String(apptsData[i][3]);
      const rowSlot = String(apptsData[i][4]);
      const rowStatus = String(apptsData[i][6]);
      if (rowDate === date && rowStatus !== 'Cancelled') {
        booked.push(rowSlot);
      }
    }

    const blocked = [];
    for (let i = 1; i < blockedData.length; i++) {
      if (String(blockedData[i][0]) === date) {
        blocked.push(String(blockedData[i][1]));
      }
    }

    return jsonOut({
      ok: true,
      booked: booked,
      blocked: blocked,
      waNumber: getSetting(sheets.settings, 'wa_number')
    });
  }

  return jsonOut({ ok: false, error: 'Unknown action' });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;
    const sheets = initSheets();

    if (action === 'book') {
      const date = String(body.date || '').trim();
      const slot = String(body.slot || '').trim();
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const note = String(body.note || '').trim();

      if (!date || !slot || !name || !phone) {
        return jsonOut({ ok: false, error: 'Missing required fields' });
      }

      // Prevent double booking
      const apptsData = sheets.appts.getDataRange().getValues();
      for (let i = 1; i < apptsData.length; i++) {
        if (String(apptsData[i][3]) === date && String(apptsData[i][4]) === slot && String(apptsData[i][6]) !== 'Cancelled') {
          return jsonOut({ ok: false, error: 'Slot already booked' });
        }
      }

      const blockedData = sheets.blocked.getDataRange().getValues();
      for (let i = 1; i < blockedData.length; i++) {
        if (String(blockedData[i][0]) === date && String(blockedData[i][1]) === slot) {
          return jsonOut({ ok: false, error: 'Slot is blocked' });
        }
      }

      const token = 'SM-2026-' + Math.floor(1000 + Math.random() * 9000);
      sheets.appts.appendRow([token, name, phone, date, slot, note, 'Pending', new Date().toISOString()]);
      return jsonOut({ ok: true, token: token });
    }

    // Admin-protected actions
    if (!verifyAdmin(body.user, body.pass)) {
      return jsonOut({ ok: false, error: 'Unauthorized' });
    }

    if (action === 'admin_list') {
      const apptsData = sheets.appts.getDataRange().getValues();
      const appointments = [];
      for (let i = apptsData.length - 1; i >= 1; i--) {
        appointments.push({
          token: String(apptsData[i][0]),
          name: String(apptsData[i][1]),
          phone: String(apptsData[i][2]),
          date: String(apptsData[i][3]),
          slot: String(apptsData[i][4]),
          note: String(apptsData[i][5]),
          status: String(apptsData[i][6])
        });
      }

      const blockedData = sheets.blocked.getDataRange().getValues();
      const blockedMap = {};
      for (let i = 1; i < blockedData.length; i++) {
        const d = String(blockedData[i][0]);
        const s = String(blockedData[i][1]);
        if (!blockedMap[d]) blockedMap[d] = [];
        blockedMap[d].push(s);
      }

      return jsonOut({
        ok: true,
        appointments: appointments,
        blocked: blockedMap,
        waNumber: getSetting(sheets.settings, 'wa_number')
      });
    }

    if (action === 'update_status') {
      const token = String(body.token || '');
      const status = String(body.status || 'Pending');
      const apptsData = sheets.appts.getDataRange().getValues();
      for (let i = 1; i < apptsData.length; i++) {
        if (String(apptsData[i][0]) === token) {
          sheets.appts.getRange(i + 1, 7).setValue(status);
          return jsonOut({ ok: true });
        }
      }
      return jsonOut({ ok: false, error: 'Token not found' });
    }

    if (action === 'toggle_block') {
      const date = String(body.date || '');
      const slot = String(body.slot || '');
      const blockedData = sheets.blocked.getDataRange().getValues();
      for (let i = 1; i < blockedData.length; i++) {
        if (String(blockedData[i][0]) === date && String(blockedData[i][1]) === slot) {
          sheets.blocked.deleteRow(i + 1);
          return jsonOut({ ok: true, blocked: false });
        }
      }
      sheets.blocked.appendRow([date, slot]);
      return jsonOut({ ok: true, blocked: true });
    }

    if (action === 'save_wa') {
      setSetting(sheets.settings, 'wa_number', String(body.waNumber || '').trim());
      return jsonOut({ ok: true });
    }

    return jsonOut({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}
