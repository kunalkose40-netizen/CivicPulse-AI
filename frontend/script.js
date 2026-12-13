 // ==========================================
// 3-STAGE CITIZEN GATEWAY STATE (PAGE 1 -> PAGE 2 -> CITIZEN APP)
// ==========================================
let citizenSession = JSON.parse(localStorage.getItem('cp_citizen_session') || 'null');
let pendingOtpPhone = '';

function showCitizenStage(stage) {
  const p1 = document.getElementById('pageOneRoleGate');
  const p2 = document.getElementById('pageTwoCitizenLogin');
  const app = document.getElementById('citizenPortalApp');
  const badge = document.getElementById('loggedCitizenBadge');

  if (!p1 || !p2 || !app) return;

  p1.style.display = stage === 1 ? 'flex' : 'none';
  p2.style.display = stage === 2 ? 'flex' : 'none';
  app.style.display = stage === 3 ? 'block' : 'none';

  if (stage === 3 && citizenSession) {
    if (badge) badge.textContent = `👤 +91 ${citizenSession.phone}`;
    if (typeof mpMap !== 'undefined' && mpMap) {
      setTimeout(() => mpMap.invalidateSize(), 250);
    }
  }
}

const API_URL = '/api/issues';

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
const myComplaintsOnly = document.getElementById('myComplaintsOnly');
const districtSelect = document.getElementById('district');
const serverStatusPill = document.getElementById('serverStatusPill');
const serverStatusText = document.getElementById('serverStatusText');

const officerModeBtn = document.getElementById('officerModeBtn');
const exportControls = document.getElementById('exportControls');
if (officerModeBtn) officerModeBtn.style.display = 'none';
if (exportControls) exportControls.style.display = 'none';

let issues = [];
let visibleLimit = 15;
let currentLang = 'en';
let mpMap, markersLayer, categoryChart, districtChart;
let detectedCoords = null;
let compressedPhotoDataUrl = null;
const upvotedIds = new Set(JSON.parse(localStorage.getItem('cp_upvoted_ids') || '[]'));

function populateDistricts() {
  Object.keys(MP_DISTRICTS).sort().forEach(dist => {
    districtSelect.innerHTML += `<option value="${dist}">${dist}</option>`;
    districtFilter.innerHTML += `<option value="${dist}">${dist}</option>`;
  });
}

function initMap() {
  mpMap = L.map('mpMap', { scrollWheelZoom: false }).setView([23.4733, 77.9479], 6.4);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(mpMap);
  markersLayer = L.layerGroup().addTo(mpMap);
}

function extractDistrict(locText = '') {
  const lower = locText.toLowerCase();
  for (const dist of Object.keys(MP_DISTRICTS)) {
    if (lower.includes(dist.toLowerCase())) return dist;
  }
  return 'Bhopal';
}

function getDeterministicCoords(issue) {
  if (typeof issue.lat === 'number' && typeof issue.lng === 'number') {
    return [issue.lat, issue.lng];
  }
  const dist = issue.district || extractDistrict(issue.location);
  const base = MP_DISTRICTS[dist] || MP_DISTRICTS['Bhopal'];
  const offsetLat = ((issue.id * 17) % 100 - 50) * 0.0008;
  const offsetLng = ((issue.id * 31) % 100 - 50) * 0.0008;
  return [base[0] + offsetLat, base[1] + offsetLng];
}

function updateMapMarkers() {
  if (!markersLayer) return;
  markersLayer.clearLayers();

  issues
    .filter(issue => issue.status !== 'Rejected (Fake)')
    .forEach(issue => {
      const [lat, lng] = getDeterministicCoords(issue);
      const color = issue.status === 'Resolved'
        ? '#10b981'
        : issue.priority === 'High'
          ? '#f43f5e'
          : issue.priority === 'Medium'
            ? '#f59e0b'
            : '#38bdf8';

      L.circleMarker([lat, lng], {
        radius: 9,
        fillColor: color,
        color: '#ffffff',
        weight: 2,
        fillOpacity: 0.9
      })
        .bindPopup(`
          <div style="color:#0f172a; font-family:sans-serif; min-width:190px;">
            <strong>CP-MP-${issue.id}: ${issue.title}</strong><br>
            <span>📍 ${issue.location}</span><br>
            <span>⚡ Priority: <b>${issue.priority}</b> | Status: <b>${issue.status}</b></span>
          </div>
        `)
        .addTo(markersLayer);
    });
}

function updateCharts() {
  const catCounts = {};
  const distCounts = {};

  issues
    .filter(i => i.status !== 'Rejected (Fake)')
    .forEach(i => {
      const cat = i.category || 'General';
      catCounts[cat] = (catCounts[cat] || 0) + 1;
      const dist = i.district || extractDistrict(i.location);
      distCounts[dist] = (distCounts[dist] || 0) + 1;
    });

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
      animation: false,
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { labels: { color: '#cbd5e1' } } }
    }
  });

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
      animation: false,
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
  }
}

function updateStats() {
  const validIssues = issues.filter(i => i.status !== 'Rejected (Fake)');
  document.getElementById('totalCount').textContent = validIssues.length;
  document.getElementById('highCount').textContent = validIssues.filter(i => i.priority === 'High').length;
  document.getElementById('pendingCount').textContent = validIssues.filter(i => i.status === 'Pending').length;
  document.getElementById('resolvedCount').textContent = validIssues.filter(i => i.status === 'Resolved').length;
}

function formatSlaText(issue) {
  if (issue.status === 'Rejected (Fake)') {
    return `<span style="color:#f43f5e; font-weight:700;">🚫 Rejected as Fake/Spam</span>`;
  }
  if (issue.status === 'Resolved') {
    return `<span style="color:#10b981; font-weight:700;">✓ Resolved (${issue.resolvedAt || ''})</span>`;
  }
  if (!issue.slaDeadlineMs) return '';
  const diff = issue.slaDeadlineMs - Date.now();
  if (diff <= 0) {
    return `<span style="color:#f43f5e; font-weight:700;">🚨 SLA OVERDUE (Escalated)</span>`;
  }
  const hrs = Math.floor(diff / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  return `<span style="color:#38bdf8; font-size:0.78rem;">⏱ SLA: ${hrs}h ${mins}m left</span>`;
}

window.loadMoreIssues = function () {
  visibleLimit += 15;
  renderIssues();
};

function renderIssues() {
  updateStats();

  const selectedStatus = statusFilter.value;
  const selectedDistrict = districtFilter.value;
  const query = searchInput.value.trim().toLowerCase();
  const onlyMine = myComplaintsOnly && myComplaintsOnly.checked;
  const myPhone = citizenSession ? citizenSession.phone : '';

  const filteredIssues = issues
    .filter(issue => !onlyMine || (myPhone && issue.citizenPhone === myPhone))
    .filter(issue => selectedStatus === 'All' ? issue.status !== 'Rejected (Fake)' || onlyMine : issue.status === selectedStatus)
    .filter(issue => selectedDistrict === 'All' || issue.location.toLowerCase().includes(selectedDistrict.toLowerCase()))
    .filter(issue =>
      !query ||
      issue.title.toLowerCase().includes(query) ||
      issue.location.toLowerCase().includes(query) ||
      `cp-mp-${issue.id}`.includes(query)
    )
    .sort((a, b) => b.priorityScore - a.priorityScore);

  if (filteredIssues.length === 0) {
    issuesList.innerHTML = `<p class="empty-msg">${onlyMine ? 'Aapke mobile number se abhi koi complaint darj nahi hai.' : 'Is filter mein koi complaint nahi hai.'}</p>`;
    return;
  }

  const paginated = filteredIssues.slice(0, visibleLimit);
  const remaining = filteredIssues.length - paginated.length;

  issuesList.innerHTML = paginated
    .map(issue => {
      const alreadyVoted = upvotedIds.has(issue.id);
      const isFake = issue.status === 'Rejected (Fake)';
      return `
      <div class="issue-card priority-${issue.priority.toLowerCase()}" style="${isFake ? 'opacity:0.72; border:1px solid #f43f5e;' : ''}">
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

        ${issue.photo ? `<img src="${issue.photo}" alt="Issue photo" style="width:100%; max-height:185px; object-fit:cover; border-radius:8px; margin-bottom:10px;">` : ''}

        ${issue.status === 'Resolved' && issue.afterPhoto ? `
          <div style="background:rgba(16,185,129,0.1); border:1px solid rgba(16,185,129,0.35); padding:8px; border-radius:8px; margin-bottom:10px;">
            <div style="font-size:0.78rem; color:#34d399; font-weight:700; margin-bottom:6px;">✓ After-Resolution Officer Proof (${issue.resolutionNote || 'Verified'}):</div>
            <img src="${issue.afterPhoto}" alt="Resolved proof" style="width:100%; max-height:170px; object-fit:cover; border-radius:6px;">
          </div>
        ` : ''}

        <div class="issue-footer">
          <div>
            <span>Reported: ${issue.createdAt}</span><br>
            ${formatSlaText(issue)}
          </div>
          <div class="footer-actions">
            <button class="upvote-btn" ${alreadyVoted || isFake ? 'disabled style="opacity:0.6; cursor:not-allowed;"' : ''} onclick="upvoteIssue(${issue.id})">
              ${alreadyVoted ? '✓ Voted' : '▲'} ${issue.upvotes || 0}
            </button>
            <button type="button" class="nav-action-btn" onclick="downloadCitizenReceipt(${issue.id})" title="Download Official Proof PDF">
              📄 Receipt PDF
            </button>
            <span class="status-pill" style="${isFake ? 'color:#fda4af; border-color:#f43f5e;' : ''}">Status: ${issue.status}</span>
          </div>
        </div>
      </div>
    `;
    })
    .join('') + (remaining > 0 ? `
      <div style="text-align:center; margin-top:16px;">
        <button type="button" class="btn-secondary" onclick="loadMoreIssues()">
          ↓ Load More (${remaining} more complaints)
        </button>
      </div>
    ` : '');
}

window.upvoteIssue = async function (id) {
  if (upvotedIds.has(id)) {
    return alert('Aap is complaint ko pehle hi upvote kar chuke hain.');
  }
  try {
    await fetch(`${API_URL}/${id}/upvote`, { method: 'PATCH' });
    upvotedIds.add(id);
    localStorage.setItem('cp_upvoted_ids', JSON.stringify([...upvotedIds]));
    fetchIssues();
  } catch (error) {
    console.error('Error upvoting issue:', error);
  }
};

window.downloadCitizenReceipt = function (id) {
  const issue = issues.find(i => i.id === id);
  if (!issue) return;

  const win = window.open('', '_blank');
  win.document.write(`
    <html>
      <head>
        <title>CivicPulse AI - Official Citizen Receipt (CP-MP-${issue.id})</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 28px; color: #0f172a; max-width: 720px; margin: auto; }
          .header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
          .badge { background: #e0f2fe; color: #0369a1; padding: 6px 12px; border-radius: 6px; font-weight: bold; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; }
          td { border: 1px solid #cbd5e1; padding: 10px; font-size: 14px; }
          td.label { background: #f8fafc; font-weight: bold; width: 32%; }
          .photos { display: flex; gap: 16px; margin-top: 16px; }
          .photo-box { flex: 1; border: 1px solid #cbd5e1; padding: 8px; border-radius: 8px; }
          .photo-box img { width: 100%; max-height: 200px; object-fit: cover; border-radius: 4px; }
          .footer { margin-top: 24px; font-size: 12px; color: #475569; border-top: 1px dashed #cbd5e1; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <h2 style="margin:0;">CivicPulse AI — Madhya Pradesh</h2>
            <small>Official Citizen Complaint Acknowledgment & Proof Receipt</small>
          </div>
          <span class="badge">ID: CP-MP-${issue.id}</span>
        </div>
        <table>
          <tr><td class="label">Tracking ID</td><td><strong>CP-MP-${issue.id}</strong></td></tr>
          <tr><td class="label">Issue Title</td><td>${issue.title}</td></tr>
          <tr><td class="label">District, Tehsil & Location</td><td>${issue.location}</td></tr>
          <tr><td class="label">AI Category</td><td>${issue.category}</td></tr>
          <tr><td class="label">Assigned Department</td><td>${issue.department}</td></tr>
          <tr><td class="label">AI Severity & Score</td><td>${issue.priority} (${issue.priorityScore}/100)</td></tr>
          <tr><td class="label">Current Status</td><td><strong>${issue.status}</strong> ${issue.resolvedAt ? `(${issue.resolvedAt})` : ''}</td></tr>
          <tr><td class="label">Reported Date & Time</td><td>${issue.createdAt}</td></tr>
          <tr><td class="label">Description</td><td>${issue.description}</td></tr>
        </table>
        <div class="photos">
          ${issue.photo ? `<div class="photo-box"><strong>Before (Citizen Photo):</strong><br><img src="${issue.photo}"></div>` : ''}
          ${issue.afterPhoto ? `<div class="photo-box"><strong>After (Officer Resolution Proof):</strong><br><img src="${issue.afterPhoto}"></div>` : ''}
        </div>
        <div class="footer">
          Generated via CivicPulse AI Citizen Portal on ${new Date().toLocaleString('en-IN')}. Keep this Tracking ID (CP-MP-${issue.id}) for status verification.
        </div>
      </body>
    </html>
  `);
  win.document.close();
  win.print();
};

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
  };
} else if (voiceBtn) {
  voiceBtn.style.display = 'none';
}

document.getElementById('gpsBtn').addEventListener('click', () => {
  const gpsBtn = document.getElementById('gpsBtn');
  if (!navigator.geolocation) return alert('GPS is browser mein supported nahi hai.');

  gpsBtn.textContent = '📡 Detecting exact MP coordinates...';
  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      detectedCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
        const data = await res.json();
        const addr = data.address || {};
        const area = addr.suburb || addr.neighbourhood || addr.road || addr.town || 'GPS Pinned Location';
        const city = addr.city || addr.state_district || addr.county || '';

        document.getElementById('location').value = area;
        const tehsilInput = document.getElementById('tehsil');
        if (tehsilInput && (addr.county || addr.subdistrict || addr.town)) {
          tehsilInput.value = addr.county || addr.subdistrict || addr.town;
        }
        for (const dist of Object.keys(MP_DISTRICTS)) {
          if (city.toLowerCase().includes(dist.toLowerCase())) {
            districtSelect.value = dist;
            break;
          }
        }
        gpsBtn.textContent = `✓ Exact GPS Pinned (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`;
      } catch {
        gpsBtn.textContent = '✓ Exact GPS Coordinates Saved!';
      }
    },
    () => {
      alert('Location permission allow karein.');
      gpsBtn.textContent = '📍 Use My Current GPS Location';
    },
    { enableHighAccuracy: true }
  );
});

function compressImageFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_W = 640;
        const scale = img.width > MAX_W ? MAX_W / img.width : 1;
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

const photoInput = document.getElementById('photo');
const scanPreview = document.getElementById('scanPreview');
const previewImg = document.getElementById('previewImg');
const uploadPlaceholder = document.getElementById('uploadPlaceholder');
const scanBadge = document.querySelector('.scan-badge');

photoInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) {
    compressedPhotoDataUrl = null;
    scanPreview.classList.remove('active');
    uploadPlaceholder.style.display = 'flex';
    return;
  }
  compressedPhotoDataUrl = await compressImageFile(file);
  previewImg.src = compressedPhotoDataUrl;
  uploadPlaceholder.style.display = 'none';
  scanPreview.classList.add('active');
  scanBadge.textContent = 'AI Compressing & Scanning...';
  setTimeout(() => { scanBadge.textContent = '✓ Photo Optimized for AI Analysis'; }, 1200);
});

issueForm.addEventListener('submit', async function (e) {
  e.preventDefault();

  const title = document.getElementById('title').value.trim();
  const district = districtSelect.value;
  const tehsil = document.getElementById('tehsil').value.trim();
  const area = document.getElementById('location').value.trim();
  const fullLocation = [area, tehsil, district, 'MP'].filter(Boolean).join(', ');
  const description = document.getElementById('description').value.trim();

  const submitPayload = async (forceDuplicate = false) => {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        district,
        tehsil,
        location: fullLocation,
        description,
        citizenPhone: citizenSession ? citizenSession.phone : '',
        photo: compressedPhotoDataUrl,
        lat: detectedCoords ? detectedCoords.lat : null,
        lng: detectedCoords ? detectedCoords.lng : null,
        forceDuplicate
      })
    });

    if (res.status === 409) {
      const dupData = await res.json();
      const proceed = confirm(
        `${dupData.message}\n\n"OK" dabayein nayi duplicate complaint phir bhi darj karne ke liye, ya "Cancel" dabakar existing complaint CP-MP-${dupData.existingIssue.id} ko Upvote karein.`
      );
      if (proceed) {
        return submitPayload(true);
      } else {
        await upvoteIssue(dupData.existingIssue.id);
        return;
      }
    }

    const data = await res.json();
    if (!res.ok) {
      return alert(data.error || 'Complaint submit nahi hui.');
    }

    issueForm.reset();
    compressedPhotoDataUrl = null;
    detectedCoords = null;
    scanPreview.classList.remove('active');
    uploadPlaceholder.style.display = 'flex';
    await fetchIssues();

    if (confirm(`Complaint Successfully Submitted!\nAapki Tracking ID: CP-MP-${data.id}\n\nKya aap abhi apni Official Receipt PDF download karna chahte hain?`)) {
      downloadCitizenReceipt(data.id);
    }
  };

  try {
    await submitPayload(false);
  } catch {
    alert('Complaint submit nahi hui. Thodi der baad dobara try karein.');
  }
});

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
    <div style="margin-top:12px;">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
        <strong>CP-MP-${found.id} — ${found.title} (${found.location})</strong>
        <button type="button" class="nav-action-btn" onclick="downloadCitizenReceipt(${found.id})">📄 Download Official Receipt PDF</button>
      </div>
      ${found.status === 'Rejected (Fake)' ? `
        <p style="color:#fda4af; margin-top:10px;">🚫 <strong>Rejected by Officer:</strong> ${found.resolutionNote || 'Marked as fake/spam report.'}</p>
      ` : `
        <div class="timeline">
          <div class="timeline-step done">1. Reported ✓</div>
          <div class="timeline-step ${step2 ? 'done' : ''}">2. AI Verified (${found.priority}) ✓</div>
          <div class="timeline-step ${step3 ? 'done' : ''}">3. Dept Assigned (${found.department}) ${step3 ? '✓' : ''}</div>
          <div class="timeline-step ${step4 ? 'done' : ''}">4. Resolved ${step4 ? '✓' : ''}</div>
        </div>
      `}
      ${found.status === 'Resolved' && found.afterPhoto ? `
        <div style="margin-top:12px;">
          <small style="color:#34d399; font-weight:700;">✓ Officer Resolution Proof Photo:</small><br>
          <img src="${found.afterPhoto}" style="max-width:320px; border-radius:8px; margin-top:6px;">
        </div>
      ` : ''}
    </div>
  `;
});

const translations = {
  en: {
    p1Title: 'CivicPulse AI — Madhya Pradesh',
    p1Sub: 'Select your portal to continue',
    p1CitizenHead: 'Citizen Portal',
    p1CitizenSub: 'Report civic issues, track status & download official receipts',
    p1CitizenBtn: 'Citizen Login →',
    p1AdminHead: 'Officer / Admin Portal',
    p1AdminSub: 'Department command center, SLA monitoring & route dispatch',
    p1AdminBtn: 'Admin / Officer Login →',
    btnBack: '← Back',
    p2GuideTitle: 'How CivicPulse AI Works for Citizens',
    p2Intro: 'Report road potholes, garbage overflow, water supply disruption, or broken streetlights across all 55 districts of Madhya Pradesh, download official receipts, and track real-time resolution.',
    gStep1Title: 'Quick Mobile + OTP Login',
    gStep1Desc: 'Enter your 10-digit mobile number below and verify with a 6-digit OTP for instant, secure access.',
    gStep2Title: 'Snap, Pin & Describe',
    gStep2Desc: 'Select your MP district & tehsil, pin your exact GPS location, upload a photo, and describe the issue in Hindi or English.',
    gStep3Title: 'Instant AI Severity & Routing',
    gStep3Desc: 'Our AI engine scores urgency and routes your complaint straight to Municipal, PWD, PHE, or Electricity.',
    gStep4Title: 'Live MP Map Tracking & Proof',
    gStep4Desc: 'Download your official PDF Receipt (CP-MP-XXX), track real-time status on the MP map, and verify completion photo proof.',
    otpBoxTitle: 'Citizen Mobile Verification',
    otpBoxSub: 'Verify your mobile number to enter the Citizen Portal',
    lblMobile: 'Mobile Number (+91)',
    btnSendOtp: 'Send OTP →',
    lblEnterOtp: 'Enter 6-Digit OTP',
    btnVerifyOtp: '✓ Verify & Open Citizen Site',
    btnLogout: '🚪 Logout',
    chkMyComplaints: 'My Complaints Only',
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
    step1Desc: 'Photo upload karein aur All-MP district & tehsil select karein ya GPS auto-detect use karein.',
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
    lblTehsil: 'Tehsil / Block',
    lblLocation: 'Area / Village / Ward / Landmark',
    lblDesc: 'Description',
    lblPhoto: 'Upload Photo (Optional)',
    submitBtn: 'Submit Issue to Command Center',
    queueHeading: 'Live Issue Priority Queue',
    mapHeading: 'Madhya Pradesh Live Issue Map',
    mapSub: 'Har reported issue apne MP district par color-coded pin ke saath live dikhta hai (Red = High, Amber = Medium, Green = Resolved).',
    chartCatHeading: 'Issues by Category',
    chartDistHeading: 'Top Active MP Districts',
    trackHeading: 'Track Your Complaint Status',
    trackSub: 'Apna Issue ID (jaise 101 ya CP-MP-101) ya Title enter karein live resolution timeline aur PDF receipt dekhne ke liye.',
    trackBtn: 'Track Status',
    footerTag: 'Smart Civic Issue Detection & Resolution Platform — Madhya Pradesh',
    gpsBtn: '📍 Use My Current GPS Location'
  },
  hi: {
    p1Title: 'CivicPulse AI — मध्य प्रदेश',
    p1Sub: 'आगे बढ़ने के लिए अपना पोर्टल चुनें',
    p1CitizenHead: 'नागरिक पोर्टल (Citizen)',
    p1CitizenSub: 'शिकायत दर्ज करें, लाइव स्थिति ट्रैक करें और आधिकारिक रसीद पाएं',
    p1CitizenBtn: 'नागरिक लॉगिन →',
    p1AdminHead: 'अधिकारी / एडमिन पोर्टल',
    p1AdminSub: 'विभागीय कमांड सेंटर, SLA निगरानी और ब्लू रूट डिस्पैच',
    p1AdminBtn: 'एडमिन / अधिकारी लॉगिन →',
    btnBack: '← वापस',
    p2GuideTitle: 'नागरिकों के लिए CivicPulse AI कैसे काम करता है',
    p2Intro: 'मध्य प्रदेश के सभी 55 जिलों में सड़क के गड्ढे, कचरा, पानी की समस्या या खराब स्ट्रीटलाइट की शिकायत दर्ज करें, आधिकारिक रसीद डाउनलोड करें और समाधान लाइव ट्रैक करें।',
    gStep1Title: 'मोबाइल + OTP से तुरंत लॉगिन',
    gStep1Desc: 'नीचे अपना 10-अंकों का मोबाइल नंबर डालें और 6-अंकों के OTP से सुरक्षित प्रवेश करें।',
    gStep2Title: 'फोटो, GPS लोकेशन और विवरण दें',
    gStep2Desc: 'अपना म.प्र. जिला व तहसील चुनें, GPS लोकेशन पिन करें, फोटो अपलोड करें और शिकायत लिखें।',
    gStep3Title: 'AI द्वारा तुरंत विभाग आवंटन',
    gStep3Desc: 'हमारा AI तुरंत गंभीरता जांचता है और शिकायत सीधे नगर निगम, PWD, PHE या विद्युत विभाग को भेजता है।',
    gStep4Title: 'लाइव ट्रैकिंग, रसीद और समाधान प्रमाण',
    gStep4Desc: 'अपनी आधिकारिक PDF रसीद (CP-MP-XXX) डाउनलोड करें, म.प्र. मैप पर स्थिति देखें और फोटो प्रमाण जांचें।',
    otpBoxTitle: 'नागरिक मोबाइल सत्यापन',
    otpBoxSub: 'नागरिक पोर्टल खोलने के लिए अपना मोबाइल नंबर सत्यापित करें',
    lblMobile: 'मोबाइल नंबर (+91)',
    btnSendOtp: 'OTP भेजें →',
    lblEnterOtp: '6-अंकों का OTP दर्ज करें',
    btnVerifyOtp: '✓ सत्यापित करें और साइट खोलें',
    btnLogout: '🚪 लॉगआउट',
    chkMyComplaints: 'केवल मेरी शिकायतें',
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
    step1Desc: 'फोटो अपलोड करें और अपना जिला व तहसील चुनें या GPS लोकेशन का उपयोग करें।',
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
    lblTehsil: 'तहसील / ब्लॉक',
    lblLocation: 'क्षेत्र / ग्राम / वार्ड / लैंडमार्क',
    lblDesc: 'विवरण',
    lblPhoto: 'फोटो अपलोड करें (वैकल्पिक)',
    submitBtn: 'कमांड सेंटर को शिकायत भेजें',
    queueHeading: 'लाइव शिकायत प्राथमिकता सूची',
    mapHeading: 'मध्य प्रदेश लाइव समस्या मैप',
    mapSub: 'हर दर्ज शिकायत अपने जिले पर रंगीन पिन के साथ दिखती है (लाल = उच्च, पीला = मध्यम, हरा = समाधान)।',
    chartCatHeading: 'श्रेणी के अनुसार शिकायतें',
    chartDistHeading: 'शीर्ष सक्रिय एमपी जिले',
    trackHeading: 'अपनी शिकायत की स्थिति जांचें',
    trackSub: 'लाइव टाइमलाइन और रसीद PDF देखने के लिए अपनी शिकायत ID (जैसे CP-MP-101) दर्ज करें।',
    trackBtn: 'स्थिति देखें',
    footerTag: 'स्मार्ट नागरिक समस्या पहचान एवं समाधान प्लेटफॉर्म — मध्य प्रदेश',
    gpsBtn: '📍 मेरी वर्तमान GPS लोकेशन लें'
  }
};

function applyLanguage(lang) {
  const t = translations[lang];
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (t[key]) {
      if (key === 'heroTitle') el.innerHTML = t[key];
      else el.textContent = t[key];
    }
  });
  const gpsBtn = document.getElementById('gpsBtn');
  if (gpsBtn) gpsBtn.textContent = t.gpsBtn;
  document.querySelectorAll('.lang-switch-btn').forEach(btn => {
    btn.textContent = lang === 'en' ? 'अ / A' : 'A / अ';
  });
}

document.querySelectorAll('.lang-switch-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentLang = currentLang === 'en' ? 'hi' : 'en';
    applyLanguage(currentLang);
  });
});

document.addEventListener('DOMContentLoaded', () => {
  if (citizenSession && citizenSession.token) {
    showCitizenStage(3);
  } else {
    showCitizenStage(1);
  }

  const goP2Btn = document.getElementById('goToCitizenPage2Btn');
  const backP1Btn = document.getElementById('backToPage1Btn');
  const sendOtpForm = document.getElementById('sendOtpForm');
  const verifyOtpForm = document.getElementById('verifyOtpForm');
  const demoBanner = document.getElementById('demoOtpBanner');

  if (goP2Btn) goP2Btn.addEventListener('click', () => showCitizenStage(2));
  if (backP1Btn) backP1Btn.addEventListener('click', () => showCitizenStage(1));

  if (sendOtpForm) {
    sendOtpForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const phone = document.getElementById('citizenPhoneInput').value.trim();
      const res = await fetch('/api/citizen/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error);

      pendingOtpPhone = phone;
      sendOtpForm.style.display = 'none';
      verifyOtpForm.style.display = 'block';
      demoBanner.style.display = 'block';
      demoBanner.innerHTML = `📲 <strong>OTP Sent to +91 ${phone}:</strong> Verification Code is <strong>${data.demoOtp}</strong>`;
    });
  }

  if (verifyOtpForm) {
    verifyOtpForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const otp = document.getElementById('citizenOtpInput').value.trim();
      const res = await fetch('/api/citizen/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: pendingOtpPhone, otp })
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error);

      citizenSession = { token: data.token, phone: data.phone };
      localStorage.setItem('cp_citizen_session', JSON.stringify(citizenSession));
      showCitizenStage(3);
    });
  }

  const changePhoneBtn = document.getElementById('changePhoneBtn');
  if (changePhoneBtn) {
    changePhoneBtn.addEventListener('click', () => {
      verifyOtpForm.style.display = 'none';
      demoBanner.style.display = 'none';
      sendOtpForm.style.display = 'block';
    });
  }

  const logoutBtn = document.getElementById('citizenLogoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      localStorage.removeItem('cp_citizen_session');
      citizenSession = null;
      showCitizenStage(1);
    });
  }
});

statusFilter.addEventListener('change', () => { visibleLimit = 15; renderIssues(); });
districtFilter.addEventListener('change', () => { visibleLimit = 15; renderIssues(); });
searchInput.addEventListener('input', () => { visibleLimit = 15; renderIssues(); });
if (myComplaintsOnly) myComplaintsOnly.addEventListener('change', () => { visibleLimit = 15; renderIssues(); });

populateDistricts();
initMap();
fetchIssues();
setInterval(() => {
  if (!document.hidden) fetchIssues();
}, 60000);