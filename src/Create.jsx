import React, { useState } from 'react';
import { BarcodeDesigner } from './BarcodeDesigner';
import { BulkUpload } from './BulkUpload';
import { defaultShareOptions, LinkIcon, ShortLinkDesigner } from './ShortLinkOptions';
import { QrDesigner } from './QrDesigner';
import { destination, designDefaults, validate } from './localDemo';
import { creationPaths } from './resources';

const assets = '/assets/';
const placeholders = {
  url: 'Paste your long URL here',
  qrcode: 'Paste a URL for your QR code',
  barcode: 'Paste a URL for your barcode',
};
const expressions = {
  short: 'cat-short-soft-outline.png',
  barcode: 'cat-barcode-bold.png',
  qrcode: 'cat-qrcode-matched.png',
  lost: 'cat-lost.png',
};
const logoLinkOutline = 'M344 228C369 214 398 221 413 244C429 266 423 290 405 308L341 356C319 371 291 367 273 348C254 327 255 299 279 276Z';

export function PawIcon() {
  return <svg viewBox="0 0 32 30" fill="currentColor" aria-hidden="true">
    <ellipse cx="5" cy="11" rx="3.3" ry="4.6" transform="rotate(-23 5 11)" />
    <ellipse cx="12" cy="6" rx="3.4" ry="4.8" transform="rotate(-12 12 6)" />
    <ellipse cx="21" cy="6" rx="3.4" ry="4.8" transform="rotate(12 21 6)" />
    <ellipse cx="28" cy="11" rx="3.3" ry="4.6" transform="rotate(23 28 11)" />
    <path d="M16.5 12.8c-5.2 0-5.7 3.5-8.6 6.7-3.7 4.2-1.8 8.8 3.3 8.8 2 0 3.3-1.3 5.3-1.3s3.2 1.3 5.3 1.3c5 0 7-4.6 3.2-8.8-2.8-3.2-3.4-6.7-8.5-6.7Z" />
  </svg>;
}

function Mascot({ expression }) {
  return <div className="mascot-frame" aria-hidden="true">
    {Object.keys(expressions).map(state =>
      <img key={state} className={'mascot mascot-' + (expression === 'idle' && state === 'short' ? 'idle' : state)}
        data-visible={state === expression || (state === 'short' && expression === 'idle')}
        src={assets + expressions[state]} alt="" width={state === 'qrcode' ? 1308 : 1254} height={state === 'qrcode' ? 1202 : 1254} />
    )}
    {expression === 'idle' && (
      <svg className="mascot-link-badge" viewBox="251 212 181 162">
        <defs>
          <clipPath id="mascot-logo-link-crop"><path d={logoLinkOutline} /></clipPath>
        </defs>
        <image href={assets + 'loaflink-logo-cat-tight.png'} width="495" height="410"
          clipPath="url(#mascot-logo-link-crop)" />
        <path d={logoLinkOutline} fill="none" stroke="currentColor" strokeWidth="10" strokeLinejoin="round" />
      </svg>
    )}
  </div>;
}

export function CreationArtwork({ type }) {
  return <div className="landing-artwork" aria-hidden="true">
    <img className="landing-long-cat" src={assets + 'cat-long.png'} alt="" width="2172" height="724" />
    <svg className="loaf-arrow" viewBox="0 0 120 46" fill="none">
      <path d="M5 40C33 14 67 8 102 25" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      <path d="m94 8 23 22-31 8Z" fill="currentColor" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
    </svg>
    <Mascot expression={type === 'url' ? 'idle' : type} />
  </div>;
}

export function Create({ createSingle, type, bulk, onModeChange, initialDraft, showHistory }) {
  const [target, setTarget] = useState(initialDraft.target);
  const [share, setShare] = useState(defaultShareOptions);
  const [style, setStyle] = useState(() => designDefaults(type));
  const [error, setError] = useState('');
  const options = type === 'url' ? share : style;
  const value = !validate(type, target.trim(), options) ? new URL(destination(target)).href : undefined;

  async function submit(event) {
    event.preventDefault();
    try {
      await createSingle(type, target, options);
    } catch (err) { setError(err.message); }
  }

  const { single, bulk: batchPath, label } = creationPaths[type];
  const formatName = type === 'qrcode' ? 'QR code' : label.toLowerCase();

  return <section className="loaf-hero" aria-labelledby="hero-title">
    <h1 id="hero-title" className="sr-only">{bulk ? `${label} Bulk Upload` : `Create a ${label}`}</h1>
    <div className="loaf-form">
      <nav className="create-tabs" aria-label="Creation mode">
        <a href={single} aria-current={!bulk ? 'page' : undefined} onClick={event => onModeChange(event, single)}>
          <LinkIcon />
          Single URL
        </a>
        <a href={batchPath} aria-current={bulk ? 'page' : undefined} onClick={event => onModeChange(event, batchPath)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
            strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 16V5m-4 4 4-4 4 4M4 16v4h16v-4" />
          </svg>
          Bulk upload
        </a>
      </nav>
      <div className="create-tab-panel">
        <div hidden={bulk}>
          <form noValidate onSubmit={submit} onChange={() => setError('')}>
            <label className="sr-only" htmlFor="destination">Destination URL</label>
            <div className="form-row">
              <div className="url-control">
                <LinkIcon />
                <input id="destination" type="url" autoCapitalize="none" autoComplete="url" spellCheck={false}
                  placeholder={placeholders[type]} value={target} aria-describedby="destination-example creation-preview-note"
                  onChange={event => setTarget(event.target.value)} />
              </div>
              <button className="primary shorten" type="submit">
                {type === 'url' ? 'Shorten link' : 'Create ' + formatName}
              </button>
            </div>
            <p id="destination-example" className="destination-example">
              Example: https://example.com/my-page
            </p>
            <p id="creation-preview-note" className="destination-example">{type === 'url' ? 'Your link is saved to your account.' : 'Saved to your account. Scans use the tracking link.'}</p>
            {error && <p className="demo-error" role="alert">{error}</p>}
            {type === 'url' && <ShortLinkDesigner options={share}
              onChange={(key, value) => setShare(current => ({ ...current, [key]: value }))} />}
          </form>
          {type === 'qrcode' && <QrDesigner {...{style, setStyle, value}} />}
          {type === 'barcode' && <BarcodeDesigner {...{style, setStyle, value}} />}
        </div>
        <div hidden={!bulk}>
          <p className="destination-example">Bulk upload is a local demo and does not create backend records.</p><BulkUpload format={type} showHistory={showHistory} />
        </div>
      </div>
    </div>
  </section>;
}

export function Lost({ goHome }) {
  return <section className="lost">
    <Mascot expression="lost" />
    <h1>Oops! This loaf got lost.</h1>
    <a className="button primary" href="/" onClick={goHome}>Take me home</a>
  </section>;
}
