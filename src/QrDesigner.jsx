import React, { useId } from 'react';
import { CaptionThumbnail, FrameThumbnail, qrGroups as groups } from './CodeDesign';
import { QrSample } from './CodeSamples';

export function QrDesigner({ batch = false, style, setStyle, value }) {
  const id = useId();
  return <section className="qr-designer" aria-labelledby={id + '-title'}>
    <div className="qr-options">
      <h2 id={id + '-title'}>{batch ? 'Design the QR code batch' : 'Design your QR code'}</h2>
      {batch && <p className="share-title-note">These options apply to every code in this batch.</p>}
      {!batch && <label className="share-field link-title-field">QR code name (optional)
        <input maxLength={80} placeholder="e.g. Summer Event" value={style.title || ''}
          onChange={event => setStyle({ ...style, title: event.target.value })} />
      </label>}
      <div className="qr-groups">
        {groups.map(([key, heading, choices]) => <fieldset className="qr-group" key={key}>
          <legend>{heading}</legend>
          <div className="qr-choices">
            {choices.map(([value, label]) => <label key={value} className={['caption', 'frame'].includes(key) ? 'qr-choice qr-thumbnail-choice' : 'qr-choice'}>
              <input className="sr-only" type="radio" name={id + key} checked={style[key] === value}
                onChange={() => setStyle(current => ({ ...current, [key]: value }))} />
              {key === 'caption' ? <><CaptionThumbnail variant={value} /><span className="sr-only">{label}</span></>
                : key === 'frame' ? <><FrameThumbnail variant={value} /><span className="sr-only">{label}</span></>
                : key === 'color' ? <><span className="qr-swatch" style={{ backgroundColor: value }} /><span className="sr-only">{label}</span></> : value === 'cat'
                ? <span className="kitty-choice">
                  <svg viewBox="0 0 20 20" width="19" height="19" aria-hidden="true">
                    <path d="M2 9V3l5 3a11 11 0 0 1 6 0l5-3v6a7 7 0 0 1 1 4c0 3-4 5-9 5s-9-2-9-5a7 7 0 0 1 1-4Z" fill="currentColor" />
                  </svg>
                  {label}
                </span> : label}
            </label>)}
          </div>
        </fieldset>)}
      </div>
    </div>
    <div className="qr-preview">
      <h3>{batch ? 'Sample preview' : 'Preview'}</h3>
      <QrSample style={style} value={value} />
      <p className="code-sample-note">Preview only. The saved QR image encodes a tracking link; currently the server applies the color but not the other design settings.</p>
    </div>
  </section>;
}
