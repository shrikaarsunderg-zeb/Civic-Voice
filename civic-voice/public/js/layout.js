/**
 * Civic Voice – Shared layout chrome
 * To swap the logo mark, replace LOGO_MARK_SVG below.
 */
import { LANGUAGES, getSelectedLanguage, setSelectedLanguage, getLanguageLabel } from './app.js';

/* ============================================================
   LOGO MARK – swap this SVG for the final designer asset
   ============================================================ */
const LOGO_MARK_SVG = `
<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
  <path d="M10 3a2 2 0 0 0-2 2v5a2 2 0 0 0 4 0V5a2 2 0 0 0-2-2Z" fill="white"/>
  <path d="M6.5 9.5a3.5 3.5 0 0 0 7 0" stroke="white" stroke-width="1.6" stroke-linecap="round"/>
  <line x1="10" y1="13" x2="10" y2="16" stroke="white" stroke-width="1.6" stroke-linecap="round"/>
  <line x1="7.5" y1="16" x2="12.5" y2="16" stroke="white" stroke-width="1.6" stroke-linecap="round"/>
</svg>`;

/* ============================================================
   NAV ICONS (outline style)
   ============================================================ */
const NAV_ICONS = {
  home: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h5v-5h4v5h5V10"/></svg>`,
  track:`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>`,
  about:`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><circle cx="12" cy="8" r=".6" fill="currentColor"/></svg>`,
  more: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/></svg>`,
};

/* ============================================================
   renderChrome – call once per page
   ============================================================ */
export function renderChrome({ activeNav = 'home', showBottomNav = true, onLanguageChange } = {}) {
  /* Skip link */
  if (!document.querySelector('.skip-link')) {
    const s = document.createElement('a');
    s.className = 'skip-link'; s.href = '#mainContent'; s.textContent = 'Skip to content';
    document.body.prepend(s);
  }

  /* Header */
  const hHost = document.getElementById('appHeader');
  if (hHost) {
    hHost.innerHTML = `
      <header class="app-header">
        <a class="brand" href="/index.html" aria-label="Civic Voice home">
          <div class="cv-logo">${LOGO_MARK_SVG}</div>
          <div>
            <span class="brand-name">Civic Voice</span>
            <span class="brand-tag">Voice-First Citizen Service</span>
          </div>
        </a>
        <div class="lang-picker">
          <button id="langBtn" class="lang-btn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="Choose language">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20M12 2a14.5 14.5 0 0 1 0 20M2 12h20"/></svg>
            <span id="langLabel">${getLanguageLabel(getSelectedLanguage())}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <div id="langDropdown" class="lang-dropdown" role="listbox"></div>
        </div>
      </header>
      <div class="tricolour-strip" aria-hidden="true"><span></span><span></span><span></span></div>`;
    _initDropdown(onLanguageChange);
  }

  /* Bottom nav */
  const nHost = document.getElementById('appBottomNav');
  if (nHost && showBottomNav) {
    const items = [
      { id:'home',  label:'Home',  href:'/index.html' },
      { id:'track', label:'Track', href:'/track.html' },
      { id:'about', label:'About', href:'/about.html' },
      { id:'more',  label:'More',  href:'/help.html'  },
    ];
    nHost.innerHTML = `<nav class="bottom-nav" aria-label="Primary navigation">
      ${items.map(i=>`
        <a class="nav-item${activeNav===i.id?' active':''}" href="${i.href}">
          ${NAV_ICONS[i.id]}<span>${i.label}</span>
        </a>`).join('')}
    </nav>`;
  }

  /* Footer */
  const fHost = document.getElementById('appFooter');
  if (fHost) {
    fHost.innerHTML = `<footer class="app-footer">
      <p>Civic Voice is a demo product. This is not an official government service.</p>
      <p class="footer-links">Support: hello@civicvoice.app (Demo)</p>
    </footer>`;
  }
}

/* ============================================================
   refreshLangLabel – call after language change
   ============================================================ */
export function refreshLangLabel(code) {
  const el = document.getElementById('langLabel');
  if (el) el.textContent = getLanguageLabel(code || getSelectedLanguage());
}

/* ============================================================
   openLanguageSheet
   ============================================================ */
export function openLanguageSheet({ onSelect, onCancel } = {}) {
  let backdrop = document.getElementById('cvLangSheet');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'cvLangSheet';
    backdrop.className = 'sheet-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'sheetTitle');
    backdrop.innerHTML = `
      <div class="lang-sheet">
        <div class="sheet-handle" aria-hidden="true"></div>
        <h2 id="sheetTitle" class="sheet-title">Which language will you speak in?</h2>
        <p class="sheet-hint">Choose the language you will speak.</p>
        <div id="sheetGrid" class="lang-grid"></div>
        <button id="sheetCancel" class="btn btn-outline w-full">Cancel</button>
      </div>`;
    document.body.appendChild(backdrop);
  }

  const grid   = backdrop.querySelector('#sheetGrid');
  const cancel = backdrop.querySelector('#sheetCancel');
  const active = getSelectedLanguage();

  grid.textContent = '';
  LANGUAGES.forEach(lang => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'lang-tile' + (lang.code === active ? ' selected' : '');
    tile.setAttribute('role', 'option');
    tile.setAttribute('aria-selected', String(lang.code === active));
    tile.innerHTML = `
      <span class="lang-tile-native">${lang.native}</span>
      <span class="lang-tile-en">${lang.english}</span>
      ${lang.typingOnly ? '<span class="lang-tile-typing">Typing only</span>' : ''}
      ${lang.code === active ? '<span class="lang-check" aria-hidden="true">✓</span>' : ''}`;
    tile.addEventListener('click', () => {
      setSelectedLanguage(lang.code);
      refreshLangLabel(lang.code);
      _closeSheet(backdrop);
      if (typeof onSelect === 'function') onSelect(lang.code);
    });
    grid.appendChild(tile);
  });

  cancel.onclick = () => { _closeSheet(backdrop); if (typeof onCancel === 'function') onCancel(); };
  backdrop.addEventListener('click', e => { if (e.target === backdrop) { _closeSheet(backdrop); if (typeof onCancel === 'function') onCancel(); } });

  backdrop.classList.remove('hidden');
  requestAnimationFrame(() => backdrop.classList.add('open'));
}

function _closeSheet(backdrop) {
  backdrop.classList.remove('open');
  setTimeout(() => backdrop.classList.add('hidden'), 240);
}

/* ============================================================
   Header dropdown (internal)
   ============================================================ */
function _initDropdown(onLanguageChange) {
  const btn      = document.getElementById('langBtn');
  const dropdown = document.getElementById('langDropdown');
  if (!btn || !dropdown) return;

  function render() {
    const active = getSelectedLanguage();
    refreshLangLabel(active);
    dropdown.textContent = '';
    LANGUAGES.forEach(lang => {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'lang-option' + (lang.code === active ? ' active' : '');
      opt.setAttribute('role', 'option');
      opt.textContent = `${lang.native} (${lang.english})`;
      if (lang.typingOnly) {
        const t = document.createElement('span');
        t.className = 'lang-tag-small'; t.textContent = 'Typing only';
        opt.appendChild(t);
      }
      opt.addEventListener('click', () => {
        setSelectedLanguage(lang.code);
        dropdown.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        render();
        if (typeof onLanguageChange === 'function') onLanguageChange(lang.code);
      });
      dropdown.appendChild(opt);
    });
  }
  render();

  btn.addEventListener('click', e => {
    e.stopPropagation();
    const open = dropdown.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', () => {
    dropdown.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  });
}
