import React, { useEffect, useRef, useState } from 'react';
import { findDuplicates } from './localDemo';
import { kinds } from './resources';
import { qrGroups, barcodeGroups } from './CodeDesign';

export function useDuplicatePrompt() {
  const [pending, setPending] = useState(null);
  function check(type, rows, proceed, batch = false) {
    const result = findDuplicates(type, rows);
    if (!result.matches.length && !result.repeats && !result.similar.length && !result.variants) return proceed();
    setPending({ type, ...result, proceed, batch });
  }
  const dialog = pending && <DuplicatePrompt {...pending} close={() => setPending(null)} />;
  return [check, dialog];
}

function titleOf({ design, url }) {
  return design.title?.trim() || new URL(url).hostname;
}

function settings(item) {
  const { type, design, pathStyle, code } = item;
  const fields = { Title: titleOf(item) };
  if (type === 'url') {
    const styles = { automatic: 'Auto-generated', title: 'From link title', destination: 'From destination URL', custom: 'Custom ending' };
    fields['Link ending'] = styles[pathStyle];
    fields['Short code'] = code || (pathStyle === 'custom' ? design.customPath.trim() : 'Assigned on creation');
    fields['Copy format'] = design.copyFormat === 'title-link' ? 'Title and link' : 'Link only';
  } else {
    const groups = type === 'qrcode' ? qrGroups : barcodeGroups;
    for (const [key, label, choices] of groups) {
      fields[key === 'caption' ? 'Caption style' : label] = choices.find(([value]) => value === design[key])?.[1];
    }
    if (type === 'barcode' && design.caption !== 'none') fields['Caption text'] = design.customText.trim() || 'Scan me';
  }
  return fields;
}

function VersionTable({ saved, request }) {
  const versions = request ? [saved, request] : [saved];
  const values = versions.map(settings);
  const labels = [...new Set(values.flatMap(Object.keys))];
  return <table className="version-table" aria-label="Design settings">
    <thead><tr><th scope="col">Setting</th><th scope="col">Saved</th>{request && <th scope="col">New</th>}</tr></thead>
    <tbody>{labels.map(label => {
      // A pending automatic code is not a change to the user's settings.
      const pendingCode = label === 'Short code' && request?.pathStyle !== 'custom';
      const changed = request && !pendingCode && values[0][label] !== values[1][label];
      return <tr key={label} className={changed ? 'setting-changed' : undefined}>
        <th scope="row">{label}:</th>
        {versions.map((version, index) => <td key={index}>
          {label === 'Ink color' && <span aria-hidden="true" className="ink-dot" style={{ backgroundColor: version.design.color }} />}
          {values[index][label] || '—'}
        </td>)}
      </tr>;
    })}</tbody>
  </table>;
}

function DuplicatePrompt({ type, matches, repeats, hasMultiple, similar, variants, proceed, close, batch }) {
  const dialog = useRef(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(new Map());
  const single = similar.length === 1 && !matches.length;
  const conflict = single && similar[0].collision;
  const mixed = !single && similar.length > 0;
  const [replaceExact, setReplaceExact] = useState(false);
  useEffect(() => { dialog.current.showModal(); }, []);

  function choose(replace) {
    try {
      const versions = new Map(selected);
      if (single) {
        const { key, choices } = similar[0];
        if (replace) versions.set(key, selected.get(key) || choices[0].id);
        else versions.clear();
      }
      const exact = new Set((mixed ? replaceExact : replace) ? matches.map(item => item.id) : []);
      proceed({ exact, versions });
      close();
    } catch (err) { setError(err.message); }
  }

  return <dialog className="duplicate-prompt" ref={dialog} onCancel={close} aria-labelledby="duplicate-title">
    <h2 id="duplicate-title">{batch ? 'Review matching URLs' : single ? 'You’ve used this URL before' : kinds[type].label + ' already exists'}</h2>
    {matches.length > 0 && <>
      <p>{batch ? matches.length + ' active ' + (matches.length === 1 ? 'item matches' : 'items match') +
        ' the URLs and settings in this batch.' : 'You already have an active item with this URL and the same settings.'}</p>
      <ul className="version-list">{matches.map(item => <li key={item.id}><strong>{item.url}</strong><VersionTable saved={item} /></li>)}</ul>
      {hasMultiple && <p>Keeping existing items keeps only the newest identical record active.</p>}
      {mixed && <label><input type="checkbox" checked={replaceExact} onChange={e => setReplaceExact(e.target.checked)} /> Replace exact matches instead of reusing them</label>}
    </>}
    {similar.length > 0 && <>
      <p>{type === 'url' ? 'A short link already points to this URL.' : 'The new and saved codes open the same URL.'}
        {' '}The title or settings differ.</p>
      <ul className="version-list">{similar.map(({ key, request, row, choices, saved, collision }) => {
        const current = choices.find(item => item.id === selected.get(key)) || choices[0] || saved[0];
        return <li key={key}>
          <strong>{batch && 'Row ' + row + ' · '}{request.url}</strong>
          <VersionTable saved={current} request={request} />
          {((single && choices.length > 1) || (mixed && choices.length > 0)) &&
            <label>{single ? 'Version to replace' : 'Action'}
              <select value={selected.get(key) || (single ? choices[0].id : '')}
                onChange={event => {
                  const next = new Map(selected);
                  if (event.target.value) next.set(key, event.target.value);
                  else next.delete(key);
                  setSelected(next);
                }}>
                {!single && <option value="">{collision ? 'Choose an action' : 'Continue and keep both'}</option>}
                {choices.map((item, index) => <option key={item.id} value={item.id}
                  disabled={[...selected].some(([other, id]) => other !== key && id === item.id)}>
                  {mixed ? 'Replace version ' : 'Version '}{index + 1} · {titleOf(item)}
                </option>)}
              </select>
            </label>}
          {collision && <p>{choices.length ? 'This ending is already in use. Replace the saved link or change the ending to keep both.' :
            'Another row uses this ending. Edit the batch to give each version a unique ending.'}</p>}
        </li>;
      })}</ul>
      {single && !conflict && <p>Continue to keep both versions active, or replace the saved version.</p>}
    </>}
    {(matches.length > 0 || similar.length > 0) && <small>Replaced items stay in history as inactive.
      {type !== 'url' ? ' Previously downloaded images will still scan.' : ' Reusing a custom ending keeps the same address.'}</small>}
    {variants > 0 && <p>This batch includes different versions of the same URL. Each distinct version will be processed separately.</p>}
    {repeats > 0 && <p>{repeats} repeated {repeats === 1 ? 'row' : 'rows'} in this batch will reuse the first matching result.</p>}
    {error && <p role="alert" className="demo-error">{error}</p>}
    <div>
      <button type="button" className="text-button" onClick={close}>Cancel</button>
      {!conflict && <button type="button" className="primary" onClick={() => choose(false)}
        disabled={mixed && similar.some(entry => entry.collision && !selected.has(entry.key))}>
        {mixed ? 'Apply and continue' : matches.length ? 'Keep existing' : 'Continue'}
      </button>}
      {!mixed && (matches.length > 0 || single) && <button type="button" onClick={() => choose(true)}>Deactivate and replace</button>}
    </div>
  </dialog>;
}
