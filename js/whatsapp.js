/* ==========================================================
   WHATSAPP MODULE — Redirect Handler & Flow Simulator
   ========================================================== */
(function () {
  window.getWaNumber = function () {
    return (localStorage.getItem('sm_wa_number') || '').trim();
  };

  window.handleWhatsAppClick = function (message) {
    const wa = window.getWaNumber();
    if (!wa) {
      window.openModal('waNoticeModal');
      return;
    }
    const url = `https://wa.me/${wa.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  window.openWaSimModal = function () {
    const simDate = document.getElementById('simNextThu');
    if (simDate) simDate.textContent = window.getNextThursdayISO();
    window.openModal('waSimModal');
  };
})();
