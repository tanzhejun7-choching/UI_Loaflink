import React, { useState } from "react";
import { destination, validUrl } from "./localDemo";
import { creationPaths, kinds } from "./resources";
import { CreationArtwork } from "./Create";

const actions = {
  url: "Create a short link",
  qrcode: "Create a QR code",
  barcode: "Create a barcode",
};

function QuickCreate({ follow, draft, setDraft, onCreate, showGuide = false, showBulkHint = false }) {
  const { type, target } = draft;
  const { bulk } = creationPaths[type];
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const url = destination(target);
    if (!validUrl(url)) {
      setError("Enter a complete URL beginning with https:// or http://.");
      return;
    }
    try { await onCreate({ type, target: url }); }
    catch (err) { setError(err.message); }
  }

  return (
    <form className="landing-create" onSubmit={submit} noValidate>
      <fieldset>
        <legend className="sr-only">Output format</legend>
        {Object.entries(kinds).map(([value, { label }]) => (
          <label key={value}>
            <input type="radio" name="landing-format" value={value} checked={type === value}
              onChange={() => setDraft({ type: value, target })} />
            {label}
          </label>
        ))}
      </fieldset>
      <label htmlFor="landing-url">Destination URL</label>
      <input id="landing-url" type="url" required placeholder="https://example.com"
        value={target} aria-invalid={error ? true : undefined}
        aria-describedby={error ? "landing-url-error" : undefined}
        onChange={(event) => {
          setDraft({ type, target: event.target.value });
          setError("");
        }} />
      {error && <p id="landing-url-error" role="alert">{error}</p>}
      <div className="landing-actions">
        <button className="primary" type="submit">{actions[type]}</button>
        <a className="button" href={bulk} onClick={(event) => follow(event, bulk)}
          aria-describedby={showBulkHint ? "home-bulk-hint" : undefined}>Bulk Upload</a>
        {showBulkHint && <small id="home-bulk-hint">Upload a CSV or Excel file, or paste multiple URLs.</small>}
        {showGuide && <a href="/how-it-works" onClick={(event) => follow(event, "/how-it-works")}>How It Works</a>}
      </div>
    </form>
  );
}

export function Home(props) {
  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-content">
        <h1 id="landing-title">Make every link easy to share.</h1>
        <p className="landing-summary">
          <span>Create short links, QR codes, and barcodes.</span>
          <span>Share them anywhere and see what gets clicked or scanned.</span>
        </p>
        <QuickCreate {...props} showGuide />
        <CreationArtwork type={props.draft.type} />
      </div>
    </section>
  );
}

export function WorkspaceHome({ follow, draft, setDraft, onCreate }) {
  return (
    <section className="workspace-quick-create" aria-labelledby="workspace-home-title">
      <div className="workspace-heading">
        <div>
          <h1 id="workspace-home-title">Make every link easy to share.</h1>
          <p>Choose a format and enter a destination URL.</p>
        </div>
      </div>
      <QuickCreate follow={follow} draft={draft} setDraft={setDraft} onCreate={onCreate} showBulkHint />
    </section>
  );
}
