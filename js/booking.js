/* ==========================================================
   BOOKING MODULE — Slots, Thursday Validation & Token Generation
   ========================================================== */
(function () {
  window.getAppointments = function () {
    return JSON.parse(localStorage.getItem('sm_appointments') || '[]');
  };

  window.saveAppointments = function (list) {
    localStorage.setItem('sm_appointments', JSON.stringify(list));
  };

  window.getBlockedSlots = function () {
    return JSON.parse(localStorage.getItem('sm_blocked') || '{}');
  };

  window.saveBlockedSlots = function (map) {
    localStorage.setItem('sm_blocked', JSON.stringify(map));
  };

  window.renderSlots = async function () {
    const dateEl = document.getElementById('bookingDate');
    const container = document.getElementById('slotsContainer');
    const hidden = document.getElementById('selectedSlot');
    const notice = document.getElementById('thursdayNotice');
    if (!dateEl || !container || !hidden) return;

    const dateInput = dateEl.value;
    hidden.value = '';

    if (dateInput && notice) {
      const day = new Date(dateInput + 'T00:00:00').getDay();
      notice.classList.toggle('show', day !== 4);
    }

    let bookedSet = new Set();
    let blockedSet = new Set();

    if (window.SheetsAPI && window.SheetsAPI.isConfigured() && dateInput) {
      container.innerHTML = `<span style="grid-column:1/-1;font-size:0.86rem;color:var(--text-muted);">${window.currentLang === 'mr' ? 'उपलब्ध वेळा तपासत आहे...' : 'Checking available slots...'}</span>`;
      try {
        const data = await window.SheetsAPI.getAvailability(dateInput);
        if (data && data.ok) {
          bookedSet = new Set(data.booked || []);
          blockedSet = new Set(data.blocked || []);
          if (typeof data.waNumber === 'string') {
            localStorage.setItem('sm_wa_number', data.waNumber.trim());
          }
        }
      } catch (err) {
        console.error('Sheets availability check failed:', err);
      }
    } else {
      const appts = window.getAppointments().filter((a) => a.date === dateInput && a.status !== 'Cancelled');
      bookedSet = new Set(appts.map((a) => a.slot));
      blockedSet = new Set(window.getBlockedSlots()[dateInput] || []);
    }

    container.innerHTML = '';
    window.SM_SLOTS.forEach((slot) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'slot-pill';
      btn.textContent = slot;

      if (bookedSet.has(slot) || blockedSet.has(slot)) {
        btn.disabled = true;
        btn.title = blockedSet.has(slot) ? 'Unavailable' : 'Booked';
      } else {
        btn.addEventListener('click', () => {
          container.querySelectorAll('.slot-pill').forEach((p) => p.classList.remove('selected'));
          btn.classList.add('selected');
          hidden.value = slot;
        });
      }
      container.appendChild(btn);
    });
  };

  window.submitBooking = async function (e) {
    e.preventDefault();
    const slot = document.getElementById('selectedSlot').value;
    if (!slot) {
      alert(window.currentLang === 'mr' ? 'कृपया उपलब्ध वेळ निवडा.' : 'Please select an available time slot.');
      return;
    }

    const form = document.getElementById('bookingForm');
    const submitBtn = form.querySelector('button[type="submit"]');
    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = window.currentLang === 'mr' ? 'नोंदणी होत आहे...' : 'Booking...';

    const payload = {
      name: document.getElementById('devoteeName').value.trim(),
      phone: document.getElementById('devoteePhone').value.trim(),
      date: document.getElementById('bookingDate').value,
      slot,
      note: document.getElementById('devoteeNote').value.trim()
    };

    try {
      let token = 'SM-2026-' + Math.floor(1000 + Math.random() * 9000);

      if (window.SheetsAPI && window.SheetsAPI.isConfigured()) {
        const res = await window.SheetsAPI.post({ action: 'book', ...payload });
        if (!res || !res.ok) {
          alert(res && res.error ? res.error : 'Slot unavailable. Please refresh slots.');
          await window.renderSlots();
          return;
        }
        token = res.token;
      } else {
        const list = window.getAppointments();
        list.unshift({ token, ...payload, status: 'Pending' });
        window.saveAppointments(list);
      }

      form.style.display = 'none';
      document.getElementById('confirmationBox').classList.add('show');
      document.getElementById('confToken').textContent = token;
      document.getElementById('confDetails').textContent =
        `${payload.name} | ${payload.date} @ ${payload.slot} | Jai Shankar Pratishthan, 941/8, Sudarshan Society, Pramod Dixit Chowk, Canal Road, Model Colony, Shivajinagar, Pune`;

      document.getElementById('confWaBtn').onclick = () => {
        const msg = `|| श्री शंकर महाराज प्रसन्न ||\nToken: ${token}\nनाव: ${payload.name}\nतारीख: ${payload.date}\nवेळ: ${payload.slot}\nठिकाण: जय शंकर प्रतिष्ठान, ९४१/८, सुदर्शन सोसायटी, प्रमोद दीक्षित चौक, कॅनॉल रोड, मॉडेल कॉलनी, शिवाजीनगर, पुणे`;
        window.handleWhatsAppClick(msg);
      };
    } catch (err) {
      alert(window.currentLang === 'mr' ? 'नोंदणी करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.' : 'Could not save booking. Please try again.');
      console.error(err);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  };

  window.resetBookingForm = function () {
    const form = document.getElementById('bookingForm');
    form.reset();
    document.getElementById('bookingDate').value = window.getNextThursdayISO();
    form.style.display = 'block';
    document.getElementById('confirmationBox').classList.remove('show');
    window.renderSlots();
  };

  document.addEventListener('DOMContentLoaded', () => {
    const bookingDate = document.getElementById('bookingDate');
    if (bookingDate) {
      bookingDate.value = window.getNextThursdayISO();
      window.renderSlots();
    }
  });
})();
