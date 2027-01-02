// Test accounts stay in this browser. Each tab has its own sign-in session.
const accountsKey = 'loaflink.demo.accounts.v1';
const sessionKey = 'loaflink.demo.session.v1';
const googleSessionKey = 'loaflink.auth.google.v1';

export function googleSession() {
  try {
    const session = JSON.parse(sessionStorage.getItem(googleSessionKey) || 'null');
    return session?.access_token && session?.user && (!session.expires_at || Date.now() < session.expires_at) ? session : null;
  } catch { return null; }
}

export async function authenticateGoogle(idToken) {
  const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
  const response = await fetch(`${base}/auth/google`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id_token: idToken }),
  });
  if (!response.ok) throw new Error('Google sign-in failed. Please try again.');
  const session = await response.json();
  if (typeof session.access_token !== 'string' || !session.access_token || (session.user?.id ?? session.user?.user_id) == null)
    throw new Error('The server returned an invalid sign-in response.');
  if (Number(session.expires_in) > 0) session.expires_at = Date.now() + Number(session.expires_in) * 1000;
  return session;
}

export async function googleRequest(path, options = {}) {
  const session = googleSession();
  if (!session) throw new Error('Your session has expired. Please sign in again.');
  const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
  const response = await fetch(base + path, { ...options, headers: {
    ...options.headers, Authorization: `Bearer ${session.access_token}`,
  } });
  if (!response.ok) throw new Error(response.status === 401 ? 'Your session has expired. Please sign in again.' : 'The server request failed. Please try again.');
  if (response.status === 204) return null;
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

export async function loadGoogleProfile() {
  const user = await googleRequest('/users/my-profile');
  const session = googleSession();
  if (!session || (user?.id ?? user?.user_id) == null) throw new Error('The server returned an invalid profile.');
  session.user = user;
  sessionStorage.setItem(googleSessionKey, JSON.stringify(session));
  return currentAccount();
}

export async function updateGoogleProfile(data, profile) {
  const fields = ['first_name', 'last_name', 'birthday', 'nationality', 'bio', 'phone_number', 'website', 'location'];
  const body = Object.fromEntries(fields.map(field => [field, data.get(field)?.trim() || ''])
    .filter(([field, value]) => value !== (profile[field] || ''))
    .map(([field, value]) => [field, value || null]));
  if (!Object.keys(body).length) return profile;
  await googleRequest('/users/my-profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return loadGoogleProfile();
}

export async function logoutGoogle() {
  if (googleSession()) await googleRequest('/auth/logout', { method: 'POST' });
}

export function startGoogleSession(session) {
  sessionStorage.removeItem(sessionKey);
  sessionStorage.setItem(googleSessionKey, JSON.stringify(session));
}

function accounts() {
  return JSON.parse(localStorage.getItem(accountsKey) || '[]');
}

export function currentId() {
  const google = googleSession();
  return google ? `google:${google.user.id ?? google.user.user_id}` : sessionStorage.getItem(sessionKey);
}

function profile(account) {
  if (!account) return null;
  const { salt, verifier, ...details } = account;
  return details;
}

export function currentAccount() {
  const google = googleSession();
  if (google) return { ...google.user, id: google.user.id ?? google.user.user_id, provider: 'google', username: google.user.username || google.user.name || google.user.email || 'Google account' };
  return profile(accounts().find(account => account.id === currentId()));
}

function store(account) {
  const list = accounts().filter(entry => entry.id !== account.id);
  localStorage.setItem(accountsKey, JSON.stringify([...list, account]));
  return account;
}

export function startSession(id) {
  sessionStorage.removeItem(googleSessionKey);
  sessionStorage.setItem(sessionKey, id);
}

export function signOut() {
  sessionStorage.removeItem(sessionKey);
  sessionStorage.removeItem(googleSessionKey);
  window.google?.accounts?.id?.disableAutoSelect();
}

// Keep only a salted verifier, never the password itself.
async function passwordVerifier(password, salt) {
  const bytes = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', bytes.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: bytes.encode(salt),
  }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

function checkEmailAvailable(email) {
  if (email && (email === 'google-demo@example.com' || accounts().some(a => a.email === email)))
    throw new Error('This email is already in use.');
}

export async function authenticate(data, register) {
  const username = data.get('username').trim();
  const password = data.get('password');
  const email = data.get('email')?.trim().toLowerCase() || '';
  const findUser = () => accounts().find(a => a.username.toLowerCase() === username.toLowerCase());
  if (!username || /\s/.test(username)) throw new Error('Enter a username without spaces.');
  if (!register) {
    const account = findUser();
    if (!account?.verifier || await passwordVerifier(password, account.salt) !== account.verifier)
      throw new Error('Incorrect username or password. Try again or create an account.');
    return profile(account);
  }
  if (password.trim().length < 8) throw new Error('Use at least 8 characters for your test password.');
  const salt = crypto.randomUUID();
  const verifier = await passwordVerifier(password, salt);
  if (findUser() || username.toLowerCase() === 'google-demo') throw new Error('This username is taken. Choose another one.');
  checkEmailAvailable(email);
  return profile(store({ id: crypto.randomUUID(), username, email, salt, verifier }));
}

export function saveProfile(data) {
  const account = accounts().find(a => a.id === currentId());
  if (!account) throw new Error('Sign in again to save your profile.');
  if (!account.email) {
    const email = data.get('email')?.trim().toLowerCase() || '';
    checkEmailAvailable(email);
    account.email = email;
  }
  for (const field of ['first_name', 'last_name',
    'birthday', 'nationality', 'bio', 'phone_number', 'website', 'location']) {
    account[field] = data.get(field)?.trim() || '';
  }
  return profile(store(account));
}
