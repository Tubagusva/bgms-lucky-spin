/* ==================================================================
   WHEEL SNAPSHOT
   Renders the real <PrizeWheelSegment> components to a flat SVG so the
   wheel's geometry — icon bounds, label flipping, sold-out treatment —
   can be reviewed without opening a browser.

       npm run render:wheel              # all segments live
       npm run render:wheel keychain     # preview a sold-out segment

   Note: `font-display` is a Tailwind class and means nothing outside the
   browser, so the export substitutes a generic bold face. Anton is
   narrower than the substitute, so real labels sit more comfortably than
   they do in this snapshot — treat it as a worst case.
   ================================================================== */

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import PrizeWheelSegment, { WheelDefs } from '../src/components/PrizeWheelSegment';
import { wheelSegments } from '../src/config/prizes';

const soldOut = process.argv[2] ?? null;

const markup = renderToStaticMarkup(
  React.createElement(
    'svg',
    { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 400 400', width: 560, height: 560 },
    React.createElement('rect', { width: 400, height: 400, fill: '#EAEAE2' }),
    React.createElement(WheelDefs, { segments: wheelSegments }),
    React.createElement('circle', { cx: 200, cy: 200, r: 196, fill: '#2E2322' }),
    wheelSegments.map((segment, index) =>
      React.createElement(PrizeWheelSegment, {
        key: segment.key,
        segment,
        index,
        total: wheelSegments.length,
        selectable: segment.key !== soldOut,
      }),
    ),
    React.createElement('circle', { cx: 200, cy: 200, r: 62, fill: '#2E2322' }),
  ),
);

const svg = markup.replace(/class="font-display"/g, 'font-family="DejaVu Sans, Arial" font-weight="bold"');
fs.writeFileSync('wheel-preview.svg', svg);
console.log('wrote wheel-preview.svg');

// Optional rasterisation — only if sharp happens to be installed.
// Kept external to the bundle (see the --external:sharp flag in package.json)
// because sharp ships native bindings that cannot be inlined.
void (async () => {
  try {
    const { default: sharp } = await import('sharp');
    await sharp(Buffer.from(svg)).png().toFile('wheel-preview.png');
    console.log('wrote wheel-preview.png');
  } catch {
    console.log('(install sharp for a PNG: npm i -D sharp)');
  }
})();
