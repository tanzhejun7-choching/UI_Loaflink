import React, { useRef, useState } from 'react';
import Papa from 'papaparse';
import { kinds } from './resources';
import { codeColors } from './CodeDesign';
import { SavedCode, downloadCode } from './CodeSamples';
import { ShortLinkDesigner, defaultShareOptions, LinkIcon } from './ShortLinkOptions';
import { QrDesigner } from './QrDesigner';
import { BarcodeDesigner } from './BarcodeDesigner';
import { useDuplicatePrompt } from './DuplicatePrompt';
import { createItem, designDefaults, destination, useHistoryItems, validate } from './localDemo';
import { download } from './sheets';

const pages = [
  ['Daypack', 'https://example.com/daypack', '#ffae60'],
  ['Travel pack', 'https://example.com/travel-pack', '#62bfb0'],
  ['Mini backpack', 'https://example.com/mini-pack', '#91b9ec'],
];

function Backpack({ color = pages[0][2] }) {
  return <svg viewBox="0 0 96 88" width="80" aria-hidden="true">
    <ellipse cx="48" cy="81" rx="33" ry="4" fill="#eddbc7"/>
    <g stroke="#593122" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M38 16V9Q48 1 58 9V16M25 49Q10 48 15 69L25 72M71 49Q86 48 81 69L71 72" fill="#91cdc0"/>
      <path d="M19 69L22 36C25 4 71 4 74 36L77 69Q78 80 66 80H30Q18 80 19 69Z" fill={color}/>
      <path d="M28 43C27 11 69 11 68 43M65 36V44" fill="none"/>
      <path d="M48 26L55 33L48 40L41 33Z" fill="#fff4db" strokeWidth="2"/>
      <rect x="28" y="47" width="40" height="25" rx="7" fill="#fff0ce"/>
      <path d="M29 55H67M38 55V60" fill="none"/>
    </g>
  </svg>;
}

export function IntegrationExample({ id, text }) {
  return <figure className="integration-example">
    <div className="demo-scene" aria-hidden="true">
      {id === 'browser' ? <>
        <div className="mini-window">
          <div><i/><i/><i/><span>example.com/daypack</span><LinkIcon /></div>
          <section><Backpack /><b>Daypack</b></section>
        </div>
        <span className="scene-arrow">→</span>
        <div className="demo-chat"><span>To Sam</span><b>Like this one?<br /><u>loaf.link/bag</u></b></div>
      </> : <div className="mini-sheet">
        <b>Products</b>
        <table><thead><tr><th>Name</th><th>Product URL</th><th>Short link</th></tr></thead>
          <tbody>{['House', 'Decaf'].map(name => <tr key={name}>
            <td>{name}</td><td>example.com/{name.toLowerCase()}</td><td>loaf.link/{name === 'House' ? 'a2b' : 'f4k'}</td>
          </tr>)}</tbody></table>
      </div>}
    </div>
    <figcaption>{text}</figcaption>
  </figure>;
}

function Designer({ format, options, setOptions, url }) {
  if (format === 'url') return <ShortLinkDesigner options={options} destinationUrl={url}
    onChange={(key, value) => setOptions({ ...options, [key]: value })} />;
  const value = validate(format, url, options) ? undefined : new URL(destination(url)).href;
  const Code = format === 'qrcode' ? QrDesigner : BarcodeDesigner;
  return <Code style={options} value={value} setStyle={change =>
    setOptions(typeof change === 'function' ? change(options) : change)} />;
}

function Format({ format, change, label }) {
  return <label>{label}<select value={format} onChange={e => change(e.target.value)}>
    {Object.entries(kinds).map(([id, kind]) => <option key={id} value={id}>{kind.label}</option>)}
  </select></label>;
}

function Output({ item, showHistory, reused }) {
  const ref = useRef(null);
  const [copy, setCopy] = useState('Copy link');
  async function copyLink() {
    try {
      const title = item.design.copyFormat === 'title-link' && item.design.title ? item.title + ' ' : '';
      await navigator.clipboard.writeText(title + item.address);
      setCopy('Copied');
    } catch { setCopy('Select the link to copy it'); }
  }
  return <div ref={ref} className="integration-output">
    {item.type === 'url' ? <><a href={item.address} target="_blank" rel="noreferrer">{item.address}</a>
      <button type="button" onClick={copyLink}>{copy}</button></> : <>
      <SavedCode item={item} />
      <button type="button" onClick={() => downloadCode(ref.current.querySelector('svg'), item.type + '-' + item.id)}>Download SVG</button>
    </>}
    <button type="button" className="text-button" onClick={() => showHistory(item, reused)}>View history</button>
  </div>;
}

function Extension({ format, change, options, setOptions, run, showHistory, error, clearError }) {
  const [url, setUrl] = useState(pages[0][1]);
  const page = pages.find(entry => entry[1] === url);
  const [captured, setCaptured] = useState('');
  const [result, setResult] = useState(null);
  const popup = useRef(null);
  function open() {
    clearError();
    setResult(null);
    setCaptured(url.trim());
    popup.current.showModal();
  }
  return <>
    <h2 id="test-heading">Try the browser extension</h2>
    <p>Pick a sample page or edit its address. Click LoafLink in the toolbar to capture that URL.</p>
    <div className="sample-pages actions">{pages.map(([name, address]) =>
      <button type="button" key={address} aria-pressed={address === url} onClick={() => setUrl(address)}>{name}</button>)}</div>
    <div className="demo-browser">
      <div className="sample-toolbar">
        <input aria-label="Current page URL" value={url} onChange={e => setUrl(e.target.value)} />
        <button type="button" className="primary" disabled={!url.trim()} onClick={open}><LinkIcon /> LoafLink</button>
      </div>
      <div className="sample-page">{page && <Backpack color={page[2]} />}<h3>{page?.[0] || 'Custom page'}</h3></div>
    </div>
    <dialog className="extension-popup" ref={popup} aria-labelledby="popup-title">
      <div className="demo-heading"><h2 id="popup-title">LoafLink</h2>
        <button type="button" className="text-button" onClick={() => popup.current.close()}>Close</button></div>
      <p className="captured-url">{captured}</p>
      {result ? <>
        <h3 role="status">{result.reused ? 'Already saved' : 'Saved to history'}</h3>
        <Output {...result} showHistory={showHistory} />
        <button type="button" onClick={() => setResult(null)}>Create another</button>
      </> : <>
        <Format format={format} change={change} label="Output format" />
        <Designer {...{ format, options, setOptions }} url={captured} />
        <div className="extension-action">
          {error && <p role="alert" className="demo-error">{error}</p>}
          <button type="button" className="primary" onClick={() => run(captured, options, setResult)}>Create</button>
        </div>
      </>}
    </dialog>
  </>;
}

const books = {
  'Coffee shop': { Products: ['House blend', 'house', 'Decaf', 'decaf'], Menu: ['Breakfast', 'breakfast', 'Lunch', 'lunch'] },
  'Events': { Workshops: ['Coffee workshop', 'coffee', 'Latte art', 'latte'], Tickets: ['Day pass', 'day', 'Weekend pass', 'weekend'] },
};

function sampleRows(book, sheet) {
  const [a, x, b, y] = books[book][sheet];
  const base = 'https://example.com/' + sheet.toLowerCase() + '/';
  return [[a, base + x, base + x + '/info', ''], [b, base + y, base + y + '/info', '']];
}

function Workflow({ connection, update, format, change, options, setOptions, run, error, showHistory }) {
  const { book = 'Coffee shop', trigger, sheets = {} } = connection;
  const sheet = connection.sheet || Object.keys(books[book])[0];
  const key = book + '/' + sheet;
  const headers = [book === 'Events' ? 'Event name' : 'Product name', 'Page URL', 'Details URL', 'Ink color'];
  const history = useHistoryItems();
  const data = sheets[key] || {};
  const rows = data.rows || [];
  const { urlColumn = 1, titleColumn = 0, colorColumn = 3 } = data;
  const samples = sampleRows(book, sheet);
  const [edit, setEdit] = useState(null);
  const [index, setIndex] = useState(0);
  const [notice, setNotice] = useState('');
  const current = edit || (trigger === 'updated' ? rows[index]?.cells : null) || samples[rows.length % 2];
  const url = current[urlColumn];
  const showColor = format !== 'url';
  const inputs = showColor ? headers : headers.slice(0, 3);
  function saveSheet(patch) {
    return update({ sheets: { ...sheets, [key]: { ...data, ...patch } } });
  }
  function reset() { setEdit(null); setIndex(0); setNotice(''); }
  function template() {
    const csv = Papa.unparse([[...headers, 'LoafLink result'], ...samples.map(row => [...row, ''])]);
    download(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }), sheet + '-LoafLink.csv');
  }
  function submit() {
    const mapped = { ...options };
    if (titleColumn >= 0 && current[titleColumn].trim()) mapped.title = current[titleColumn].trim();
    if (showColor && colorColumn >= 0 && current[colorColumn].trim()) {
      const color = current[colorColumn].trim().toLowerCase();
      mapped.color = codeColors.find(([name]) => name.toLowerCase() === color)?.[1] || color;
    }
    run(url, mapped, result => {
      const next = rows.slice();
      const position = trigger === 'new' ? next.length : index;
      next[position] = { cells: current, id: result.item.id, reused: result.reused };
      if (!saveSheet({ rows: next })) return;
      setNotice('Row ' + (position + 2) + (result.reused ? ' updated with an existing result.' : ' saved and filled in.'));
      setEdit(null);
    });
  }
  function mapping(label, name, value, columns, optional = false) {
    return <label>{label}<select value={value} onChange={e => saveSheet({ [name]: Number(e.target.value) })}>
      {optional && <option value="-1">Use default</option>}
      {columns.map(i => <option key={i} value={i}>{headers[i]}</option>)}
    </select></label>;
  }
  return <>
    <div className="demo-heading"><h2 id="test-heading">Test a Zapier workflow</h2>
      <button type="button" onClick={template}>Download Sheets template (CSV)</button></div>
    <p>This local demo simulates Google Sheets. Run test sends one sample row through the workflow. No file upload is needed.</p>
    <h3>1. Choose a sheet and trigger</h3>
    <div className="integration-form">
      <label>Spreadsheet<select value={book} onChange={e => {
        const book = e.target.value;
        reset(); update({ book, sheet: Object.keys(books[book])[0] });
      }}>{Object.keys(books).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Worksheet<select value={sheet} onChange={e => { reset(); update({ sheet: e.target.value }); }}>
        {Object.keys(books[book]).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Trigger<select value={trigger} onChange={e => { reset(); update({ trigger: e.target.value }); }}>
        <option value="new">New row</option><option value="updated">Updated row</option>
      </select></label>
      <Format label="Create" format={format} change={change} />
    </div>
    <h3>2. Match the columns</h3>
    <div className="integration-form">
      {mapping('Destination URL', 'urlColumn', urlColumn, [1, 2])}
      {mapping('Title', 'titleColumn', titleColumn, [0, 1, 2], true)}
      {showColor && mapping('Ink color', 'colorColumn', colorColumn, [3], true)}
    </div>
    <details className="workflow-defaults">
      <summary>Customize defaults and preview</summary>
      <p>Filled cells override the defaults. Leave a cell blank to use the design below.</p>
      <Designer {...{ format, options, setOptions, url }} />
    </details>
    <h3>3. {trigger === 'new' ? 'Add a row' : 'Update a row'}</h3>
    {trigger === 'updated' && rows.length > 0 && <label className="row-selector">Row to update
      <select value={index} onChange={e => { setIndex(Number(e.target.value)); setEdit(null); setNotice(''); }}>
        {rows.map((row, i) => <option key={i} value={i}>{i + 2} · {row.cells[0]}</option>)}
      </select></label>}
    <div className="integration-form">
      {inputs.map((heading, i) => <label key={heading}>{heading}
        {i === 3 ? <select value={current[i]} onChange={e => setEdit([...current.slice(0, 3), e.target.value])}>
          <option value="">Default</option>{codeColors.map(([name]) => <option key={name}>{name}</option>)}
        </select> : <input value={current[i]} onChange={e => setEdit(current.map((v, n) => i === n ? e.target.value : v))} />}
      </label>)}
    </div>
    <p className="mapped-url">Destination URL · {url || 'Enter a URL in ' + headers[urlColumn]}</p>
    <div className="actions"><button type="button" className="primary" onClick={submit}>Run test</button>
      {notice && <strong role="status">{notice}</strong>}</div>
    {error && <p className="demo-error" role="alert">{error}</p>}
    <div className="sheet-preview"><table aria-label="Simulated Google Sheets results">
      <thead><tr><th>#</th>{headers.map(label => <th key={label}>{label}</th>)}<th>LoafLink result</th></tr></thead>
      <tbody>{rows.length === 0 && <tr><td colSpan="6">Run a test to fill in the result column.</td></tr>}
        {rows.map((row, i) => {
          const item = history.find(entry => entry.id === row.id);
          return <tr key={i}><th>{i + 2}</th>{row.cells.map((cell, n) => <td key={n}>{cell || '—'}</td>)}
            <td>{item && (!item.is_active || item.archived_at) ? 'Inactive' : item ? <Output key={item.id} item={item} reused={row.reused} showHistory={showHistory} /> : 'Result unavailable'}</td></tr>;
        })}</tbody>
    </table></div>
  </>;
}

export function TestPanel({ app, connection, isConnected, save, showHistory }) {
  const [error, setError] = useState('');
  const [check, prompt] = useDuplicatePrompt();
  const { format, designs = {} } = connection;
  const options = designs[format] || (format === 'url' ? defaultShareOptions : designDefaults(format));
  function update(changes) {
    try {
      if (!isConnected()) throw new Error('Reconnect to run a test.');
      save({ ...connection, ...changes });
      setError('');
      return true;
    } catch (err) {
      setError(err.name === 'QuotaExceededError' ? 'Browser storage is full. Check your history before retrying.' : err.message);
      return false;
    }
  }
  function run(url, options, complete) {
    setError('');
    try {
      check(format, [{ url, options }], decision => {
        if (!isConnected()) throw new Error('Reconnect to run a test.');
        complete(createItem(format, url, options, decision));
      });
    } catch (err) { setError(err.message); }
  }
  const Demo = app.id === 'browser' ? Extension : Workflow;
  return <section className="panel integration-setup demo-panel" id="integration-test" aria-labelledby="test-heading">
    {prompt}
    <Demo {...{ connection, update, format, options, run, error, showHistory }}
      change={format => update({ format })} clearError={() => setError('')}
      setOptions={options => update({ designs: { ...designs, [format]: options } })} />
  </section>;
}
