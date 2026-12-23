import React, { useId } from 'react';
import { CaptionThumbnail, FrameThumbnail, barcodeGroups as groups } from './CodeDesign';
import { BarcodeSample } from './CodeSamples';

export function BarcodeDesigner({ batch = false, style, setStyle, value }) {
  const id = useId();
  const customText = style.customText;
  function changeText(event) {
    const text = event.target.value;
    setStyle(current => ({ ...current, customText: text,
      caption: text.trim() && current.caption === 'none' ? 'text' : current.caption }));
  }

  return <section className="qr-designer barcode-designer" aria-labelledby={id + '-title'}>
    <div className="qr-options">
      <h2 id={id + '-title'}>{batch ? 'Design the barcode batch' : 'Design your barcode'}</h2>
      {batch && <p className="share-title-note">These options apply to every code in this batch.</p>}
      {!batch && <>
        <label className="share-field link-title-field">
          Barcode name (optional)
          <input name="title" value={style.title || ''} onChange={event => setStyle({ ...style, title: event.target.value })} type="text" maxLength={80} placeholder="e.g. Summer Event"
            aria-describedby={id + '-name-note'} />
        </label>
        <p id={id + '-name-note'} className="share-title-note">
          Helps you find this barcode in My Loaves and identify its scans in Analytics.
        </p>
      </>}
      <div className="qr-groups">
        {groups.map(([key, heading, choices]) => <fieldset className="qr-group" key={key}>
          <legend>{heading}</legend>
          <div className="qr-choices">
            {choices.map(([value, label]) => {
              const Thumbnail = key === 'frame' ? FrameThumbnail : key === 'caption' ? CaptionThumbnail : null;
              return <label key={value} className={Thumbnail ? 'qr-choice qr-thumbnail-choice' : 'qr-choice'}>
                <input className="sr-only" type="radio" name={id + key} checked={style[key] === value}
                  onChange={() => setStyle(current => ({ ...current, [key]: value }))} />
                {Thumbnail ? <><Thumbnail variant={value} barcode /><span className="sr-only">{label}</span></>
                  : key === 'color' ? <><span className="qr-swatch" style={{ backgroundColor: value }} /><span className="sr-only">{label}</span></>
                  : label}
              </label>;
            })}
          </div>
        </fieldset>)}
      </div>
      {!batch && <p className="share-title-note barcode-caption-example">For example: “Scan me”.</p>}
      <label className="barcode-caption-label">
        Custom caption
        <input type="text" maxLength="20" value={customText} onChange={changeText}
          aria-describedby={id + '-caption-note'} />
      </label>
      <p id={id + '-caption-note'} className="share-title-note">Text shown on the barcode image.</p>
    </div>
    <div className="qr-preview">
      <h3>{batch ? 'Sample preview' : 'Preview'}</h3>
      <BarcodeSample style={style} value={value} customText={customText} />
      <p className="code-sample-note">{value ? 'Encodes your destination URL.' : 'Style sample using a fixed example URL.'}</p>
    </div>
  </section>;
}
