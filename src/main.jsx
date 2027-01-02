import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { authenticate, currentAccount, googleSession, loadGoogleProfile, logoutGoogle, restoreSession, signOut, startGoogleSession, updateGoogleProfile } from "./localAuth";
import { createResource, resourceId } from "./apiResources";
import { ResourceHistory } from "./ResourceHistory";
import { GoogleSignIn } from "./GoogleSignIn";
import { resetJobs } from "./batch";
import { resolveLocalLink } from "./localDemo";
import {
  Analytics,
  AnalyticsNavigation,
  analyticsPaths,
  MascotPalette,
} from "./Dashboard";
import { Home, WorkspaceHome } from "./Home";
import { HowItWorks } from "./HowItWorks";
import { Integrations } from "./Integrations";
import { Create, Lost, PawIcon } from "./Create";
import { creationPaths, historyPaths } from "./resources";

function Account({ profileData, register, switchMode, onLogin, onLogout, onSave }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setMessage("");
    setBusy(true);
    try {
      const data = new FormData(form);
      if (profileData) {
        onSave(await updateGoogleProfile(data));
        setMessage("Profile saved.");
      } else {
        const account = await authenticate(data, register);
        if (form.isConnected) onLogin(account);
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  if (profileData) {
    return (
      <>
        <h1>Your account</h1>
        <section className="panel account profile-account">
          <form onSubmit={submit}>
            <div className="profile-header">
              <div>
                <h2>{profileData.username}</h2>
                <p>
                  @{profileData.username} · {profileData.provider === 'google' ? "Google account" : "LoafLink account"}
                </p>
                {profileData.is_verified && (
                  <span className="profile-status">Verified account</span>
                )}
              </div>
            </div>

            <fieldset className="profile-section">
              <legend>Account</legend>
              <p className="profile-section-description">
                Your username cannot be changed.
              </p>
              <div className="profile-grid">
                <label>
                  Username
                  <input
                    readOnly
                    name="username"
                    autoComplete="username"
                    defaultValue={profileData.username}
                  />
                </label>
                <label>
                  Email <small>(Cannot be changed once saved)</small>
                  <input
                    key={profileData.email}
                    readOnly
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Optional"
                    defaultValue={profileData.email}
                  />
                </label>
              </div>
            </fieldset>

            <fieldset className="profile-section">
              <legend>Personal details</legend>
              <p className="profile-section-description">
                Optional — only share what you want.
              </p>
              <div className="profile-grid">
                <label>
                  First name<span className="optional-label">Optional</span>
                  <input
                    name="first_name"
                    maxLength="50"
                    defaultValue={profileData.first_name || ""}
                  />
                </label>
                <label>
                  Last name<span className="optional-label">Optional</span>
                  <input
                    name="last_name"
                    maxLength="50"
                    defaultValue={profileData.last_name || ""}
                  />
                </label>
                <label>
                  Birthday<span className="optional-label">Optional</span>
                  <input
                    name="birthday"
                    type="date"
                    defaultValue={profileData.birthday || ""}
                  />
                </label>
                <label>
                  Nationality<span className="optional-label">Optional</span>
                  <input
                    name="nationality"
                    maxLength="80"
                    defaultValue={profileData.nationality || ""}
                  />
                </label>
                <label className="profile-wide">
                  Bio<span className="optional-label">Optional</span>
                  <textarea
                    name="bio"
                    maxLength="500"
                    rows="4"
                    placeholder="Tell us a little about yourself"
                    defaultValue={profileData.bio || ""}
                  />
                </label>
              </div>
            </fieldset>

            <fieldset className="profile-section">
              <legend>Contact & preferences</legend>
              <p className="profile-section-description">
                Optional information for personalization.
              </p>
              <div className="profile-grid">
                <label>
                  Phone number<span className="optional-label">Optional</span>
                  <input
                    name="phone_number"
                    type="tel"
                    maxLength="15"
                    placeholder="+1 416 555 0100"
                    defaultValue={profileData.phone_number || ""}
                  />
                </label>
                <label>
                  Website<span className="optional-label">Optional</span>
                  <input
                    name="website"
                    type="url"
                    placeholder="https://example.com"
                    defaultValue={profileData.website || ""}
                  />
                </label>
                <label>
                  Location<span className="optional-label">Optional</span>
                  <input
                    name="location"
                    maxLength="120"
                    placeholder="Toronto, Canada"
                    defaultValue={profileData.location || ""}
                  />
                </label>
              </div>
            </fieldset>

            <p className="profile-notice">{message || "Changes are saved to your account."}</p>
            <div className="profile-actions">
              <button className="primary" type="submit" disabled={busy}>
                Save profile
              </button>
              <button
                className="text-button"
                type="button"
                onClick={onLogout}
              >
                Sign out
              </button>
            </div>
          </form>
        </section>
      </>
    );
  }

  return (
    <>
      <h1>{register ? "Create an account" : "Sign in"}</h1>
      <section className="panel account auth-account">
        <p className="test-note">Sign in to your LoafLink account.</p>
        <form onSubmit={submit}>
          <label>
            Username
            <input required name="username" maxLength={50} autoComplete="username" />
          </label>
          <label>
            Password
            <input required name="password" type="password"
              minLength={register ? 8 : undefined}
              placeholder={register ? "At least 8 characters" : undefined}
              autoComplete={register ? "new-password" : "current-password"} />
          </label>
          {message && <p className="auth-error" role="alert">{message}</p>}
          <button className="primary sign-in-button" disabled={busy}>
            {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
          </button>
        </form>
        <GoogleSignIn onLogin={onLogin} />
        <button type="button" className="text-button" onClick={switchMode}>
          {register ? "Already have an account? Sign in" : "Create an account"}
        </button>
      </section>
    </>
  );
}

const routes = {
  "/": "Home",
  "/workspace": "Workspace",
  "/how-it-works": "Guide",
  "/my-loaves": "History",
  "/account": "Account",
  "/integrations": "Integrations",
  "/account/integrations": "Integrations",
};

const creationPages = Object.fromEntries(Object.entries(creationPaths).flatMap(
  ([type, { single, bulk }]) => [[single, { type, bulk: false }], [bulk, { type, bulk: true }]],
));

const workspaceLinks = [
  ["/workspace", "Workspace", "Home"],
  ...Object.entries(creationPaths).map(([type, { label }]) => [historyPaths[type], type, label]),
  ["/analytics", "Analytics", "Analytics"],
  ["/integrations", "Integrations", "Integrations"],
  ["/how-it-works", "Guide", "How It Works"],
];

const workspaceIcons = {
  Workspace: "M3 10l9-7 9 7M5 9v12h5v-6h4v6h5V9",
  url: "M10 14l4-4m-6 6-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2 8a3.5 3.5 0 0 0 5 0l4-4a3.5 3.5 0 0 0-5-5l-1 1",
  qrcode: "M3 3h6v6H3zM15 3h6v6h-6zM3 15h6v6H3zM15 15h2v2m4-2v3m-6 3h3m3 0h.01",
  barcode: "M3 5v14m4-14v14m3-14v14m4-14v14m3-14v14m4-14v14",
  Analytics: "M4 4v16h16M8 16v-3m4 3V9m4 7V6",
  Integrations: "M9 3v5m6-5v5M7 8h10v3a5 5 0 0 1-10 0V8zm5 8v5",
  Guide: "M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14",
};

const historyPages = Object.fromEntries(Object.entries(historyPaths).map(([type, path]) => [path, type]));

function analyticsLocation() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const view = Object.keys(analyticsPaths).find(
    (key) => analyticsPaths[key] === path,
  );
  if (!view) return null;
  const query = new URLSearchParams(window.location.search);
  const type = query.get("type");
  const id = query.get("item");
  const selection =
    Object.hasOwn(analyticsPaths, type) && type !== "overview" && id
      ? { type, id }
      : null;
  return { view, selection };
}

function route() {
  if (analyticsLocation()) return "Analytics";
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  if (Object.hasOwn(creationPages, pathname)) return "Create";
  if (Object.hasOwn(historyPages, pathname)) return "History";
  return routes[pathname] ?? "Lost";
}

const workspacePaths = new Set([
  ...Object.keys(creationPages), ...Object.values(historyPaths), "/workspace", "/my-loaves", "/integrations",
  "/account/integrations", ...Object.values(analyticsPaths),
]);

function isWorkspacePath(path) {
  return workspacePaths.has(path.split(/[?#]/, 1)[0].replace(/\/+$/, ""));
}

function accessiblePath(path, signedIn) {
  if (path === "/#how-it-works") return "/how-it-works";
  if (signedIn && path === "/") return "/workspace";
  if (!signedIn && isWorkspacePath(path)) {
    return "/account?" + new URLSearchParams({ next: path });
  }
  return path;
}

function currentPath() {
  return window.location.pathname + window.location.search + window.location.hash;
}

function App() {
  const [path, setPath] = useState(currentPath);
  const [register, setRegister] = useState(() =>
    new URLSearchParams(window.location.search).has("signup"),
  );
  const [account, setAccount] = useState(currentAccount);
  const [authLoading, setAuthLoading] = useState(true);
  const [logoutError, setLogoutError] = useState("");
  const signedIn = Boolean(account);
  const [result, setResult] = useState(null);
  const next = new URLSearchParams(window.location.search).get("next");
  function accountPath(signup) {
    const query = new URLSearchParams();
    if (signup) query.set("signup", "1");
    if (next && isWorkspacePath(next)) query.set("next", next);
    return query.size ? "/account?" + query : "/account";
  }
  const [creationDraft, setCreationDraft] = useState({ type: "url", target: "" });
  const page = route();
  const analytics = analyticsLocation();
  const pathname = path.split(/[?#]/, 1)[0].replace(/\/+$/, "");
  const creation = creationPages[pathname];
  const historyType = historyPages[pathname];

  useEffect(() => {
    let active = true;
    restoreSession().then(profile => { if (active) setAccount(profile); })
      .catch(error => { if (active) { if (error.status === 401) { signOut(); setAccount(null); } else setLogoutError('Could not restore your session. Please check your connection.'); } })
      .finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const expired = () => { setAccount(null); setLogoutError('Your session has expired. Please sign in again.'); };
    window.addEventListener('loaflink:session-expired', expired);
    return () => window.removeEventListener('loaflink:session-expired', expired);
  }, []);

  function readLocation() {
    setResult(null);
    setPath(currentPath());
    setRegister(new URLSearchParams(window.location.search).has("signup"));
  }

  useEffect(() => {
    if (authLoading) return;
    const restore = () => {
      const path = currentPath();
      const destination = accessiblePath(path, signedIn);
      if (path !== destination) window.history.replaceState(null, "", destination);
      readLocation();
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [signedIn, authLoading]);

  function navigate(path, preserveScroll = false, allowWorkspace = signedIn) {
    const destination = accessiblePath(path, allowWorkspace);
    if (currentPath() !== destination) {
      window.history.pushState(null, "", destination);
    }
    readLocation();
    if (!preserveScroll) window.scrollTo(0, 0);
  }

  function follow(event, path, preserveScroll) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    navigate(path, preserveScroll);
  }

  function inspect(type, id) {
    const path = analyticsPaths[analytics?.view ?? "overview"];
    navigate(
      type ? path + "?" + new URLSearchParams({ type, item: id }) : path,
    );
  }

  async function login(value) {
    const google = Boolean(value.access_token && value.user);
    if (google) startGoogleSession(value);
    const profile = currentAccount();
    setAccount(profile);
    setLogoutError("");
    navigate(next && isWorkspacePath(next) ? next : "/workspace", false, true);
    if (google) {
      try { setAccount(await loadGoogleProfile()); }
      catch { setLogoutError('Could not refresh your profile. Please check your connection or sign in again.'); }
    }
  }

  async function logout() {
    if (googleSession()) {
      try { await logoutGoogle(); }
      catch { setLogoutError('Could not sign out from the server. Please check your connection and try again.'); return; }
    }
    resetJobs();
    signOut();
    setAccount(null);
    setCreationDraft({ type: "url", target: "" });
    navigate("/", false, false);
  }

  function showHistory(item, reused = false) {
    setCreationDraft({ type: item.type, target: "" });
    navigate(historyPaths[item.type]);
    setResult({ id: item.id, reused });
  }

  async function createSingle(type, url, options) {
    const item = await createResource(type, url, options);
    showHistory({ type, id: resourceId(type, item) });
  }

  async function startCreation(draft) {
    if (signedIn) {
      await createSingle(draft.type, draft.target);
      return;
    }
    setCreationDraft(draft);
    navigate(creationPaths[draft.type].single);
  }

  const centeredAuth = page === "Account" && !signedIn;
  const homePath = signedIn ? "/workspace" : "/";
  const workspace = ["History", "Analytics", "Home", "Guide", "Integrations", "Workspace"].includes(page);
  const signedInWorkspace = signedIn && page !== "Lost";
  const interiorClass = centeredAuth
    ? "interior auth-page" + (register ? "" : " auth-page-login")
    : workspace
      ? "interior workspace-page"
      : "interior";
  if (authLoading) return <main className="interior"><p>Loading your account…</p></main>;
  return (
    <>
      {workspace && (
        <MascotPalette matchButtonTeal={page === "Guide" || page === "Analytics"} />
      )}
      <header className="site-header">
        <div className="header-inner">
          <a
            className="brand"
            href={homePath}
            onClick={(event) => follow(event, homePath)}
            aria-label="LoafLink home"
          >
            <img
              src="/assets/logo.PNG"
              alt="LoafLink"
              width="1448"
              height="1086"
            />
          </a>
          {!signedInWorkspace && <nav className="site-nav" aria-label="Main navigation">
            {[
              ["/", "Home", "Home"],
              ["/how-it-works", "Guide", "How It Works"],
            ].map(([path, tab, label]) => (
              <a
                key={path}
                href={path}
                aria-current={page === tab ? "page" : undefined}
                onClick={(event) => follow(event, path)}
              >
                {label}
              </a>
            ))}
          </nav>}
          <div className="auth-nav">
            <a
              className={signedIn ? "button account-nav-button" : "button"}
              href={accountPath(false)}
              aria-current={
                page === "Account" && !register ? "page" : undefined
              }
              onClick={(event) => follow(event, accountPath(false))}
            >
              {signedIn ? (
                <>
                  <PawIcon />
                  Account
                </>
              ) : (
                "Log in"
              )}
            </a>
            {!signedIn && (
              <a
                className="button primary"
                href={accountPath(true)}
                aria-current={
                  page === "Account" && register ? "page" : undefined
                }
                onClick={(event) => follow(event, accountPath(true))}
              >
                Sign up
              </a>
            )}
          </div>
        </div>
      </header>
      <div className={signedInWorkspace ? "page-frame signed-in-workspace" : "page-frame"}>
      {signedInWorkspace && (
        <aside className="workspace-sidebar">
          <nav aria-label="Workspace navigation">
            {workspaceLinks.map(([href, tab, label]) => (
              <a key={href} href={href} onClick={(event) => follow(event, href)}
                aria-current={(creation?.type ?? historyType ?? page) === tab ? "page" : undefined}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
                  strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={workspaceIcons[tab]} />
                </svg>
                {label}
              </a>
            ))}
          </nav>
        </aside>
      )}
      <main
        className={creation && signedIn ? "home" : interiorClass}
        id="main-content"
      >
        {logoutError && <p className="auth-error" role="alert">{logoutError}</p>}
        {creation && signedIn && (
          <Create createSingle={createSingle} showHistory={showHistory} key={creation.type} type={creation.type} bulk={creation.bulk} initialDraft={creationDraft}
            onModeChange={(event, path) => follow(event, path, true)} />
        )}
        {page === "Home" && !signedIn && <Home follow={follow}
          draft={creationDraft} setDraft={setCreationDraft}
          onCreate={startCreation} />}
        {page === "Workspace" && signedIn && <WorkspaceHome follow={follow}
          draft={creationDraft} setDraft={setCreationDraft} onCreate={startCreation} />}
        {page === "Guide" && <HowItWorks follow={follow} />}
        {page === "History" && signedIn && <ResourceHistory key={historyType} result={result} format={historyType} account={account}
          openBulk={type => navigate(creationPaths[type].bulk)}
          createLoaf={type => navigate(creationPaths[type].single)} />}
        {page === "Analytics" && signedIn && (
          <div className="analytics-workspace">
            <div className="analytics-main">
              <p>Analytics currently displays sample data.</p>
              <Analytics
                key={analytics.view}
                view={analytics.view}
                selection={analytics.selection}
                inspect={inspect}
                follow={follow}
              />
            </div>
          </div>
        )}
        {page === "Integrations" && signedIn && <Integrations account={account} showHistory={showHistory} />}
        {page === "Account" && (
          <Account key={account?.id || String(register)} profileData={account}
            onLogin={login} onLogout={logout} onSave={setAccount}
            register={register} switchMode={() => navigate(accountPath(!register))}
          />
        )}
        {page === "Lost" && <Lost goHome={(event) => follow(event, "/")} />}
      </main>
      </div>
      <footer className="site-footer">
        <span>Fast, simple, paw-sitively short.</span>
      </footer>
    </>
  );
}

const root = createRoot(document.getElementById("root"));
function openLocalLink() {
  if (!location.hash.startsWith("#/l/")) return;
  if (!resolveLocalLink()) root.render(<section className="lost">
    <h1>Link unavailable</h1>
    <p>This local link is inactive or was created in another browser.</p>
    <a href="/">Back to LoafLink</a>
  </section>);
}
window.addEventListener("hashchange", openLocalLink);
if (location.hash.startsWith("#/l/")) openLocalLink();
else root.render(<App />);
