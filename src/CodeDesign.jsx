import React from 'react';

export const codeColors = [
  ['Cocoa', '#6b321d'], ['Teal', '#007c70'], ['Orange', '#c44412'],
  ['Blue', '#175bc4'], ['Black', '#000000'],
];

const sharedGroups = [
  ['color', 'Ink color', codeColors.map(([name, hex]) => [hex, name])],
  ['frame', 'Frame', [['none', 'None'], ['border', 'Outline'], ['cat', 'Meow']]],
  ['caption', 'Scan me', [['none', 'None'], ['text', 'Plain text'], ['pill', 'Pill'], ['arrow', 'With arrow']]],
];

export const qrGroups = [
  ['pattern', 'Pattern', [['square', 'Squares'], ['round', 'Rounded'], ['dot', 'Dots']]],
  ['corners', 'Corners', [['square', 'Square'], ['round', 'Rounded'], ['cat', 'Meow']]],
  ...sharedGroups,
];

export const barcodeGroups = [
  ['height', 'Bar height', [['short', 'Short'], ['standard', 'Standard'], ['tall', 'Tall']]],
  ...sharedGroups,
];

export const captionArrow = 'M-9 5.2V2.5m-1.15 1.15L-9 2.5l1.15 1.15';

export function catOutline(edge, catFrameBottom) {
  return `M 1 7 C 1 5.6 2 4.7 3.4 4.2 C 3.6 2.6 4 0.85 5.6 0.85 C 7.2 0.85 9 2.7 11.7 4 H ${edge - 11.7} C ${edge - 9} 2.7 ${edge - 7.2} 0.85 ${edge - 5.6} 0.85 C ${edge - 4} 0.85 ${edge - 3.6} 2.6 ${edge - 3.4} 4.2 C ${edge - 2} 4.7 ${edge - 1} 5.6 ${edge - 1} 7 V ${catFrameBottom - 4} Q ${edge - 1} ${catFrameBottom} ${edge - 5} ${catFrameBottom} H 5 Q 1 ${catFrameBottom} 1 ${catFrameBottom - 4} Z`;
}

export function FrameThumbnail({ variant }) {
  if (variant === 'none') return <CaptionThumbnail variant="none" />;
  return <svg viewBox="0 0 38 38" width="48" height="48" aria-hidden="true">
    <g transform="translate(4.5 1)" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round">
      {variant === 'cat'
        ? <path d={catOutline(29, 33)} />
        : <rect x="1" y="1" width="27" height="34" rx="2" />}
    </g>
  </svg>;
}

export function CaptionThumbnail({ variant, barcode = false }) {
  return <svg viewBox="0 0 52 52" width="48" height="48" aria-hidden="true">
    {variant === 'none' ? <path d="m14 14 24 24m0-24L14 38" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /> : <>
      <rect x="11" y="6" width="30" height={barcode ? 25 : 30} rx="3" fill="none" stroke="currentColor" strokeWidth="1.4" />
      {variant === 'pill' && <rect x="9" y="39" width="34" height="10" rx="5" fill="currentColor" />}
      {variant === 'arrow' && <path d={captionArrow} transform={barcode ? "translate(44 27) scale(2)" : "translate(26 33.5) scale(2.5)"}
        fill="none" stroke="currentColor" strokeWidth=".55" strokeLinecap="round" strokeLinejoin="round" />}
      <text x="26" y="46" textAnchor="middle" fill={variant === 'pill' ? 'var(--paper)' : 'currentColor'}
        fontFamily="sans-serif" fontSize="6.8" fontWeight="700">SCAN ME</text>
    </>}
  </svg>;
}
