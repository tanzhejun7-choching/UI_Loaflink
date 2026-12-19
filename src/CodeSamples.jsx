import React from 'react';
import { catOutline } from './CodeDesign';

import qrcode from 'qrcode-generator';
import JsBarcode from 'jsbarcode';
import { download } from './sheets';

function qrData(value) {
  const qr = qrcode(0, 'M');
  qr.addData(value);
  qr.make();
  const qrSize = qr.getModuleCount();
  const qrFinders = [[0, 0], [qrSize - 7, 0], [0, qrSize - 7]];
  const qrCells = [];
  for (let y = 0; y < qrSize; y++) {
    for (let x = 0; x < qrSize; x++) {
      if (!qr.isDark(y, x)) continue;
      if (qrFinders.some(([left, top]) => x >= left && x < left + 7 && y >= top && y < top + 7)) continue;
      qrCells.push({ x, y, fixed: x === 6 || y === 6 });
    }
  }
  return { qrSize, qrCells, qrFinders };
}

function barData(value) {
  const result = {};
  JsBarcode(result, value, {format: 'CODE128'});
  const bits = result.encodings.map(part => part.data).join('');
  const sampleBars = Array.from(bits.matchAll(/1+/g), match => [match.index, match[0].length]);
  return { barcodeModules: bits.length, sampleBars };
}

export function downloadCode(svg, name) {
  const copy = svg.cloneNode(true);
  const { width, height } = svg.viewBox.baseVal;
  const scale = Math.max(3, Math.ceil(800 / width));
  copy.setAttribute('width', width * scale);
  copy.setAttribute('height', height * scale);
  copy.style.background = 'white';
  download(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }), name + '.svg');
}

export const SavedCode = React.memo(function SavedCode({ item }) {
  return item.type === 'qrcode' ? <QrSample value={item.address} style={item.design} />
    : <BarcodeSample value={item.address} style={item.design} customText={item.design.customText} />;
});

const barHeights = { short: 50, standard: 68, tall: 86 };

function SampleFrame({ frame, width, bottom }) {
  if (frame === 'cat') {
    return <path d={catOutline(width, bottom)} fill="none" stroke="currentColor" strokeWidth=".8" />;
  }
  if (frame === 'border') {
    return <rect x="1" y="1" width={width - 2} height={bottom - 1} rx="2"
      fill="none" stroke="currentColor" strokeWidth=".8" />;
  }
  return null;
}

function SampleCaption({ variant, label, center, bottom, maxWidth }) {
  if (variant === 'none') return null;
  const textWidth = Math.min(maxWidth, label.length * 1.7);
  const pillWidth = textWidth + 6;

  return <g transform={`translate(${center} ${bottom + 2})`}>
    {variant === 'pill' && <rect x={-pillWidth / 2} width={pillWidth} height="6" rx="3" fill="currentColor" />}
    {variant === 'arrow' && <path d="M0 1v-3m-1 1 1-1 1 1" fill="none" stroke="currentColor"
      strokeWidth=".55" strokeLinecap="round" strokeLinejoin="round" />}
    <text y="4.4" textAnchor="middle" fill={variant === 'pill' ? 'white' : 'currentColor'}
      fontFamily="sans-serif" fontSize="3.25" fontWeight="700"
      textLength={label.length * 1.7 > maxWidth ? maxWidth : undefined}>{label}</text>
  </g>;
}

export function QrSample({ style, value = 'https://example.com' }) {
  const { qrCells, qrSize, qrFinders } = React.useMemo(() => qrData(value), [value]);
  const cornerRadius = style.corners === 'round' ? 1 : 0;
  const inset = style.frame === 'none' ? 4 : 8;
  const width = qrSize + inset * 2;
  const totalHeight = width + (style.caption === 'none' ? 0 : 10);

  return <svg viewBox={`0 0 ${width} ${totalHeight}`} role="img" aria-label="QR code"
    className="code-style-sample qr-style-sample" style={{ color: style.color }}>
    <SampleFrame frame={style.frame} width={width} bottom={width - 1} />
    <g transform={`translate(${inset} ${inset})`} fill="currentColor">
      {qrCells.map(({ x, y, fixed }) => !fixed && style.pattern === 'dot'
        ? <circle key={`${x},${y}`} cx={x + .5} cy={y + .5} r=".5" />
        : <rect key={`${x},${y}`} x={x} y={y} width="1" height="1"
          rx={!fixed && style.pattern === 'round' ? '.24' : 0}
          shapeRendering={fixed || style.pattern === 'square' ? 'crispEdges' : undefined} />)}
      {qrFinders.map(([x, y]) => <g key={`${x},${y}`} transform={`translate(${x} ${y})`}>
        <rect x=".5" y=".5" width="6" height="6" rx={cornerRadius}
          fill="none" stroke="currentColor" />
        {style.corners === 'cat'
          ? <path d="M2 2l1.1.7h.8L5 2v2.55q0 .45-.45.45h-2.1Q2 5 2 4.55Z" />
          : <rect x="2" y="2" width="3" height="3" rx={cornerRadius / 2} />}
      </g>)}
    </g>
    <SampleCaption variant={style.caption} label="SCAN ME" center={width / 2} bottom={width - 1} maxWidth={width - 9} />
  </svg>;
}

export function BarcodeSample({ style, customText, value = 'https://example.com' }) {
  const { barcodeModules, sampleBars } = React.useMemo(() => barData(value), [value]);
  const height = barHeights[style.height];
  const inset = style.frame === 'none' ? 10 : 18;
  const width = barcodeModules + inset * 2;
  const frameBottom = height + 34;
  const totalHeight = frameBottom + (style.caption === 'none' ? 1 : 42);

  return <svg viewBox={`0 0 ${width} ${totalHeight}`} role="img" aria-label="Code 128 barcode"
    className="code-style-sample barcode-style-sample" style={{ color: style.color }}>
    <g transform="scale(4)">
      <SampleFrame frame={style.frame} width={width / 4} bottom={frameBottom / 4} />
    </g>
    <g fill="currentColor" transform={`translate(${inset} 17)`}>
      {sampleBars.map(([x, width]) => <rect key={x} x={x} width={width} height={height} />)}
    </g>
    <g transform={`translate(${width / 2} ${frameBottom}) scale(4)`}>
      <SampleCaption variant={style.caption} label={customText.trim() || 'SCAN ME'} center={0} bottom={0}
        maxWidth={(width - 32) / 4} />
    </g>
  </svg>;
}
