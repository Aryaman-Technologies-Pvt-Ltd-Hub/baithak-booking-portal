# || श्री शंकर महाराज प्रसन्न || — बैठक नियोजन (Adv. Chaitanya Dixit)

A 100% frontend-only (**HTML, CSS, and Vanilla JavaScript**) bilingual (**मराठी / English**) appointment booking portal for **Adv. Chaitanya Dixit's Thursday Evening Spiritual Guidance (Baithak)** at Model Colony, Pune.

No backend server, database, or build step is required to run or host this site.

---

## 1. Project Structure

```text
Shankar-Maharaj-Booking/
├── index.html                  # Main bilingual booking landing page
├── 404.html                    # Branded fallback error page
├── .nojekyll                   # Tells GitHub Pages to serve files as-is
├── README.md                   # Project documentation
│
├── css/                        # Modular stylesheets
│   ├── site.css                # Master stylesheet (imports all modules + base layout)
│   ├── variables.css           # Sacred palette, spacing, radii, typography & shadows
│   ├── navbar.css              # Sticky glass navbar, language toggle & mobile drawer
│   ├── hero.css                # Invocation strip, hero banner & primary actions
│   ├── about.css               # About section & sacred lotus card
│   ├── booking.css             # Thursday slot picker, booking form & token confirmation
│   ├── venue.css               # Office address & session timings cards
│   ├── modals.css              # WhatsApp Notice, WhatsApp Flow Simulator & Admin Dashboard
│   ├── footer.css              # Footer with sacred invocation
│   └── components/
│       ├── buttons.css         # .btn, .btn-primary, .btn-whatsapp, .btn-outline
│       └── cards.css           # Reusable .card & .lotus-card styles
│
├── js/                         # Client-side interactivity (Vanilla JS)
│   ├── site.js                 # Language switch (MR/EN), scroll progress, mobile drawer, modals
│   ├── booking.js              # Thursday date default, slot availability & token generation
│   ├── whatsapp.js             # WhatsApp link builder & Flow Simulator modal
│   └── admin.js                # Admin portal login, appointment management, slot blocking & WA config
│
└── images/                     # SVG emblem and favicon
    ├── favicon.svg
    └── lotus-emblem.svg
```

---

## 2. Features

- **Bilingual UI (मराठी / English):** Instant toggle persisted in `localStorage` (`sm_lang`).
- **Thursday-Focused Slot Picker:** Defaults to the upcoming Thursday, warns if a non-Thursday date is selected, and disables already-booked or admin-blocked slots.
- **Token Confirmation & WhatsApp Integration:** Generates a `SM-2026-XXXX` token and supports pre-filled WhatsApp messages once an official number is configured in Admin.
- **WhatsApp Flow Preview:** Built-in interactive simulator showing the automated WhatsApp booking flow.
- **Admin Portal:** Manage appointment statuses (`Pending`, `Approved`, `Completed`, `Cancelled`), block/unblock slots per date, and configure the official WhatsApp Business number.

---

## 3. Running Locally

```powershell
cd e:\warkari\Shankar-Maharaj-Booking
npx serve -l 3000
```
Or with Python:
```powershell
cd e:\warkari\Shankar-Maharaj-Booking
python -m http.server 3000 -b 127.0.0.1
```

---

## 4. Google Sheets Backend Setup

1. Create a new **Google Sheet** and open **Extensions → Apps Script**.
2. Paste the contents of `google-apps-script/Code.gs` into `Code.gs` and save.
3. In **Project Settings → Script Properties**, add `ADMIN_USER` and `ADMIN_PASS`.
4. Click **Deploy → New deployment → Web app** (*Execute as: Me*, *Who has access: Anyone*), then paste the Web App URL (`.../exec`) into `SHEETS_WEBAPP_URL` inside `js/sheets-api.js`.

---

## 5. Deployment

Includes `.nojekyll` and `404.html` for direct deployment to **GitHub Pages**, **Netlify**, **Vercel**, or **Cloudflare Pages**.
