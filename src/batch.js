import { useSyncExternalStore } from 'react';
import { createItem, validate } from './localDemo';

const columns = {
  url: { path_style: 'pathStyle', custom_path: 'customPath', copy_format: 'copyFormat', domain: 'domain' },
  qrcode: { pattern: 'pattern', corners: 'corners', color: 'color', frame: 'frame', caption: 'caption' },
  barcode: { height: 'height', color: 'color', frame: 'frame', caption: 'caption', custom_caption: 'customText' },
};

export function reviewRows(format, input, defaults) {
  return input.map(({ row, url, fields }) => {
    const options = { ...defaults, title: fields.title || defaults.title || '' };
    for (const [key, prop] of Object.entries(columns[format])) {
      if (fields[key]) options[prop] = fields[key];
    }
    if (format === 'url' && fields.custom_path && !fields.path_style) options.pathStyle = 'custom';
    if (format === 'barcode' && fields.custom_caption && !fields.caption && options.caption === 'none') options.caption = 'text';
    const error = validate(format, url, options) ||
      (format === 'url' && options.customPath && options.pathStyle !== 'custom' ? 'Choose custom mode for a custom ending.' : '');
    return { row, url, options, title: options.title, customPath: options.customPath, error };
  });
}

// One in-memory job per format keeps running when the user switches pages.
const jobs = new Map();
const timers = new Map();

export function resetJobs() {
  timers.forEach(timer => window.clearTimeout(timer));
  timers.clear();
  jobs.clear();
}
const listeners = new Set();
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
function publish(format, job) {
  jobs.set(format, job);
  listeners.forEach(fn => fn());
}
export function useJob(format) {
  return useSyncExternalStore(subscribe, () => jobs.get(format));
}
export function clearJob(format) {
  if (!jobs.get(format)?.running) publish(format, null);
}
export function startJob(format, rows, decision) {
  if (jobs.get(format)?.running) return;
  const batchId = crypto.randomUUID();
  let processed = 0;
  publish(format, { id: batchId, rows, processed, running: true });
  function step() {
    const row = rows[processed];
    let outcome = {};
    if (!row.error) {
      try { outcome = createItem(format, row.url, row.options, decision, batchId); }
      catch (err) { outcome.error = err.message; }
    }
    if (outcome.reused) {
      outcome.reason = row.match?.firstRow ? 'Same as row ' + row.match.firstRow + '.' : 'Already active with the same URL and settings.';
    } else if (outcome.replaced) {
      outcome.reason = 'Previous version deactivated.';
    }
    rows = rows.slice();
    rows[processed++] = { ...row, ...outcome };
    const running = processed < rows.length;
    publish(format, { id: batchId, rows, processed, running });
    if (running) timers.set(format, window.setTimeout(step, Math.max(45, Math.min(350, 8000 / rows.length))));
  }
  timers.set(format, window.setTimeout(step, 350));
}
