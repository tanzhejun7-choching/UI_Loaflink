import React, { useId } from 'react';

export const defaultShareOptions = {
  title: '',
  domain: '',
  pathStyle: 'automatic',
  customPath: '',
  copyFormat: 'link',
};

export function LinkIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M10 13a4.5 4.5 0 0 0 6.4 0l3.1-3.1a4.5 4.5 0 0 0-6.4-6.4l-1.8 1.8m2.7 5.7a4.5 4.5 0 0 0-6.4 0l-3.1 3.1a4.5 4.5 0 0 0 6.4 6.4l1.8-1.8" />
  </svg>;
}

function ShortLinkOptions({ options, onChange, batch, paste }) {
  const noteId = useId();
  return <div className="qr-options short-link-options">
    <h2>{batch ? 'Customize batch short links' : 'Customize your short link'}</h2>
    <label className="share-field link-title-field">
      {batch ? 'Default link title (optional)' : 'Link title (optional)'}
      <input value={options.title} maxLength={80} placeholder="e.g. My Website"
        aria-describedby={noteId} onChange={event => onChange('title', event.target.value)} />
    </label>
    <p id={noteId} className="share-title-note">
      {batch ? 'Used for rows without a title.' : 'Helps you recognize this link in My Loaves.'}
    </p>
    <div className="share-address-fields">
      <label className="share-field">
        Preview domain
        <input value={options.domain} maxLength={253} placeholder="loaf.link" autoCapitalize="none"
          spellCheck={false} onChange={event => onChange('domain', event.target.value)} />
      </label>
      <label className="share-field">
        Link ending
        <select value={options.pathStyle} onChange={event => onChange('pathStyle', event.target.value)}>
          <option value="automatic">Auto-generated</option>
          <option value="title">From link title</option>
          <option value="destination">From destination URL</option>
          <option value="custom">Custom ending</option>
        </select>
      </label>
    </div>
    {options.pathStyle === 'custom' && (batch
      ? <p className="share-address-note">{paste
        ? 'Paste a unique custom ending after each URL, separated from the URL by a tab.'
        : <>Add a unique <code>custom_path</code> to each row in your spreadsheet.</>}</p>
      : <label className="share-field share-custom-path">
      Custom ending
      <input value={options.customPath} maxLength={64} placeholder="e.g. my-website" autoCapitalize="none"
        spellCheck={false} onChange={event => onChange('customPath', event.target.value)} />
    </label>)}
    <p className="share-address-note">The domain is for preview only. Demo links open in this browser.</p>
  </div>;
}

export function ShortLinkDesigner({ options, onChange, destinationUrl, batch = false, paste = false }) {
  const previewId = useId();
  const sampleEndings = { automatic: 'abc123', title: 'my-website', destination: 'about', custom: 'my-link' };
  if (destinationUrl) {
    const slug = text => text.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 64).replace(/^-|-$/g, '') || '…';
    sampleEndings.title = slug(options.title);
    const address = /^www\./i.test(destinationUrl) ? 'https://' + destinationUrl : destinationUrl;
    const target = URL.canParse(address) ? new URL(address) : null;
    sampleEndings.destination = target ? slug(target.pathname.split('/').filter(Boolean).pop() || target.hostname) : '…';
  }
  const previewTitle = options.title.trim() || (batch ? 'My Website' : '');
  const sampleLink = batch
    ? `${options.domain.trim() || 'loaf.link'}/${sampleEndings[options.pathStyle]}`
    : (options.domain.trim() || 'loaf.link') + '/' + (options.pathStyle === 'custom' ? options.customPath || '…' : sampleEndings[options.pathStyle]);

  return <div className="qr-designer short-link-designer">
    <ShortLinkOptions options={options} onChange={onChange} batch={batch} paste={paste} />
    <section className="qr-preview short-link-preview" aria-labelledby={previewId}>
      <h3 id={previewId}>Sharing preview</h3>
      <label className="share-field share-copy-format">
        Copy format
        <select value={options.copyFormat} onChange={event => onChange('copyFormat', event.target.value)}>
          <option value="link">Link only</option>
          <option value="title-link">Title and link</option>
        </select>
      </label>
      <div className="tiny-link share-card">
        <span className="share-card-icon"><LinkIcon /></span>
        <div className="share-card-content">
          {options.copyFormat === 'title-link' && previewTitle && <p className="share-card-title">{previewTitle}</p>}
          <span className="short-link-sample">{sampleLink}</span>
        </div>
      </div>
      {batch && <p className="code-sample-note">Example only. Each input URL will have its own result.</p>}
    </section>
  </div>;
}
