import React, { useEffect, useRef, useState } from 'react';
import { IntegrationExample, TestPanel } from './IntegrationDemo';
import './integration-demo.css';
import { PageHeading } from './Dashboard';

const integrations = [
  {
    id: 'browser',
    name: 'Browser extension',
    description: 'Create a short link, QR code, or barcode from the page you’re viewing.',
    example: 'Found a backpack you like while shopping? Click LoafLink in the toolbar and send a short link to a friend.',
    icon: 'M4 5h16v14H4z M4 9h16 M8 7h.01 M11 7h.01 M9 14h6m-3-3v6',
    steps: [
      ['Install the extension', 'Find LoafLink in your browser’s extension store, add it, and pin it to the toolbar.'],
      ['Sign in once', 'Click the LoafLink icon, sign in to your LoafLink account, and allow the extension to create short links, QR codes, and barcodes.'],
      ['Open the page you want to share', 'Click the LoafLink icon again. Check that the address shown matches the page you opened.'],
      ['Choose what to create', 'Select Short link, QR code, or Barcode, then click Create. Copy the link or download the code. You can find it again in My Loaves.'],
    ],
  },
  {
    id: 'zapier',
    name: 'Zapier',
    description: 'Set a rule once. Each new row in a connected app can trigger LoafLink automatically.',
    example: 'Add a new coffee blend to Google Sheets. The short link appears beside it without uploading the sheet again.',
    icon: 'M13 2 5 13h6l-1 9 9-12h-6l1-8z',
    steps: [
      ['Prepare your spreadsheet', 'In Google Sheets, name a column URL and add one example link in a data row.', { label: 'Open Google Sheets', href: 'https://sheets.google.com/' }],
      ['Create a workflow in Zapier', 'Click Create to start a new automation (called a Zap). Choose Google Sheets as the app that starts it, select New Spreadsheet Row, and pick your spreadsheet and tab.', { label: 'Open Zapier workflows', href: 'https://zapier.com/app/assets/zaps' }],
      ['Tell Zapier what to do', 'Add LoafLink as the next step and choose Create Short Link, Create QR Code, or Create Barcode. Connect your LoafLink account, then select the spreadsheet’s URL column for Destination URL.'],
      ['Test and turn it on', 'Run a test with the example row and check that the new item appears in My Loaves. Publish the workflow so it runs when you add another row.'],
    ],
  },
];

// Each local account has independent demo connections. No external credentials are used.
function readConnection(key) {
  return JSON.parse(localStorage.getItem(key) || 'null');
}

function ConnectionDialog({ app, username, disconnect, onConfirm, onClose }) {
  const ref = useRef(null);
  const [error, setError] = useState('');
  useEffect(() => { ref.current.showModal(); }, []);
  function confirm() {
    try { onConfirm(); }
    catch { setError('Allow browser storage to update your demo connection.'); }
  }
  return <dialog className="connection-dialog" ref={ref} onCancel={onClose} aria-labelledby="connection-heading">
    <small>Local demo · @{username}</small>
    <h2 id="connection-heading">{disconnect ? 'Disconnect' : 'Connect'} {app.name}?</h2>
    {disconnect ? <p>This stops tests for this connection. Your saved links and codes will stay in history.</p> : <>
      <p>Allow this demo to create and save these items in your LoafLink account?</p>
      <ul><li>Short links</li><li>QR codes</li><li>Barcodes</li></ul>
      <p>The demo uses sample pages and local data. It cannot read your real browser tabs or spreadsheets.</p>
    </>}
    {error && <p role="alert" className="demo-error">{error}</p>}
    <div className="actions">
      <button type="button" onClick={onClose}>Cancel</button>
      <button type="button" className="primary" onClick={confirm}>{disconnect ? 'Disconnect' : 'Allow'}</button>
    </div>
  </dialog>;
}

export function Integrations({ account, showHistory }) {
  const keyFor = id => 'loaflink.demo.integration.v1.' + account.id + '.' + id;
  function load() {
    return Object.fromEntries(integrations.map(({ id }) => [id, readConnection(keyFor(id))]));
  }
  const [connections, setConnections] = useState(load);
  const [dialog, setDialog] = useState(null);
  const [panel, setPanel] = useState(null);
  const panelRef = useRef(null);
  const selected = integrations.find(app => app.id === panel?.id);

  useEffect(() => {
    function sync(event) {
      if (!event.key || integrations.some(app => keyFor(app.id) === event.key)) {
        setConnections(load());
        setDialog(null);
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [account.id]);

  useEffect(() => {
    if (panel) panelRef.current.scrollIntoView({ block: 'start' });
  }, [panel]);

  function save(id, data) {
    localStorage.setItem(keyFor(id), JSON.stringify(data));
    setConnections(current => ({ ...current, [id]: data }));
  }
  function toggle(id, view) {
    setPanel(panel?.id === id && panel.view === view ? null : { id, view });
  }
  function confirm() {
    const { id } = dialog;
    const previous = connections[id];
    const connected = !previous?.connected;
    save(id, { format: 'url', trigger: 'new', ...previous, connected });
    setDialog(null);
    setPanel(connected ? { id, view: 'test' } : null);
  }

  return <>
    <PageHeading title="Integrations" description="Local demo only. Test both tools in this browser without connecting to external services." />
    {dialog && <ConnectionDialog app={dialog} username={account.username}
      disconnect={connections[dialog.id]?.connected} onClose={() => setDialog(null)} onConfirm={confirm} />}
    <div className="integration-grid">
      {integrations.map(app => {
        const { id, name, description, example, icon } = app;
        const connection = connections[id];
        const connected = connection?.connected;
        const active = selected === app && panel?.view;
        return <section className="panel integration-card" key={id} aria-labelledby={id + '-integration-title'}>
          <div className="integration-card-heading">
            <span className="integration-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
                strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={icon} />
              </svg>
            </span>
            <h2 id={id + '-integration-title'}>{name}</h2>
            <span className="integration-status" data-connected={!!connected} role="status">
              {connected ? 'Connected' : connection ? 'Disconnected' : 'Not connected'}
            </span>
          </div>
          <p>{description}</p>
          <IntegrationExample id={id} text={example} />
          <div className="actions integration-actions">
            {connected && <button type="button" className="primary" aria-expanded={active === 'test'}
              onClick={() => toggle(id, 'test')}>{active === 'test' ? 'Hide test' : id === 'browser' ? 'Test extension' : 'Test workflow'}</button>}
            <button type="button" className={connected ? '' : 'primary'} onClick={() => setDialog(app)}>
              {connected ? 'Disconnect' : connection ? 'Reconnect' : 'Connect'}
            </button>
            <button type="button" className="text-button" aria-expanded={active === 'guide'}
              onClick={() => toggle(id, 'guide')}>{active === 'guide' ? 'Hide guide' : 'Setup guide'}</button>
          </div>
        </section>;
      })}
    </div>
    <div ref={panelRef}>
      {selected && panel.view === 'test' && connections[selected.id]?.connected &&
        <TestPanel key={selected.id} app={selected} connection={connections[selected.id]} isConnected={() => readConnection(keyFor(selected.id))?.connected}
          save={data => save(selected.id, data)} showHistory={showHistory} />}
      {selected && panel.view === 'guide' && <section className="panel integration-setup" aria-labelledby="integration-setup-title">
        <h2 id="integration-setup-title">{selected.name} setup</h2>
        <p>{selected.id === 'browser'
          ? 'Try it here: connect, choose a sample page and click the LoafLink toolbar button. Pick a format, customize it and click Create.'
          : 'Try it here: connect, select a sheet, match the columns and run a test. The result appears in the last column.'}</p>
        <details className="live-guide"><summary>Planned live setup</summary><ol>{selected.steps.map(([title, detail, link]) => <li key={title}>
          <strong>{title}</strong>
          <p>{detail}</p>
          {link && <a className="integration-step-link" href={link.href} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>}
        </li>)}</ol></details>
      </section>}
    </div>
  </>;
}
