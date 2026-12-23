/**
 * Universal Letter, Noting & Office Document Layout Adjuster
 * (सार्वभौमिक पत्र, नोटशीट व कार्यालयीन दस्तावेज लेआउट नियंत्रक)
 * Sarkari Forms Seva (सरकारी फॉर्म सेवा)
 * Curated by Niraj Kumar, Section Supervisor, RO, Faridabad
 * 
 * Features:
 * - Dynamic Margin Adjusters (Top, Bottom, Left, Right in mm)
 * - Dynamic Line Spacing / Line-Height Adjuster (Multiplier 1.0x - 2.5x)
 * - Dynamic Font Size Adjuster (A- / A+ from 8px to 20px)
 * - 1-Click "Fit to 1 Page" (1-पेज स्वतः समायोजन)
 * - 1-Click "Reset Defaults" (मूल सेटिंग पुनर्स्थापना)
 * - Instant Live Screen Preview & 100% Exact @media print Sync
 * - Auto-detects paper sheets (.form-sheet, .sheet-a4, .sheet-legal, .psheet, .declaration-sheet, etc.)
 * - Auto-saves user adjustments in localStorage per document
 * - Strict @media print hiding (No print interference)
 */

(function () {
  'use strict';

  // Prevent duplicate execution
  if (window.__LETTER_PRINT_ADJUSTER_INITIALIZED__) return;
  window.__LETTER_PRINT_ADJUSTER_INITIALIZED__ = true;

  const STORAGE_KEY_PREFIX = 'sfs_lpa_settings_v2_';
  const pagePathKey = (location.pathname.split('/').pop() || 'index').replace(/\.html$/i, '');

  // Selectors covering all letters, notings, office notes, declarations, and report documents
  const SHEET_SELECTORS = [
    '#pSheet',
    '.psheet',
    '.sheet-a4',
    '.sheet-legal',
    '.form-sheet',
    '.declaration-sheet',
    '.page-sheet',
    '.document-page',
    '#printableSheet',
    '#printableCertificate',
    '#ltcDocument .document-page',
    '.page',
    '.print-sheet',
    '.sheet'
  ];

  // Fallback defaults
  const FALLBACK_DEFAULTS = {
    top: 14,
    bottom: 10,
    left: 14,
    right: 14,
    lineHeight: 1.35,
    fontSize: 11
  };

  let originalBaseline = null;
  let currentState = { ...FALLBACK_DEFAULTS };

  /**
   * Find all active sheets on the current page
   */
  function getAllSheets() {
    const combinedSelector = SHEET_SELECTORS.join(', ');
    const found = document.querySelectorAll(combinedSelector);
    const sheets = Array.from(found);
    sheets.forEach(s => s.classList.add('lpa-target-sheet'));
    return sheets;
  }

  /**
   * Detect baseline styles from the page's actual sheet
   */
  function detectBaseline() {
    const sheets = getAllSheets();
    if (sheets.length === 0) return { ...FALLBACK_DEFAULTS };

    // Use the first visible sheet or first sheet
    const first = sheets.find(s => s.offsetParent !== null) || sheets[0];
    const comp = window.getComputedStyle(first);

    // Convert px to mm (1px ~ 0.264583mm)
    const pxToMm = (pxStr) => {
      const px = parseFloat(pxStr) || 0;
      return Math.round(px * 0.264583);
    };

    const top = pxToMm(comp.paddingTop) || FALLBACK_DEFAULTS.top;
    const bottom = pxToMm(comp.paddingBottom) || FALLBACK_DEFAULTS.bottom;
    const left = pxToMm(comp.paddingLeft) || FALLBACK_DEFAULTS.left;
    const right = pxToMm(comp.paddingRight) || FALLBACK_DEFAULTS.right;

    let fs = parseFloat(comp.fontSize) || FALLBACK_DEFAULTS.fontSize;
    fs = Math.round(fs * 2) / 2; // nearest 0.5px

    let lh = 1.35;
    if (comp.lineHeight && comp.lineHeight !== 'normal') {
      const lhPx = parseFloat(comp.lineHeight);
      if (lhPx && fs) lh = Math.round((lhPx / fs) * 100) / 100;
    }

    return {
      top: Math.max(2, Math.min(top, 45)),
      bottom: Math.max(2, Math.min(bottom, 45)),
      left: Math.max(2, Math.min(left, 45)),
      right: Math.max(2, Math.min(right, 45)),
      lineHeight: Math.max(1.0, Math.min(lh, 2.4)),
      fontSize: Math.max(8.5, Math.min(fs, 18))
    };
  }

  /**
   * Load saved settings from localStorage
   */
  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PREFIX + pagePathKey);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          top: typeof p.top === 'number' ? p.top : originalBaseline.top,
          bottom: typeof p.bottom === 'number' ? p.bottom : originalBaseline.bottom,
          left: typeof p.left === 'number' ? p.left : originalBaseline.left,
          right: typeof p.right === 'number' ? p.right : originalBaseline.right,
          lineHeight: typeof p.lineHeight === 'number' ? p.lineHeight : originalBaseline.lineHeight,
          fontSize: typeof p.fontSize === 'number' ? p.fontSize : originalBaseline.fontSize
        };
      }
    } catch (e) {
      console.warn('LPA: Load state error', e);
    }
    return { ...originalBaseline };
  }

  /**
   * Save current adjustments
   */
  function persistState() {
    try {
      localStorage.setItem(STORAGE_KEY_PREFIX + pagePathKey, JSON.stringify(currentState));
    } catch (e) {}
  }

  /**
   * Apply dynamic CSS to screen and print views
   */
  function applyStyles() {
    getAllSheets(); // Ensure .lpa-target-sheet is tagged

    let dynStyle = document.getElementById('lpaDynamicStyle');
    if (!dynStyle) {
      dynStyle = document.createElement('style');
      dynStyle.id = 'lpaDynamicStyle';
      document.head.appendChild(dynStyle);
    }

    const { top, bottom, left, right, lineHeight, fontSize } = currentState;
    const headerFontSize = Math.round(fontSize * 1.35 * 10) / 10;

    dynStyle.textContent = `
      /* === LPA Real-time Screen Styles === */
      .lpa-target-sheet {
        box-sizing: border-box !important;
        padding-top: ${top}mm !important;
        padding-bottom: ${bottom}mm !important;
        padding-left: ${left}mm !important;
        padding-right: ${right}mm !important;
        font-size: ${fontSize}px !important;
        line-height: ${lineHeight} !important;
        transition: padding 0.1s ease, font-size 0.1s ease;
      }

      .lpa-target-sheet p,
      .lpa-target-sheet .doc-para,
      .lpa-target-sheet .salutation,
      .lpa-target-sheet .subject-block,
      .lpa-target-sheet .recipient-area,
      .lpa-target-sheet .declaration-text,
      .lpa-target-sheet .content-body,
      .lpa-target-sheet .noting-para,
      .lpa-target-sheet li,
      .lpa-target-sheet td,
      .lpa-target-sheet th,
      .lpa-target-sheet table,
      .lpa-target-sheet [contenteditable]:not(.comp-name-input):not(h1):not(h2):not(.lh-ohi),
      .lpa-target-sheet input:not([type="checkbox"]):not([type="radio"]):not(.comp-name-input):not(.form-main-heading):not(h1) {
        font-size: ${fontSize}px !important;
        line-height: ${lineHeight} !important;
      }

      .lpa-target-sheet h1,
      .lpa-target-sheet h2,
      .lpa-target-sheet .comp-name-input,
      .lpa-target-sheet .form-main-heading,
      .lpa-target-sheet .lh-ohi {
        font-size: ${headerFontSize}px !important;
      }

      /* === LPA Exact Print Sync === */
      @media print {
        @page {
          margin: 0mm !important;
        }

        .lpa-target-sheet {
          box-sizing: border-box !important;
          padding-top: ${top}mm !important;
          padding-bottom: ${bottom}mm !important;
          padding-left: ${left}mm !important;
          padding-right: ${right}mm !important;
          font-size: ${fontSize}px !important;
          line-height: ${lineHeight} !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        .lpa-target-sheet p,
        .lpa-target-sheet .doc-para,
        .lpa-target-sheet .salutation,
        .lpa-target-sheet .subject-block,
        .lpa-target-sheet .recipient-area,
        .lpa-target-sheet .declaration-text,
        .lpa-target-sheet .content-body,
        .lpa-target-sheet .noting-para,
        .lpa-target-sheet li,
        .lpa-target-sheet td,
        .lpa-target-sheet th,
        .lpa-target-sheet table,
        .lpa-target-sheet [contenteditable]:not(.comp-name-input):not(h1):not(h2):not(.lh-ohi),
        .lpa-target-sheet input:not([type="checkbox"]):not([type="radio"]):not(.comp-name-input):not(.form-main-heading):not(h1) {
          font-size: ${fontSize}px !important;
          line-height: ${lineHeight} !important;
        }

        .lpa-target-sheet h1,
        .lpa-target-sheet h2,
        .lpa-target-sheet .comp-name-input,
        .lpa-target-sheet .form-main-heading,
        .lpa-target-sheet .lh-ohi {
          font-size: ${headerFontSize}px !important;
        }

        .lpa-dock-wrap,
        .lpa-floating-pill,
        .lpa-toast {
          display: none !important;
        }
      }
    `;

    updateUI();
  }

  /**
   * Update numbers displayed in the control UI
   */
  function updateUI() {
    const elTop = document.getElementById('lpaValTop');
    const elBottom = document.getElementById('lpaValBottom');
    const elLeft = document.getElementById('lpaValLeft');
    const elRight = document.getElementById('lpaValRight');
    const elLine = document.getElementById('lpaValLine');
    const elFont = document.getElementById('lpaValFont');
    const elPillBadge = document.getElementById('lpaPillBadge');

    if (elTop) elTop.textContent = `${currentState.top}mm`;
    if (elBottom) elBottom.textContent = `${currentState.bottom}mm`;
    if (elLeft) elLeft.textContent = `${currentState.left}mm`;
    if (elRight) elRight.textContent = `${currentState.right}mm`;
    if (elLine) elLine.textContent = `${currentState.lineHeight.toFixed(2)}×`;
    if (elFont) elFont.textContent = `${currentState.fontSize}px`;
    if (elPillBadge) {
      elPillBadge.textContent = `T:${currentState.top} B:${currentState.bottom} L:${currentState.left} R:${currentState.right} | ${currentState.fontSize}px`;
    }
  }

  /**
   * Toast notification
   */
  function showToast(msg) {
    let toast = document.getElementById('lpaToast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'lpaToast';
      toast.className = 'lpa-toast no-print';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast.__timer);
    toast.__timer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2400);
  }

  /**
   * Inject UI Styles
   */
  function injectBaseUIStyles() {
    if (document.getElementById('lpaBaseStyles')) return;
    const style = document.createElement('style');
    style.id = 'lpaBaseStyles';
    style.textContent = `
      /* LPA Floating Toggle Pill (Docked non-intrusively at bottom-left) */
      .lpa-floating-pill {
        position: fixed;
        bottom: 20px;
        left: 20px;
        z-index: 99998;
        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        color: #ffffff;
        border: 1px solid #38bdf8;
        border-radius: 30px;
        padding: 6px 14px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 7px;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        user-select: none;
      }
      .lpa-floating-pill:hover {
        transform: translateY(-1px);
        background: #0284c7;
        box-shadow: 0 6px 18px rgba(2, 132, 199, 0.45);
      }
      .lpa-pill-badge {
        background: rgba(255, 255, 255, 0.15);
        padding: 2px 7px;
        border-radius: 12px;
        font-size: 10px;
        color: #bae6fd;
        font-weight: 700;
        letter-spacing: 0.3px;
      }

      /* LPA Dock Container (Opens upward from bottom-left) */
      .lpa-dock-wrap {
        position: fixed;
        bottom: 62px;
        left: 20px;
        z-index: 99999;
        width: 360px;
        max-width: calc(100vw - 40px);
        background: rgba(15, 23, 42, 0.98);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        border: 1.5px solid #0284c7;
        border-radius: 12px;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
        color: #f8fafc;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Devanagari", sans-serif;
        padding: 10px 12px;
        display: none;
        flex-direction: column;
        gap: 9px;
        animation: lpaSlideIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }
      .lpa-dock-wrap.active {
        display: flex;
      }

      @keyframes lpaSlideIn {
        from { opacity: 0; transform: translateY(-8px) scale(0.98); }
        to { opacity: 1; transform: translateY(0) scale(1); }
      }

      /* Header */
      .lpa-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 1px solid #334155;
        padding-bottom: 6px;
      }
      .lpa-title {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        font-weight: 700;
        color: #38bdf8;
      }
      .lpa-title span {
        font-size: 10.5px;
        color: #94a3b8;
        font-weight: 500;
      }
      .lpa-btn-close {
        background: transparent;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        font-size: 14px;
        padding: 2px 6px;
        border-radius: 4px;
        transition: 0.15s;
      }
      .lpa-btn-close:hover {
        background: #334155;
        color: #f8fafc;
      }

      /* Section Rows */
      .lpa-section {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .lpa-sec-label {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: #94a3b8;
        display: flex;
        justify-content: space-between;
      }
      .lpa-sec-label em {
        font-style: normal;
        color: #38bdf8;
        font-size: 9.5px;
      }

      /* Grid of Margin Controls */
      .lpa-margin-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }
      .lpa-ctrl-card {
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 6px;
        padding: 4px 6px;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      .lpa-ctrl-name {
        font-size: 11px;
        font-weight: 600;
        color: #cbd5e1;
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .lpa-ctrl-btns {
        display: flex;
        align-items: center;
        gap: 3px;
      }
      .lpa-btn-step {
        background: #334155;
        border: 1px solid #475569;
        color: #ffffff;
        font-size: 11.5px;
        font-weight: 800;
        width: 22px;
        height: 22px;
        border-radius: 4px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transition: background 0.15s;
      }
      .lpa-btn-step:hover {
        background: #0284c7;
        border-color: #38bdf8;
      }
      .lpa-btn-step:active {
        transform: scale(0.92);
      }
      .lpa-badge-val {
        font-size: 11px;
        font-weight: 700;
        color: #38bdf8;
        min-width: 36px;
        text-align: center;
        font-family: monospace;
      }

      /* Typography Row */
      .lpa-typo-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
      }

      /* Action Buttons Toolbar */
      .lpa-actions-bar {
        display: flex;
        gap: 5px;
        margin-top: 3px;
        border-top: 1px solid #334155;
        padding-top: 8px;
      }
      .lpa-action-btn {
        flex: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        font-size: 11px;
        font-weight: 700;
        padding: 6px 8px;
        border-radius: 5px;
        cursor: pointer;
        border: 1px solid transparent;
        transition: all 0.15s;
        white-space: nowrap;
      }
      .lpa-btn-fit {
        background: #0284c7;
        color: #ffffff;
        border-color: #0369a1;
      }
      .lpa-btn-fit:hover { background: #0369a1; }
      .lpa-btn-reset {
        background: #334155;
        color: #e2e8f0;
        border-color: #475569;
      }
      .lpa-btn-reset:hover { background: #475569; color: #f8fafc; }
      .lpa-btn-print {
        background: #15803d;
        color: #ffffff;
        border-color: #166534;
      }
      .lpa-btn-print:hover { background: #166534; }

      /* Toast Notification */
      .lpa-toast {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%) translateY(20px);
        background: #0f172a;
        color: #38bdf8;
        border: 1px solid #0284c7;
        padding: 8px 16px;
        border-radius: 20px;
        font-size: 12px;
        font-weight: 600;
        font-family: sans-serif;
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.4);
        opacity: 0;
        pointer-events: none;
        transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        z-index: 100000;
      }
      .lpa-toast.show {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Build UI DOM Elements
   */
  function createUI() {
    // 1. Floating Pill Toggle
    const pill = document.createElement('button');
    pill.id = 'lpaFloatingPill';
    pill.className = 'lpa-floating-pill no-print';
    pill.type = 'button';
    pill.title = 'पेज मार्जिन, लाइन-स्पेस व फॉन्ट सेटिंग्स खोलें';
    pill.innerHTML = `
      <span>⚙️ पेज/प्रिंट सेटिंग</span>
      <span class="lpa-pill-badge" id="lpaPillBadge">T:14 B:10 | 11px</span>
    `;
    pill.onclick = () => toggleDock(true);
    document.body.appendChild(pill);

    // 2. Dock Container
    const dock = document.createElement('div');
    dock.id = 'lpaDockWrap';
    dock.className = 'lpa-dock-wrap no-print';
    dock.innerHTML = `
      <div class="lpa-head">
        <div class="lpa-title">
          <span>⚙️</span> 
          <div>
            पेज व प्रिंट लेआउट नियंत्रक
            <span>(Layout Adjuster)</span>
          </div>
        </div>
        <button type="button" class="lpa-btn-close" id="lpaCloseBtn" title="बंद करें / छुपाएँ">✕</button>
      </div>

      <!-- 1. Margins Section -->
      <div class="lpa-section">
        <div class="lpa-sec-label">
          <span>📐 पेज मार्जिन (Margins in mm)</span>
          <em>घटाएँ / बढ़ाएँ</em>
        </div>
        <div class="lpa-margin-grid">
          <!-- Top -->
          <div class="lpa-ctrl-card">
            <span class="lpa-ctrl-name">⬆️ Top (ऊपर)</span>
            <div class="lpa-ctrl-btns">
              <button type="button" class="lpa-btn-step" data-action="top-minus" title="ऊपर मार्जिन घटाएँ">-</button>
              <span class="lpa-badge-val" id="lpaValTop">14mm</span>
              <button type="button" class="lpa-btn-step" data-action="top-plus" title="ऊपर मार्जिन बढ़ाएँ">+</button>
            </div>
          </div>
          <!-- Bottom -->
          <div class="lpa-ctrl-card">
            <span class="lpa-ctrl-name">⬇️ Bottom (नीचे)</span>
            <div class="lpa-ctrl-btns">
              <button type="button" class="lpa-btn-step" data-action="bottom-minus" title="नीचे मार्जिन घटाएँ">-</button>
              <span class="lpa-badge-val" id="lpaValBottom">10mm</span>
              <button type="button" class="lpa-btn-step" data-action="bottom-plus" title="नीचे मार्जिन बढ़ाएँ">+</button>
            </div>
          </div>
          <!-- Left -->
          <div class="lpa-ctrl-card">
            <span class="lpa-ctrl-name">⬅️ Left (बायाँ)</span>
            <div class="lpa-ctrl-btns">
              <button type="button" class="lpa-btn-step" data-action="left-minus" title="बायाँ मार्जिन घटाएँ">-</button>
              <span class="lpa-badge-val" id="lpaValLeft">14mm</span>
              <button type="button" class="lpa-btn-step" data-action="left-plus" title="बायाँ मार्जिन बढ़ाएँ">+</button>
            </div>
          </div>
          <!-- Right -->
          <div class="lpa-ctrl-card">
            <span class="lpa-ctrl-name">➡️ Right (दायाँ)</span>
            <div class="lpa-ctrl-btns">
              <button type="button" class="lpa-btn-step" data-action="right-minus" title="दायाँ मार्जिन घटाएँ">-</button>
              <span class="lpa-badge-val" id="lpaValRight">14mm</span>
              <button type="button" class="lpa-btn-step" data-action="right-plus" title="दायाँ मार्जिन बढ़ाएँ">+</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Line Spacing & Font Size -->
      <div class="lpa-section">
        <div class="lpa-sec-label">
          <span>🔤 फॉन्ट व पंक्ति दूरी (Font &amp; Spacing)</span>
          <em>1-पेज समायोजन</em>
        </div>
        <div class="lpa-typo-grid">
          <!-- Line Height -->
          <div class="lpa-ctrl-card">
            <span class="lpa-ctrl-name">↕️ Line Spacing</span>
            <div class="lpa-ctrl-btns">
              <button type="button" class="lpa-btn-step" data-action="line-minus" title="लाइन दूरी घटाएँ">-</button>
              <span class="lpa-badge-val" id="lpaValLine">1.35×</span>
              <button type="button" class="lpa-btn-step" data-action="line-plus" title="लाइन दूरी बढ़ाएँ">+</button>
            </div>
          </div>
          <!-- Font Size -->
          <div class="lpa-ctrl-card">
            <span class="lpa-ctrl-name">🔤 Font Size</span>
            <div class="lpa-ctrl-btns">
              <button type="button" class="lpa-btn-step" data-action="font-minus" title="फॉन्ट छोटा करें">A-</button>
              <span class="lpa-badge-val" id="lpaValFont">11px</span>
              <button type="button" class="lpa-btn-step" data-action="font-plus" title="फॉन्ट बड़ा करें">A+</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Actions Toolbar -->
      <div class="lpa-actions-bar">
        <button type="button" class="lpa-action-btn lpa-btn-fit" id="lpaBtnFit" title="एक क्लिक में 1 पेज पर फिट करने हेतु सेटिंग्स एडजस्ट करें">
          📄 1-Page Fit
        </button>
        <button type="button" class="lpa-action-btn lpa-btn-reset" id="lpaBtnReset" title="ओरिजिनल डिफ़ॉल्ट मार्जिन व फॉन्ट पर रीसेट करें">
          🔄 Reset
        </button>
        <button type="button" class="lpa-action-btn lpa-btn-print" id="lpaBtnPrint" title="प्रिंट डायलॉग खोलें">
          🖨️ Print
        </button>
      </div>
    `;

    document.body.appendChild(dock);

    // Bind Close Button
    document.getElementById('lpaCloseBtn').onclick = () => toggleDock(false);

    // Bind Actions
    document.getElementById('lpaBtnFit').onclick = handleAutoFit1Page;
    document.getElementById('lpaBtnReset').onclick = handleResetDefaults;
    document.getElementById('lpaBtnPrint').onclick = () => window.print();

    // Bind Step Buttons
    dock.addEventListener('click', (e) => {
      const btn = e.target.closest('.lpa-btn-step');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      handleStepAction(action);
    });

    // Make both Floating Pill and Dock Panel Movable / Draggable
    function makeDraggable(el, handle, posKey) {
      let dragging = false, moved = false, startX = 0, startY = 0, origL = 0, origT = 0;
      handle.style.cursor = 'grab';
      try {
        const savedPos = JSON.parse(localStorage.getItem(posKey) || 'null');
        if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
          el.style.left = Math.max(4, Math.min(window.innerWidth - 60, savedPos.left)) + 'px';
          el.style.top = Math.max(4, Math.min(window.innerHeight - 40, savedPos.top)) + 'px';
          el.style.right = 'auto';
          el.style.bottom = 'auto';
        }
      } catch (e) {}

      const onDown = (e) => {
        if (e.target.closest('button') && el !== handle) return;
        const pt = e.touches ? e.touches[0] : e;
        const rect = el.getBoundingClientRect();
        dragging = true; moved = false;
        startX = pt.clientX; startY = pt.clientY;
        origL = rect.left; origT = rect.top;
        handle.style.cursor = 'grabbing';
      };
      const onMove = (e) => {
        if (!dragging) return;
        const pt = e.touches ? e.touches[0] : e;
        const dx = pt.clientX - startX, dy = pt.clientY - startY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
        if (!moved) return;
        const nl = Math.max(4, Math.min(window.innerWidth - el.offsetWidth - 4, origL + dx));
        const nt = Math.max(4, Math.min(window.innerHeight - el.offsetHeight - 4, origT + dy));
        el.style.left = nl + 'px';
        el.style.top = nt + 'px';
        el.style.right = 'auto';
        el.style.bottom = 'auto';
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        handle.style.cursor = 'grab';
        if (moved) {
          el.dataset.justDragged = '1';
          setTimeout(() => { delete el.dataset.justDragged; }, 80);
          try {
            localStorage.setItem(posKey, JSON.stringify({ left: parseInt(el.style.left, 10), top: parseInt(el.style.top, 10) }));
          } catch (e) {}
        }
      };

      handle.addEventListener('mousedown', onDown);
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
      handle.addEventListener('touchstart', onDown, { passive: true });
      document.addEventListener('touchmove', onMove, { passive: true });
      document.addEventListener('touchend', onUp);
    }

    pill.onclick = () => { if (!pill.dataset.justDragged) toggleDock(true); };
    makeDraggable(pill, pill, 'sfs_lpa_pill_pos_v1');
    makeDraggable(dock, dock.querySelector('.lpa-head'), 'sfs_lpa_dock_pos_v1');
  }

  /**
   * Toggle Dock
   */
  function toggleDock(open) {
    const dock = document.getElementById('lpaDockWrap');
    const pill = document.getElementById('lpaFloatingPill');
    if (!dock || !pill) return;

    if (open) {
      dock.classList.add('active');
      pill.style.display = 'none';
    } else {
      dock.classList.remove('active');
      pill.style.display = 'flex';
    }
  }

  /**
   * Handle Step Increment/Decrement
   */
  function handleStepAction(action) {
    switch (action) {
      case 'top-plus':
        if (currentState.top < 50) currentState.top += 1;
        break;
      case 'top-minus':
        if (currentState.top > 0) currentState.top -= 1;
        break;
      case 'bottom-plus':
        if (currentState.bottom < 50) currentState.bottom += 1;
        break;
      case 'bottom-minus':
        if (currentState.bottom > 0) currentState.bottom -= 1;
        break;
      case 'left-plus':
        if (currentState.left < 50) currentState.left += 1;
        break;
      case 'left-minus':
        if (currentState.left > 0) currentState.left -= 1;
        break;
      case 'right-plus':
        if (currentState.right < 50) currentState.right += 1;
        break;
      case 'right-minus':
        if (currentState.right > 0) currentState.right -= 1;
        break;
      case 'line-plus':
        if (currentState.lineHeight < 2.5) currentState.lineHeight = Math.round((currentState.lineHeight + 0.05) * 100) / 100;
        break;
      case 'line-minus':
        if (currentState.lineHeight > 0.95) currentState.lineHeight = Math.round((currentState.lineHeight - 0.05) * 100) / 100;
        break;
      case 'font-plus':
        if (currentState.fontSize < 20) currentState.fontSize = Math.round((currentState.fontSize + 0.5) * 10) / 10;
        break;
      case 'font-minus':
        if (currentState.fontSize > 7.5) currentState.fontSize = Math.round((currentState.fontSize - 0.5) * 10) / 10;
        break;
    }

    applyStyles();
    persistState();
  }

  /**
   * 1-Click "Fit to 1 Page" Smart Preset
   */
  function handleAutoFit1Page() {
    currentState.top = Math.max(4, currentState.top - 3);
    currentState.bottom = Math.max(4, currentState.bottom - 3);
    currentState.left = Math.max(6, currentState.left - 2);
    currentState.right = Math.max(6, currentState.right - 2);
    currentState.fontSize = Math.max(8.5, currentState.fontSize - 0.5);
    currentState.lineHeight = Math.max(1.15, Math.round((currentState.lineHeight - 0.05) * 100) / 100);

    applyStyles();
    persistState();
    showToast('✨ 1-पेज हेतु मार्जिन, फॉन्ट व स्पेस स्वतः संयोजित किए गए!');
  }

  /**
   * 1-Click Reset to Default
   */
  function handleResetDefaults() {
    currentState = { ...originalBaseline };
    try {
      localStorage.removeItem(STORAGE_KEY_PREFIX + pagePathKey);
    } catch (e) {}

    applyStyles();
    showToast('🔄 मूल डिफ़ॉल्ट मार्जिन व फॉन्ट पुनर्स्थापित किए गए!');
  }

  /**
   * Init
   */
  function init() {
    originalBaseline = detectBaseline();
    currentState = loadSavedState();

    injectBaseUIStyles();
    createUI();
    applyStyles();

    // Listen for tab changes
    document.addEventListener('click', (e) => {
      if (e.target.closest('.btn-sheet-tab, .tab-btn, .nav-tab, [data-tab]')) {
        setTimeout(() => {
          applyStyles();
        }, 80);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
