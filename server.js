const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const port = process.env.PORT || 3000;
const dbPath = path.join(__dirname, 'data', 'anganwadi.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new Database(dbPath);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'anganwadi-demo-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax' }
  })
);

function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'field_worker',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS districts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      state TEXT NOT NULL DEFAULT 'Gujarat'
    );

    CREATE TABLE IF NOT EXISTS anganwadis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      district_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      area TEXT NOT NULL,
      coverage TEXT NOT NULL,
      last_updated TEXT NOT NULL,
      FOREIGN KEY(district_id) REFERENCES districts(id)
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      anganwadi_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      age_years INTEGER NOT NULL,
      height_cm REAL NOT NULL,
      weight_kg REAL NOT NULL,
      blood_group TEXT NOT NULL,
      last_vaccination TEXT NOT NULL,
      teacher_name TEXT NOT NULL,
      collected_by TEXT NOT NULL,
      collected_at TEXT NOT NULL,
      FOREIGN KEY(anganwadi_id) REFERENCES anganwadis(id)
    );
  `);

  const districtCount = db.prepare('SELECT COUNT(*) AS count FROM districts').get().count;
  if (districtCount === 0) {
    const insertDistrict = db.prepare('INSERT INTO districts (name, state) VALUES (?, ?)');
    const insertCenter = db.prepare('INSERT INTO anganwadis (district_id, name, area, coverage, last_updated) VALUES (?, ?, ?, ?, ?)');
    const insertStudent = db.prepare('INSERT INTO students (anganwadi_id, name, age_years, height_cm, weight_kg, blood_group, last_vaccination, teacher_name, collected_by, collected_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');

    const districts = [
      { name: 'Ahmedabad', centers: [
        { name: 'Shivam Anganwadi', area: 'Bapunagar', coverage: '98%', lastUpdated: '2026-07-21', students: [
          ['Aarav Patel', 4, 102, 16.2, 'A+', 'Pentavalent + OPV', 'Smt. Meera Shah', 'Anita Bhatt', '2026-07-21'],
          ['Diya Joshi', 5, 108, 18.8, 'B+', 'MMR Booster', 'Smt. Meera Shah', 'Riya Desai', '2026-07-20'],
          ['Krish Mehta', 3, 96, 14.1, 'O+', 'DPT Booster', 'Smt. Meera Shah', 'Anita Bhatt', '2026-07-19']
        ] },
        { name: 'Saraswati Anganwadi', area: 'Navrangpura', coverage: '95%', lastUpdated: '2026-07-19', students: [
          ['Naina Rao', 4, 104, 17.4, 'AB+', 'Pentavalent', 'Smt. Kavita Sharma', 'Sapna Verma', '2026-07-19'],
          ['Rohan Vyas', 5, 110, 19.6, 'A-', 'MMR', 'Smt. Kavita Sharma', 'Sapna Verma', '2026-07-18']
        ] }
      ] },
      { name: 'Vadodara', centers: [
        { name: 'Nandini Anganwadi', area: 'Alkapuri', coverage: '97%', lastUpdated: '2026-07-18', students: [
          ['Pari Shah', 4, 103, 16.6, 'O+', 'OPV Booster', 'Smt. Pooja Trivedi', 'Nimisha Solanki', '2026-07-18'],
          ['Tushar Desai', 3, 98, 14.9, 'B-', 'Pentavalent', 'Smt. Pooja Trivedi', 'Nimisha Solanki', '2026-07-17']
        ] },
        { name: 'Maa Durga Anganwadi', area: 'Gorwa', coverage: '96%', lastUpdated: '2026-07-20', students: [
          ['Ira Gupta', 5, 109, 20.1, 'A+', 'MMR Booster', 'Smt. Minakshi Patel', 'Kavya Shah', '2026-07-20'],
          ['Yash Thakkar', 4, 101, 15.4, 'B+', 'OPV', 'Smt. Minakshi Patel', 'Kavya Shah', '2026-07-19']
        ] }
      ] },
      { name: 'Rajkot', centers: [
        { name: 'Bal Gopal Anganwadi', area: 'Ambedkar Nagar', coverage: '94%', lastUpdated: '2026-07-17', students: [
          ['Hina Bhatt', 4, 105, 17.3, 'O+', 'Pentavalent', 'Smt. Hansa Dave', 'Minal Raval', '2026-07-17'],
          ['Jay Rawal', 3, 97, 13.8, 'AB+', 'DPT', 'Smt. Hansa Dave', 'Minal Raval', '2026-07-16']
        ] },
        { name: 'Shanti Anganwadi', area: 'Kalavad Road', coverage: '97%', lastUpdated: '2026-07-21', students: [
          ['Moksha Joshi', 5, 111, 20.8, 'A+', 'MMR Booster', 'Smt. Gauri Kothari', 'Bhavika Solanki', '2026-07-21'],
          ['Siddh Bhandari', 4, 103, 16.1, 'B+', 'OPV Booster', 'Smt. Gauri Kothari', 'Bhavika Solanki', '2026-07-20']
        ] }
      ] }
    ];

    const districtIds = new Map();
    for (const district of districts) {
      const districtRow = insertDistrict.run(district.name, 'Gujarat');
      districtIds.set(district.name, districtRow.lastInsertRowid);
      for (const center of district.centers) {
        const centerRow = insertCenter.run(districtIds.get(district.name), center.name, center.area, center.coverage, center.lastUpdated);
        for (const student of center.students) {
          insertStudent.run(centerRow.lastInsertRowid, student[0], student[1], student[2], student[3], student[4], student[5], student[6], student[7], student[8]);
        }
      }
    }
  }

  const defaultUser = db.prepare('SELECT id FROM users WHERE email = ?').get('admin@anganwadi.gov');
  if (!defaultUser) {
    const passwordHash = bcrypt.hashSync('Admin@123', 10);
    db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run('Admin User', 'admin@anganwadi.gov', passwordHash, 'admin');
  }
}

function ensureAuth(req, res, next) {
  if (req.session?.user) {
    return next();
  }
  res.status(401).json({ error: 'Please log in to continue' });
}

function buildCenterPayload(districtName, centerId) {
  const district = db.prepare('SELECT id, name FROM districts WHERE name = ?').get(districtName);
  if (!district) return null;

  const center = db.prepare('SELECT id, name, area, coverage, last_updated AS lastUpdated FROM anganwadis WHERE district_id = ? AND id = ?').get(district.id, centerId);
  if (!center) return null;

  const students = db.prepare('SELECT id, name, age_years AS ageInYears, height_cm AS heightCm, weight_kg AS weightKg, blood_group AS bloodGroup, last_vaccination AS lastVaccination, teacher_name AS teacherName, collected_by AS collectedBy, collected_at AS collectedAt FROM students WHERE anganwadi_id = ? ORDER BY name').all(center.id);

  const enrichedStudents = students.map((student) => ({
    ...student,
    bmi: Number((student.weightKg / ((student.heightCm / 100) ** 2)).toFixed(1))
  }));

  const averageBmi = enrichedStudents.length
    ? Number((enrichedStudents.reduce((sum, student) => sum + student.bmi, 0) / enrichedStudents.length).toFixed(1))
    : 0;
  const followUp = enrichedStudents.filter((student) => student.bmi < 18.5).length;
  const vaccinationDue = enrichedStudents.filter((student) => /booster|due/i.test(student.lastVaccination)).length;

  return {
    district: district.name,
    center: {
      ...center,
      students: enrichedStudents,
      summary: {
        totalStudents: enrichedStudents.length,
        averageBmi,
        followUp,
        vaccinationDue
      }
    }
  };
}

initDb();

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/details', (req, res) => {
  res.sendFile(path.join(__dirname, 'details.html'));
});

app.use(express.static(__dirname));

app.get('/api/auth/me', (req, res) => {
  if (!req.session?.user) {
    return res.status(401).json({ authenticated: false });
  }
  res.json({ authenticated: true, user: req.session.user });
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    return res.status(409).json({ error: 'A user with this email already exists' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name, email.toLowerCase(), passwordHash);
  req.session.user = { id: result.lastInsertRowid, name, email: email.toLowerCase(), role: 'field_worker' };
  res.json({ message: 'Account created', user: req.session.user });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.prepare('SELECT id, name, email, password_hash, role FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.json({ message: 'Logged in', user: req.session.user });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ message: 'Logged out' });
  });
});

app.get('/api/districts', ensureAuth, (req, res) => {
  const districts = db.prepare('SELECT name FROM districts ORDER BY name').all();
  res.json(districts.map((district) => district.name));
});

app.get('/api/anganwadis/:district', ensureAuth, (req, res) => {
  const district = db.prepare('SELECT id FROM districts WHERE name = ?').get(req.params.district);
  if (!district) {
    return res.status(404).json({ error: 'District not found' });
  }

  const centers = db.prepare('SELECT id, name, area, coverage, last_updated AS lastUpdated FROM anganwadis WHERE district_id = ? ORDER BY name').all(district.id);
  res.json(centers);
});

app.get('/api/center/:district/:anganwadiId', ensureAuth, (req, res) => {
  const payload = buildCenterPayload(req.params.district, Number(req.params.anganwadiId));
  if (!payload) {
    return res.status(404).json({ error: 'Center not found' });
  }
  res.json(payload);
});

function listenOnPort(portToTry) {
  const server = app.listen(portToTry, () => {
    console.log(`Dashboard available at http://localhost:${portToTry}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE' && portToTry === port) {
      console.log('Port 3000 is busy. Trying port 3001...');
      listenOnPort(3001);
    } else {
      throw error;
    }
  });
}

listenOnPort(port);
