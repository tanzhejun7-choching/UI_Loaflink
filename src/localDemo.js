import { currentId } from './localAuth';
import { useMemo, useSyncExternalStore } from 'react';

// A local test run can start with empty history while keeping accounts and earlier runs.
const testRun = import.meta.env.VITE_DEMO_HISTORY_RUN;
const storageKey = 'loaflink.demo.items.v1' + (testRun ? '.' + testRun : '');
const listeners = new Set();
function load() {
  try { return JSON.parse(localStorage.getItem(storageKey) || '[]'); }
  catch { return []; }
}
let items = load();
function notify() { listeners.forEach(listener => listener()); }
function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
window.addEventListener('storage', event => {
  if (!event.key || event.key === storageKey) {
    items = load();
    notify();
  }
});
export function useHistoryItems() {
  const all = useSyncExternalStore(subscribe, () => items);
  const owner = currentId();
  return useMemo(() => all.filter(item => item.owner === owner), [all, owner]);
}
function save(next) {
  try { localStorage.setItem(storageKey, JSON.stringify(next)); }
  catch { throw new Error('Browser storage is full or unavailable. Allow site storage and try again.'); }
  items = next;
  notify();
}
export function changeItem(id, changes) {
  const item = items.find(entry => entry.id === id);
  if (!item || item.owner !== currentId()) throw new Error('Item unavailable.');
  const next = { ...item, ...changes };
  if (active(next) && items.some(other => other.id !== id && active(other) &&
      (identity(other) === identity(next) || (next.code && other.code === next.code)))) {
    throw new Error('A matching item is already active. Deactivate it first.');
  }
  save(items.map(entry => entry.id === id ? next : entry));
}
export function deleteItems(ids) {
  const owned = new Set(ids);
  save(items.filter(item => item.owner !== currentId() || !owned.has(item.id)));
}

export function destination(input) {
  const value = input.trim();
  return /^www\./i.test(value) ? 'https://' + value : value;
}

export function validUrl(value) {
  try {
    const url = new URL(value);
    return /^https?:\/\//i.test(value) && !/\s/.test(value) && !url.username && !url.password && !!url.hostname;
  } catch { return false; }
}
export function designDefaults(type) {
  return { pattern: 'square', corners: 'square', height: 'standard', frame: 'none',
    caption: 'none', customText: '', color: type === 'qrcode' ? '#6b321d' : '#000000' };
}
const choices = {
  pathStyle: ['automatic','destination','title','custom'], copyFormat: ['link','title-link'],
  pattern: ['square','round','dot'], corners: ['square','round','cat'], height: ['short','standard','tall'],
  color: ['#6b321d','#007c70','#c44412','#175bc4','#000000'], frame: ['none','border'],
  caption: ['none','text','pill','arrow'],
};
export function validate(type, url, options) {
  url = destination(url);
  if (!validUrl(url)) return 'Enter a complete HTTP or HTTPS URL without spaces or credentials.';
  if (options.title?.length > 80) return 'Use a title of up to 80 characters.';
  if (type !== 'url' && new URL(url).href.length > (type === 'barcode' ? 256 : 1200))
    return 'This URL is too long for this code. Try a shorter destination.';
  for (const [key, values] of Object.entries(choices)) {
    if (options[key] && !values.includes(options[key])) return 'Invalid ' + key + '.';
  }
  if (type === 'barcode' && options.customText?.length > 20) return 'Use up to 20 caption characters.';
  if (type === 'url' && options.pathStyle === 'custom' && !/^[a-zA-Z0-9_-]{1,64}$/.test(options.customPath?.trim() || ''))
    return 'Use 1–64 letters, numbers, hyphens or underscores for the ending.';
}
function randomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), n => (n % 36).toString(36)).join('');
}
function active(item) {
  return item.is_active && !item.archived_at;
}

// Compare effective settings, ignoring hidden inputs and the preview-only domain.
function identity({ owner, type, url, design, pathStyle }) {
  const target = new URL(url);
  const title = design.title?.trim() || target.hostname;
  const settings = type === 'url'
    ? [pathStyle, pathStyle === 'custom' ? design.customPath.trim() : '', design.copyFormat || 'link']
    : [design.color, design.frame, design.caption, ...(type === 'qrcode'
      ? [design.pattern, design.corners]
      : [design.height, design.caption === 'none' ? '' : design.customText.trim()])];
  return JSON.stringify([owner, type, target.href, title, ...settings]);
}

function draft(type, input, options) {
  const owner = currentId();
  if (!owner) throw new Error('Sign in to create an item.');
  const url = destination(input);
  const error = validate(type, url, options);
  if (error) throw new Error(error);
  return { owner, type, url, pathStyle: options.pathStyle || 'automatic',
    design: { ...designDefaults(type), ...options } };
}

function sameDestination(a, b) {
  return a.owner === b.owner && a.type === b.type && new URL(a.url).href === new URL(b.url).href;
}

export function findDuplicates(type, rows) {
  const saved = new Map();
  for (const item of items) {
    if (!active(item) || item.owner !== currentId() || item.type !== type) continue;
    const url = new URL(item.url).href;
    if (!saved.has(url)) saved.set(url, []);
    saved.get(url).push(item);
  }
  const byRow = new Map();
  const incoming = new Map();
  const destinations = new Set();
  let repeats = 0;
  let variants = 0;
  for (const row of rows) {
    if (row.error) continue;
    const request = draft(type, row.url, row.options || {});
    const key = identity(request);
    if (incoming.has(key)) {
      repeats++;
      byRow.set(row.row, { status: 'Repeated row', firstRow: incoming.get(key).row });
      continue;
    }
    const url = new URL(request.url).href;
    if (destinations.has(url)) variants++;
    destinations.add(url);
    incoming.set(key, { key, request, row: row.row, saved: saved.get(url) || [] });
  }

  const matches = [];
  const similar = [];
  let hasMultiple = false;
  for (const { key, request, row, saved } of incoming.values()) {
    const exact = saved.filter(item => identity(item) === key);
    if (exact.length) {
      if (exact.length > 1) hasMultiple = true;
      byRow.set(row, { status: 'Already active', existing: exact[0] });
      matches.push(...exact);
      continue;
    }
    if (!saved.length) continue;
    // Never replace a record another row needs as an exact match.
    const collision = request.pathStyle === 'custom' &&
      saved.find(item => item.code === request.design.customPath.trim());
    const choices = saved.filter(item => !incoming.has(identity(item)) && (!collision || item === collision));
    byRow.set(row, { status: 'Different settings', existing: collision || saved[0] });
    similar.push({ key, request, row, choices, collision, saved });
  }
  return { matches, repeats, hasMultiple, similar, variants, byRow };
}

export function createItem(type, input, options = {}, decision, batchId) {
  const request = draft(type, input, options);
  const { url, pathStyle } = request;
  const target = new URL(url);
  const title = options.title?.trim() || target.hostname;
  const key = identity(request);
  const matches = items.filter(item => active(item) && identity(item) === key);
  const existing = matches[0];
  const matchingIds = new Set(matches.map(item => item.id));
  const selected = decision?.versions.get(key);
  if (!existing && selected) {
    const previous = items.find(item => item.id === selected && active(item));
    if (!previous || !sameDestination(previous, request)) throw new Error('The selected version changed. Review it again.');
    matchingIds.add(selected);
  }
  function deactivateMatches(keep) {
    return items.map(item => matchingIds.has(item.id) && item !== keep
      ? { ...item, is_active: false } : item);
  }
  if (existing && !decision?.exact.has(existing.id)) {
    // Older previews could save several identical active codes. Keep the newest on confirmation.
    if (matches.length > 1 && decision) save(deactivateMatches(existing));
    if (batchId) save(items.map(item => item.id === existing.id ? { ...item, batchIds: [...new Set([...(item.batchIds || []), batchId])] } : item));
    return { item: { ...existing, ...(batchId ? { batchIds: [...new Set([...(existing.batchIds || []), batchId])] } : {}) }, reused: true };
  }
  let code = '';
  if (type === 'url') {
    const taken = value => items.some(i => i.code === value);
    if (pathStyle === 'custom') {
      code = options.customPath.trim();
      if (items.some(item => item.code === code && (!sameDestination(item, request) || (active(item) && !matchingIds.has(item.id))))) throw new Error('This ending is already in use. Choose another one.');
    } else {
      const source = pathStyle === 'title' ? options.title : pathStyle === 'destination'
        ? target.pathname.split('/').filter(Boolean).pop() || target.hostname : '';
      code = (source || '').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,64).replace(/^-|-$/g,'');
      while (!code || taken(code)) code = randomCode();
    }
  }
  const item = {
    ...request, id: randomCode() + randomCode(), title, code, ...(batchId ? { batchIds: [batchId] } : {}),
    address: code ? location.origin + '/#/l/' + code : target.href,
    count: 0, is_active: true,
    created_at: new Date().toISOString(), archived_at: null,
  };
  // Commit the replacement and deactivation together, after all checks pass.
  const previous = matchingIds.size ? deactivateMatches() : items;
  save([item, ...previous]);
  return { item, reused: false, replaced: matchingIds.size > 0 };
}

// Local short links resolve only in a browser that has the saved destination.
export function resolveLocalLink() {
  const code = location.hash.slice(4);
  const item = items.find(i => i.type === 'url' && i.code === code && active(i));
  if (!item?.is_active || item.archived_at || !validUrl(item.url)) return false;
  save(items.map(entry => entry.id === item.id ? { ...entry, count: entry.count + 1 } : entry));
  location.replace(item.url);
  return true;
}

// Preserve items from the old preview once, when the first account signs in.
export function claimPreviewItems(owner) {
  if (items.some(item => !item.owner)) {
    save(items.map(item => item.owner ? item : { ...item, owner }));
  }
}
