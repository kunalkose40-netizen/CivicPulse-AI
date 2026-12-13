 const MP_DISTRICTS = {
  "Agar Malwa": [23.7117, 76.0150], "Alirajpur": [22.3033, 74.3526], "Anuppur": [23.1027, 81.6908],
  "Ashoknagar": [24.5775, 77.7311], "Balaghat": [21.8129, 80.1838], "Barwani": [22.0355, 74.9006],
  "Betul": [21.9012, 77.8961], "Bhind": [26.5645, 78.7873], "Bhopal": [23.2599, 77.4126],
  "Burhanpur": [21.3095, 76.2300], "Chhatarpur": [24.9168, 79.5812], "Chhindwara": [22.0574, 78.9382],
  "Damoh": [23.8323, 79.4387], "Datia": [25.6653, 78.4609], "Dewas": [22.9676, 76.0534],
  "Dhar": [22.5937, 75.2977], "Dindori": [22.9430, 81.0803], "Guna": [24.6465, 77.3114],
  "Gwalior": [26.2183, 78.1828], "Harda": [22.3442, 77.0947], "Indore": [22.7196, 75.8577],
  "Jabalpur": [23.1815, 79.9864], "Jhabua": [22.7676, 74.5953], "Katni": [23.8343, 80.3894],
  "Khandwa": [21.8314, 76.3498], "Khargone": [21.8235, 75.6102], "Maihar": [24.2650, 80.7580],
  "Mandla": [22.5986, 80.3714], "Mandsaur": [24.0734, 75.0679], "Mauganj": [24.6778, 81.8744],
  "Morena": [26.4947, 77.9940], "Narmadapuram": [22.7441, 77.7370], "Narsinghpur": [22.9465, 79.1932],
  "Neemuch": [24.4738, 74.8726], "Niwari": [25.3627, 78.8027], "Pandhurna": [21.5944, 78.5230],
  "Panna": [24.7215, 80.1881], "Raisen": [23.3315, 77.7824], "Rajgarh": [24.0067, 76.7302],
  "Ratlam": [23.3315, 75.0367], "Rewa": [24.5362, 81.3037], "Sagar": [23.8388, 78.7378],
  "Satna": [24.6005, 80.8322], "Sehore": [23.2032, 77.0844], "Seoni": [22.0869, 79.5435],
  "Shahdol": [23.2981, 81.3612], "Shajapur": [23.4273, 76.2730], "Sheopur": [25.6687, 76.6970],
  "Shivpuri": [25.4235, 77.6610], "Sidhi": [24.4139, 81.8832], "Singrauli": [24.1992, 82.6645],
  "Tikamgarh": [24.7453, 78.8310], "Ujjain": [23.1765, 75.7885], "Umaria": [23.5270, 80.8386],
  "Vidisha": [23.5251, 77.8081]
};

let adminToken = localStorage.getItem('cp_admin_token');
let adminUser = JSON.parse(localStorage.getItem('cp_admin_user') || 'null');
let currentAdminLang = localStorage.getItem('cp_admin_lang') || 'en';
let allIssues = [];
let adminMap, adminMarkersLayer, activeRouteLine, officerStartMarker;

const adminTranslations = {
  en: {
    btnBackHome: '← Back to Portal Home',
    admGuideTitle: 'Department & Officer Command Center Guide',
    admGuideSub: 'Authorized Madhya Pradesh municipal, district, and tehsil/block officials can manage assigned civic grievances, monitor 48-hour SLA deadlines, and upload verified resolution proofs.',
    aStep1Title: 'Department Sign-In',
    aStep1Desc: 'Log in using your official District or Tehsil/Block Officer ID and Password assigned by the State Super Admin.',
    aStep2Title: 'District / Tehsil & AI Triage',
    aStep2Desc: 'View incoming grievances filtered by your assigned MP district or tehsil/block, ranked by AI urgency.',
    aStep3Title: 'SLA Alerts & Blue Route',
    aStep3Desc: 'Track SLA deadlines, spot overdue red alerts, and launch Blue Route Navigation to exact field coordinates.',
    aStep4Title: 'Photo-Verified Closure',
    aStep4Desc: 'Update status to In Progress or Resolved and upload completion photo proof for transparent closure.',
    setupHeading: 'First-Time Super Admin Setup',
    setupSub: 'Koi bhi hardcoded password nahi hai. Apna State Super Admin User ID, Password aur 6-digit Recovery PIN khud set karein.',
    lblCreateId: 'Create Super Admin User ID',
    lblCreatePass: 'Create Strong Password',
    lblCreatePin: '6-Digit Master Recovery PIN (Password bhulne par kaam aayega)',
    btnCreateAdmin: 'Create Super Admin & Continue',
    loginHeading: 'Officer & Admin Login',
    loginSub: 'Authorized MP State Super Admin, District Officer ya Tehsil/Block Officer credentials enter karein.',
    lblUserId: 'User ID',
    lblPassword: 'Password',
    btnLogin: 'Secure Login to Command Center',
    linkForgot: 'Forgot Password?',
    txtBlocked: 'MP Govt. Official Access Only',
    recHeading: 'Password Recovery',
    recSub: 'District / Block Officer: Apne State Super Admin se naya password reset karwayein. State Super Admin: Apna User ID aur 6-digit Master Recovery PIN daal kar turant password reset karein:',
    lblSuperId: 'Super Admin User ID',
    lblRecPin: '6-Digit Master Recovery PIN',
    lblNewPass: 'New Password',
    btnResetPass: 'Reset Super Admin Password',
    btnBackLogin: '← Back to Login',
    btnLogout: '🚪 Logout',
    statAssigned: 'Assigned Issues',
    statOverdue: 'SLA Overdue / High',
    statPending: 'Pending / In Progress',
    statResolved: 'Resolved (Auto-Purge Active)',
    offMgrHeading: 'State Super Admin — District & Tehsil/Block Officer Manager',
    offMgrBadge: 'Create / Reset District & Block IDs',
    lblDistrict: 'District (MP)',
    lblOffTehsil: 'Tehsil / Block (Optional)',
    lblOffName: 'Officer Name',
    lblOffId: 'Officer User ID',
    lblOffPass: 'Set / Reset Password',
    btnSaveOfficer: 'Save Officer ID',
    queueHeading: 'Officer Action Queue (SLA Escalated on Top • Zero-Delete Accountability)',
    mapHeading: 'Field Navigation & Live Issue Map',
    mapSub: 'Kisi bhi complaint par "Show Blue Route" dabayein road-by-road blue path dekhne ke liye, ya "Start Navigation" se Google Maps kholein.',
    btnOpenGmaps: '🚀 Open in Google Maps',
    btnClearRoute: '✕ Clear Route',
    modalHeading: 'Upload After-Resolution Proof Photo',
    modalSub: 'Zero-tampering policy ke tahat complaint ko Resolved mark karne ke liye kaam poora hone ki photo upload karna zaroori hai. Iske baad AI Tracker auto-purge countdown start karega.',
    lblAfterPhoto: 'After-Resolution Photo (Required)',
    lblRemark: 'Officer Resolution Remark',
    btnCancel: 'Cancel',
    btnConfirmResolve: '✓ Verify & Mark Resolved',
    btnBlueRoute: '🧭 Show Blue Route',
    btnStartNav: '🚀 Start Navigation'
  },
  hi: {
    btnBackHome: '← मुख्य पोर्टल पर वापस जाएं',
    admGuideTitle: 'विभागीय एवं अधिकारी कमांड सेंटर मार्गदर्शिका',
    admGuideSub: 'अधिकृत मध्य प्रदेश नगर निगम, जिला एवं तहसील/ब्लॉक अधिकारी आवंटित शिकायतों का निस्तारण, 48-घंटे की SLA निगरानी और सत्यापित समाधान प्रमाण अपलोड कर सकते हैं।',
    aStep1Title: 'विभागीय लॉगिन',
    aStep1Desc: 'स्टेट सुपर एडमिन द्वारा दी गई अपनी जिला या तहसील/ब्लॉक अधिकारी ID और पासवर्ड से लॉगिन करें।',
    aStep2Title: 'जिला / तहसील और AI जांच',
    aStep2Desc: 'अपने म.प्र. जिले या तहसील/ब्लॉक की शिकायतें देखें, जिन्हें AI गंभीरता के आधार पर स्वतः क्रमबद्ध करता है।',
    aStep3Title: 'SLA अलर्ट और ब्लू रूट नेविगेशन',
    aStep3Desc: '48-घंटे की SLA समय-सीमा ट्रैक करें, ओवरड्यू अलर्ट देखें और ब्लू रूट नेविगेशन से सीधे कार्यस्थल तक पहुंचें।',
    aStep4Title: 'फोटो प्रमाण के साथ निस्तारण',
    aStep4Desc: 'शिकायत की स्थिति अपडेट करें और कार्य पूरा होने की फोटो अपलोड करें ताकि नागरिक को पारदर्शी समाधान मिले।',
    setupHeading: 'प्रथम बार सुपर एडमिन सेटअप',
    setupSub: 'कोई भी पहले से तय पासवर्ड नहीं है। अपना स्टेट सुपर एडमिन यूजर ID, पासवर्ड और 6-अंकों का रिकवरी PIN स्वयं सेट करें।',
    lblCreateId: 'सुपर एडमिन यूजर ID बनाएं',
    lblCreatePass: 'मजबूत पासवर्ड बनाएं',
    lblCreatePin: '6-अंकों का मास्टर रिकवरी PIN (पासवर्ड भूलने पर काम आएगा)',
    btnCreateAdmin: 'सुपर एडमिन बनाएं और आगे बढ़ें',
    loginHeading: 'अधिकारी एवं एडमिन लॉगिन',
    loginSub: 'अधिकृत एमपी स्टेट सुपर एडमिन, जिला अधिकारी या तहसील/ब्लॉक अधिकारी की ID और पासवर्ड दर्ज करें।',
    lblUserId: 'यूजर ID',
    lblPassword: 'पासवर्ड',
    btnLogin: 'कमांड सेंटर में सुरक्षित लॉगिन करें',
    linkForgot: 'पासवर्ड भूल गए?',
    txtBlocked: 'केवल म.प्र. शासकीय अधिकारियों के लिए',
    recHeading: 'पासवर्ड रिकवरी',
    recSub: 'जिला / ब्लॉक अधिकारी: अपने स्टेट सुपर एडमिन से नया पासवर्ड रीसेट करवाएं। स्टेट सुपर एडमिन: अपनी यूजर ID और 6-अंकों का मास्टर रिकवरी PIN डालकर तुरंत पासवर्ड रीसेट करें:',
    lblSuperId: 'सुपर एडमिन यूजर ID',
    lblRecPin: '6-अंकों का मास्टर रिकवरी PIN',
    lblNewPass: 'नया पासवर्ड',
    btnResetPass: 'सुपर एडमिन पासवर्ड रीसेट करें',
    btnBackLogin: '← लॉगिन पर वापस जाएं',
    btnLogout: '🚪 लॉगआउट',
    statAssigned: 'कुल दर्ज शिकायतें',
    statOverdue: 'समय-सीमा पार / उच्च',
    statPending: 'लंबित / प्रगति पर',
    statResolved: 'समाधान हो चुका (ऑटो-पर्ज सक्रिय)',
    offMgrHeading: 'स्टेट सुपर एडमिन — जिला एवं तहसील/ब्लॉक अधिकारी प्रबंधन',
    offMgrBadge: 'जिला व ब्लॉक ID बनाएं / रीसेट करें',
    lblDistrict: 'जिला (मध्य प्रदेश)',
    lblOffTehsil: 'तहसील / ब्लॉक (वैकल्पिक)',
    lblOffName: 'अधिकारी का नाम',
    lblOffId: 'अधिकारी यूजर ID',
    lblOffPass: 'पासवर्ड सेट / रीसेट करें',
    btnSaveOfficer: 'अधिकारी ID सेव करें',
    queueHeading: 'अधिकारी कार्रवाई सूची (समय-सीमा पार शिकायतें सबसे ऊपर)',
    mapHeading: 'फील्ड नेविगेशन एवं लाइव समस्या मैप',
    mapSub: 'किसी भी शिकायत पर "नीला रास्ता देखें" दबाएं सड़क मार्ग देखने के लिए, या "नेविगेशन शुरू करें" से Google Maps खोलें।',
    btnOpenGmaps: '🚀 Google Maps में खोलें',
    btnClearRoute: '✕ रास्ता हटाएं',
    modalHeading: 'समाधान के बाद की प्रमाण फोटो अपलोड करें',
    modalSub: 'पारदर्शिता नीति के तहत शिकायत को Resolved करने के लिए कार्य पूर्ण होने की फोटो अपलोड करना अनिवार्य है। इसके बाद AI ऑटो-पर्ज टाइमर शुरू होगा।',
    lblAfterPhoto: 'समाधान के बाद की फोटो (अनिवार्य)',
    lblRemark: 'अधिकारी की टिप्पणी',
    btnCancel: 'रद्द करें',
    btnConfirmResolve: '✓ सत्यापित करें और Resolved करें',
    btnBlueRoute: '🧭 नीला रास्ता देखें',
    btnStartNav: '🚀 नेविगेशन शुरू करें'
  }
};

function applyAdminLanguage() {
  const t = adminTranslations[currentAdminLang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key]) el.textContent = t[key];
  });
  document.querySelectorAll('.admin-lang-toggle').forEach(btn => {
    btn.textContent = currentAdminLang === 'en' ? 'अ / A' : 'A / अ';
  });
  if (allIssues.length) renderAdminQueue();
}

document.querySelectorAll('.admin-lang-toggle').forEach(btn => {
  btn.addEventListener('click', () => {
    currentAdminLang = currentAdminLang === 'en' ? 'hi' : 'en';
    localStorage.setItem('cp_admin_lang', currentAdminLang);
    applyAdminLanguage();
  });
});

const authGate = document.getElementById('authGate');
const setupBox = document.getElementById('setupBox');
const loginBox = document.getElementById('loginBox');
const forgotBox = document.getElementById('forgotBox');
const adminApp = document.getElementById('adminApp');

function authHeaders() {
  return {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${adminToken}`
  };
}

async function initAuthGate() {
  applyAdminLanguage();
  if (adminToken && adminUser) {
    authGate.style.display = 'none';
    adminApp.style.display = 'block';
    bootAdminDashboard();
    return;
  }

  const res = await fetch('/api/admin/status');
  const status = await res.json();
  if (!status.initialized) {
    setupBox.style.display = 'block';
  } else {
    loginBox.style.display = 'block';
  }
}

document.getElementById('setupForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const userId = document.getElementById('setupUserId').value.trim();
  const password = document.getElementById('setupPassword').value;
  const recoveryPin = document.getElementById('setupPin').value.trim();

  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, password, recoveryPin })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);

  alert('Super Admin Account Created! Ab login karein.');
  setupBox.style.display = 'none';
  loginBox.style.display = 'block';
});

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const userId = document.getElementById('loginUserId').value.trim();
  const password = document.getElementById('loginPassword').value;

  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, password })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);

  adminToken = data.token;
  adminUser = data.user;
  localStorage.setItem('cp_admin_token', adminToken);
  localStorage.setItem('cp_admin_user', JSON.stringify(adminUser));

  authGate.style.display = 'none';
  adminApp.style.display = 'block';
  bootAdminDashboard();
});

document.getElementById('showForgotBtn').addEventListener('click', () => {
  loginBox.style.display = 'none';
  forgotBox.style.display = 'block';
});
document.getElementById('backToLoginBtn').addEventListener('click', () => {
  forgotBox.style.display = 'none';
  loginBox.style.display = 'block';
});

document.getElementById('recoverForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const userId = document.getElementById('recUserId').value.trim();
  const recoveryPin = document.getElementById('recPin').value.trim();
  const newPassword = document.getElementById('recNewPass').value;

  const res = await fetch('/api/admin/recover-superadmin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, recoveryPin, newPassword })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);

  alert(data.message);
  forgotBox.style.display = 'none';
  loginBox.style.display = 'block';
});

document.getElementById('adminLogoutBtn').addEventListener('click', () => {
  localStorage.removeItem('cp_admin_token');
  localStorage.removeItem('cp_admin_user');
  window.location.reload();
});

function bootAdminDashboard() {
  applyAdminLanguage();
  const scopeLabel = adminUser.role === 'superadmin'
    ? 'State Super Admin — All 55 MP Districts'
    : adminUser.tehsil
      ? `Tehsil/Block: ${adminUser.tehsil}, ${adminUser.district}`
      : `District: ${adminUser.district} (All Blocks)`;
  document.getElementById('adminRoleTag').textContent = `${adminUser.name} (${scopeLabel})`;

  const distFilter = document.getElementById('admDistrictFilter');
  const offDistrict = document.getElementById('offDistrict');
  Object.keys(MP_DISTRICTS).sort().forEach(d => {
    distFilter.innerHTML += `<option value="${d}">${d}</option>`;
    offDistrict.innerHTML += `<option value="${d}">${d}</option>`;
  });

  if (adminUser.role === 'superadmin') {
    document.getElementById('officerManagerSection').style.display = 'block';
    loadOfficers();
  } else {
    distFilter.value = adminUser.district;
    distFilter.disabled = true;
  }

  adminMap = L.map('adminMap', { scrollWheelZoom: false }).setView([23.4733, 77.9479], 6.5);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(adminMap);
  adminMarkersLayer = L.layerGroup().addTo(adminMap);

  fetchAdminIssues();
  setInterval(() => {
    if (!document.hidden) fetchAdminIssues();
  }, 60000);
}

async function loadOfficers() {
  const res = await fetch('/api/admin/officers', { headers: authHeaders() });
  if (!res.ok) return;
  const list = await res.json();
  const wrap = document.getElementById('officersTableWrap');
  if (!list.length) {
    wrap.innerHTML = `<p style="color:#94a3b8; font-size:0.85rem;">Abhi koi District ya Block Officer create nahi kiya gaya hai. Upar form se banayein.</p>`;
    return;
  }
  wrap.innerHTML = `
    <table style="width:100%; border-collapse:collapse; font-size:0.86rem;">
      <thead>
        <tr style="border-bottom:1px solid rgba(148,163,184,0.2); text-align:left; color:#38bdf8;">
          <th style="padding:8px;">District & Tehsil/Block</th>
          <th style="padding:8px;">Officer Name</th>
          <th style="padding:8px;">User ID</th>
          <th style="padding:8px;">Status</th>
          <th style="padding:8px;">Action</th>
        </tr>
      </thead>
      <tbody>
        ${list.map(o => `
          <tr style="border-bottom:1px solid rgba(148,163,184,0.1);">
            <td style="padding:8px;">
              <strong>${o.district}</strong>
              ${o.tehsil ? ` → <span style="color:#38bdf8; font-weight:600;">${o.tehsil}</span>` : ` <span style="color:#94a3b8; font-size:0.78rem;">(All Blocks)</span>`}
            </td>
            <td style="padding:8px;">${o.name}</td>
            <td style="padding:8px;"><code>${o.userId}</code></td>
            <td style="padding:8px;">${o.active ? '<span style="color:#10b981;">Active</span>' : '<span style="color:#f43f5e;">Disabled</span>'}</td>
            <td style="padding:8px;">
              <button type="button" class="nav-action-btn" onclick="toggleOfficer('${o.userId}')">
                ${o.active ? 'Disable' : 'Enable'}
              </button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

document.getElementById('createOfficerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const district = document.getElementById('offDistrict').value;
  const tehsil = document.getElementById('offTehsil').value.trim();
  const name = document.getElementById('offName').value.trim();
  const userId = document.getElementById('offUserId').value.trim();
  const password = document.getElementById('offPassword').value;

  const res = await fetch('/api/admin/officers', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ district, tehsil, name, userId, password })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);

  alert(data.message);
  e.target.reset();
  loadOfficers();
});

window.toggleOfficer = async function (userId) {
  await fetch(`/api/admin/officers/${userId}/toggle`, {
    method: 'PATCH',
    headers: authHeaders()
  });
  loadOfficers();
};

async function fetchAdminIssues() {
  const res = await fetch('/api/issues');
  const raw = await res.json();

  if (adminUser.role === 'officer') {
    allIssues = raw.filter(i => {
      const distOk =
        i.location.toLowerCase().includes(adminUser.district.toLowerCase()) ||
        (i.district || '').toLowerCase() === adminUser.district.toLowerCase();
      const tehsilOk =
        !adminUser.tehsil ||
        i.location.toLowerCase().includes(adminUser.tehsil.toLowerCase()) ||
        (i.tehsil || '').toLowerCase() === adminUser.tehsil.toLowerCase();
      return distOk && tehsilOk;
    });
  } else {
    allIssues = raw;
  }

  renderAdminQueue();
  renderAdminMapPins();
}

function isOverdue(issue) {
  return issue.status !== 'Resolved' && issue.status !== 'Rejected (Fake)' && issue.slaDeadlineMs && Date.now() > issue.slaDeadlineMs;
}

function getIssueCoords(issue) {
  if (typeof issue.lat === 'number' && typeof issue.lng === 'number') {
    return [issue.lat, issue.lng];
  }
  const distKey = Object.keys(MP_DISTRICTS).find(d => issue.location.toLowerCase().includes(d.toLowerCase())) || 'Bhopal';
  const base = MP_DISTRICTS[distKey];
  return [
    base[0] + ((issue.id * 17) % 100 - 50) * 0.0008,
    base[1] + ((issue.id * 31) % 100 - 50) * 0.0008
  ];
}

function renderAdminQueue() {
  const t = adminTranslations[currentAdminLang];
  const q = document.getElementById('admSearch').value.trim().toLowerCase();
  const distF = document.getElementById('admDistrictFilter').value;
  const statF = document.getElementById('admStatusFilter').value;

  const activeList = allIssues.filter(i => i.status !== 'Rejected (Fake)');
  document.getElementById('admTotal').textContent = activeList.length;
  document.getElementById('admOverdue').textContent = activeList.filter(i => isOverdue(i) || i.priority === 'High').length;
  document.getElementById('admPending').textContent = activeList.filter(i => i.status !== 'Resolved').length;
  document.getElementById('admResolved').textContent = activeList.filter(i => i.status === 'Resolved').length;

  const filtered = allIssues
    .filter(i => statF === 'All' ? i.status !== 'Rejected (Fake)' : i.status === statF)
    .filter(i => distF === 'All' || i.location.toLowerCase().includes(distF.toLowerCase()))
    .filter(i => !q || i.title.toLowerCase().includes(q) || i.location.toLowerCase().includes(q) || `cp-mp-${i.id}`.includes(q))
    .sort((a, b) => {
      const aOver = isOverdue(a) ? 1 : 0;
      const bOver = isOverdue(b) ? 1 : 0;
      if (bOver !== aOver) return bOver - aOver;
      return b.priorityScore - a.priorityScore;
    });

  const listEl = document.getElementById('admIssuesList');
  if (!filtered.length) {
    listEl.innerHTML = `<p class="empty-msg">${currentAdminLang === 'hi' ? 'इस फ़िल्टर में कोई शिकायत नहीं है।' : 'Is filter mein koi complaint nahi hai.'}</p>`;
    return;
  }

  listEl.innerHTML = filtered.map(issue => {
    const overdue = isOverdue(issue);
    const isFake = issue.status === 'Rejected (Fake)';
    const [lat, lng] = getIssueCoords(issue);
    return `
      <div class="issue-card priority-${issue.priority.toLowerCase()}" style="${overdue || isFake ? 'border:1px solid #f43f5e;' : ''}">
        <div class="issue-top">
          <span class="issue-title">
            <span class="track-id-tag">CP-MP-${issue.id}</span>${issue.title}
            ${overdue ? `<span class="overdue-badge">OVERDUE - ESCALATED</span>` : ''}
            ${isFake ? `<span class="overdue-badge">REJECTED (FAKE)</span>` : ''}
          </span>
          <span class="badge badge-${issue.priority.toLowerCase()}">${issue.priority} (${issue.priorityScore})</span>
        </div>

        <div class="issue-meta">
          <strong>Dept:</strong> ${issue.department} &nbsp;|&nbsp;
          <strong>Location:</strong> ${issue.location} &nbsp;|&nbsp;
          <strong>Upvotes:</strong> ▲ ${issue.upvotes || 0}
          ${issue.citizenPhone ? `&nbsp;|&nbsp; <strong>Citizen:</strong> +91 ${issue.citizenPhone}` : ''}
        </div>

        <p class="issue-desc">${issue.description}</p>

        ${issue.photo ? `<img src="${issue.photo}" style="width:100%; max-height:180px; object-fit:cover; border-radius:8px; margin-bottom:10px;">` : ''}

        <div class="issue-footer">
          <span>Reported: ${issue.createdAt}</span>
          <div class="footer-actions" style="flex-wrap:wrap;">
            <button type="button" class="nav-action-btn" onclick="drawBlueRoute(${lat}, ${lng}, 'CP-MP-${issue.id}: ${issue.title.replace(/'/g, '')}')">
              ${t.btnBlueRoute}
            </button>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving" target="_blank" class="nav-action-btn" style="text-decoration:none;">
              ${t.btnStartNav}
            </a>
            ${issue.status !== 'Resolved' && !isFake ? `
              <button type="button" class="nav-action-btn" style="border-color:#f43f5e; color:#fda4af;" onclick="rejectAsFake(${issue.id})">
                🚫 Reject as Fake
              </button>
            ` : ''}
            <select class="status-select" onchange="handleAdminStatusChange(${issue.id}, this.value)">
              <option value="Pending" ${issue.status === 'Pending' ? 'selected' : ''}>Pending</option>
              <option value="In Progress" ${issue.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
              <option value="Resolved" ${issue.status === 'Resolved' ? 'selected' : ''}>Resolved (Upload Proof)</option>
              <option value="Rejected (Fake)" ${issue.status === 'Rejected (Fake)' ? 'selected' : ''}>Rejected (Fake)</option>
            </select>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function renderAdminMapPins() {
  if (!adminMarkersLayer) return;
  adminMarkersLayer.clearLayers();
  const t = adminTranslations[currentAdminLang];

  allIssues
    .filter(issue => issue.status !== 'Rejected (Fake)')
    .forEach(issue => {
      const [lat, lng] = getIssueCoords(issue);
      const color = issue.status === 'Resolved' ? '#10b981' : isOverdue(issue) || issue.priority === 'High' ? '#f43f5e' : '#f59e0b';

      L.circleMarker([lat, lng], {
        radius: 10,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        fillOpacity: 0.92
      })
        .bindPopup(`
          <div style="color:#0f172a; font-family:sans-serif; min-width:210px;">
            <strong>CP-MP-${issue.id}: ${issue.title}</strong><br>
            <span>📍 ${issue.location}</span><br>
            <span>Status: <b>${issue.status}</b></span><br><br>
            <button onclick="drawBlueRoute(${lat}, ${lng}, 'CP-MP-${issue.id}')" style="background:#0284c7; color:#fff; border:none; padding:6px 10px; border-radius:6px; cursor:pointer; margin-right:6px;">
              ${t.btnBlueRoute}
            </button>
            <a href="https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving" target="_blank" style="background:#10b981; color:#fff; padding:6px 10px; border-radius:6px; text-decoration:none; font-size:12px;">
              🚀 Start
            </a>
          </div>
        `)
        .addTo(adminMarkersLayer);
    });
}

window.drawBlueRoute = function (destLat, destLng, label) {
  const banner = document.getElementById('routeInfoBanner');
  const summary = document.getElementById('routeSummaryText');
  const gmapsLink = document.getElementById('gmapsExternalLink');

  banner.style.display = 'flex';
  summary.textContent = `📡 Detecting your GPS location to draw blue route to ${label}...`;
  gmapsLink.href = `https://www.google.com/maps/dir/?api=1&destination=${destLat},${destLng}&travelmode=driving`;
  document.getElementById('adminMap').scrollIntoView({ behavior: 'smooth' });

  const computeOsrmRoute = async (startLat, startLng, isFallback = false) => {
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${startLng},${startLat};${destLng},${destLat}?overview=full&geometries=geojson`;
      const res = await fetch(osrmUrl);
      const data = await res.json();

      if (activeRouteLine) adminMap.removeLayer(activeRouteLine);
      if (officerStartMarker) adminMap.removeLayer(officerStartMarker);

      officerStartMarker = L.marker([startLat, startLng]).addTo(adminMap).bindPopup(isFallback ? 'District HQ (GPS Blocked)' : 'Your Live Officer Location').openPopup();

      if (data.routes && data.routes[0]) {
        const route = data.routes[0];
        const coords = route.geometry.coordinates.map(c => [c[1], c[0]]);
        activeRouteLine = L.polyline(coords, {
          color: '#2563eb',
          weight: 6,
          opacity: 0.9
        }).addTo(adminMap);

        adminMap.fitBounds(activeRouteLine.getBounds(), { padding: [40, 40] });
        const km = (route.distance / 1000).toFixed(1);
        const mins = Math.round(route.duration / 60);
        summary.innerHTML = `🔵 <strong>Blue Route Ready (${label}):</strong> ${km} km • Approx <strong>${mins} mins</strong> drive`;
      }
    } catch {
      summary.textContent = `Route preview unavailable — click "Open in Google Maps" for live navigation.`;
    }
  };

  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => computeOsrmRoute(pos.coords.latitude, pos.coords.longitude, false),
      () => {
        const base = MP_DISTRICTS[adminUser.district] || MP_DISTRICTS['Bhopal'];
        computeOsrmRoute(base[0], base[1], true);
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  } else {
    const base = MP_DISTRICTS[adminUser.district] || MP_DISTRICTS['Bhopal'];
    computeOsrmRoute(base[0], base[1], true);
  }
};

document.getElementById('clearRouteBtn').addEventListener('click', () => {
  if (activeRouteLine) adminMap.removeLayer(activeRouteLine);
  if (officerStartMarker) adminMap.removeLayer(officerStartMarker);
  document.getElementById('routeInfoBanner').style.display = 'none';
});

window.rejectAsFake = async function (id) {
  const reason = prompt('Is complaint ko Fake/Spam mark karne ka kaaran likhein:', 'Fake / prank complaint verified by field team');
  if (reason === null) return;

  const res = await fetch(`/api/issues/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({
      status: 'Rejected (Fake)',
      resolutionNote: reason.trim() || 'Rejected as fake/spam report by officer.'
    })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);
  fetchAdminIssues();
};

const resolveModal = document.getElementById('resolveModal');
window.handleAdminStatusChange = async function (id, newStatus) {
  if (newStatus === 'Resolved') {
    document.getElementById('resolveIssueId').value = id;
    resolveModal.style.display = 'flex';
    return;
  }

  const res = await fetch(`/api/issues/${id}/status`, {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify({ status: newStatus })
  });
  const data = await res.json();
  if (!res.ok) alert(data.error);
  fetchAdminIssues();
};

document.getElementById('cancelResolveBtn').addEventListener('click', () => {
  resolveModal.style.display = 'none';
  fetchAdminIssues();
});

document.getElementById('resolveProofForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('resolveIssueId').value;
  const note = document.getElementById('resolutionNoteInput').value.trim();
  const file = document.getElementById('afterPhotoInput').files[0];
  if (!file) return alert('After-Resolution Photo zaroori hai.');

  const reader = new FileReader();
  reader.onload = async (ev) => {
    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement('canvas');
      const scale = img.width > 640 ? 640 / img.width : 1;
      canvas.width = img.width * scale;
      canvas.height = img.height * scale;
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressedAfter = canvas.toDataURL('image/jpeg', 0.6);

      const res = await fetch(`/api/issues/${id}/status`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          status: 'Resolved',
          afterPhoto: compressedAfter,
          resolutionNote: note
        })
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error);

      resolveModal.style.display = 'none';
      e.target.reset();
      fetchAdminIssues();
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

document.getElementById('adminCsvBtn').addEventListener('click', () => {
  if (!allIssues.length) return alert('Export ke liye koi data nahi hai.');
  const headers = ['Tracking ID', 'Title', 'Category', 'Department', 'Location', 'Priority', 'Score', 'Status', 'Upvotes', 'Reported At'];
  const rows = allIssues.map(i => [
    `CP-MP-${i.id}`, `"${(i.title || '').replace(/"/g, '""')}"`, `"${i.category}"`, `"${i.department}"`,
    `"${(i.location || '').replace(/"/g, '""')}"`, i.priority, i.priorityScore, i.status, i.upvotes || 0, `"${i.createdAt}"`
  ]);
  const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = `CivicPulse_Admin_Report_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
});

document.getElementById('adminPdfBtn').addEventListener('click', () => {
  if (!allIssues.length) return alert('Export ke liye koi data nahi hai.');
  const w = window.open('', '_blank');
  w.document.write(`
    <html><head><title>CivicPulse AI - Official Admin Report</title>
    <style>body{font-family:Arial;padding:20px;}table{width:100%;border-collapse:collapse;font-size:12px;}th,td{border:1px solid #cbd5e1;padding:8px;}th{background:#0f172a;color:#fff;}</style>
    </head><body>
    <h2>CivicPulse AI — Official Officer Report (${adminUser.tehsil ? adminUser.tehsil + ', ' : ''}${adminUser.district})</h2>
    <p>Generated by: ${adminUser.name} | Date: ${new Date().toLocaleString('en-IN')}</p>
    <table><thead><tr><th>ID</th><th>Title</th><th>Dept</th><th>Location</th><th>Priority</th><th>Status</th></tr></thead>
    <tbody>${allIssues.map(i => `<tr><td>CP-MP-${i.id}</td><td>${i.title}</td><td>${i.department}</td><td>${i.location}</td><td>${i.priority} (${i.priorityScore})</td><td>${i.status}</td></tr>`).join('')}</tbody>
    </table></body></html>
  `);
  w.document.close();
  w.print();
});

document.getElementById('admSearch').addEventListener('input', renderAdminQueue);
document.getElementById('admDistrictFilter').addEventListener('change', renderAdminQueue);
document.getElementById('admStatusFilter').addEventListener('change', renderAdminQueue);

initAuthGate();