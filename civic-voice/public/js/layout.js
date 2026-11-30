import {
  LANGUAGES,
  getSelectedLanguage,
  setSelectedLanguage,
  getLanguageLabel
} from './app.js';

const GLOBE_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>`;

const NAV_ICONS = {
  home: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/></svg>`,
  track: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>`,
  about: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>`,
  help: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/></svg>`
};

export function renderChrome({ activeNav = 'home', showBottomNav = true, showHeaderRight = true, onLanguageChange } = {}) {
  const shell = document.querySelector('.app-shell');
  if (!shell) return;

  if (!document.querySelector('.skip-link')) {
    const skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#mainContent';
    skip.textContent = 'Skip to content';
    document.body.prepend(skip);
  }

  const headerHost = document.getElementById('appHeader');
  if (headerHost) {
    headerHost.innerHTML = `
      <header class="app-header">
        <a class="brand" href="/index.html">
          <div class="emblem" aria-hidden="true">GOI</div>
          <div>
            <span class="brand-title">Jan Sunwai</span>
            <span class="brand-sub">Citizen Grievance Portal</span>
          </div>
        </a>
        ${showHeaderRight ? `
        <div class="lang-picker">
          <button id="langBtn" class="lang-btn" type="button" aria-label="Choose language" aria-expanded="false">
            ${GLOBE_SVG}
            <span id="currentLangLabel">${getLanguageLabel(getSelectedLanguage())}</span>
          </button>
          <div id="langDropdown" class="lang-dropdown" role="menu"></div>
        </div>` : ''}
      </header>
      <div class="tricolour-strip" aria-hidden="true">
        <span></span><span></span><span></span>
      </div>
    `;
  }

  const footerHost = document.getElementById('appFooter');
  if (footerHost) {
    footerHost.innerHTML = `
      <footer class="app-footer">
        <p class="footer-note">Demo portal for citizen voice grievance registration. Not an official government submission.</p>
        <p class="footer-helpline">Helpline: 1800-XXX-XXXX (Demo)</p>
        <div class="footer-trust">
          <span>12 Languages</span>
          <span>Secure</span>
          <span>Fast</span>
          <span>Gov Integrated</span>
        </div>
      </footer>
    `;
  }

  const navHost = document.getElementById('appBottomNav');
  if (navHost && showBottomNav) {
    const items = [
      { id: 'home', label: 'Home', href: '/index.html', icon: NAV_ICONS.home },
      { id: 'track', label: 'Track', href: '/track.html', icon: NAV_ICONS.track },
      { id: 'about', label: 'About', href: '/about.html', icon: NAV_ICONS.about },
      { id: 'help', label: 'Help', href: '/help.html', icon: NAV_ICONS.help }
    ];
    navHost.innerHTML = `
      <nav class="bottom-nav" aria-label="Primary navigation">
        ${items
          .map(
            (item) => `
          <a class="nav-item ${activeNav === item.id ? 'active' : ''}" href="${item.href}">
            ${item.icon}
            <span>${item.label}</span>
          </a>`
          )
          .join('')}
      </nav>
    `;
  }

  initHeaderDropdown(onLanguageChange);
}

export function refreshHeaderLanguageLabel(overrideCode) {
  const label = document.getElementById('currentLangLabel');
  if (!label) return;
  const code = overrideCode !== undefined ? overrideCode : getSelectedLanguage();
  label.textContent = getLanguageLabel(code);
}

function initHeaderDropdown(onLanguageChange) {
  const btn = document.getElementById('langBtn');
  const dropdown = document.getElementById('langDropdown');
  if (!btn || !dropdown) return;

  function renderOptions() {
    const active = getSelectedLanguage();
    refreshHeaderLanguageLabel(active);
    dropdown.textContent = '';

    LANGUAGES.forEach((lang) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'lang-option' + (lang.code === active ? ' active' : '');
      option.setAttribute('role', 'menuitem');

      const nameSpan = document.createElement('span');
      nameSpan.textContent = `${lang.native} (${lang.english})`;
      option.appendChild(nameSpan);

      if (lang.typingOnly) {
        const tag = document.createElement('span');
        tag.className = 'lang-tag';
        tag.textContent = 'Typing only';
        option.appendChild(tag);
      }

      option.addEventListener('click', () => {
        setSelectedLanguage(lang.code);
        dropdown.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        renderOptions();
        if (typeof onLanguageChange === 'function') {
          onLanguageChange(lang.code);
        }
      });
      dropdown.appendChild(option);
    });
  }

  renderOptions();

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = dropdown.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(isOpen));
  });

  document.addEventListener('click', () => {
    dropdown.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
  });
}

export function openLanguageSheet({ onSelect, onCancel } = {}) {
  let backdrop = document.getElementById('langSheetBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'langSheetBackdrop';
    backdrop.className = 'sheet-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'sheetTitle');
    backdrop.innerHTML = `
      <div class="lang-sheet">
        <div class="sheet-handle" aria-hidden="true"></div>
        <h2 id="sheetTitle" class="sheet-title">Which language will you speak in?</h2>
        <p class="sheet-hint">Choose the language you will speak.</p>
        <div id="sheetGrid" class="sheet-grid"></div>
        <div class="sheet-actions">
          <button id="sheetCancelBtn" class="btn btn-secondary" type="button">Cancel</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
  }

  const grid = backdrop.querySelector('#sheetGrid');
  const cancelBtn = backdrop.querySelector('#sheetCancelBtn');
  const current = getSelectedLanguage();

  grid.textContent = '';
  LANGUAGES.forEach((lang) => {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'lang-tile' + (lang.code === current ? ' selected' : '');

    const nativeEl = document.createElement('span');
    nativeEl.className = 'lang-tile-native';
    nativeEl.textContent = lang.native;
    tile.appendChild(nativeEl);

    const engEl = document.createElement('span');
    engEl.className = 'lang-tile-english';
    engEl.textContent = lang.english;
    tile.appendChild(engEl);

    if (lang.typingOnly) {
      const tagEl = document.createElement('span');
      tagEl.className = 'lang-tile-tag';
      tagEl.textContent = 'Typing only';
      tile.appendChild(tagEl);
    }

    if (lang.code === current) {
      const checkEl = document.createElement('span');
      checkEl.className = 'lang-tile-check';
      checkEl.setAttribute('aria-hidden', 'true');
      checkEl.textContent = '✓';
      tile.appendChild(checkEl);
    }

    tile.addEventListener('click', () => {
      setSelectedLanguage(lang.code);
      refreshHeaderLanguageLabel(lang.code);
      closeSheet();
      if (typeof onSelect === 'function') {
        onSelect(lang.code);
      }
    });

    grid.appendChild(tile);
  });

  function closeSheet() {
    backdrop.classList.remove('open');
    setTimeout(() => {
      backdrop.classList.add('hidden');
    }, 200);
  }

  cancelBtn.onclick = () => {
    closeSheet();
    if (typeof onCancel === 'function') {
      onCancel();
    }
  };

  backdrop.onclick = (e) => {
    if (e.target === backdrop) {
      closeSheet();
      if (typeof onCancel === 'function') {
        onCancel();
      }
    }
  };

  backdrop.classList.remove('hidden');
  requestAnimationFrame(() => {
    backdrop.classList.add('open');
  });
}
