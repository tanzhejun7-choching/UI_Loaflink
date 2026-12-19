// Test accounts stay in this browser. Each tab has its own sign-in session.
const accountsKey = 'loaflink.demo.accounts.v1';
const sessionKey = 'loaflink.demo.session.v1';

function accounts() {
  return JSON.parse(localStorage.getItem(accountsKey) || '[]');
}

export function currentId() {
  return sessionStorage.getItem(sessionKey);
}

function profile(account) {
  if (!account) return null;
  const { salt, verifier, ...details } = account;
  return details;
}

export function currentAccount() {
  return profile(accounts().find(account => account.id === currentId()));
}

function store(account) {
  const list = accounts().filter(entry => entry.id !== account.id);
  localStorage.setItem(accountsKey, JSON.stringify([...list, account]));
  return account;
}

export function startSession(id) {
  sessionStorage.setItem(sessionKey, id);
}

export function signOut() {
  sessionStorage.removeItem(sessionKey);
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

export function googleDemo() {
  const existing = accounts().find(a => a.provider === 'google');
  return profile(existing || store({
    id: crypto.randomUUID(), provider: 'google', username: 'google-demo',
    display_name: 'Google Demo', email: 'google-demo@example.com',
  }));
}

export function saveProfile(data) {
  const account = accounts().find(a => a.id === currentId());
  if (!account) throw new Error('Sign in again to save your profile.');
  if (!account.email) {
    const email = data.get('email')?.trim().toLowerCase() || '';
    checkEmailAvailable(email);
    account.email = email;
  }
  for (const field of ['profile_picture', 'display_name', 'pronouns', 'first_name', 'last_name',
    'birthday', 'nationality', 'bio', 'phone_number', 'website', 'location']) {
    account[field] = data.get(field)?.trim() || '';
  }
  return profile(store(account));
}
