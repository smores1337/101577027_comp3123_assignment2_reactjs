// Session persistence in localStorage so a page refresh keeps the user logged in.
const TOKEN_KEY = 'token';
const USER_KEY = 'user';

function decodePayload(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(part));
  } catch {
    return null;
  }
}

// True when the token is missing, malformed or past its exp claim.
// (Expiry is only a UX shortcut; the backend still verifies every token.)
export function isTokenExpired(token) {
  const payload = token && decodePayload(token);
  if (!payload || !payload.exp) return true;
  return payload.exp * 1000 <= Date.now();
}

export function getToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  if (isTokenExpired(token)) {
    clearSession();
    return null;
  }
  return token;
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY)) || null;
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
