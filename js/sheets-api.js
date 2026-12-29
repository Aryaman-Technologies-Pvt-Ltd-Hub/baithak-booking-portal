/* ==========================================================
   GOOGLE SHEETS API CLIENT (with localStorage fallback)
   ========================================================== */
(function () {
  // Paste your deployed Google Apps Script Web App URL (.../exec) below:
  const SHEETS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbx7DYOhkE-4_y2G67WtYNO_VGbc4jBZetXRtVjss14O_eGJUmTfjh93zyhvkOa2xGUW/exec';

  window.SheetsAPI = {
    isConfigured() {
      return Boolean(SHEETS_WEBAPP_URL && SHEETS_WEBAPP_URL.trim());
    },

    async getAvailability(date) {
      const url = `${SHEETS_WEBAPP_URL}?action=availability&date=${encodeURIComponent(date)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Failed to fetch availability');
      return res.json();
    },

    async post(payload) {
      const res = await fetch(SHEETS_WEBAPP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error('Request failed');
      return res.json();
    }
  };
})();
