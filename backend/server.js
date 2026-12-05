 const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;
const AI_ENGINE_URL = process.env.AI_ENGINE_URL || 'http://127.0.0.1:8000/analyze';
const DATA_FILE = path.join(__dirname, 'issues.json');

app.use(cors());
app.use(express.json({ limit: '10mb' }));

function loadIssues() {
  if (!fs.existsSync(DATA_FILE)) return [];
  const data = fs.readFileSync(DATA_FILE, 'utf-8');
  return data ? JSON.parse(data) : [];
}

function saveIssues(issues) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(issues, null, 2));
}

let issues = loadIssues();

// Short clean ID generator (101, 102, 103...)
function getNextId() {
  if (issues.length === 0) return 101;
  const maxId = Math.max(...issues.map(i => (i.id < 100000 ? i.id : 100)));
  return maxId + 1;
}

async function analyzeWithPythonAI(title, description) {
  try {
    const response = await fetch(AI_ENGINE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, description })
    });

    if (!response.ok) throw new Error('AI Engine se sahi response nahi aaya');
    return await response.json();
  } catch (error) {
    console.error('AI Engine connect nahi hua, default values use ho rahi hain:', error.message);
    return {
      category: 'General Civic Issue',
      department: 'Municipal Corporation',
      priority: 'Low',
      priorityScore: 35
    };
  }
}

// 1. Saari complaints fetch karein
app.get('/api/issues', (req, res) => {
  res.json(issues);
});

// 2. Nayi complaint submit karein (Python AI ke saath)
app.post('/api/issues', async (req, res) => {
  const { title, location, description, photo } = req.body;

  if (!title || !location || !description) {
    return res.status(400).json({ error: 'Title, location aur description zaroori hai.' });
  }

  const aiResult = await analyzeWithPythonAI(title, description);

  const newIssue = {
    id: getNextId(),
    title,
    location,
    description,
    photo: photo || null,
    category: aiResult.category,
    department: aiResult.department,
    priority: aiResult.priority,
    priorityScore: aiResult.priorityScore,
    upvotes: 0,
    status: 'Pending',
    createdAt: new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    })
  };

  issues.push(newIssue);
  saveIssues(issues);
  res.status(201).json(newIssue);
});

// 3. Status update karein
app.patch('/api/issues/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body;

  const issue = issues.find(item => item.id === id);
  if (!issue) return res.status(404).json({ error: 'Issue nahi mila.' });

  issue.status = status;
  saveIssues(issues);
  res.json(issue);
});

// 4. Citizen Upvote + Auto Priority Boost
app.patch('/api/issues/:id/upvote', (req, res) => {
  const id = Number(req.params.id);
  const issue = issues.find(item => item.id === id);
  if (!issue) return res.status(404).json({ error: 'Issue nahi mila.' });

  issue.upvotes = (issue.upvotes || 0) + 1;
  issue.priorityScore = Math.min(100, (issue.priorityScore || 35) + 2);

  if (issue.priorityScore >= 75) issue.priority = 'High';
  else if (issue.priorityScore >= 50) issue.priority = 'Medium';

  saveIssues(issues);
  res.json(issue);
});

// 5. Complaint delete karein
app.delete('/api/issues/:id', (req, res) => {
  const id = Number(req.params.id);
  issues = issues.filter(item => item.id !== id);
  saveIssues(issues);
  res.json({ message: 'Issue deleted successfully' });
});

app.listen(PORT, () => {
  console.log(`CivicPulse AI Backend running at http://localhost:${PORT}`);
});