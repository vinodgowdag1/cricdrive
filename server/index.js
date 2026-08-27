import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import crypto from 'crypto';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { loadDatabase, saveDatabase } from './db.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Root route for friendly browser display when navigating to http://localhost:5001 directly
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>CricDrive Express API Server</title>
        <style>
          body { font-family: system-ui, sans-serif; background: #051911; color: #fff; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; text-align: center; }
          .card { background: #0a261b; padding: 2.5rem; border-radius: 1.5rem; border: 1px solid #f59e0b; max-width: 480px; box-shadow: 0 20px 40px rgba(0,0,0,0.5); }
          h1 { color: #f59e0b; font-size: 1.8rem; margin-top: 0; }
          p { color: #6ee7b7; font-size: 0.95rem; line-height: 1.6; }
          a { display: inline-block; margin-top: 1.5rem; padding: 0.8rem 1.6rem; background: #f59e0b; color: #051911; text-decoration: none; font-weight: 800; border-radius: 0.8rem; }
          a:hover { background: #fbbf24; }
        </style>
      </head>
      <body>
        <div class="card">
          <h1>⚡ CricDrive Express API Server</h1>
          <p>This port (<b>5001</b>) is the backend API server used for real-time WebSockets and database persistence.</p>
          <p>To view and use the CricDrive Web Application UI, open port <b>3000</b> in your browser:</p>
          <a href="http://localhost:3000">Open CricDrive App (http://localhost:3000)</a>
        </div>
      </body>
    </html>
  `);
});

// Load persistent data from db.json
const db = loadDatabase();
let matches = db.matches || [];
let tournaments = db.tournaments || [];
let users = db.users || [];

// Safe Migration: Ensure all live matches have currentInningsIndex >= 1
matches.forEach((m) => {
  if (m && (!m.currentInningsIndex || m.currentInningsIndex < 1)) {
    m.currentInningsIndex = 1;
  }
});

// Safe Migration: Ensure all existing users have password_hash, username, and unique playerId
users.forEach((u, index) => {
  if (!u.password_hash && u.password) {
    u.password_hash = bcrypt.hashSync(u.password, 10);
    delete u.password;
  }
  if (!u.playerId) {
    const digits = Math.floor(100000 + Math.random() * 900000);
    u.playerId = `CD${digits}`;
  }
  if (!u.username) {
    let base = (u.name || 'player').toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (base.length < 3) base = `user_${base}`;
    u.username = `${base}_${index + 1}`;
  }
});

// Helper function to persist database updates atomically
const persistData = () => {
  const safeUsers = users.map((u) => {
    const copy = { ...u };
    delete copy.password;
    return copy;
  });
  saveDatabase({ users: safeUsers, matches, tournaments });
};

persistData();

// Helper: Normalize Username to alphanumeric & underscores
const normalizeUsername = (str) => {
  if (!str) return '';
  let clean = String(str).trim().toLowerCase();
  if (clean.startsWith('@')) clean = clean.slice(1);
  return clean.replace(/[^a-z0-9_]/g, '');
};

// Helper: Normalize Indian mobile number to E.164 format (+91XXXXXXXXXX)
const normalizeIndianMobile = (mobileInput) => {
  if (!mobileInput) return null;
  const digits = String(mobileInput).replace(/\D/g, '');
  if (digits.length < 10) return null;
  const last10 = digits.slice(-10);
  if (!/^[6-9]\d{9}$/.test(last10)) return null;
  return `+91${last10}`;
};

// Helper: Extract clean 10-digit Indian mobile number
const getClean10DigitMobile = (mobileInput) => {
  if (!mobileInput) return '';
  const digits = String(mobileInput).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

// Helper: Check if string is a valid email
const isEmailFormat = (str) => {
  if (!str) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(str).trim());
};

// Helper: Generate Unique Player ID (Guaranteed Unique)
const generatePlayerId = () => {
  let newId;
  do {
    const digits = Math.floor(100000 + Math.random() * 900000);
    newId = `CD${digits}`;
  } while (users.some((u) => u.playerId === newId));
  return newId;
};

// Helper: Generate Unique Username from Name
const generateUniqueUsername = (nameInput) => {
  let base = normalizeUsername(nameInput) || 'player';
  if (base.length < 3) base = `user_${base}`;
  let candidate = base;
  let counter = 1;
  while (users.some((u) => u.username && normalizeUsername(u.username) === candidate)) {
    candidate = `${base}_${counter}`;
    counter++;
  }
  return candidate;
};

// Helper: Sanitize User object for API response
const sanitizeUser = (user) => {
  if (!user) return null;
  const { password_hash, password, reset_token, reset_token_expires, ...sanitized } = user;
  return sanitized;
};

// Socket.IO real-time live match room handling
io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  socket.on('join_match', (matchId) => {
    socket.join(`match:${matchId}`);
  });

  socket.on('leave_match', (matchId) => {
    socket.leave(`match:${matchId}`);
  });

  socket.on('ball_scored', ({ matchId, updatedMatch, ballRecord }) => {
    const idx = matches.findIndex((m) => m.id === matchId);
    if (idx >= 0) matches[idx] = updatedMatch;
    persistData();
    io.to(`match:${matchId}`).emit('score_update', { updatedMatch, ballRecord });
  });

  socket.on('umpire_decision', ({ matchId, decisionData }) => {
    io.to(`match:${matchId}`).emit('umpire_broadcast', decisionData);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// SEARCH USERS FOR SQUAD SELECTION ENDPOINT
app.get('/api/users/search', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  if (!q || q.length < 1) {
    return res.json([]);
  }

  const results = users
    .filter((u) => {
      const nameMatch = u.name && u.name.toLowerCase().includes(q);
      const usernameMatch = u.username && u.username.toLowerCase().includes(q);
      const idMatch = u.playerId && u.playerId.toLowerCase().includes(q);
      return nameMatch || usernameMatch || idMatch;
    })
    .map((u) => ({
      id: u.id,
      playerId: u.playerId,
      name: u.name,
      username: u.username
    }))
    .slice(0, 10);

  res.json(results);
});

// CHECK USERNAME AVAILABILITY ENDPOINT
app.get('/api/auth/check-username', (req, res) => {
  const { username, userId } = req.query;
  const clean = normalizeUsername(username);

  if (!clean || clean.length < 3 || clean.length > 20) {
    return res.json({
      available: false,
      message: 'Username must be 3-20 characters long (letters, numbers, underscores).'
    });
  }

  const existing = users.find(
    (u) => u.username && normalizeUsername(u.username) === clean && u.id !== userId
  );

  if (existing) {
    return res.json({
      available: false,
      message: `Username "@${clean}" is already taken. Please choose another.`
    });
  }

  return res.json({
    available: true,
    message: `Username "@${clean}" is available!`,
    username: clean
  });
});

// 1. REGISTER USER ENDPOINT (Requires Unique Username & Unique Player ID)
app.post('/api/auth/register', (req, res) => {
  const { name, email, mobile, username, password, confirmPassword } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, message: 'Full Name is required.' });
  }
  if (!email || !isEmailFormat(email)) {
    return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
  }

  const normalizedMobile = normalizeIndianMobile(mobile);
  if (!normalizedMobile) {
    return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit Indian mobile number.' });
  }

  if (!password) {
    return res.status(400).json({ success: false, message: 'Password is required.' });
  }

  if (confirmPassword && password !== confirmPassword) {
    return res.status(400).json({ success: false, message: 'Passwords do not match.' });
  }

  const cleanEmail = email.toLowerCase().trim();
  const clean10Mobile = getClean10DigitMobile(normalizedMobile);

  // Validate Username Uniqueness
  let finalUsername = username ? normalizeUsername(username) : '';
  if (finalUsername) {
    if (finalUsername.length < 3 || finalUsername.length > 20) {
      return res.status(400).json({ success: false, message: 'Username must be 3-20 characters long.' });
    }
    const existingUsername = users.find((u) => u.username && normalizeUsername(u.username) === finalUsername);
    if (existingUsername) {
      return res.status(400).json({ success: false, message: `Username "@${finalUsername}" is already taken. Please choose another.` });
    }
  } else {
    finalUsername = generateUniqueUsername(name);
  }

  const existingEmailUser = users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);
  if (existingEmailUser) {
    return res.status(400).json({ success: false, message: 'An account with this email already exists.' });
  }

  const existingMobileUser = users.find((u) => getClean10DigitMobile(u.mobile || u.mobile_number) === clean10Mobile);
  if (existingMobileUser) {
    return res.status(400).json({ success: false, message: 'An account with this mobile number already exists.' });
  }

  const password_hash = bcrypt.hashSync(password, 10);
  const playerId = generatePlayerId();

  const newUser = {
    id: `usr_${Date.now()}`,
    playerId,
    username: finalUsername,
    name: name.trim(),
    email: cleanEmail,
    mobile: normalizedMobile,
    mobile_number: normalizedMobile,
    role: 'All-rounder',
    battingStyle: 'Right-hand bat',
    bowlingStyle: 'Right-arm fast-medium',
    password_hash,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    profilePicUrl: null,
    careerStats: { matches: 0, runs: 0, wickets: 0, avg: 0, sr: 0, economy: 0, centuries: 0, fifties: 0, fiveWicketHauls: 0 }
  };

  users.unshift(newUser);
  persistData();

  const token = `jwt_token_${newUser.id}_${Date.now()}`;
  res.json({
    success: true,
    message: 'Account created successfully! Welcome to CricDrive.',
    user: sanitizeUser(newUser),
    token
  });
});

// 2. LOGIN ENDPOINT (Supports Username OR Email OR Mobile Number + Password)
app.post('/api/auth/login', (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
    return res.status(400).json({ success: false, message: 'Username, Email, or Mobile Number and Password are required.' });
  }

  const trimmedId = String(identifier).trim();
  const cleanUsername = normalizeUsername(trimmedId);
  const isEmail = isEmailFormat(trimmedId);
  let targetUser = null;

  // 1. Try matching Username
  if (cleanUsername) {
    targetUser = users.find((u) => u.username && normalizeUsername(u.username) === cleanUsername);
  }

  // 2. Try matching Email
  if (!targetUser && isEmail) {
    const cleanEmail = trimmedId.toLowerCase();
    targetUser = users.find((u) => u.email && u.email.toLowerCase() === cleanEmail);
  }

  // 3. Try matching Mobile
  if (!targetUser) {
    const cleanMobile = getClean10DigitMobile(trimmedId);
    if (cleanMobile && cleanMobile.length >= 10) {
      targetUser = users.find((u) => getClean10DigitMobile(u.mobile || u.mobile_number) === cleanMobile);
    }
  }

  if (!targetUser) {
    return res.status(400).json({
      success: false,
      message: 'Account not found with this username, email, or mobile number.'
    });
  }

  const isMatch = targetUser.password_hash
    ? bcrypt.compareSync(password, targetUser.password_hash)
    : targetUser.password === password;

  if (!isMatch) {
    return res.status(400).json({
      success: false,
      message: 'Incorrect password. Please try again.'
    });
  }

  targetUser.updated_at = new Date().toISOString();
  persistData();

  const token = `jwt_token_${targetUser.id}_${Date.now()}`;
  res.json({
    success: true,
    message: 'Login successful',
    user: sanitizeUser(targetUser),
    token
  });
});

// 3. EDIT PROFILE ENDPOINT (Checks Username Uniqueness)
app.put('/api/auth/profile', (req, res) => {
  const userData = req.body;
  if (!userData || !userData.id) {
    return res.status(400).json({ success: false, message: 'User ID is required.' });
  }

  const userIdx = users.findIndex((u) => u.id === userData.id);
  if (userIdx < 0) {
    return res.status(404).json({ success: false, message: 'User account not found.' });
  }

  // Verify username uniqueness
  if (userData.username) {
    const cleanUname = normalizeUsername(userData.username);
    if (cleanUname.length < 3 || cleanUname.length > 20) {
      return res.status(400).json({ success: false, message: 'Username must be 3-20 characters long.' });
    }
    const taken = users.find((u) => u.username && normalizeUsername(u.username) === cleanUname && u.id !== userData.id);
    if (taken) {
      return res.status(400).json({ success: false, message: `Username "@${cleanUname}" is already taken by another user.` });
    }
    userData.username = cleanUname;
  }

  users[userIdx] = {
    ...users[userIdx],
    ...userData,
    updated_at: new Date().toISOString()
  };

  persistData();
  res.json({
    success: true,
    message: 'Profile updated successfully!',
    user: sanitizeUser(users[userIdx])
  });
});

// FORGOT & RESET PASSWORD ENDPOINTS
app.post('/api/auth/forgot-password', (req, res) => {
  const { emailOrMobile } = req.body;
  if (!emailOrMobile) {
    return res.status(400).json({ success: false, message: 'Please enter your registered email address, mobile number, or username.' });
  }

  const trimmed = String(emailOrMobile).trim();
  const cleanU = normalizeUsername(trimmed);
  let user = users.find((u) => u.username && normalizeUsername(u.username) === cleanU);

  if (!user && isEmailFormat(trimmed)) {
    user = users.find((u) => u.email && u.email.toLowerCase() === trimmed.toLowerCase());
  }
  if (!user) {
    const cleanMob = getClean10DigitMobile(trimmed);
    user = users.find((u) => getClean10DigitMobile(u.mobile || u.mobile_number) === cleanMob);
  }

  if (!user) {
    return res.status(400).json({ success: false, message: 'No account found with this username, email, or mobile number.' });
  }

  const resetToken = crypto.randomBytes(32).toString('hex');
  user.reset_token = resetToken;
  user.reset_token_expires = Date.now() + 3600000;
  persistData();

  res.json({
    success: true,
    message: 'Password reset link generated successfully.',
    resetToken
  });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    return res.status(400).json({ success: false, message: 'Reset token and new password are required.' });
  }

  const user = users.find((u) => u.reset_token === token);
  if (!user) {
    return res.status(400).json({ success: false, message: 'Invalid or expired password reset token.' });
  }

  if (Date.now() > user.reset_token_expires) {
    return res.status(400).json({ success: false, message: 'Password reset token has expired. Please request a new one.' });
  }

  user.password_hash = bcrypt.hashSync(newPassword, 10);
  delete user.reset_token;
  delete user.reset_token_expires;
  user.updated_at = new Date().toISOString();

  persistData();

  res.json({
    success: true,
    message: 'Password updated successfully! Please login with your new password.'
  });
});

// MATCHES ENDPOINTS
app.get('/api/matches', (req, res) => {
  res.json(matches);
});

app.post('/api/matches', (req, res) => {
  const newMatch = req.body;
  if (!newMatch.id) newMatch.id = `match_${Date.now()}`;
  matches.unshift(newMatch);
  persistData();
  io.emit('match_created', newMatch);
  res.json({ success: true, match: newMatch });
});

app.put('/api/matches/:id', (req, res) => {
  const { id } = req.params;
  const updatedMatch = req.body;
  const idx = matches.findIndex((m) => m.id === id);
  if (idx >= 0) {
    matches[idx] = updatedMatch;
  } else {
    matches.unshift(updatedMatch);
  }
  persistData();
  io.to(`match:${id}`).emit('score_update', { updatedMatch });
  res.json({ success: true, match: updatedMatch });
});

app.delete('/api/matches/:id', (req, res) => {
  const { id } = req.params;
  matches = matches.filter((m) => m.id !== id);
  persistData();
  res.json({ success: true });
});

// TOURNAMENTS ENDPOINTS
app.get('/api/tournaments', (req, res) => {
  res.json(tournaments);
});

app.post('/api/tournaments', (req, res) => {
  const newTrn = req.body;
  if (!newTrn.id) newTrn.id = `trn_${Date.now()}`;
  tournaments.unshift(newTrn);
  persistData();
  res.json({ success: true, tournament: newTrn });
});

const PORT = process.env.PORT || 5001;
server.listen(PORT, () => {
  console.log(`⚡ CricDrive Express Server running on port ${PORT}`);
});
