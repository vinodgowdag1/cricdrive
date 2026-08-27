const STORAGE_KEYS = {
  MATCHES: 'cricdrive_matches',
  TOURNAMENTS: 'cricdrive_tournaments',
  CURRENT_USER: 'cricdrive_current_user',
  SAVED_MATCH_IDS: 'cricdrive_saved_match_ids',
  REGISTERED_USERS: 'cricdrive_registered_users'
};

export const normalizeUsername = (str) => {
  if (!str) return '';
  let clean = String(str).trim().toLowerCase();
  if (clean.startsWith('@')) clean = clean.slice(1);
  return clean.replace(/[^a-z0-9_]/g, '');
};

export const getClean10DigitMobile = (mobileStr) => {
  if (!mobileStr) return '';
  const digits = String(mobileStr).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

export const getStoredMatches = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MATCHES);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

export const saveMatches = (matches) => {
  try {
    localStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(matches));
  } catch (e) {
    console.error('Failed to save matches:', e);
  }
};

export const saveMatch = (match) => {
  const matches = getStoredMatches();
  const idx = matches.findIndex((m) => m.id === match.id);
  if (idx >= 0) {
    matches[idx] = match;
  } else {
    matches.unshift(match);
  }
  saveMatches(matches);
};

export const getStoredTournaments = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TOURNAMENTS);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

export const saveTournaments = (tournaments) => {
  try {
    localStorage.setItem(STORAGE_KEYS.TOURNAMENTS, JSON.stringify(tournaments));
  } catch (e) {
    console.error('Failed to save tournaments:', e);
  }
};

export const saveTournament = (tournament) => {
  const tournaments = getStoredTournaments();
  const idx = tournaments.findIndex((t) => t.id === tournament.id);
  if (idx >= 0) {
    tournaments[idx] = tournament;
  } else {
    tournaments.unshift(tournament);
  }
  saveTournaments(tournaments);
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
};

export const saveUser = (user) => {
  try {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
  } catch (e) {
    console.error('Failed to save user:', e);
  }
};

export const removeUser = () => {
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
};

export const clearStoredUser = () => {
  removeUser();
};

export const getStoredSavedMatchIds = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SAVED_MATCH_IDS);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

export const toggleSaveMatchId = (matchId) => {
  const list = getStoredSavedMatchIds();
  const exists = list.includes((id) => id === matchId);
  const updated = exists ? list.filter((id) => id !== matchId) : [...list, matchId];
  localStorage.setItem(STORAGE_KEYS.SAVED_MATCH_IDS, JSON.stringify(updated));
  return !exists;
};

// Registered Users persistence for login & registration
export const getRegisteredUsers = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.REGISTERED_USERS);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

export const isUsernameAvailableInStorage = (username, currentUserId = null) => {
  const clean = normalizeUsername(username);
  if (!clean || clean.length < 3 || clean.length > 20) return false;
  const users = getRegisteredUsers();
  const existing = users.find(
    (u) => u.username && normalizeUsername(u.username) === clean && u.id !== currentUserId
  );
  return !existing;
};

export const generateUniquePlayerIdInStorage = () => {
  const users = getRegisteredUsers();
  let newId;
  do {
    const digits = Math.floor(100000 + Math.random() * 900000);
    newId = `CD${digits}`;
  } while (users.some((u) => u.playerId === newId));
  return newId;
};

export const generateUniqueUsernameInStorage = (nameInput) => {
  let base = normalizeUsername(nameInput) || 'player';
  if (base.length < 3) base = `user_${base}`;
  let candidate = base;
  let counter = 1;
  const users = getRegisteredUsers();
  while (users.some((u) => u.username && normalizeUsername(u.username) === candidate)) {
    candidate = `${base}_${counter}`;
    counter++;
  }
  return candidate;
};

export const searchUsersInStorage = (query) => {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return [];
  const users = getRegisteredUsers();
  return users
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
};

export const findRegisteredUserByMobile = (mobileStr) => {
  const cleanTarget = getClean10DigitMobile(mobileStr);
  if (!cleanTarget) return null;
  const users = getRegisteredUsers();
  return users.find((u) => getClean10DigitMobile(u.mobile) === cleanTarget) || null;
};

export const findRegisteredUserByIdentifier = (identifierStr) => {
  if (!identifierStr) return null;
  const cleanStr = String(identifierStr).trim().toLowerCase();
  const cleanUser = cleanStr.startsWith('@') ? cleanStr.slice(1) : cleanStr;
  const users = getRegisteredUsers();

  // Try Username match
  let matched = users.find((u) => u.username && normalizeUsername(u.username) === cleanUser);
  if (matched) return matched;

  // Try Email match
  matched = users.find((u) => u.email && u.email.toLowerCase() === cleanStr);
  if (matched) return matched;

  // Try Mobile match
  const cleanMob = getClean10DigitMobile(identifierStr);
  if (cleanMob && cleanMob.length >= 10) {
    matched = users.find((u) => getClean10DigitMobile(u.mobile || u.mobile_number) === cleanMob);
    if (matched) return matched;
  }

  return null;
};

export const saveRegisteredUser = (userData) => {
  const users = getRegisteredUsers();
  const cleanNewMob = getClean10DigitMobile(userData.mobile || userData.mobile_number);
  const cleanNewUser = userData.username ? normalizeUsername(userData.username) : null;

  // Ensure playerId is unique
  let playerId = userData.playerId;
  if (!playerId || users.some((u) => u.playerId === playerId && u.id !== userData.id)) {
    playerId = generateUniquePlayerIdInStorage();
  }

  // Ensure username is set and unique
  let username = cleanNewUser;
  if (!username) {
    username = generateUniqueUsernameInStorage(userData.name);
  }

  const updatedData = {
    ...userData,
    playerId,
    username
  };

  const idx = users.findIndex(
    (u) =>
      (u.id && u.id === userData.id) ||
      (cleanNewMob && getClean10DigitMobile(u.mobile || u.mobile_number) === cleanNewMob) ||
      (cleanNewUser && u.username && normalizeUsername(u.username) === cleanNewUser)
  );

  if (idx >= 0) {
    users[idx] = { ...users[idx], ...updatedData };
  } else {
    users.unshift(updatedData);
  }

  localStorage.setItem(STORAGE_KEYS.REGISTERED_USERS, JSON.stringify(users));
  return updatedData;
};

export const registerUserInStorage = (userData) => {
  return saveRegisteredUser(userData);
};

export const updateRegisteredUserPassword = (mobileStr, newPassword) => {
  const user = findRegisteredUserByMobile(mobileStr);
  if (user) {
    user.password = newPassword;
    saveRegisteredUser(user);
    return true;
  }
  return false;
};
