const sessionKey = 'loaflink.session.v2';
const legacyGoogleKey = 'loaflink.auth.google.v1';
const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
let refreshPending;

function readSession() {
  try { return JSON.parse(sessionStorage.getItem(sessionKey) || 'null'); }
  catch { return null; }
}
function saveSession(session) { sessionStorage.setItem(sessionKey, JSON.stringify(session)); }
function tokenSession(token, previous = {}) {
  if (!token?.access_token || !(Number(token.expires_in) > 0)) throw new Error('The server returned an invalid session.');
  return { ...previous, ...token, expires_at: Date.now() + Number(token.expires_in) * 1000 };
}
async function errorFor(response) {
  let body;
  try { body = await response.json(); } catch { /* non-JSON error */ }
  const message = body?.error?.message || (typeof body?.detail === 'string' && body.detail) || `Request failed (${response.status}).`;
  const error = new Error(message);
  error.status = response.status;
  return error;
}
async function raw(path, options = {}) {
  const response = await fetch(base + path, { ...options, credentials: 'include' });
  if (!response.ok) throw await errorFor(response);
  return response;
}
async function refresh() {
  if (!refreshPending) refreshPending = (async () => {
    const session = readSession();
    if (!session?.google) { const error = new Error('Your session has expired. Please sign in again.'); error.status = 401; throw error; }
    const response = await raw('/auth/refresh', { method: 'POST' });
    const next = tokenSession(await response.json(), session);
    // A sign-out or account switch while refresh was in flight must win.
    if (readSession()?.access_token !== session.access_token) throw new Error('Session changed.');
    saveSession(next);
    return next;
  })().catch(error => {
    if (error.status === 401) { signOut(); window.dispatchEvent(new Event('loaflink:session-expired')); }
    throw error;
  }).finally(() => { refreshPending = null; });
  return refreshPending;
}
export async function apiRequest(path, options = {}) {
  let session = readSession();
  if (!session) throw new Error('Please sign in again.');
  if (Date.now() >= session.expires_at - 5000) session = await refresh();
  const send = (token) => raw(path, { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } });
  let response;
  try { response = await send(session.access_token); }
  catch (error) {
    if (error.status !== 401) throw error;
    if (!session.google) { signOut(); window.dispatchEvent(new Event('loaflink:session-expired')); throw error; }
    session = await refresh();
    try { response = await send(session.access_token); }
    catch (retryError) {
      if (retryError.status === 401) { signOut(); window.dispatchEvent(new Event('loaflink:session-expired')); }
      throw retryError;
    }
  }
  if (options.responseType === 'blob') return response.blob();
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
export async function authenticate(data, register) {
  const username = String(data.get('username') || '').trim();
  const password = String(data.get('password') || '');
  if (register) await raw('/users/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
  const response = await raw('/auth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ username, password }) });
  const session = tokenSession(await response.json(), { google: false });
  saveSession(session);
  try { return await loadGoogleProfile(); } catch (error) { signOut(); throw error; }
}
export async function authenticateGoogle(idToken) {
  const response = await raw('/auth/google', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id_token: idToken }) });
  return tokenSession(await response.json(), { google: true });
}
export function startGoogleSession(session) { saveSession(session); }
export function startSession() { /* authenticate already established the session */ }
export function googleSession() { return readSession(); }
export function currentId() { const s = readSession(); return s?.user?.user_id != null ? `user:${s.user.user_id}` : null; }
export function currentAccount() {
  const s = readSession();
  return s?.user ? { ...s.user, id: s.user.user_id, provider: s.google ? 'google' : 'password' } : null;
}
export async function loadGoogleProfile() {
  const user = await apiRequest('/users/my-profile');
  const session = readSession();
  if (!session || user?.user_id == null) throw new Error('The server returned an invalid profile.');
  saveSession({ ...session, user });
  return currentAccount();
}
export async function restoreSession() {
  if (!readSession()) {
    try {
      const response = await raw('/auth/refresh', { method: 'POST' });
      saveSession(tokenSession(await response.json(), { google: true }));
    } catch (error) {
      if (error.status === 401) return null;
      throw error;
    }
  }
  return loadGoogleProfile();
}
export async function updateGoogleProfile(data) {
  const fields = ['first_name', 'last_name', 'birthday', 'nationality', 'bio', 'phone_number', 'website', 'location'];
  const body = Object.fromEntries(fields.map(field => [field, data.get(field)?.trim() || null]));
  const user = await apiRequest('/users/my-profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const session = readSession();
  saveSession({ ...session, user });
  return currentAccount();
}
export const saveProfile = updateGoogleProfile;
export async function logoutGoogle() {
  const session = readSession();
  if (!session) return;
  try {
    await raw('/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` } });
  } catch (error) {
    if (error.status !== 401) throw error;
    // An expired or already revoked session is no longer usable.
  }
}
export function signOut() {
  sessionStorage.removeItem(sessionKey);
  sessionStorage.removeItem(legacyGoogleKey);
  sessionStorage.removeItem('loaflink.demo.session.v1');
  window.google?.accounts?.id?.disableAutoSelect();
}
