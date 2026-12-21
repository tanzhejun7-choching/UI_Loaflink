import React, { useEffect, useRef, useState } from 'react';
import { BarcodeDesigner } from './BarcodeDesigner';
import { QrDesigner } from './QrDesigner';
import { defaultShareOptions, ShortLinkDesigner } from './ShortLinkOptions';

import { useDuplicatePrompt } from './DuplicatePrompt';
import { designDefaults, findDuplicates, useHistoryItems } from './localDemo';
import { readRows, exportResults } from './sheets';
import { useJob, clearJob, startJob, reviewRows } from './batch';

const formatLabels = { url: 'Short links', qrcode: 'QR codes', barcode: 'Barcodes' };

function Icon({ path }) {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>;
}

export function BulkUpload({ format, showHistory }) {
  const table = useRef(null);
  const [checkDuplicates, duplicateDialog] = useDuplicatePrompt();
  const [review, setReview] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileRows, setFileRows] = useState([]);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const [source, setSource] = useState('file');
  const [pastedUrls, setPastedUrls] = useState('');
  const [share, setShare] = useState(defaultShareOptions);
  const [style, setStyle] = useState(() => designDefaults(format));
  const [skipMatches, setSkipMatches] = useState(true);
  const job = useJob(format);
  const history = useHistoryItems();
  const stage = job ? job.running ? 2 : 3 : review ? 1 : 0;
  const processed = job?.processed || 0;
  const pasted = source === 'paste';
  const rows = React.useMemo(() => {
    if (job) return job.rows;
    const input = pasted ? pastedUrls.split(',').map((entry, i) => {
      const [url, custom_path] = entry.trim().split('\t').map(value => value.trim());
      return { row: i + 1, url, fields: { custom_path } };
    }).filter(entry => entry.url) : fileRows;
    const prepared = reviewRows(format, input, format === 'url' ? share : style);
    if (!review) return prepared;
    const { byRow } = findDuplicates(format, prepared);
    return prepared.map(row => ({ ...row, match: byRow.get(row.row) }));
  }, [job, review, format, fileRows, pasted, pastedUrls, share, style, history]);
  const customEnding = format === 'url' && (share.pathStyle === 'custom' || rows.some(row => row.customPath));
  const ready = rows.filter(row => !row.error).length;
  const issues = rows.length - ready;
  const matchCounts = new Map();
  if (stage === 1) {
    for (const { match } of rows) {
      if (match) matchCounts.set(match.status, (matchCounts.get(match.status) || 0) + 1);
    }
  }
  const newRows = ready - [...matchCounts.values()].reduce((sum, n) => sum + n, 0);
  const results = stage >= 2;
  const finished = stage === 3;
  const completedRows = rows.slice(0, processed);
  const label = formatLabels[format];
  const outputName = format === 'qrcode' ? 'QR codes' : label.toLowerCase();
  const reused = completedRows.filter(row => row.reused).length;
  const failed = completedRows.filter(row => row.error).length;
  const latest = completedRows.findLast(row => row.item);

  useEffect(() => {
    if (!table.current) return;
    if (stage === 1 || (stage === 2 && processed === 0)) {
      table.current.closest('.bulk-workspace').scrollIntoView({ block: 'start' });
    }
    const active = table.current.querySelector('[data-current="true"]');
    if (active && active.offsetTop + active.offsetHeight > table.current.scrollTop + table.current.clientHeight) {
      table.current.scrollTop = active.offsetTop - table.current.clientHeight / 2;
    }
  }, [stage, processed]);

  async function selectFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    event.target.value = '';
    setFileName(file.name);
    setReading(true);
    setFileRows([]);
    setError('');
    try { setFileRows(await readRows(file)); }
    catch (err) { setError(err.message || 'Unable to read this file. Try the template.'); }
    finally { setReading(false); }
  }

  return <div className="bulk-workspace">
    {duplicateDialog}
    <p className="bulk-intro">Upload a spreadsheet or paste a list of URLs to create a batch.</p>
    {stage === 0 && <p className="bulk-match-note">We’ll check for active matches before creating anything. You can reuse them or choose to replace them.</p>}
    <ol className="bulk-steps" aria-label="Bulk upload steps">
      {['Set up batch', 'Review rows', 'Processing', 'Results'].map((step, index) =>
        <li key={step} aria-current={stage === index ? 'step' : undefined} data-complete={stage > index}>
          <span aria-hidden="true">{index + 1}</span>{step}
        </li>
      )}
    </ol>

    <div className="bulk-setup" hidden={stage !== 0}>
        <section className="panel bulk-panel bulk-file">
          <fieldset className="bulk-source">
            <legend>Input source</legend>
            <div className="bulk-source-options">
              <label><input type="radio" name="bulk-source" checked={!pasted} onChange={() => setSource('file')} /> Upload file</label>
              <label><input type="radio" name="bulk-source" checked={pasted} onChange={() => setSource('paste')} /> Paste URLs</label>
            </div>
          </fieldset>
          <div hidden={pasted}>
            <label className="bulk-file-picker">
              <Icon path="M12 16V5m-4 4 4-4 4 4M4 16v4h16v-4" />
              <strong>{fileName || 'Choose a CSV or Excel file'}</strong>
              <span>{fileName ? 'Choose a different file' : '.csv or .xlsx · Up to 5 MB'}</span>
              <input className="sr-only" type="file" accept=".csv,.xlsx" disabled={reading} onChange={selectFile} />
            </label>
            <div className="bulk-template-links" role="group" aria-label="Download templates">
              <a href="/loaflink-bulk-template.csv" download>Download CSV template</a>
              <a href="/loaflink-bulk-template.xlsx" download>Download Excel template</a>
            </div>
            <ul className="bulk-input-guide">
              <li>Required column: <code>original_url</code>.</li>
              <li>Blank cells use the settings below. Filled cells override them for that row.</li>
              <li>Keep the column headers and enter your URLs starting on row 2.</li>
            </ul>
            {customEnding && <p>Add a unique <code>custom_path</code> for each custom short link.</p>}
            {reading && <progress aria-label="Reading spreadsheet" />}
            {error ? <p className="demo-error" role="alert">{error}</p> :
              <p className="bulk-preview-note" role="status">{reading ? 'Reading file…' : fileRows.length ? fileRows.length + ' rows loaded · Ready to review' : 'Files stay in this browser.'}</p>}
          </div>
          {pasted && <div className="share-field bulk-paste">
            <label htmlFor="bulk-paste-urls">Paste URLs</label>
            <div id="bulk-paste-hint" className="bulk-paste-hint">
              <ul className="bulk-input-guide">
                <li>Separate URLs with commas. Extra spaces around them are fine.</li>
                <li>Use a spreadsheet for URLs that contain a comma.</li>
                {customEnding && <li>Paste a tab between each URL and its custom ending.</li>}
              </ul>
              <div className="bulk-paste-example"><strong>Example</strong> <code>https://example.com/a, https://example.com/b</code></div>
            </div>
            <textarea id="bulk-paste-urls" rows="6" value={pastedUrls}
              aria-describedby="bulk-paste-hint" spellCheck={false} onChange={event => setPastedUrls(event.target.value)} />
          </div>}
        </section>
    </div>
    <div hidden={stage !== 0}>
      {format === 'url' && <ShortLinkDesigner options={share} batch paste={pasted}
        onChange={(key, value) => setShare(current => ({ ...current, [key]: value }))} />}
      {format === 'qrcode' && <QrDesigner batch style={style} setStyle={setStyle} />}
      {format === 'barcode' && <BarcodeDesigner batch style={style} setStyle={setStyle} />}
      <div className="bulk-setup-actions">
        <button type="button" className="primary" disabled={!rows.length || reading} onClick={() => setReview(true)}>
          {pasted ? 'Review pasted URLs' : 'Review rows'}
        </button>
      </div>
    </div>
    {stage > 0 && <section className="panel bulk-panel bulk-review">
      <div className="bulk-review-heading">
        <div>
          <h2>{finished ? 'Batch results' : results ? 'Creating ' + outputName : 'Review rows'}</h2>
          <p>{label} · {rows.length} {rows.length === 1 ? 'row' : 'rows'}</p>
        </div>
        <button type="button" disabled={stage === 2} onClick={() => { clearJob(format); setReview(false); }}>{finished ? "Set up another batch" : "Edit input and design"}</button>
      </div>
      {results && <div className="bulk-progress">
        <p role="status">{finished ? 'Complete' : 'Processing'} · {processed} of {rows.length} rows processed · {Math.floor(processed * 100 / rows.length)}%</p>
        <progress aria-label="Batch processing progress" max={rows.length} value={processed} />
      </div>}
      <ul className="bulk-summary" aria-label="Row summary">
        <li>{results ? `${processed - reused - failed} created` : `${newRows} new`}</li>
        {[...matchCounts].map(([status, count]) => <li key={status} className="bulk-match-count">{count} {status === 'Repeated row' ? (count === 1 ? 'repeated row' : 'repeated rows') : status.toLowerCase()}</li>)}
        {results && reused > 0 && <li>{reused} reused</li>}
        {(results ? failed : issues) > 0 && <li className="bulk-summary-issues">{results ? `${failed} failed` : `${issues} to fix`}</li>}
      </ul>
      <div className="bulk-table-wrap" ref={table} tabIndex={0} role="region" aria-label="Batch rows">
        <table className="bulk-table">
          <thead><tr><th scope="col">Row</th><th scope="col">Original URL</th><th scope="col">Title</th>
            {customEnding && <th scope="col">Custom ending</th>}
            <th scope="col">Status</th>
            {(results || matchCounts.size > 0) && <th scope="col">{results ? 'Output' : format === 'url' ? 'Existing short link' : 'Saved destination'}</th>}</tr></thead>
          <tbody>{rows.map((item, index) => {
            const complete = results && index < processed;
            const showError = Boolean(item.error) && (!results || complete);
            const status = !results ? item.error ? 'Needs attention' : item.match?.status || 'Ready'
              : complete ? item.error ? 'Failed' : item.reused ? 'Reused' : 'Created'
                : index === processed ? 'Processing' : 'Queued';
            const output = results ? item.item : item.match?.existing;
            const reason = results ? item.reason : item.match?.firstRow ? 'Same as row ' + item.match.firstRow + '.'
              : item.match?.existing ? (status === 'Already active' ? 'Same URL and settings.' : 'Same URL, different title or design.') : '';
            return <tr key={item.row} data-current={status === "Processing"}>
              <th scope="row">{item.row}</th><td>{item.url}</td><td>{item.item?.title || item.title || '—'}</td>
              {customEnding && <td>{item.customPath || '—'}</td>}
              <td><span className="bulk-status" data-error={showError} data-status={status}>{status}</span>
                {showError ? <small>{item.error}</small> : reason && <small>{reason}</small>}</td>
              {(results || matchCounts.size > 0) && <td>{output ? <>
                {format !== 'url' && <small>{output.title}</small>}
                <a href={output.address} target="_blank" rel="noopener noreferrer">{output.address}</a>
              </> : '—'}</td>}
            </tr>;
          })}</tbody>
        </table>
      </div>
      <div className="bulk-review-actions">
        {finished && <>
          {latest && <button className="primary" type="button" onClick={() => showHistory(latest.item, latest.reused)}>View history</button>}
          <button type="button" onClick={() => exportResults(rows)}>Download results CSV</button>
        </>}
        {!results && <>
        {matchCounts.size > 0 && <label className="bulk-skip-matches"><input type="checkbox" checked={skipMatches} onChange={event => setSkipMatches(event.target.checked)} /> Skip existing items</label>}
        <button type="button" className="primary" disabled={!ready || (skipMatches && ready <= [...matchCounts.values()].reduce((sum, n) => sum + n, 0))} onClick={() => {
          const toCreate = skipMatches ? rows.filter(row => !row.error && !row.match?.existing && !row.match?.firstRow) : rows;
          checkDuplicates(format, toCreate, decision => startJob(format, toCreate, decision), true);
        }}>
          {matchCounts.size ? 'Review matches' : 'Create ' + ready + ' ' + (ready === 1 ? outputName.slice(0, -1) : outputName)}
        </button></>}
        <p className="bulk-preview-note">{results ? 'Completed items are saved in this browser.' : 'Rows with errors will be skipped.'}</p>
      </div>
    </section>}
  </div>;
}
