import React, { useState } from "react";
import { changeItem, deleteItems, useHistoryItems } from "./localDemo";
import { SavedCode, downloadCode } from "./CodeSamples";
import { kinds } from "./resources";
import { download } from "./sheets";

const formats = { url: "Short links", qrcode: "QR codes", barcode: "Barcodes" };
const number = new Intl.NumberFormat();
function ActionIcon({ name }) {
  const paths = {
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5" /><path d="M4 17v4h16v-4" /></>,
    deactivate: <><circle cx="12" cy="12" r="9" /><path d="M6 18 18 6" /></>,
    delete: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" /><path d="M10 10v6m4-6v6" /></>,
  };
  return <svg className="history-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
const formatText = (label) =>
  label.replace(/^[A-Z](?=[a-z])/, (initial) => initial.toLowerCase());

export function PageHeading({ title, description, children }) {
  return (
    <div className="workspace-heading">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}

function EmptyWorkspace({
  title,
  description,
  action,
  onAction,
  mascot,
  matchHomePalette = false,
  className = "",
  imageWidth = 1254,
  imageHeight = 1254,
}) {
  return (
    <div className={`workspace-empty ${className}`}>
      <img
        className={matchHomePalette ? "mascot-home-tones" : undefined}
        src={`/assets/${mascot.endsWith(".png") ? mascot : mascot + ".png"}`}
        alt=""
        width={imageWidth}
        height={imageHeight}
      />
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action && (
        <button className="primary" type="button" onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}

const mascotTones = [
  // Match the logo's stripe, fur, outline, and teal tones while retaining shading.
  [
    "stripes",
    ["7 0 -7 0 -2.65", "-16 0 0 0 13.65"],
    "1 0 0 0 .17  0 1 0 0 -.028  0 0 1 0 -.14",
  ],
  [
    "fur",
    ["7 0 -7 0 -3.2", "12 0 0 0 -10.6"],
    "1 0 0 0 0  0 1 0 0 -.06  0 0 1 0 -.14",
  ],
  [
    "outline",
    ["-10 0 0 0 4.4", "10 0 -10 0 -1.1"],
    "1 0 0 0 -.11  0 1 0 0 -.09  0 0 1 0 -.055",
  ],
  [
    "teal",
    ["-7 7 0 0 -1.05"],
    ".28 0 0 0 -.025  0 .82 0 0 .14  0 .78 0 0 .105",
  ],
];

export function MascotPalette({ matchButtonTeal = false }) {
  return (
    <svg
      className="mascot-filter-definitions"
      width="0"
      height="0"
      aria-hidden="true"
    >
      <defs>
        <filter id="mascot-home-palette" colorInterpolationFilters="sRGB">
          {mascotTones.map(([tone, masks, rgb]) => {
            const useButtonTeal = matchButtonTeal && tone === "teal";
            const toneMasks = useButtonTeal ? ["-12 12 0 0 -.9"] : masks;
            return (
              <React.Fragment key={tone}>
                {toneMasks.map((mask, index) => (
                  <feColorMatrix
                    key={mask}
                    in="SourceGraphic"
                    result={tone + index}
                    values={"0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  " + mask}
                  />
                ))}
                {toneMasks.length === 2 && (
                  <feComposite
                    in={tone + "0"}
                    in2={tone + "1"}
                    operator="in"
                    result={tone + "Mask"}
                  />
                )}
                {useButtonTeal ? (
                  <>
                    <feFlood
                      floodColor="var(--teal-button)"
                      result="buttonTeal"
                    />
                    <feComposite
                      in="buttonTeal"
                      in2="SourceAlpha"
                      operator="in"
                      result={tone + "Color"}
                    />
                  </>
                ) : (
                  <feColorMatrix
                    in="SourceGraphic"
                    result={tone + "Color"}
                    values={rgb + "  0 0 0 1 0"}
                  />
                )}
                <feComposite
                  in={tone + "Color"}
                  in2={tone + (toneMasks.length === 2 ? "Mask" : "0")}
                  operator="in"
                  result={tone}
                />
              </React.Fragment>
            );
          })}
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            {mascotTones.map(([tone]) => (
              <feMergeNode key={tone} in={tone} />
            ))}
          </feMerge>
        </filter>
      </defs>
    </svg>
  );
}

export function History({ createLoaf, format, result, openBulk }) {
  const [selectedType, setType] = useState("url");
  const type = format ?? selectedType;
  const [sort, setSort] = useState("created_at");
  const [order, setOrder] = useState("desc");
  const [archiveSort, setArchiveSort] = useState("archived_at");
  const [archiveOrder, setArchiveOrder] = useState("desc");
  const items = useHistoryItems();
  const [limit, setLimit] = useState(12);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState([]);
  const [historyView, setHistoryView] = useState("batches");
  const [selectedBatch, setSelectedBatch] = useState(null);
  const kind = kinds[type];
  const rows = items.filter(item => item.type === type && !item.archived_at);
  const batches = [...new Set(rows.flatMap(item => item.batchIds || []))].map(id => ({ id, items: rows.filter(item => item.batchIds?.includes(id)) }))
    .sort((a, b) => b.items[0].created_at.localeCompare(a.items[0].created_at));
  const batchOccurrences = new Map();
  const batchLabels = new Map();
  [...batches].reverse().forEach(batch => {
    const date = new Date(batch.items[0].created_at);
    const day = [date.getFullYear(), date.getMonth(), date.getDate()].join('-');
    const occurrence = (batchOccurrences.get(day) || 0) + 1;
    batchOccurrences.set(day, occurrence);
    const dateCode = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
    batchLabels.set(batch.id, `BATCH-${dateCode}-${String(occurrence).padStart(2, '0')}`);
  });
  const batchItems = selectedBatch ? rows.filter(item => item.batchIds?.includes(selectedBatch)) : rows;
  const singleItems = rows.filter(item => !item.batchIds?.length);
  const archive = items.filter(item => item.archived_at && (!format || item.type === format))
    .sort((first, second) => {
      const difference = Date.parse(first[archiveSort]) - Date.parse(second[archiveSort]);
      return (archiveOrder === "asc" ? difference : -difference) || first.id.localeCompare(second.id);
    });
  rows.sort((first, second) => {
    if (result?.reused && (first.id === result.id || second.id === result.id)) return first.id === result.id ? -1 : 1;
    const difference = sort === "created_at"
      ? first.created_at.localeCompare(second.created_at)
      : first.count - second.count;
    return order === "asc" ? difference : -difference;
  });

  function updateItem(item, changes, message) {
    try { changeItem(item.id, changes); }
    catch (err) { setNotice(err.message); return; }
    setNotice(`${item.title} ${message}`);
  }

  function deleteSelected(ids) {
    if (!ids.length || !window.confirm(`Delete ${ids.length} selected ${ids.length === 1 ? "item" : "items"}? This cannot be undone.`)) return;
    try {
      deleteItems(ids);
      setSelected(current => current.filter(id => !ids.includes(id)));
      setNotice(`${ids.length} ${ids.length === 1 ? "item" : "items"} deleted.`);
    } catch (err) { setNotice(err.message); }
  }

  async function copyItem(item) {
    const text = item.design.copyFormat === 'title-link' && item.design.title
      ? item.title + ' ' + item.address : item.address;
    try {
      await navigator.clipboard.writeText(text);
      setNotice("Copied to clipboard.");
    } catch { setNotice("Select and copy the address below."); }
  }

  function renderItem(item) {
    const itemKind = kinds[item.type];
    const status = item.is_active ? "Active" : "Inactive";

    const isLink = item.type === "url";
    const highlight = result?.id === item.id;
    return <article key={item.id} className="history-item" data-history-id={item.id} data-highlight={highlight}>
      {!item.archived_at && <label className="history-select"><input type="checkbox" checked={selected.includes(item.id)} onChange={event => setSelected(current => event.target.checked ? [...current, item.id] : current.filter(id => id !== item.id))} /> Select</label>}
      {!isLink && <div className="history-symbol"><SavedCode item={item} /></div>}
      <div className="history-info">
        {highlight && <strong className="demo-result">{result.reused ? "Already saved" : "Created"}</strong>}
        <h2>{item.title}</h2>
        <p className="history-address">{item.is_active && !item.archived_at
          ? <a href={item.address} target="_blank" rel="noopener noreferrer">{item.address}</a>
          : item.address}</p>
        {isLink && <p className="history-target">{item.url}</p>}
        <p className="history-meta">
          {item.archived_at && itemKind.label + " · "}
          {isLink && number.format(item.count) + (item.count === 1 ? " click · " : " clicks · ")}
          {item.archived_at ? "Archived" : status} · {new Date(item.archived_at || item.created_at).toLocaleString()}
        </p>
      </div>
      <div className="actions">
        {!item.archived_at && <>
          {isLink ? <button type="button" className="primary" onClick={() => copyItem(item)}><ActionIcon name="copy" />Copy link</button>
            : <button type="button" className="primary" onClick={event =>
              downloadCode(event.currentTarget.closest("article").querySelector("svg"), item.type + "-" + item.id)}><ActionIcon name="download" />Download SVG</button>}
        </>}
        {item.archived_at ? (
          <button type="button" onClick={() => updateItem(item, { archived_at: null }, "was restored.")}>Restore</button>
        ) : (
          <>
            <button type="button" onClick={() => updateItem(item, { is_active: !item.is_active }, item.is_active ? "was deactivated." : "was activated.")}>
              {item.is_active ? <ActionIcon name="deactivate" /> : "✓"}{item.is_active ? "Deactivate" : "Activate"}
            </button>
            <button type="button" onClick={() => deleteSelected([item.id])}><ActionIcon name="delete" />Delete</button>
          </>
        )}
      </div>
    </article>;
  }

  return (
    <>
      <PageHeading
        title={format ? `${kind.label} history` : "My Loaves"}
        description={format ? `Manage your saved ${formats[type].toLowerCase()}.` : "All your links and codes in one place."}
      >
        <div className="demo-history-actions">
          <button className="primary" type="button" onClick={() => createLoaf(type)}>
            {format ? `Create ${kind.label}` : "＋ New loaf"}
          </button>
          <button type="button" onClick={() => openBulk(type)}>Bulk Upload</button>
        </div>
      </PageHeading>
      <section
        className="panel history-panel"
        aria-label="Your links and codes"
      >
        <div className="workspace-toolbar">
          {!format && <fieldset className="workspace-formats">
            <legend className="sr-only">Format</legend>
            {Object.entries(formats).map(([key, label]) => (
              <label key={key}>
                <input
                  className="sr-only"
                  type="radio"
                  name="history-format"
                  checked={type === key}
                  onChange={() => {
                    setType(key);
                    setSort("created_at");
                    setNotice("");
                  }}
                />
                {label}
              </label>
            ))}
          </fieldset>}
          <div className="filters">
            <label>
              Sort by
              <select
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                }}
              >
                <option value="created_at">Date created</option>
                {type === "url" && <option value="activity">
                  {kind.count === "clicks" ? "Clicks" : "Scans"}
                </option>}
              </select>
            </label>
            <label>
              Order
              <select
                value={order}
                onChange={(event) => {
                  setOrder(event.target.value);
                }}
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </label>
          </div>
        </div>
        <p className="history-preview-note">{rows.length} saved · {type === "url" ? "Local links work only in this browser." : "Codes open the original URL directly. Scans are not tracked."}</p>
        <div className="history-toolbar-row">
          <div className="history-view-controls">
            <span className="history-toolbar-label">View</span>
            <div className="history-view-toggle">
              <button type="button" aria-pressed={historyView === "single"} onClick={() => { setHistoryView("single"); setSelectedBatch(null); }}>Single creations</button>
              <button type="button" aria-pressed={historyView === "batches"} onClick={() => { setHistoryView("batches"); setSelectedBatch(null); }}>Upload batches</button>
              <button type="button" aria-pressed={historyView === "all"} onClick={() => { setHistoryView("all"); setSelectedBatch(null); }}>All items</button>
            </div>
          </div>
          <div className="history-totals" aria-label="History totals">
            <span className="history-toolbar-label">Totals</span>
            <div className="history-count-summary">
              {historyView === "single" ? <div><strong>{singleItems.length}</strong><span>Single creations</span></div> : <>
                <div><strong>{batches.length}</strong><span>Batches</span></div>
                <div><strong>{rows.filter(item => item.batchIds?.length).length}</strong><span>Items uploaded</span></div>
                {historyView === "all" && <div><strong>{singleItems.length}</strong><span>Single creations</span></div>}
              </>}
            </div>
          </div>
        </div>
        {selected.length > 0 && <div className="history-bulk-download">
          {type === "url" ? <button type="button" onClick={async () => {
            const links = rows.filter(item => selected.includes(item.id)).map(item => item.address);
            try { await navigator.clipboard.writeText(links.join("\n")); setNotice(`${links.length} links copied to clipboard.`); }
            catch { setNotice("Clipboard access is unavailable. Download the CSV to share these links."); }
          }}><ActionIcon name="copy" />Copy selected links ({selected.length})</button> : <button type="button" onClick={() => {
            selected.forEach(id => { const item = rows.find(row => row.id === id); const svg = document.querySelector(`[data-history-id="${id}"] svg`); if (item && svg) downloadCode(svg, item.type + '-' + item.id); });
          }}><ActionIcon name="download" />Download selected ({selected.length})</button>}
          {type === "url" && <button type="button" onClick={() => {
            const csv = ["title,short_link,destination,status", ...rows.filter(item => selected.includes(item.id)).map(item => [item.title, item.address, item.url, item.is_active ? "Active" : "Inactive"].map(value => '"' + String(value ?? '').replaceAll('"', '""') + '"').join(','))].join("\r\n");
            download(new Blob(['\uFEFF', csv], { type: "text/csv;charset=utf-8" }), "loaflink-short-links.csv");
          }}><ActionIcon name="download" />Download selected CSV</button>}
          <button type="button" onClick={() => {
            try { selected.forEach(id => changeItem(id, { is_active: false })); setNotice(`${selected.length} items deactivated.`); }
            catch (err) { setNotice(err.message); }
          }}><ActionIcon name="deactivate" />Deactivate selected ({selected.length})</button>
          <button type="button" onClick={() => deleteSelected(selected)}><ActionIcon name="delete" />Delete selected ({selected.length})</button>
        </div>}
        {historyView === "batches" && <>{selectedBatch ? <button type="button" className="history-back" onClick={() => setSelectedBatch(null)}>← All upload batches</button> : <div className="history-batches">{batches.map(batch => <button key={batch.id} type="button" className="history-batch" onClick={() => setSelectedBatch(batch.id)}><strong>{batchLabels.get(batch.id)}</strong><span>Bulk upload</span><span>{batch.items.length} {formats[type].toLowerCase()}</span></button>)}{!batches.length && <p>No bulk uploads recorded yet.</p>}</div>}</>}
        <div role="status" className="history-notice">{notice}</div>
        {(historyView === "all" || historyView === "single" || (historyView === "batches" && selectedBatch)) && (historyView === "all" ? rows : historyView === "single" ? singleItems : batchItems).length > 0 && <div className="history-list">
          {(historyView === "all" ? rows : historyView === "single" ? singleItems : batchItems).slice(0, limit).map(renderItem)}
          {rows.length > limit && <button onClick={() => setLimit(limit + 12)}>Show more</button>}
        </div>}
        {historyView === "single" && singleItems.length === 0 && <p>No single creations yet.</p>}
        {historyView === "all" && rows.length === 0 && <EmptyWorkspace mascot="cat-takebreak" matchHomePalette
          title="No saved items in this format." action={format ? `Create ${kind.label}` : "New loaf"}
          onAction={() => createLoaf(type)} />}
        <details className="history-archive">
          <summary>Archived <span>({archive.length})</span></summary>
          <p>Restore an item to bring it back to its list. Downloaded codes still open the original URL.</p>
          {archive.length ? (
            <>
              <div className="filters history-archive-filters" role="group" aria-label="Archive sorting">
                <label>
                  Sort by
                  <select value={archiveSort} onChange={event => setArchiveSort(event.target.value)}>
                    <option value="archived_at">Date archived</option>
                    <option value="created_at">Date created</option>
                  </select>
                </label>
                <label>
                  Order
                  <select value={archiveOrder} onChange={event => setArchiveOrder(event.target.value)}>
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                  </select>
                </label>
              </div>
              <div className="history-list">{archive.map(renderItem)}</div>
            </>
          ) : <p>No archived items yet.</p>}
        </details>
      </section>
    </>
  );
}

const overviewSeries = [
  ["clicks", "Link clicks", "#08766a"],
  ["qr_scans", "QR scans", "#b04716"],
  ["barcode_scans", "Barcode scans", "#a66a00"],
];

const allActivity = ["total", "All activity", "#08766a"];
const metricOptions = [allActivity, ...overviewSeries];
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function localDate() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");
}

function shiftDate(date, offset) {
  const day = new Date(date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + offset);
  return day.toISOString().slice(0, 10);
}

function lastDays(days) {
  const end = localDate();
  return { start: shiftDate(end, 1 - days), end, days };
}

function rangeLength(start, end) {
  if (!start || !end || start > end) return 0;
  return (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
}

const previewSummary = { daily_activity: [] };

function engagementTotal(data, type) {
  if (type)
    return (
      data["total_" + overviewSeries[Object.keys(kinds).indexOf(type)][0]] ?? 0
    );
  return (
    (data.total_clicks ?? 0) +
    (data.total_qr_scans ?? 0) +
    (data.total_barcode_scans ?? 0)
  );
}

function EngagementComparison({ total, previous, type }) {
  const before = engagementTotal(previous, type);
  const difference = total - before;
  const percent = before ? Math.round((difference * 100) / before) : 0;
  const direction = difference > 0 ? "up" : difference < 0 ? "down" : "flat";
  const change = before
    ? (percent > 0 ? "+" : "") + number.format(percent) + "%"
    : difference > 0
      ? "+" + number.format(difference) + " interactions"
      : "No change";
  return (
    <p className="engagement-compare">
      <strong data-direction={direction}>{change}</strong> vs{" "}
      {number.format(before)} in the previous period
    </p>
  );
}

function Activity({ rows, series }) {
  const [selectedDay, setSelectedDay] = useState(null);
  if (!rows?.length)
    return (
      <EmptyWorkspace
        mascot="cat-wait"
        matchHomePalette
        title="No activity yet"
        description="Clicks and scans will appear here when this view has data."
      />
    );
  const points = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const peak = points.reduce(
    (highest, row) =>
      Math.max(highest, ...series.map(([key]) => Number(row[key]) || 0)),
    1,
  );
  const selectedIndex = points.findIndex((point) => point.date === selectedDay);
  const activeIndex = selectedIndex < 0 ? points.length - 1 : selectedIndex;
  const active = points[activeIndex];
  const width = 760;
  const plotBottom = 158;
  const plotHeight = 138;
  const coordinate = (row, index, key) => [
    points.length === 1
      ? width / 2
      : 14 + (index * (width - 28)) / (points.length - 1),
    plotBottom - ((Number(row[key]) || 0) * plotHeight) / peak,
  ];
  function selectPoint(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const fraction = (event.clientX - rect.left) / rect.width;
    const index = Math.max(
      0,
      Math.min(points.length - 1, Math.round(fraction * (points.length - 1))),
    );
    setSelectedDay(points[index].date);
  }

  return (
    <>
      <div className="activity-legend">
        {series.map(([key, label, color]) => (
          <span key={key}>
            <i style={{ backgroundColor: color }} />
            {label}
          </span>
        ))}
      </div>
      <div className="activity-readout">
        <time dateTime={active.date}>
          {dateFormatter.format(new Date(active.date + "T00:00:00Z"))}
        </time>
        {series.map(([key, label]) => (
          <strong key={key}>
            {number.format(active[key] ?? 0)} {formatText(label)}
          </strong>
        ))}
      </div>
      <svg
        className="activity-chart"
        viewBox={`0 0 ${width} 172`}
        onPointerMove={selectPoint}
        onPointerDown={selectPoint}
        aria-hidden="true"
      >
        {[20, 66, 112, 158].map((y) => (
          <path key={y} d={`M14 ${y}H746`} stroke="#e6cbb2" />
        ))}
        {points.length > 1 &&
          series.map(([key, , color]) => (
            <polyline
              key={key}
              points={points
                .map((row, index) => coordinate(row, index, key).join(","))
                .join(" ")}
              fill="none"
              stroke={color}
              strokeWidth="3"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        {series.map(([key, , color]) => {
          const [x, y] = coordinate(active, activeIndex, key);
          return <circle key={key} cx={x} cy={y} r="5" fill={color} />;
        })}
      </svg>
      <div className="activity-dates">
        <span>{points[0].date}</span>
        {points.length > 1 && <span>{points.at(-1).date}</span>}
      </div>
      {points.length > 1 && (
        <label className="activity-picker">
          Browse activity by date
          <input
            type="range"
            min="0"
            max={points.length - 1}
            value={activeIndex}
            aria-valuetext={
              active.date +
              ": " +
              series
                .map(
                  ([key, label]) =>
                    number.format(active[key] ?? 0) + " " + label,
                )
                .join(", ")
            }
            onChange={(event) =>
              setSelectedDay(points[Number(event.target.value)].date)
            }
          />
        </label>
      )}
      <details className="activity-details">
        <summary>View data table</summary>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                {series.map(([key, label]) => (
                  <th scope="col" key={key}>
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {points.map((row) => (
                <tr key={row.date}>
                  <th scope="row">{row.date}</th>
                  {series.map(([key]) => (
                    <td key={key}>{number.format(row[key] ?? 0)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

export const analyticsPaths = {
  overview: "/analytics",
  url: "/analytics/short-links",
  qrcode: "/analytics/qr-codes",
  barcode: "/analytics/barcodes",
};

const analyticsIcons = {
  overview: "M3 3v18h18 M7 17l3-4 3 2 5-7",
  url: "M10 14l4-4 M8 16l-1 1a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0 M16 8l1-1a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0",
  qrcode:
    "M4 4h5v5H4z M15 4h5v5h-5z M4 15h5v5H4z M15 15h2v2h-2z M20 15v2 M16 20h4",
  barcode: "M4 5v14 M8 5v14 M12 5v14 M15 5v14 M20 5v14",
};

export function AnalyticsNavigation({ view, follow }) {
  return (
    <nav className="analytics-nav" aria-label="Analytics sections">
        {Object.entries(analyticsPaths).map(([key, path]) => (
          <a
            key={key}
            href={path}
            aria-current={view === key ? "page" : undefined}
            onClick={(event) => follow(event, path)}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={analyticsIcons[key]} />
            </svg>
            {key === "overview" ? "Overview" : formats[key]}
          </a>
        ))}
    </nav>
  );
}

export function Analytics({ view = "overview", selection, inspect, follow }) {
  const [range, setRange] = useState(() => lastDays(7));
  const [preset, setPreset] = useState(7);
  const [dates, setDates] = useState({ start: range.start, end: range.end });
  const [metric, setMetric] = useState("total");
  const sectionType = view === "overview" ? null : view;
  const sectionIndex = Object.keys(kinds).indexOf(sectionType);
  const currentMetric = sectionType ? overviewSeries[sectionIndex][0] : metric;
  const sectionKinds = Object.entries(kinds).filter(
    ([type]) => !sectionType || type === sectionType,
  );
  function chooseDays(days) {
    const next = lastDays(days);
    setPreset(days);
    setRange(next);
    setDates({ start: next.start, end: next.end });
  }

  function applyDates(event) {
    event.preventDefault();
    const days = rangeLength(dates.start, dates.end);
    if (!days) return;
    setPreset(null);
    setRange({ ...dates, days });
  }
  const data = selection ? null : previewSummary;
  const kind = selection && kinds[selection.type];
  const breakdown = data && kind && (data.click_data ?? data.scan_data);
  const trendRows = data?.daily_activity?.map((row) => ({
    ...row,
    total: (row.clicks ?? 0) + (row.qr_scans ?? 0) + (row.barcode_scans ?? 0),
  }));
  const chartSeries = metricOptions.filter(([key]) => key === currentMetric);
  const leader =
    !selection && data
      ? sectionKinds
          .flatMap(([type, entry]) =>
            (data["top_" + entry.list] ?? []).map((item) => ({
              type,
              id: item[entry.id],
              title: item.title || item.original_url,
              count: item[entry.count] ?? 0,
            })),
          )
          .reduce(
            (best, item) => (item.count > (best?.count ?? 0) ? item : best),
            null,
          )
      : null;

  return (
    <>
      <PageHeading
        title={
          selection
            ? "Resource analytics"
            : sectionType
              ? formats[sectionType] + " analytics"
              : "Analytics"
        }
        description="Small links. Big journeys."
      >
        <AnalyticsNavigation view={view} follow={follow} />
        {selection && (
          <button onClick={() => inspect(null)}>
            {sectionType
              ? "Back to " + formatText(formats[sectionType])
              : "Back to overview"}
          </button>
        )}
      </PageHeading>
      {!selection && (
        <section
          className="panel dashboard-range"
          aria-label="Analytics date range"
        >
          <div>
            <div
              className="analytics-presets"
              role="group"
              aria-label="Quick date ranges"
            >
              {[1, 7, 30].map((days) => (
                <button
                  key={days}
                  type="button"
                  aria-pressed={preset === days}
                  onClick={() => chooseDays(days)}
                >
                  {days} {days === 1 ? "day" : "days"}
                </button>
              ))}
            </div>
            <p className="range-dates">
              {range.start} – {range.end}
            </p>
          </div>
          <form className="filters dashboard-filters" onSubmit={applyDates}>
            <label>
              From
              <input
                type="date"
                required
                value={dates.start}
                max={dates.end || undefined}
                onChange={(event) =>
                  setDates({ ...dates, start: event.target.value })
                }
              />
            </label>
            <label>
              To
              <input
                type="date"
                required
                value={dates.end}
                min={dates.start || undefined}
                onChange={(event) =>
                  setDates({ ...dates, end: event.target.value })
                }
              />
            </label>
            <button className="primary" type="submit">
              Apply
            </button>
          </form>
        </section>
      )}
      {!data && (
        <section className="panel analytics-card">
          <EmptyWorkspace
            mascot="cat-analytics-chart"
            className="analytics-empty"
            matchHomePalette
            imageWidth={1312}
            imageHeight={1199}
            title="Nothing here yet."
            description="There is no analytics data for this view yet."
          />
        </section>
      )}
      {data &&
        (kind ? (
          <>
            <section className="panel analytics-card">
              <h2>{data.title || data.original_url}</h2>
              <p className="destination">{data.original_url}</p>
              <p className="resource-count">
                <strong>{number.format(data[kind.count] ?? 0)}</strong>{" "}
                {kind.count}
              </p>
            </section>
            <section className="panel analytics-card">
              <h2>Daily activity</h2>
              <Activity
                rows={breakdown?.daily}
                series={[
                  [
                    kind.count,
                    kind.count === "clicks" ? "Clicks" : "Scans",
                    "#08766a",
                  ],
                ]}
              />
            </section>
            <div className="analytics-top">
              {Object.entries({
                referrers: "source",
                browsers: "name",
                devices: "type",
              })
                .filter(([group]) => breakdown?.[group]?.length)
                .map(([group, field]) => (
                  <section className="panel analytics-card" key={group}>
                    <h2>{group[0].toUpperCase() + group.slice(1)}</h2>
                    {breakdown[group].map((row) => (
                      <div className="metric-row" key={row[field]}>
                        <span>{row[field]}</span>
                        <strong>{number.format(row.count)}</strong>
                      </div>
                    ))}
                  </section>
                ))}
            </div>
          </>
        ) : (
          <>
            {!sectionType && (
              <div className="dashboard-kpis">
                {[
                  [
                    "Link clicks",
                    data.total_clicks,
                    data.total_urls,
                    "short links",
                  ],
                  [
                    "QR scans",
                    data.total_qr_scans,
                    data.total_qrcodes,
                    "QR codes",
                  ],
                  [
                    "Barcode scans",
                    data.total_barcode_scans,
                    data.total_barcodes,
                    "barcodes",
                  ],
                ].map(([label, events, count, unit], index) => (
                  <section
                    className="panel dashboard-kpi"
                    key={label}
                    style={{ "--metric-color": overviewSeries[index][2] }}
                  >
                    <h2>{label}</h2>
                    <strong>{number.format(events ?? 0)}</strong>
                    <span>
                      {number.format(count ?? 0)} {unit}
                    </span>
                  </section>
                ))}
              </div>
            )}
            <section className="panel analytics-card engagement-card">
              <div className="engagement-trend">
                <h2>
                  {sectionType
                    ? overviewSeries[sectionIndex][1]
                    : "Total engagement"}
                </h2>
                <strong className="engagement-total">
                  {number.format(engagementTotal(data, sectionType))}
                </strong>
                <EngagementComparison
                  total={engagementTotal(data, sectionType)}
                  previous={previewSummary}
                  type={sectionType}
                />
                {!sectionType && (
                  <div
                    className="analytics-presets chart-metrics"
                    role="group"
                    aria-label="Activity chart metric"
                  >
                    {metricOptions.map(([key, label]) => (
                      <button
                        type="button"
                        key={key}
                        aria-pressed={metric === key}
                        onClick={() => setMetric(key)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
                <Activity
                  key={range.start + range.end}
                  rows={trendRows}
                  series={chartSeries}
                />
              </div>
              <aside className="engagement-insight">
                <h2>Period summary</h2>
                {leader ? (
                  <>
                    <p>
                      <strong>{leader.title}</strong> had the most activity,
                      with {number.format(leader.count)}{" "}
                      {kinds[leader.type].count}.
                    </p>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => inspect(leader.type, leader.id)}
                    >
                      View analytics
                    </button>
                  </>
                ) : (
                  <p>
                    {engagementTotal(data, sectionType)
                      ? "See the activity chart for daily totals."
                      : "No clicks or scans were recorded in this period."}
                  </p>
                )}
              </aside>
            </section>
            <div className="analytics-top">
              {sectionKinds.map(([type, itemKind]) => (
                <section className="panel analytics-card" key={type}>
                  <h2>Top {formatText(formats[type])}</h2>
                  {data["top_" + itemKind.list]?.length ? (
                    data["top_" + itemKind.list].map((item) => (
                      <div className="metric-row" key={item[itemKind.id]}>
                        <button
                          className="text-button"
                          onClick={() => inspect(type, item[itemKind.id])}
                        >
                          {item.title || item.original_url}
                        </button>
                        <span>
                          {number.format(item[itemKind.count] ?? 0)}{" "}
                          {itemKind.count}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p>No activity yet.</p>
                  )}
                </section>
              ))}
            </div>
          </>
        ))}
    </>
  );
}
