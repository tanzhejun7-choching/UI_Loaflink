import { apiRequest } from './localAuth';

const paths = { url: '/short-urls', qrcode: '/qr-codes', barcode: '/barcode' };
const ids = { url: 'short_url_id', qrcode: 'qrcode_id', barcode: 'barcode_id' };
export function resourceId(type, item) { return item[ids[type]]; }
export function resourceAddress(type, item) {
  if (type === 'url') return item.short_url;
  const path = type === 'qrcode' ? item.qr_code_url : item.barcode_url;
  const origin = import.meta.env.VITE_PUBLIC_API_ORIGIN || 'http://localhost:8000';
  return new URL(path, origin).href;
}
export async function createResource(type, url, options = {}) {
  const original_url = /^www\./i.test(url.trim()) ? 'https://' + url.trim() : url.trim();
  let body;
  if (type === 'url') body = { original_url, title: options.title?.trim() || null, path_style: options.pathStyle || 'automatic', custom_path: options.pathStyle === 'custom' ? options.customPath?.trim() : null, copy_format: options.copyFormat || 'link', domain: options.domain?.trim() || null };
  else if (type === 'qrcode') body = { original_url, title: options.title?.trim() || null, pattern: options.pattern || 'square', corners: options.corners || 'square', color: options.color || '#6b321d', frame: options.frame || 'none', caption: options.caption || 'none' };
  else body = { original_url, title: options.title?.trim() || null, height: options.height || 'standard', color: options.color || '#000000', frame: options.frame || 'none', caption: options.customText?.trim() || null };
  return apiRequest(paths[type] + '/create', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
export function listResources(type, page = 1, limit = 20) { return apiRequest(`${paths[type]}/all/detail?page=${page}&limit=${limit}`); }
export function getResource(type, id) { return apiRequest(`${paths[type]}/${encodeURIComponent(id)}/detail`); }
export function deleteResource(type, id) { return apiRequest(`${paths[type]}/${encodeURIComponent(id)}/delete`, { method: 'DELETE' }); }
export function resourceImage(type, id) { return apiRequest(`${paths[type]}/${encodeURIComponent(id)}/image`, { responseType: 'blob' }); }
