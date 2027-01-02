import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { deleteResource, getResource, listResources, resourceAddress, resourceId, resourceImage } from './apiResources';
import { kinds } from './resources';

function CodeImage({ type, id }) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true, objectUrl;
    resourceImage(type, id).then(blob => { if (active) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); } })
      .catch(err => { if (active) setError(err.message); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [type, id]);
  return error ? <p role="alert">Image unavailable: {error}</p> : url ? <div><img src={url} alt={type === 'qrcode' ? 'Saved QR code' : 'Saved barcode'} style={{ maxWidth: '100%', maxHeight: 180 }} /><p><a href={url} download={`${type}-${id}.png`}>Download PNG</a></p></div> : <p>Loading image…</p>;
}

export function ResourceHistory({ format = 'url', createLoaf, result, account }) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setDetail(null);
    listResources(format, page).then(value => { if (active) setData(value); })
      .catch(err => { if (active) { setData(null); setError(err.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [format, page, version]);
  useEffect(() => {
    if (!detail) return;
    const close = event => { if (event.key === 'Escape') setDetail(null); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [detail]);
  async function show(item) {
    setError('');
    try { setDetail(await getResource(format, resourceId(format, item))); }
    catch (err) { setError(err.message); }
  }
  async function remove(item) {
    if (!window.confirm('Permanently delete this item and its analytics?')) return;
    try { await deleteResource(format, resourceId(format, item)); setDetail(null); refresh(); }
    catch (err) { setError(err.message); }
  }
  const label = kinds[format].label;
  function canDelete(item) { return format !== 'url' || (item.path_style === 'custom' && item.created_by_user_id === account?.user_id); }
  function card(item, expanded = false) {
    const id = resourceId(format, item), address = resourceAddress(format, item);
    return <article className={expanded ? "history-item resource-detail-card" : "history-item"} key={id}>
      {format !== 'url' && <div className="history-symbol"><CodeImage type={format} id={id} /></div>}
      <div className="history-info">
        {result?.id === id && <strong className="demo-result">Created</strong>}
        <h2>{item.title || item.original_url}</h2>
        <p className="history-address"><span className="history-url-label">{format === 'url' ? 'Short link' : 'Tracking link'}:</span> <a href={address} target="_blank" rel="noreferrer">{address}</a></p>
        <p className="history-target"><span className="history-url-label">Original URL:</span> {item.original_url}</p>
        <p className="history-meta">{item.clicks ?? item.scans ?? 0} {format === 'url' ? 'clicks' : 'scans'} · {new Date(item.created_at).toLocaleString()}</p>
        {expanded && <>
          <dl className="resource-detail-fields">
            {Object.entries({ Status: item.is_active ? 'Active' : 'Inactive', ...(item.expires_at ? { Expires: new Date(item.expires_at).toLocaleString() } : {}), ...(format === 'url'
              ? { ID: id, 'Path style': item.path_style, 'Custom path': item.custom_path, 'Copy format': item.copy_format, Domain: item.domain }
              : format === 'qrcode'
                ? { ID: id, Pattern: item.pattern, Corners: item.corners, Color: item.color, Frame: item.frame, Caption: item.caption }
                : { ID: id, Height: item.height, Color: item.color, Frame: item.frame, Caption: item.caption }) })
              .map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value ?? '—'}</dd></div>)}
          </dl>
        </>}
      </div>
      <div className="actions">
        {!expanded && <button type="button" onClick={() => show(item)}>View details</button>}
        {format === 'url' && <button type="button" onClick={() => navigator.clipboard.writeText(address).catch(() => setError('Clipboard unavailable.'))}>Copy link</button>}
        {canDelete(item) && <button type="button" onClick={() => remove(item)}>Delete</button>}
      </div>
    </article>;
  }
  return <><div className="workspace-heading"><div><h1>{label} history</h1><p>Manage your saved {label.toLowerCase()}s.</p></div><button className="primary" onClick={() => createLoaf(format)}>Create {label}</button></div>
    <section className="panel history-panel">
      {error && <p className="auth-error" role="alert">{error}</p>}
      {loading ? <p>Loading…</p> : data && <><p>{data.total} saved</p>
        {format === 'url' && <p>Only custom short links can be deleted by their creator.</p>}
        <div className="history-list">{data.items.map(item => card(item))}</div>
        {!data.items.length && <p>No saved items yet.</p>}
        <div className="actions"><button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page}</span><button disabled={page * data.limit >= data.total} onClick={() => setPage(page + 1)}>Next</button></div>
      </>}
    </section>
    {detail && createPortal(<div className="resource-detail-overlay" role="presentation" onClick={() => setDetail(null)}><section className="panel resource-detail" role="dialog" aria-modal="true" aria-label={`${label} details`} onClick={event => event.stopPropagation()}><div className="resource-detail-header"><h2>{label} details</h2><button type="button" onClick={() => setDetail(null)}>Close</button></div>{card(detail, true)}</section></div>, document.body)}
  </>;
}
