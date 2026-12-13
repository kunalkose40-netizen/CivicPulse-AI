 const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 5000;
const AI_ENGINE_URL = process.env.AI_ENGINE_URL || 'http://127.0.0.1:8000/analyze';
const DATA_FILE = path.join(__dirname, 'issues.json');
const ADMINS_FILE = path.join(__dirname, 'admins.json');
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

// Auto-Purge Grace Period after Resolution (Default: 24 hours; set AUTO_PURGE_MINUTES in Render for quick demo)
const AUTO_PURGE_MS = (Number(process.env.AUTO_PURGE_MINUTES) || 1440) * 60 * 1000;

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use(express.static(FRONTEND_DIR));

// Active Session Tokens (in-memory)
const activeSessions = new Map();
const citizenSessions = new Map();
const otpStore = new Map();

function hashSecret(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

function loadJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

let issues = loadJson(DATA_FILE, []);
let adminStore = loadJson(ADMINS_FILE, {
  superAdmin: null, // Created on first visit to /admin
  officers: []      // Created dynamically by Super Admin
});

// SLA Duration by Priority (High: 24h, Medium: 72h, Low: 7d)
function getSlaDurationMs(priority) {
  if (priority === 'High') return 24 * 60 * 60 * 1000;
  if (priority === 'Medium') return 72 * 60 * 60 * 1000;
  return 7 * 24 * 60 * 60 * 1000;
}

// AI Auto-Purge Background Worker (Deletes resolved issues after grace period)
function runAutoPurge() {
  const now = Date.now();
  const beforeCount = issues.length;
  issues = issues.filter(issue => {
    if (issue.status === 'Resolved' && issue.resolvedAtMs) {
      return (now - issue.resolvedAtMs) < AUTO_PURGE_MS;
    }
    return true;
  });
  if (issues.length !== beforeCount) {
    saveJson(DATA_FILE, issues);
    console.log(`[AI Auto-Purge] Cleaned ${beforeCount - issues.length} expired resolved issue(s).`);
  }
}
setInterval(runAutoPurge, 30 * 1000);

function getNextId() {
  if (issues.length === 0) return 101;
  const maxId = Math.max(...issues.map(i => (i.id < 100000 ? i.id : 100)));
  return maxId + 1;
}

// Fallback Local AI Triage if external AI Engine is unreachable
function localAiFallback(title, description) {
  const text = `${title} ${description}`.toLowerCase();
  if (/fire|electric|wire|shock|accident|collapse|flood|open manhole|bridge|hospital|gas leak|spark/.test(text)) {
    return { category: 'Emergency & Safety', department: 'Disaster & Public Safety Dept', priority: 'High', priorityScore: 88 };
  }
  if (/pothole|road|highway|traffic|water|pipe|sewage|drain|garbage|waste|streetlight|light/.test(text)) {
    const isRoad = /pothole|road|highway/.test(text);
    const isWater = /water|pipe|sewage|drain/.test(text);
    return {
      category: isRoad ? 'Roads & Infrastructure' : isWater ? 'Water & Drainage' : 'Sanitation & Civic Utilities',
      department: isRoad ? 'PWD Madhya Pradesh' : isWater ? 'PHE / Jal Nigam MP' : 'Nagar Nigam / Municipal Corp',
      priority: 'Medium',
      priorityScore: 62
    };
  }
  return { category: 'General Civic Issue', department: 'Municipal Corporation', priority: 'Low', priorityScore: 38 };
}

async function analyzeWithAI(title, description) {
  try {
    const response = await fetch(AI_ENGINE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description })
    });
    if (!response.ok) throw new Error('AI Engine non-OK');
    return await response.json();
  } catch {
    return localAiFallback(title, description);
  }
}

// Auth Middleware for Protected Admin Endpoints
function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '').trim();
  const session = activeSessions.get(token);
  if (!session) {
    return res.status(401).json({ error: 'Unauthorized: Valid Admin Login required.' });
  }
  req.adminUser = session;
  next();
}

// ==========================================
// CITIZEN PHONE + OTP AUTHENTICATION
// ==========================================

app.post('/api/citizen/send-otp', (req, res) => {
  const cleanPhone = normalizePhone(req.body.phone);
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    return res.status(400).json({ error: 'Kripya sahi 10-digit Indian mobile number enter karein.' });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(cleanPhone, { otp, expiresAt: Date.now() + 5 * 60 * 1000 });
  console.log(`[CivicPulse Citizen OTP] Phone: ${cleanPhone} | OTP: ${otp}`);

  res.json({
    message: 'OTP bhej diya gaya hai (5 minute ke liye valid).',
    demoOtp: otp
  });
});

app.post('/api/citizen/verify-otp', (req, res) => {
  const cleanPhone = normalizePhone(req.body.phone);
  const enteredOtp = String(req.body.otp || '').trim();
  const record = otpStore.get(cleanPhone);

  if (!record || Date.now() > record.expiresAt) {
    return res.status(400).json({ error: 'OTP expire ho gaya hai ya generate nahi hua. Dubara Send OTP karein.' });
  }
  if (record.otp !== enteredOtp) {
    return res.status(400).json({ error: 'Galat OTP! Kripya sahi 6-digit OTP enter karein.' });
  }

  otpStore.delete(cleanPhone);
  const token = crypto.randomBytes(24).toString('hex');
  citizenSessions.set(token, { phone: cleanPhone, role: 'citizen', loginAt: Date.now() });

  res.json({ token, phone: cleanPhone });
});

app.get('/api/citizen/session', (req, res) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '').trim();
  const session = citizenSessions.get(token);
  if (!session) return res.status(401).json({ valid: false });
  res.json({ valid: true, phone: session.phone });
});

// ==========================================
// ADMIN AUTH & HIERARCHY ENDPOINTS
// ==========================================

// Check if Super Admin is already initialized
app.get('/api/admin/status', (req, res) => {
  res.json({
    initialized: Boolean(adminStore.superAdmin),
    autoPurgeMinutes: Math.round(AUTO_PURGE_MS / 60000)
  });
});

// First-Time Super Admin Setup (Zero Hardcoded Credentials)
app.post('/api/admin/setup', (req, res) => {
  if (adminStore.superAdmin) {
    return res.status(403).json({ error: 'Super Admin pehle se setup ho chuka hai.' });
  }
  const { userId, password, recoveryPin } = req.body;
  if (!userId || !password || !recoveryPin || String(recoveryPin).length < 4) {
    return res.status(400).json({ error: 'User ID, Password aur kam se kam 4-digit Recovery PIN zaroori hai.' });
  }

  adminStore.superAdmin = {
    userId: userId.trim(),
    passwordHash: hashSecret(password),
    recoveryPinHash: hashSecret(String(recoveryPin).trim()),
    role: 'superadmin',
    district: 'All MP',
    createdAt: new Date().toISOString()
  };
  saveJson(ADMINS_FILE, adminStore);
  res.status(201).json({ message: 'State Super Admin account created successfully!' });
});

// Admin Login (Super Admin + District Officers)
app.post('/api/admin/login', (req, res) => {
  const { userId, password } = req.body;
  if (!userId || !password) {
    return res.status(400).json({ error: 'User ID aur Password enter karein.' });
  }

  const cleanId = userId.trim();
  const envOverridePass = process.env.SUPERADMIN_PASSWORD;
  let matchedUser = null;

  // Check Super Admin
  if (adminStore.superAdmin && adminStore.superAdmin.userId === cleanId) {
    const validPass =
      adminStore.superAdmin.passwordHash === hashSecret(password) ||
      (envOverridePass && password === envOverridePass);
    if (validPass) {
      matchedUser = {
        userId: adminStore.superAdmin.userId,
        role: 'superadmin',
        district: 'All MP',
        name: 'State Super Admin'
      };
    }
  }

  // Check District Officer
  if (!matchedUser) {
    const officer = adminStore.officers.find(o => o.userId === cleanId && o.active !== false);
    if (officer && officer.passwordHash === hashSecret(password)) {
      matchedUser = {
        userId: officer.userId,
        role: 'officer',
        district: officer.district,
        name: officer.name || `${officer.district} Officer`
      };
    }
  }

  if (!matchedUser) {
    return res.status(401).json({ error: 'Invalid User ID ya Password!' });
  }

  const token = crypto.randomBytes(24).toString('hex');
  activeSessions.set(token, matchedUser);
  res.json({ token, user: matchedUser });
});

// Forgot Password Recovery (Super Admin via Master Recovery PIN)
app.post('/api/admin/recover-superadmin', (req, res) => {
  const { userId, recoveryPin, newPassword } = req.body;
  if (!adminStore.superAdmin) {
    return res.status(400).json({ error: 'Super Admin abhi setup nahi hua hai.' });
  }
  if (
    adminStore.superAdmin.userId !== (userId || '').trim() ||
    adminStore.superAdmin.recoveryPinHash !== hashSecret(String(recoveryPin || '').trim())
  ) {
    return res.status(401).json({ error: 'Galat Super Admin User ID ya Master Recovery PIN!' });
  }
  if (!newPassword || newPassword.length < 4) {
    return res.status(400).json({ error: 'Naya password kam se kam 4 characters ka rakhein.' });
  }

  adminStore.superAdmin.passwordHash = hashSecret(newPassword);
  saveJson(ADMINS_FILE, adminStore);
  res.json({ message: 'Super Admin password reset ho gaya! Ab naye password se login karein.' });
});

// Super Admin: List District Officers
app.get('/api/admin/officers', requireAdminAuth, (req, res) => {
  if (req.adminUser.role !== 'superadmin') {
    return res.status(403).json({ error: 'Sirf State Super Admin officers manage kar sakta hai.' });
  }
  const safeList = adminStore.officers.map(({ userId, name, district, active, createdAt }) => ({
    userId, name, district, active: active !== false, createdAt
  }));
  res.json(safeList);
});

// Super Admin: Create or Reset District Officer
app.post('/api/admin/officers', requireAdminAuth, (req, res) => {
  if (req.adminUser.role !== 'superadmin') {
    return res.status(403).json({ error: 'Sirf State Super Admin officers bana sakta hai.' });
  }
  const { userId, name, district, password } = req.body;
  if (!userId || !district || !password) {
    return res.status(400).json({ error: 'User ID, District aur Password zaroori hai.' });
  }

  const cleanId = userId.trim();
  if (adminStore.superAdmin && adminStore.superAdmin.userId === cleanId) {
    return res.status(400).json({ error: 'Ye User ID Super Admin ke liye reserved hai.' });
  }

  const existingIdx = adminStore.officers.findIndex(o => o.userId === cleanId);
  const officerRecord = {
    userId: cleanId,
    name: (name || `${district} Officer`).trim(),
    district: district.trim(),
    passwordHash: hashSecret(password),
    active: true,
    createdAt: new Date().toLocaleDateString('en-IN')
  };

  if (existingIdx >= 0) {
    adminStore.officers[existingIdx] = officerRecord;
  } else {
    adminStore.officers.push(officerRecord);
  }
  saveJson(ADMINS_FILE, adminStore);
  res.status(201).json({ message: `Officer (${cleanId} - ${district}) saved successfully!` });
});

// Super Admin: Toggle Officer Active/Disabled
app.patch('/api/admin/officers/:userId/toggle', requireAdminAuth, (req, res) => {
  if (req.adminUser.role !== 'superadmin') {
    return res.status(403).json({ error: 'Access denied.' });
  }
  const officer = adminStore.officers.find(o => o.userId === req.params.userId);
  if (!officer) return res.status(404).json({ error: 'Officer nahi mila.' });
  officer.active = officer.active === false ? true : false;
  saveJson(ADMINS_FILE, adminStore);
  res.json({ message: 'Officer status updated.', active: officer.active });
});

// ==========================================
// CIVIC ISSUES ENDPOINTS
// ==========================================

// 1. Fetch all active issues
app.get('/api/issues', (req, res) => {
  runAutoPurge();
  res.json(issues);
});

// 2. Submit new issue (with Exact GPS, SLA Deadline & AI Duplicate Detection)
app.post('/api/issues', async (req, res) => {
  const { title, location, district, description, photo, lat, lng, forceDuplicate, citizenPhone } = req.body;

  if (!title || !location || !description) {
    return res.status(400).json({ error: 'Title, location aur description zaroori hai.' });
  }

  const aiResult = await analyzeWithAI(title, description);

  // AI Duplicate Guardrail (Same district + category within active issues)
  if (!forceDuplicate) {
    const duplicate = issues.find(existing =>
      existing.status !== 'Resolved' &&
      existing.category === aiResult.category &&
      existing.location.toLowerCase().includes((district || location).toLowerCase())
    );
    if (duplicate) {
      return res.status(409).json({
        duplicate: true,
        existingIssue: {
          id: duplicate.id,
          title: duplicate.title,
          location: duplicate.location,
          upvotes: duplicate.upvotes || 0
        },
        message: `Ye samasya pehle se CP-MP-${duplicate.id} ke roop mein darj hai! Nayi complaint ki jagah ise Upvote karein.`
      });
    }
  }

  const nowMs = Date.now();
  const slaDeadlineMs = nowMs + getSlaDurationMs(aiResult.priority);

  const newIssue = {
    id: getNextId(),
    title,
    district: district || 'Bhopal',
    location,
    lat: typeof lat === 'number' ? lat : null,
    lng: typeof lng === 'number' ? lng : null,
    description,
    citizenPhone: normalizePhone(citizenPhone),
    photo: photo || null,
    afterPhoto: null,
    resolutionNote: '',
    category: aiResult.category,
    department: aiResult.department,
    priority: aiResult.priority,
    priorityScore: aiResult.priorityScore,
    upvotes: 0,
    status: 'Pending',
    createdAtMs: nowMs,
    slaDeadlineMs,
    resolvedAtMs: null,
    resolvedAt: null,
    createdAt: new Date(nowMs).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  };

  issues.push(newIssue);
  saveJson(DATA_FILE, issues);
  res.status(201).json(newIssue);
});

// 3. Protected Admin Status Update (Requires After-Resolution Photo for 'Resolved')
app.patch('/api/issues/:id/status', requireAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const { status, afterPhoto, resolutionNote } = req.body;

  const issue = issues.find(item => item.id === id);
  if (!issue) return res.status(404).json({ error: 'Issue nahi mila.' });

  // District Isolation Check
  if (
    req.adminUser.role === 'officer' &&
    !issue.location.toLowerCase().includes(req.adminUser.district.toLowerCase()) &&
    (issue.district || '').toLowerCase() !== req.adminUser.district.toLowerCase()
  ) {
    return res.status(403).json({ error: `Aap sirf ${req.adminUser.district} district ki complaints update kar sakte hain.` });
  }

  if (status === 'Resolved') {
    if (!afterPhoto && !issue.afterPhoto) {
      return res.status(400).json({ error: 'Resolved mark karne ke liye kaam poora hone ki After-Resolution Photo upload karna zaroori hai.' });
    }
    issue.afterPhoto = afterPhoto || issue.afterPhoto;
    issue.resolutionNote = resolutionNote || 'Verified & resolved by field team.';
    issue.resolvedAtMs = Date.now();
    issue.resolvedAt = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  } else {
    issue.resolvedAtMs = null;
    issue.resolvedAt = null;
  }

  issue.status = status;
  saveJson(DATA_FILE, issues);
  res.json(issue);
});

// 4. Citizen Upvote + Auto Priority Boost
app.patch('/api/issues/:id/upvote', (req, res) => {
  const id = Number(req.params.id);
  const issue = issues.find(item => item.id === id);
  if (!issue) return res.status(404).json({ error: 'Issue nahi mila.' });

  issue.upvotes = (issue.upvotes || 0) + 1;
  issue.priorityScore = Math.min(100, (issue.priorityScore || 35) + 2);

  if (issue.priorityScore >= 75 && issue.priority !== 'High') {
    issue.priority = 'High';
    issue.slaDeadlineMs = (issue.createdAtMs || Date.now()) + getSlaDurationMs('High');
  } else if (issue.priorityScore >= 50 && issue.priority === 'Low') {
    issue.priority = 'Medium';
    issue.slaDeadlineMs = (issue.createdAtMs || Date.now()) + getSlaDurationMs('Medium');
  }

  saveJson(DATA_FILE, issues);
  res.json(issue);
});

// NOTE: Manual DELETE endpoint intentionally removed for zero-tampering accountability.
// Resolved issues are automatically purged by AI Auto-Purge worker after grace period.

// Dedicated Admin Portal Route
app.get('/admin', (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'admin.html'));
});

// Public Citizen Portal Fallback
app.use((req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`CivicPulse AI Server running at http://localhost:${PORT}`);
});