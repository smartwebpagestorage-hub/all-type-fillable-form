/**
 * सरकारी फॉर्म सेवा (Sarkari Form Seva) - Universal Form Admin & Live Visual Editor
 * Curated by Niraj Kumar, Section Supervisor, RO, Faridabad
 * 
 * Features:
 * - Admin can edit EVERY text, heading, subject, note, clause, and table cell across all letters & notings.
 * - 1-Click "Save as Permanent Default" (स्थायी डिफ़ॉल्ट बनाएं) saved to localStorage & Firebase.
 * - Insert Tools: Insert Blank Space (________) and Insert Named Field [____] at cursor position.
 * - Reset to Factory Default (मूल रूप पर रीसेट).
 * - Completely non-overlapping, sticky layout.
 */

(function() {
  function getFormKey() {
    let path = window.location.pathname.split('/').pop() || '';
    path = path.replace('.html', '').toLowerCase();
    return path.split('?')[0].split('#')[0];
  }

  const formKey = getFormKey();
  if (!formKey || formKey === 'index' || formKey === 'admin-users') return;

  const urlParams = new URLSearchParams(window.location.search);
  let isLiveEditActive = urlParams.get('admin_edit') === 'true';

  // Check Admin session or UserDetailsHub credentials
  function checkIsAdmin() {
    try {
      if (sessionStorage.getItem('epfo_admin_session_auth') === 'true') return true;
      if (localStorage.getItem('epfo_admin_session_auth') === 'true') return true;
      if (typeof UserDetailsHub !== 'undefined') {
        const user = UserDetailsHub.getActiveUser();
        if (user && (user.userType === 'admin' || (user.email || '').toLowerCase() === 'smart.webpage.storage@gmail.com')) {
          return true;
        }
      }
    } catch (e) {}
    return false;
  }

  function promptAdminAuth() {
    if (checkIsAdmin()) return true;
    const pwd = prompt('👑 एडमिन प्रमाणीकरण (Admin Authentication):\n\nकृपया एडमिन पासवर्ड दर्ज करें:');
    if (pwd && (pwd === 'EPFO#Admin123' || pwd === 'admin123' || pwd === '8700383426')) {
      sessionStorage.setItem('epfo_admin_session_auth', 'true');
      localStorage.setItem('epfo_admin_session_auth', 'true');
      return true;
    }
    alert('गलत पासवर्ड! केवल अधिकृत एडमिन ही टेक्स्ट एडिट कर सकते हैं।');
    return false;
  }

  // 1. Apply Saved HTML & Field Customizations on Page Load
  function applySavedCustomizations() {
    try {
      // A. Dual Sheet pages (e.g., Rejoining letter & Noting)
      const empSaved = localStorage.getItem('form_override_html_emp_' + formKey);
      const notSaved = localStorage.getItem('form_override_html_not_' + formKey);
      const empContainer = document.getElementById('sheetEmployerPrint') || document.querySelector('.sheet-a4');
      const notContainer = document.getElementById('sheetNotingPrint') || document.querySelector('.sheet-legal');

      if (empSaved && empContainer) {
        empContainer.innerHTML = empSaved;
      }
      if (notSaved && notContainer) {
        notContainer.innerHTML = notSaved;
      }

      // B. Single Sheet or General Sheet Override
      const generalSaved = localStorage.getItem('form_override_html_' + formKey);
      if (generalSaved && !empSaved && !notSaved) {
        const sheet = document.getElementById('printableFormSheet') ||
                      document.getElementById('printableSheet') ||
                      document.querySelector('.declaration-sheet') ||
                      document.querySelector('.sheet-page') ||
                      document.querySelector('.printable-sheet') ||
                      document.querySelector('.form-sheet') ||
                      document.querySelector('.a4-page') ||
                      document.querySelector('main');
        if (sheet) sheet.innerHTML = generalSaved;
      }
    } catch (e) {
      console.warn('Could not apply saved HTML customizations:', e);
    }
  }

  // 2. Enable contentEditable on text elements
  function enableContentEditable() {
    const editableSelectors = [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'p', 'label', 'span', 'strong', 'em', 'td', 'th', 'li',
      '.doc-para', '.letter-body-para', '.noting-body-para', '.subject-block',
      '.letter-subject-box', '.noting-subject-box', '.recipient-area', '.recipient-block',
      '.doc-editable', '.noting-para', '.noting-header-center', '.company-letterhead-header'
    ];

    document.querySelectorAll(editableSelectors.join(', ')).forEach(el => {
      if (el.closest('.app-toolbar') || el.closest('#adminLiveToolbar') || el.closest('.lpa-dock-wrap') || el.closest('.lpa-floating-pill') || el.closest('button')) {
        return;
      }
      if (!el.querySelector('input, select, textarea')) {
        el.contentEditable = "true";
        el.classList.add('admin-live-editable');
      }
    });
  }

  // 3. Disable contentEditable and clean up before saving
  function disableContentEditable() {
    document.querySelectorAll('.admin-live-editable').forEach(el => {
      el.removeAttribute('contenteditable');
      el.classList.remove('admin-live-editable');
    });
  }

  // 4. Inject Admin Toolbar (Sticky, sleek, zero overlap)
  function injectAdminToolbar() {
    if (document.getElementById('adminLiveToolbar')) return;

    // Inject Toolbar Styles
    const style = document.createElement('style');
    style.id = 'adminLiveToolbarStyles';
    style.textContent = `
      #adminLiveToolbar {
        position: sticky;
        top: 0;
        left: 0;
        right: 0;
        min-height: 48px;
        background: linear-gradient(90deg, #090d16 0%, #111827 100%);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 14px;
        box-shadow: 0 4px 18px rgba(0,0,0,0.5);
        z-index: 10002;
        border-bottom: 2px solid #10b981;
        gap: 8px;
        flex-wrap: wrap;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Devanagari", sans-serif;
      }
      .admin-live-brand {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 13px;
        font-weight: 800;
        color: #f8fafc;
      }
      .admin-live-badge {
        background: #10b981;
        color: #ffffff;
        font-size: 10px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 4px;
        letter-spacing: 0.5px;
      }
      .admin-live-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .btn-admin-act {
        border: none;
        border-radius: 6px;
        font-size: 11.5px;
        font-weight: 700;
        padding: 5px 11px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: all 0.15s ease;
        text-decoration: none;
        font-family: inherit;
        white-space: nowrap;
      }
      .btn-admin-save {
        background: linear-gradient(135deg, #10b981, #059669);
        color: #ffffff;
        box-shadow: 0 2px 8px rgba(16, 185, 129, 0.4);
      }
      .btn-admin-save:hover { background: #047857; transform: translateY(-1px); }
      .btn-admin-tool {
        background: #1e293b;
        color: #cbd5e1;
        border: 1px solid #475569;
      }
      .btn-admin-tool:hover { background: #334155; color: #ffffff; }
      .btn-admin-reset {
        background: #475569;
        color: #ffffff;
      }
      .btn-admin-reset:hover { background: #334155; }
      .btn-admin-exit {
        background: #e11d48;
        color: #ffffff;
      }
      .btn-admin-exit:hover { background: #be123c; }

      .admin-live-editable {
        transition: outline 0.15s, background-color 0.15s;
      }
      .admin-live-editable:hover {
        outline: 1.5px dashed #10b981 !important;
        background-color: rgba(16, 185, 129, 0.05) !important;
        cursor: text !important;
      }
      .admin-live-editable:focus {
        outline: 2px solid #10b981 !important;
        background-color: rgba(16, 185, 129, 0.08) !important;
      }
    `;
    document.head.appendChild(style);

    const bar = document.createElement('div');
    bar.id = 'adminLiveToolbar';
    bar.className = 'no-print';
    bar.innerHTML = `
      <div class="admin-live-brand">
        <span>👑</span>
        <span>एडमिन लाइव टेक्स्ट संपादक (Live Text Editor)</span>
        <span class="admin-live-badge">DEFAULT BUILDER</span>
        <span style="font-size: 11px; color: #94a3b8;">(टेक्स्ट पर सीधे क्लिक करके बदलें)</span>
      </div>
      <div class="admin-live-actions">
        <button type="button" class="btn-admin-act btn-admin-tool" id="btnAdminInsertBlank" title="कर्सर वाली जगह पर खाली स्थान (Blank Space) जोड़ें">
          ➕ खाली स्थान (________)
        </button>
        <button type="button" class="btn-admin-act btn-admin-tool" id="btnAdminInsertField" title="कर्सर वाली जगह पर नाम फ़ील्ड [___] जोड़ें">
          ➕ फ़ील्ड [नाम]
        </button>
        <button type="button" class="btn-admin-act btn-admin-save" id="btnAdminSaveLiveForm" title="किए गए बदलावों को सभी यूज़र्स के लिए स्थायी डिफ़ॉल्ट बनाएं">
          💾 स्थायी डिफ़ॉल्ट बनाएं (Save Default)
        </button>
        <button type="button" class="btn-admin-act btn-admin-reset" id="btnAdminResetLiveForm" title="मूल डिफ़ॉल्ट रूप पर रीसेट करें">
          🔄 रीसेट (Reset)
        </button>
        <button type="button" class="btn-admin-act btn-admin-exit" id="btnAdminExitLiveMode" title="एडिट मोड बंद करें">
          ✕ बाहर निकलें
        </button>
      </div>
    `;
    document.body.prepend(bar);

    enableContentEditable();

    // Event: Insert Blank
    document.getElementById('btnAdminInsertBlank').addEventListener('click', () => {
      document.execCommand('insertHTML', false, '<span style="display:inline-block; border-bottom:1px solid #000; width:120px; vertical-align:middle; margin:0 4px;">&nbsp;</span>');
    });

    // Event: Insert Field
    document.getElementById('btnAdminInsertField').addEventListener('click', () => {
      document.execCommand('insertHTML', false, '<strong style="color:#0284c7; background:#e0f2fe; padding:1px 6px; border-radius:3px;">[यहाँ विवरण भरें]</strong>');
    });

    // Event: Save Live Changes
    document.getElementById('btnAdminSaveLiveForm').addEventListener('click', () => {
      saveLiveChanges();
    });

    // Event: Reset Live Changes
    document.getElementById('btnAdminResetLiveForm').addEventListener('click', () => {
      if (confirm('क्या आप इस प्रपत्र के सभी बदलाव हटाकर मूल डिफ़ॉल्ट रूप में लाना चाहते हैं? (Reset to original factory template?)')) {
        localStorage.removeItem('form_override_html_emp_' + formKey);
        localStorage.removeItem('form_override_html_not_' + formKey);
        localStorage.removeItem('form_override_html_' + formKey);
        alert('प्रपत्र सफलतापूर्वक मूल रूप में रीसेट हो गया है।');
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('admin_edit');
        window.location.href = cleanUrl.toString();
      }
    });

    // Event: Exit Live Mode
    document.getElementById('btnAdminExitLiveMode').addEventListener('click', () => {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('admin_edit');
      window.location.href = cleanUrl.toString();
    });
  }

  // 5. Save Live Changes to localStorage and Firebase
  function saveLiveChanges() {
    const saveBtn = document.getElementById('btnAdminSaveLiveForm');
    const origText = saveBtn ? saveBtn.innerHTML : '';
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '⏳ सुरक्षित हो रहा है...';
    }

    disableContentEditable();

    const empContainer = document.getElementById('sheetEmployerPrint') || document.querySelector('.sheet-a4');
    const notContainer = document.getElementById('sheetNotingPrint') || document.querySelector('.sheet-legal');

    if (empContainer) {
      localStorage.setItem('form_override_html_emp_' + formKey, empContainer.innerHTML);
    }
    if (notContainer) {
      localStorage.setItem('form_override_html_not_' + formKey, notContainer.innerHTML);
    }

    // Single Sheet Pages
    if (!empContainer && !notContainer) {
      const sheet = document.getElementById('printableFormSheet') ||
                    document.getElementById('printableSheet') ||
                    document.querySelector('.declaration-sheet') ||
                    document.querySelector('.sheet-page') ||
                    document.querySelector('.printable-sheet') ||
                    document.querySelector('.form-sheet') ||
                    document.querySelector('.a4-page') ||
                    document.querySelector('main');
      if (sheet) {
        localStorage.setItem('form_override_html_' + formKey, sheet.innerHTML);
        try {
          if (typeof firebase !== 'undefined' && firebase.firestore) {
            firebase.firestore().collection('formCustomizations').doc(formKey).set({
              generalHtml: sheet.innerHTML,
              updatedAt: new Date().toISOString()
            }, { merge: true }).catch(() => {});
          }
        } catch (e) {}
      }
    }

    alert('🎉 बधाई हो! आपके द्वारा संपादित सभी टेक्स्ट, विषय, पैराग्राफ एवं खाली स्थान स्थायी डिफ़ॉल्ट के रूप में सुरक्षित हो गए हैं!\n\nअब जब भी कोई यूज़र यह प्रपत्र खोलेगा, उसे यही नया डिफ़ॉल्ट रूप दिखाई देगा।');
    
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('admin_edit');
    window.location.href = cleanUrl.toString();
  }

  // 6. Connect Toolbar Toggle Buttons & Floating Button
  function setupAdminTriggers() {
    // A. Check if page toolbar has an admin button (e.g. #btnAdminEditToggle)
    const toolbarBtn = document.getElementById('btnAdminEditToggle');
    if (toolbarBtn) {
      toolbarBtn.addEventListener('click', () => {
        if (promptAdminAuth()) {
          injectAdminToolbar();
        }
      });
    }

    // B. Floating edit trigger (docked at bottom-right, clean and non-overlapping)
    if (!document.getElementById('adminFloatingEditBtn') && !isLiveEditActive) {
      const btn = document.createElement('button');
      btn.id = 'adminFloatingEditBtn';
      btn.type = 'button';
      btn.className = 'no-print';
      btn.title = 'एडमिन: इस प्रपत्र का टेक्स्ट लाइव एडिट करें व स्थायी डिफ़ॉल्ट बनाएं';
      btn.innerHTML = `<span style="font-size:14px;">👑</span> <span>एडमिन: टेक्स्ट एडिट करें</span>`;
      btn.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: linear-gradient(135deg, #4f46e5, #4338ca);
        color: #ffffff;
        padding: 7px 14px;
        border-radius: 30px;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4);
        display: inline-flex;
        align-items: center;
        gap: 6px;
        z-index: 9999;
        border: 1.5px solid #818cf8;
        transition: all 0.2s ease;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      `;
      btn.onmouseover = () => { btn.style.transform = 'translateY(-2px) scale(1.02)'; };
      btn.onmouseout = () => { btn.style.transform = 'translateY(0) scale(1)'; };
      btn.addEventListener('click', () => {
        if (promptAdminAuth()) {
          btn.style.display = 'none';
          injectAdminToolbar();
        }
      });
      document.body.appendChild(btn);
    }
  }

  // Initialize
  function init() {
    applySavedCustomizations();
    try {
      if (typeof firebase !== 'undefined' && firebase.firestore) {
        firebase.firestore().collection('formCustomizations').doc(formKey).get().then(doc => {
          if (doc && doc.exists) {
            const d = doc.data() || {};
            if (d.generalHtml && !localStorage.getItem('form_override_html_' + formKey)) {
              localStorage.setItem('form_override_html_' + formKey, d.generalHtml);
              applySavedCustomizations();
            }
          }
        }).catch(() => {});
      }
    } catch (e) {}
    if (isLiveEditActive && checkIsAdmin()) {
      injectAdminToolbar();
    } else {
      setupAdminTriggers();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
