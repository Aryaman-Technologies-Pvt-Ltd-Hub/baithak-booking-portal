/* ==========================================================
   SITE CORE — Language Toggle, Scroll Progress, Mobile Nav & Modals
   ========================================================== */
(function () {
  window.SM_SLOTS = ['5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM'];
  window.currentLang = localStorage.getItem('sm_lang') || 'mr';

  window.getNextThursdayISO = function () {
    const d = new Date();
    const day = d.getDay();
    const diff = (4 - day + 7) % 7 || 7;
    d.setDate(d.getDate() + diff);
    return d.toISOString().split('T')[0];
  };

  window.setLang = function (lang) {
    window.currentLang = lang;
    localStorage.setItem('sm_lang', lang);
    document.documentElement.lang = lang;
    document.body.classList.toggle('en-mode', lang === 'en');

    const btnMr = document.getElementById('btn-mr');
    const btnEn = document.getElementById('btn-en');
    if (btnMr) btnMr.classList.toggle('active', lang === 'mr');
    if (btnEn) btnEn.classList.toggle('active', lang === 'en');

    document.querySelectorAll('[data-mr]').forEach((el) => {
      const val = el.getAttribute('data-' + lang);
      if (val !== null) el.textContent = val;
    });

    document.querySelectorAll('[data-placeholder-mr]').forEach((el) => {
      const val = el.getAttribute('data-placeholder-' + lang);
      if (val !== null) el.setAttribute('placeholder', val);
    });
  };

  window.openModal = function (id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add('show');
  };

  window.closeModal = function (id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove('show');
  };

  document.addEventListener('DOMContentLoaded', () => {
    window.setLang(window.currentLang);

    // Scroll progress bar & mobile scroll cue
    const progressBar = document.getElementById('scrollProgressBar');
    const scrollCue = document.getElementById('mobileScrollCue');
    if (scrollCue) {
      scrollCue.addEventListener('click', (e) => {
        const actions = document.getElementById('heroActions');
        if (!actions) return;
        e.preventDefault();
        const rect = actions.getBoundingClientRect();
        const targetY = window.scrollY + rect.bottom - window.innerHeight + 24;
        window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
      });
    }
    if (progressBar || scrollCue) {
      window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY;
        if (progressBar) {
          const docHeight = document.documentElement.scrollHeight - window.innerHeight;
          const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
          progressBar.style.width = pct + '%';
        }
        if (scrollCue) {
          scrollCue.classList.toggle('hidden', scrollTop > 80);
        }
      }, { passive: true });
    }

    // Mobile nav toggle
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const navMenu = document.getElementById('navMenu');
    if (mobileBtn && navMenu) {
      mobileBtn.addEventListener('click', () => {
        const isOpen = navMenu.classList.toggle('open');
        mobileBtn.setAttribute('aria-expanded', String(isOpen));
      });
      navMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          navMenu.classList.remove('open');
          mobileBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }

    // Close modal on backdrop click or Escape
    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('show');
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.show').forEach((m) => m.classList.remove('show'));
      }
    });

    // Smooth scroll-reveal observer
    const revealEls = document.querySelectorAll('.reveal');
    if (revealEls.length) {
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
        revealEls.forEach((el) => observer.observe(el));
      } else {
        revealEls.forEach((el) => el.classList.add('is-visible'));
      }
    }
  });
})();
