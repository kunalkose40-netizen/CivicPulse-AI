 const API_URL = 'https://civicpulse-ai-ftk0.onrender.com/api/issues';

// All 55 Districts of Madhya Pradesh with Coordinates (for Live MP Map)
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

const issueForm = document.getElementById('issueForm');
const issuesList = document.getElementById('issuesList');
const statusFilter = document.getElementById('statusFilter');
const districtFilter = document.getElementById('districtFilter');
const searchInput = document.getElementById('searchInput');
const districtSelect = document.getElementById('district');
const serverStatusPill = document.getElementById('serverStatusPill');
const serverStatusText = document.getElementById('serverStatusText');
const officerModeBtn = document.getElementById('officerModeBtn');
const exportControls = document.getElementById('exportControls');

let issues = [];
let isOfficerMode = false;
let currentLang = 'en';
const OFFICER_PIN = '1234';
let mpMap, markersLayer, categoryChart, districtChart;

// Populate All 55 MP Districts in Form & Filter
function populateDistricts() {
  Object.keys(MP_DISTRICTS).sort().forEach(dist => {
    districtSelect.innerHTML += `<option value="${dist}">${dist}</option>`;
    districtFilter.innerHTML += `<option value="${dist}">${dist}</option>`;
  });
}

// Initialize Leaflet Interactive Map centered on Madhya Pradesh
function initMap() {
  mpMap = L.map('mpMap').setView([23.4733, 77.9479], 6.4);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(mpMap);
  markersLayer = L.layerGroup().addTo(mpMap);
}

// Detect MP District from location string
function extractDistrict(locText = '') {
  const lower = locText.toLowerCase();
  for (const dist of Object.keys(MP_DISTRICTS)) {
    if (lower.includes(dist.toLowerCase())) return dist;
  }
  return 'Bhopal';
}

// Update Map Pins
function updateMapMarkers() {
  if (!markersLayer) return;
  markersLayer.clearLayers();

  issues.forEach(issue => {
    const dist = extractDistrict(issue.location);
    const baseCoords = MP_DISTRICTS[dist] || MP_DISTRICTS['Bhopal'];
    const lat = baseCoords[0] + (Math.random() - 0.5) * 0.06;
    const lng = baseCoords[1] + (Math.random() - 0.5) * 0.06;

    const color = issue.priority === 'High' ? '#f43f5e' : issue.priority === 'Medium' ? '#f59e0b' : '#10b981';

    L.circleMarker([lat, lng], {
      radius: 9,
      fillColor: color,
      color: '#ffffff',
      weight: 2,
      fillOpacity: 0.9
    })
      .bindPopup(`
        <div style="color:#0f172a; font-family:sans-serif;">
          <strong>CP-MP-${issue.id}: ${issue.title}</strong><br>
          <span>📍 ${issue.location}</span><br>
          <span>⚡ Priority: <b>${issue.priority}</b> | Status: <b>${issue.status}</b></span>
        </div>
      `)
      .addTo(markersLayer);
  });
}

// Update Analytics Charts
function updateCharts() {
  const catCounts = {};
  const distCounts = {};

  issues.forEach(i => {
    const cat = i.category || 'General';
    catCounts[cat] = (catCounts[cat] || 0) + 1;

    const dist = extractDistrict(i.location);
    distCounts[dist] = (distCounts[dist] || 0) + 1;
  });

  // Category Donut Chart
  const catCtx = document.getElementById('categoryChart');
  if (categoryChart) categoryChart.destroy();
  categoryChart = new Chart(catCtx, {
    type: 'doughnut',
    data: {
      labels: Object.keys(catCounts).length ? Object.keys(catCounts) : ['No Data'],
      datasets: [{
        data: Object.values(catCounts).length ? Object.values(catCounts) : [1],
        backgroundColor: ['#38bdf8', '#f43f5e', '#f59e0b', '#10b981', '#818cf8', '#ec4899'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1' } } }
    }
  });

  // Top Districts Bar Chart
  const topDists = Object.entries(distCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const distCtx = document.getElementById('districtChart');
  if (districtChart) districtChart.destroy();
  districtChart = new Chart(distCtx, {
    type: 'bar',
    data: {
      labels: topDists.length ? topDists.map(d => d[0]) : ['Bhopal'],
      datasets: [{
        label: 'Reported Issues',
        data: topDists.length ? topDists.map(d => d[1]) : [0],
        backgroundColor: '#38bdf8',
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { ticks: { color: '#cbd5e1' }, grid: { display: false } },
        y: { ticks: { color: '#cbd5e1', stepSize: 1 }, grid: { color: 'rgba(148,163,184,0.12)' } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

// Fetch Issues from Backend
async function fetchIssues() {
  try {
    const response = await fetch(API_URL);
    issues = await response.json();
    serverStatusPill.classList.remove('offline');
    serverStatusText.textContent = 'AI Engine Active';
    renderIssues();
    updateMapMarkers();
    updateCharts();
  } catch (error) {
    console.error('Error fetching issues:', error);
    serverStatusPill.classList.add('offline');
    serverStatusText.textContent = 'Backend Offline';
    issuesList.innerHTML = `<p class="empty-msg">Backend server se connect nahi ho pa raha. Thodi der mein refresh karein.</p>`;
  }
}

function updateStats() {
  document.getElementById('totalCount').textContent = issues.length;
  document.getElementById('highCount').textContent = issues.filter(i => i.priority === 'High').length;
  document.getElementById('pendingCount').textContent = issues.filter(i => i.status === 'Pending').length;
  document.getElementById('resolvedCount').textContent = issues.filter(i => i.status === 'Resolved').length;
}

function renderIssues() {
  updateStats();

  const selectedStatus = statusFilter.value;
  const selectedDistrict = districtFilter.value;
  const query = searchInput.value.trim().toLowerCase();

  const filteredIssues = issues
    .filter(issue => selectedStatus === 'All' || issue.status === selectedStatus)
    .filter(issue => selectedDistrict === 'All' || issue.location.toLowerCase().includes(selectedDistrict.toLowerCase()))
    .filter(issue =>
      !query ||
      issue.title.toLowerCase().includes(query) ||
      issue.location.toLowerCase().includes(query) ||
      `cp-mp-${issue.id}`.includes(query)
    )
    .sort((a, b) => b.priorityScore - a.priorityScore);

  if (filteredIssues.length === 0) {
    issuesList.innerHTML = `<p class="empty-msg">Is filter mein koi complaint nahi hai.</p>`;
    return;
  }

  issuesList.innerHTML = filteredIssues
    .map(issue => `
      <div class="issue-card priority-${issue.priority.toLowerCase()}">
        <div class="issue-top">
          <span class="issue-title">
            <span class="track-id-tag">CP-MP-${issue.id}</span>${issue.title}
          </span>
          <span class="badge badge-${issue.priority.toLowerCase()}">
            ${issue.priority} (${issue.priorityScore})
          </span>
        </div>

        <div class="issue-meta">
          <strong>Category:</strong> ${issue.category} &nbsp;|&nbsp;
          <strong>Dept:</strong> ${issue.department} &nbsp;|&nbsp;
          <strong>Location:</strong> ${issue.location}
        </div>

        <p class="issue-desc">${issue.description}</p>

        ${issue.photo ? `<img src="${issue.photo}" alt="Issue photo" style="width:100%; max-height:190px; object-fit:cover; border-radius:8px; margin-bottom:10px;">` : ''}

        <div class="issue-footer">
          <span>Reported: ${issue.createdAt}</span>
          <div class="footer-actions">
            <button class="upvote-btn" onclick="upvoteIssue(${issue.id})">▲ ${issue.upvotes || 0}</button>
            ${isOfficerMode ? `
              <select class="status-select" onchange="updateStatus(${issue.id}, this.value)">
                <option value="Pending" ${issue.status === 'Pending' ? 'selected' : ''}>Pending</option>
                <option value="In Progress" ${issue.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                <option value="Resolved" ${issue.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
              </select>
              <button class="delete-btn" onclick="deleteIssue(${issue.id})">Delete</button>
            ` : `
              <span class="status-pill">Status: ${issue.status}</span>
            `}
          </div>
        </div>
      </div>
    `)
    .join('');
}

// Backend Upvote + Priority Boost
window.upvoteIssue = async function (id) {
  try {
    await fetch(`${API_URL}/${id}/upvote`, { method: 'PATCH' });
    fetchIssues();
  } catch (error) {
    console.error('Error upvoting issue:', error);
  }
};

window.updateStatus = async function (id, newStatus) {
  try {
    await fetch(`${API_URL}/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus })
    });
    fetchIssues();
  } catch (error) {
    console.error('Error updating status:', error);
  }
};

window.deleteIssue = async function (id) {
  try {
    await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    fetchIssues();
  } catch (error) {
    console.error('Error deleting issue:', error);
  }
};

// Officer Login Mode (PIN: 1234) + Export Controls Toggle
if (officerModeBtn) {
  officerModeBtn.addEventListener('click', () => {
    if (isOfficerMode) {
      isOfficerMode = false;
      officerModeBtn.textContent = currentLang === 'hi' ? '🔒 अधिकारी लॉगिन' : '🔒 Officer Login';
      officerModeBtn.classList.remove('active');
      if (exportControls) exportControls.style.display = 'none';
      renderIssues();
    } else {
      const pin = prompt('MP Nagar Nigam / PWD Officer PIN enter karein (Demo PIN: 1234):');
      if (pin === OFFICER_PIN) {
        isOfficerMode = true;
        officerModeBtn.textContent = currentLang === 'hi' ? '🛡️ अधिकारी मोड (लॉगआउट)' : '🛡️ Officer Mode (Logout)';
        officerModeBtn.classList.add('active');
        if (exportControls) exportControls.style.display = 'flex';
        renderIssues();
      } else if (pin !== null) {
        alert('Galat PIN! Sirf authorized officers status update kar sakte hain.');
      }
    }
  });
}

// Voice-to-Text Reporting (Hindi + English)
const voiceBtn = document.getElementById('voiceBtn');
const descInput = document.getElementById('description');
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (voiceBtn && SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = 'hi-IN';
  recognition.interimResults = false;

  voiceBtn.addEventListener('click', () => {
    recognition.start();
    voiceBtn.classList.add('recording');
    voiceBtn.textContent = '🔴 Listening...';
  });

  recognition.onresult = (event) => {
    const spokenText = event.results[0][0].transcript;
    descInput.value = descInput.value ? `${descInput.value} ${spokenText}` : spokenText;
  };

  recognition.onend = () => {
    voiceBtn.classList.remove('recording');
    voiceBtn.textContent = '🎤 Speak (Hindi/Eng)';
  };

  recognition.onerror = () => {
    voiceBtn.classList.remove('recording');
    voiceBtn.textContent = '🎤 Speak (Hindi/Eng)';
    alert('Mic access allow karein ya Chrome/Edge browser use karein.');
  };
} else if (voiceBtn) {
  voiceBtn.style.display = 'none';
}

// GPS Auto-Detect (All MP)
document.getElementById('gpsBtn').addEventListener('click', () => {
  const gpsBtn = document.getElementById('gpsBtn');
  if (!navigator.geolocation) return alert('GPS is browser mein supported nahi hai.');

  gpsBtn.textContent = '📡 Detecting your MP location...';
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
        const data = await res.json();
        const addr = data.address || {};
        const area = addr.suburb || addr.neighbourhood || addr.road || addr.town || 'Current Area';
        const city = addr.city || addr.state_district || addr.county || '';

        document.getElementById('location').value = area;
        for (const dist of Object.keys(MP_DISTRICTS)) {
          if (city.toLowerCase().includes(dist.toLowerCase())) {
            districtSelect.value = dist;
            break;
          }
        }
        gpsBtn.textContent = '✓ Location Auto-Filled!';
      } catch {
        gpsBtn.textContent = '📍 Use My Current GPS Location';
      }
    },
    () => {
      alert('Location permission allow karein.');
      gpsBtn.textContent = '📍 Use My Current GPS Location';
    }
  );
});

// Photo Laser Scan Preview
const photoInput = document.getElementById('photo');
const scanPreview = document.getElementById('scanPreview');
const previewImg = document.getElementById('previewImg');
const uploadPlaceholder = document.getElementById('uploadPlaceholder');
const scanBadge = document.querySelector('.scan-badge');

photoInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) {
    scanPreview.classList.remove('active');
    uploadPlaceholder.style.display = 'flex';
    return;
  }
  const reader = new FileReader();
  reader.onload = (ev) => {
    previewImg.src = ev.target.result;
    uploadPlaceholder.style.display = 'none';
    scanPreview.classList.add('active');
    scanBadge.textContent = 'AI Scanning Image...';
    setTimeout(() => { scanBadge.textContent = '✓ Image Ready for AI Analysis'; }, 1600);
  };
  reader.readAsDataURL(file);
});

// Form Submit
issueForm.addEventListener('submit', function (e) {
  e.preventDefault();

  const title = document.getElementById('title').value.trim();
  const district = districtSelect.value;
  const area = document.getElementById('location').value.trim();
  const fullLocation = district ? `${area}, ${district}, MP` : area;
  const description = document.getElementById('description').value.trim();

  const sendToBackend = async (photoDataUrl) => {
    try {
      await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, location: fullLocation, description, photo: photoDataUrl })
      });
      issueForm.reset();
      scanPreview.classList.remove('active');
      uploadPlaceholder.style.display = 'flex';
      fetchIssues();
    } catch (error) {
      alert('Complaint submit nahi hui. Thodi der baad dobara try karein.');
    }
  };

  if (photoInput.files && photoInput.files[0]) {
    const reader = new FileReader();
    reader.onload = () => sendToBackend(reader.result);
    reader.readAsDataURL(photoInput.files[0]);
  } else {
    sendToBackend(null);
  }
});

// Track Complaint Logic
document.getElementById('trackBtn').addEventListener('click', () => {
  const q = document.getElementById('trackInput').value.trim().toLowerCase();
  const resultBox = document.getElementById('trackResult');
  if (!q) return;

  const found = issues.find(i =>
    String(i.id) === q ||
    `cp-mp-${i.id}` === q ||
    i.title.toLowerCase().includes(q)
  );

  if (!found) {
    resultBox.innerHTML = `<p class="empty-msg">Koi matching complaint nahi mili. Sahi ID (jaise CP-MP-101) try karein.</p>`;
    return;
  }

  const step2 = true;
  const step3 = found.status === 'In Progress' || found.status === 'Resolved';
  const step4 = found.status === 'Resolved';

  resultBox.innerHTML = `
    <div style="margin-top:10px;">
      <strong>CP-MP-${found.id} — ${found.title}</strong> (${found.location})
      <div class="timeline">
        <div class="timeline-step done">1. Reported ✓</div>
        <div class="timeline-step ${step2 ? 'done' : ''}">2. AI Verified (${found.priority}) ✓</div>
        <div class="timeline-step ${step3 ? 'done' : ''}">3. Dept Assigned (${found.department}) ${step3 ? '✓' : ''}</div>
        <div class="timeline-step ${step4 ? 'done' : ''}">4. Resolved ${step4 ? '✓' : ''}</div>
      </div>
    </div>
  `;
});

// ==========================================
// 1. HINDI / ENGLISH UI TOGGLE (अ / A)
// ==========================================
const translations = {
  en: {
    tagline: 'Madhya Pradesh Civic Command Center',
    navHome: 'Home',
    navReport: 'Report & Queue',
    navMap: 'MP Live Map',
    navAnalytics: 'Analytics',
    navTrack: 'Track Status',
    heroBadge: 'All 55 Districts of Madhya Pradesh Covered',
    heroTitle: 'AI-Powered Civic Issue Detection & <span>Faster Resolution</span>',
    heroDesc: 'Bhopal se Indore, Gwalior se Jabalpur tak — road potholes, garbage, water supply ya streetlight issues report karein. Hamara AI automatically severity score aur department assign karta hai.',
    heroBtn1: 'Report an Issue Now',
    heroBtn2: 'Explore MP Live Map',
    step1Title: 'Snap & Pin Location',
    step1Desc: 'Photo upload karein aur All-MP district select karein ya GPS auto-detect use karein.',
    step2Title: 'AI Priority Triage',
    step2Desc: 'System issue ko analyze karke High/Medium/Low priority aur exact MP department tag karta hai.',
    step3Title: 'Live Tracking & Action',
    step3Desc: 'Har complaint ko unique Tracking ID milti hai aur live map par resolution track hota hai.',
    statTotal: 'Total MP Issues',
    statHigh: 'High Priority',
    statPending: 'Pending Action',
    statResolved: 'Resolved',
    formHeading: 'Report a Civic Issue',
    lblTitle: 'Issue Title',
    lblDistrict: 'District (Madhya Pradesh)',
    lblLocation: 'Area / Ward / Landmark',
    lblDesc: 'Description',
    lblPhoto: 'Upload Photo (Optional)',
    submitBtn: 'Submit Issue to Command Center',
    queueHeading: 'Live Issue Priority Queue',
    mapHeading: 'Madhya Pradesh Live Issue Map',
    mapSub: 'Har reported issue apne MP district par color-coded pin ke saath live dikhta hai (Red = High, Amber = Medium, Green = Low).',
    chartCatHeading: 'Issues by Category',
    chartDistHeading: 'Top Active MP Districts',
    trackHeading: 'Track Your Complaint Status',
    trackSub: 'Apna Issue ID (jaise 101 ya CP-MP-101) ya Title enter karein live resolution timeline dekhne ke liye.',
    trackBtn: 'Track Status',
    footerTag: 'Smart Civic Issue Detection & Resolution Platform — Madhya Pradesh',
    gpsBtn: '📍 Use My Current GPS Location',
    officerLogin: '🔒 Officer Login',
    officerLogout: '🛡️ Officer Mode (Logout)'
  },
  hi: {
    tagline: 'मध्य प्रदेश स्मार्ट सिविक कमांड सेंटर',
    navHome: 'होम',
    navReport: 'शिकायत दर्ज करें',
    navMap: 'एमपी लाइव मैप',
    navAnalytics: 'आंकड़े',
    navTrack: 'स्थिति जांचें',
    heroBadge: 'मध्य प्रदेश के सभी 55 जिले शामिल',
    heroTitle: 'AI-आधारित नागरिक समस्या पहचान एवं <span>त्वरित समाधान</span>',
    heroDesc: 'भोपाल से इंदौर, ग्वालियर से जबलपुर तक — सड़क के गड्ढे, कचरा, पानी या स्ट्रीटलाइट की शिकायत दर्ज करें। हमारा AI स्वतः प्राथमिकता और विभाग तय करता है।',
    heroBtn1: 'अभी शिकायत दर्ज करें',
    heroBtn2: 'एमपी लाइव मैप देखें',
    step1Title: 'फोटो और लोकेशन चुनें',
    step1Desc: 'फोटो अपलोड करें और अपना जिला चुनें या GPS लोकेशन का उपयोग करें।',
    step2Title: 'AI प्राथमिकता निर्धारण',
    step2Desc: 'सिस्टम समस्या का विश्लेषण कर High/Medium/Low प्राथमिकता और सही विभाग तय करता है।',
    step3Title: 'लाइव ट्रैकिंग और कार्रवाई',
    step3Desc: 'हर शिकायत को एक यूनिक ट्रैकिंग ID मिलती है और लाइव मैप पर समाधान ट्रैक होता है।',
    statTotal: 'कुल एमपी शिकायतें',
    statHigh: 'उच्च प्राथमिकता',
    statPending: 'लंबित कार्रवाई',
    statResolved: 'समाधान हो चुका',
    formHeading: 'नागरिक समस्या दर्ज करें',
    lblTitle: 'समस्या का शीर्षक',
    lblDistrict: 'जिला (मध्य प्रदेश)',
    lblLocation: 'क्षेत्र / वार्ड / लैंडमार्क',
    lblDesc: 'विवरण',
    lblPhoto: 'फोटो अपलोड करें (वैकल्पिक)',
    submitBtn: 'कमांड सेंटर को शिकायत भेजें',
    queueHeading: 'लाइव शिकायत प्राथमिकता सूची',
    mapHeading: 'मध्य प्रदेश लाइव समस्या मैप',
    mapSub: 'हर दर्ज शिकायत अपने जिले पर रंगीन पिन के साथ दिखती है (लाल = उच्च, पीला = मध्यम, हरा = सामान्य)।',
    chartCatHeading: 'श्रेणी के अनुसार शिकायतें',
    chartDistHeading: 'शीर्ष सक्रिय एमपी जिले',
    trackHeading: 'अपनी शिकायत की स्थिति जांचें',
    trackSub: 'लाइव टाइमलाइन देखने के लिए अपनी शिकायत ID (जैसे CP-MP-101) या शीर्षक दर्ज करें।',
    trackBtn: 'स्थिति देखें',
    footerTag: 'स्मार्ट नागरिक समस्या पहचान एवं समाधान प्लेटफॉर्म — मध्य प्रदेश',
    gpsBtn: '📍 मेरी वर्तमान GPS लोकेशन लें',
    officerLogin: '🔒 अधिकारी लॉगिन',
    officerLogout: '🛡️ अधिकारी मोड (लॉगआउट)'
  }
};

const langToggleBtn = document.getElementById('langToggleBtn');
if (langToggleBtn) {
  langToggleBtn.addEventListener('click', () => {
    currentLang = currentLang === 'en' ? 'hi' : 'en';
    const t = translations[currentLang];

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (t[key]) {
        if (key === 'heroTitle') el.innerHTML = t[key];
        else el.textContent = t[key];
      }
    });

    const gpsBtn = document.getElementById('gpsBtn');
    if (gpsBtn) gpsBtn.textContent = t.gpsBtn;
    if (officerModeBtn) {
      officerModeBtn.textContent = isOfficerMode ? t.officerLogout : t.officerLogin;
    }

    langToggleBtn.textContent = currentLang === 'en' ? 'अ / A' : 'A / अ';
  });
}

// ==========================================
// 2. OFFICER EXPORT REPORT (CSV & PDF)
// ==========================================
const exportCsvBtn = document.getElementById('exportCsvBtn');
if (exportCsvBtn) {
  exportCsvBtn.addEventListener('click', () => {
    if (!issues.length) return alert('Export karne ke liye koi complaint nahi hai.');

    const headers = ['Tracking ID', 'Title', 'Category', 'Department', 'Location', 'Priority', 'Score', 'Status', 'Upvotes', 'Reported At'];
    const rows = issues.map(i => [
      `CP-MP-${i.id}`,
      `"${(i.title || '').replace(/"/g, '""')}"`,
      `"${i.category || ''}"`,
      `"${i.department || ''}"`,
      `"${(i.location || '').replace(/"/g, '""')}"`,
      i.priority,
      i.priorityScore,
      i.status,
      i.upvotes || 0,
      `"${i.createdAt || ''}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `CivicPulse_MP_Report_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  });
}

const exportPdfBtn = document.getElementById('exportPdfBtn');
if (exportPdfBtn) {
  exportPdfBtn.addEventListener('click', () => {
    if (!issues.length) return alert('Export karne ke liye koi complaint nahi hai.');

    const reportWindow = window.open('', '_blank');
    const rowsHtml = issues.map(i => `
      <tr>
        <td>CP-MP-${i.id}</td>
        <td>${i.title}</td>
        <td>${i.category}</td>
        <td>${i.department}</td>
        <td>${i.location}</td>
        <td><b>${i.priority}</b> (${i.priorityScore})</td>
        <td>${i.status}</td>
      </tr>
    `).join('');

    reportWindow.document.write(`
      <html>
        <head>
          <title>CivicPulse AI - MP Civic Report</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 20px; color: #0f172a; }
            h2 { margin-bottom: 4px; }
            p { color: #475569; margin-top: 0; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 12px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
            th { background: #1e293b; color: #ffffff; }
          </style>
        </head>
        <body>
          <h2>CivicPulse AI — Madhya Pradesh Official Issue Report</h2>
          <p>Generated on: ${new Date().toLocaleString('en-IN')} | Total Issues: ${issues.length}</p>
          <table>
            <thead>
              <tr>
                <th>ID</th><th>Title</th><th>Category</th><th>Department</th><th>Location</th><th>Priority</th><th>Status</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>
    `);
    reportWindow.document.close();
    reportWindow.print();
  });
}

// Filters
statusFilter.addEventListener('change', renderIssues);
districtFilter.addEventListener('change', renderIssues);
searchInput.addEventListener('input', renderIssues);

// Boot
populateDistricts();
initMap();
fetchIssues();