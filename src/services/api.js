import { io } from 'socket.io-client';

const API_BASE = 'http://localhost:5001/api';
export const socket = io('http://localhost:5001', {
  transports: ['websocket', 'polling']
});

// AUTH API CALLS
export const apiLogin = async (identifier, password) => {
  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password })
    });
    return await res.json();
  } catch (err) {
    console.warn('Backend login API unreachable:', err);
    return { success: false, message: 'Server offline' };
  }
};

export const apiRegisterUser = async (userData) => {
  try {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return await res.json();
  } catch (err) {
    console.warn('Backend register API unreachable:', err);
    return { success: false, message: 'Server offline' };
  }
};

export const apiCheckUsername = async (username, userId = '') => {
  try {
    const res = await fetch(`${API_BASE}/auth/check-username?username=${encodeURIComponent(username)}&userId=${encodeURIComponent(userId)}`);
    return await res.json();
  } catch (err) {
    return { available: true };
  }
};

export const apiUpdateProfile = async (userData) => {
  try {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return await res.json();
  } catch (err) {
    return { success: true, user: userData };
  }
};

export const apiSearchUsers = async (query) => {
  try {
    const res = await fetch(`${API_BASE}/users/search?q=${encodeURIComponent(query)}`);
    if (!res.ok) return [];
    return await res.json();
  } catch (err) {
    return [];
  }
};

export const apiForgotPassword = async (emailOrMobile) => {
  try {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrMobile })
    });
    return await res.json();
  } catch (err) {
    console.warn('Backend forgot-password API unreachable:', err);
    return { success: false, message: 'Server offline' };
  }
};

export const apiResetPassword = async (token, newPassword) => {
  try {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, newPassword })
    });
    return await res.json();
  } catch (err) {
    console.warn('Backend reset-password API unreachable:', err);
    return { success: false, message: 'Server offline' };
  }
};

export const apiLogout = async () => {
  try {
    const res = await fetch(`${API_BASE}/auth/logout`, { method: 'POST' });
    return await res.json();
  } catch (err) {
    return { success: true };
  }
};

export const apiGetCurrentUser = async (token) => {
  try {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return await res.json();
  } catch (err) {
    return { success: false };
  }
};

// MATCHES API CALLS
export const apiFetchMatches = async () => {
  try {
    const res = await fetch(`${API_BASE}/matches`);
    if (!res.ok) throw new Error('Failed to fetch');
    return await res.json();
  } catch (err) {
    return null;
  }
};

export const apiCreateMatch = async (matchData) => {
  try {
    const res = await fetch(`${API_BASE}/matches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(matchData)
    });
    return await res.json();
  } catch (err) {
    return { success: true, match: matchData };
  }
};

export const apiUpdateMatch = async (matchData) => {
  try {
    const res = await fetch(`${API_BASE}/matches/${matchData.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(matchData)
    });
    socket.emit('ball_scored', { matchId: matchData.id, updatedMatch: matchData });
    return await res.json();
  } catch (err) {
    socket.emit('ball_scored', { matchId: matchData.id, updatedMatch: matchData });
    return { success: true, match: matchData };
  }
};

export const apiDeleteMatch = async (matchId) => {
  try {
    const res = await fetch(`${API_BASE}/matches/${matchId}`, {
      method: 'DELETE'
    });
    return await res.json();
  } catch (err) {
    return { success: true };
  }
};

// TOURNAMENTS API CALLS
export const apiFetchTournaments = async () => {
  try {
    const res = await fetch(`${API_BASE}/tournaments`);
    if (!res.ok) throw new Error('Failed to fetch');
    return await res.json();
  } catch (err) {
    return null;
  }
};

export const apiCreateTournament = async (tournamentData) => {
  try {
    const res = await fetch(`${API_BASE}/tournaments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tournamentData)
    });
    return await res.json();
  } catch (err) {
    return { success: true, tournament: tournamentData };
  }
};
