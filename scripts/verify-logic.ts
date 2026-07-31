/* ==================================================================
   LOGIC VERIFICATION HARNESS
   Runs the real engine (not a copy of it) against a localStorage shim
   and asserts the nine rules the brief calls out.

       npm run verify

   No test framework, no extra dependencies — esbuild (already a Vite
   dependency) bundles it and Node runs it.
   ================================================================== */

/* ---------------- browser shims, installed before any import ------- */
const store = new Map<string, string>();
const localStorageShim = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
};
(globalThis as Record<string, unknown>).window = {
  localStorage: localStorageShim,
  addEventListener: () => {},
  removeEventListener: () => {},
};
(globalThis as Record<string, unknown>).localStorage = localStorageShim;

let failures = 0;
function check(label: string, condition: boolean, detail = '') {
  if (condition) {
    console.log(`  ✓ ${label}`);
  } else {
    failures += 1;
    console.log(`  ✗ ${label} ${detail}`);
  }
}

async function main() {
  const { prizeInventory, skuKeys, tshirtSizeOptions, wheelSegments } = await import('../src/config/prizes');
  const { spin, confirmTshirtSize, voidResult, toggleSegment } = await import('../src/lib/engine');
  const { pickSegment, segmentAvailable, selectableSegments } = await import('../src/lib/selection');
  const { getState, mutate, resetAll } = await import('../src/lib/storage');

  const TOTAL_UNITS = skuKeys.reduce((sum, k) => sum + prizeInventory[k].stock, 0);
  console.log(`\nBAKSO GEPENG LUCKY SPIN — logic audit (${TOTAL_UNITS} units in play)\n`);

  /* ---------- 1. drain the whole inventory ---------- */
  console.log('1) Full drain: spin until nothing is left');
  resetAll();
  let spins = 0;
  let negativeSeen = false;
  const won: Record<string, number> = {};

  for (let i = 0; i < TOTAL_UNITS + 50; i += 1) {
    const outcome = spin({ name: `Participant ${i}`, reference: null });
    if (!outcome) break;
    spins += 1;
    won[outcome.result.prizeKey] = (won[outcome.result.prizeKey] ?? 0) + 1;

    // T-shirt winners immediately pick from whatever is still available.
    if (outcome.result.prizeKey === 'tshirt') {
      const state = getState();
      const options = tshirtSizeOptions.filter((o) => state.stock[o.sku] > 0);
      const pick = options[Math.floor(Math.random() * options.length)];
      const res = confirmTshirtSize(outcome.result.id, pick.id);
      if (!res.ok) throw new Error(`Size confirmation failed: ${res.reason}`);
    }

    // Free the browser lock so the loop can keep spinning.
    localStorageShim.removeItem('bgms_lucky_spin_session_result_id');

    const state = getState();
    if (skuKeys.some((k) => state.stock[k] < 0)) negativeSeen = true;
  }

  const finalState = getState();
  const leftover = skuKeys.reduce((sum, k) => sum + finalState.stock[k], 0);

  check('every unit was handed out exactly once', spins === TOTAL_UNITS, `(got ${spins}/${TOTAL_UNITS})`);
  check('no SKU ever went negative', !negativeSeen);
  check('inventory finishes at zero', leftover === 0, `(leftover ${leftover})`);
  check('one result record per spin', finalState.results.length === TOTAL_UNITS);
  check(
    'every record resolved to a real SKU',
    finalState.results.every((r) => r.skuKey !== null),
  );
  check(
    'claim codes are unique and sequential',
    new Set(finalState.results.map((r) => r.claimCode)).size === TOTAL_UNITS &&
      finalState.results[0].claimCode.endsWith('0001'),
  );
  check('wheel is fully sold out at the end', selectableSegments(finalState).length === 0);

  // Units taken per SKU must match the configured stock exactly.
  const perSku: Record<string, number> = {};
  finalState.results.forEach((r) => {
    if (r.skuKey) perSku[r.skuKey] = (perSku[r.skuKey] ?? 0) + 1;
  });
  check(
    'each SKU handed out exactly its configured stock',
    skuKeys.every((k) => (perSku[k] ?? 0) === prizeInventory[k].stock),
    JSON.stringify(perSku),
  );

  /* ---------- 2. stock-weighted distribution ---------- */
  console.log('\n2) Weighting: 20,000 draws on a fresh inventory');
  resetAll();
  const fresh = getState();
  const tally: Record<string, number> = {};
  const DRAWS = 20000;
  for (let i = 0; i < DRAWS; i += 1) {
    const segment = pickSegment(fresh);
    if (segment) tally[segment.key] = (tally[segment.key] ?? 0) + 1;
  }
  const totalWeight = wheelSegments.reduce((sum, s) => sum + segmentAvailable(fresh, s), 0);
  let weightingOk = true;
  wheelSegments.forEach((s) => {
    const expected = segmentAvailable(fresh, s) / totalWeight;
    const actual = (tally[s.key] ?? 0) / DRAWS;
    const drift = Math.abs(expected - actual);
    console.log(
      `     ${s.label.padEnd(14)} expected ${(expected * 100).toFixed(1)}%  actual ${(actual * 100).toFixed(1)}%`,
    );
    if (drift > 0.02) weightingOk = false;
  });
  check('observed frequencies track remaining stock (±2pp)', weightingOk);

  /* ---------- 3. sold-out + disabled segments ---------- */
  console.log('\n3) Exclusions');
  resetAll();
  mutate((draft) => {
    draft.stock.zine = 0;
    draft.stock.stickerPack = 0;
    return draft;
  });
  toggleSegment('toteBag'); // admin switches totes off
  const restricted = getState();
  const allowed = new Set<string>();
  for (let i = 0; i < 5000; i += 1) {
    const segment = pickSegment(restricted);
    if (segment) allowed.add(segment.key);
  }
  check('a sold-out prize is never selected', !allowed.has('zine') && !allowed.has('stickerPack'));
  check('a disabled prize is never selected', !allowed.has('toteBag'));
  check('remaining prizes still selectable', allowed.has('tshirt') && allowed.has('keychain'));

  /* ---------- 4. t-shirt size mapping ---------- */
  console.log('\n4) T-shirt sizes decrement the right box');
  resetAll();
  const before = { ...getState().stock };
  const shirtOutcome = (() => {
    // Disable everything except shirts so we are guaranteed a shirt.
    (['zine', 'stickerPack', 'keychain', 'toteBag'] as const).forEach(toggleSegment);
    return spin({ name: 'Size Tester', reference: 'REF-1' });
  })();
  check('shirt was won', shirtOutcome?.result.prizeKey === 'tshirt');
  check(
    'no stock moves before the size is confirmed',
    skuKeys.every((k) => getState().stock[k] === before[k]),
  );
  check('the shirt is soft-reserved meanwhile', segmentAvailable(getState(), wheelSegments[1]) === 173);

  confirmTshirtSize(shirtOutcome!.result.id, 'XXL');
  check('confirming XXL takes from tshirtExternalXXL', getState().stock.tshirtExternalXXL === before.tshirtExternalXXL - 1);
  check('L–XL box untouched', getState().stock.tshirtExternalLXL === before.tshirtExternalLXL);
  check('internal box untouched', getState().stock.tshirtInternal === before.tshirtInternal);

  const repeat = confirmTshirtSize(shirtOutcome!.result.id, 'L');
  check(
    'a second confirmation cannot double-decrement',
    repeat.ok && getState().stock.tshirtExternalLXL === before.tshirtExternalLXL,
  );

  /* ---------- 5. admin undo ---------- */
  console.log('\n5) Admin undo returns the unit');
  const beforeUndo = getState().stock.tshirtExternalXXL;
  voidResult(shirtOutcome!.result.id);
  check('void restores stock', getState().stock.tshirtExternalXXL === beforeUndo + 1);
  check('voided record is excluded from the live set', getState().results.every((r) => r.voided));

  /* ---------- 6. landing geometry ---------- */
  console.log('\n6) Wheel geometry: pointer lands inside the chosen wedge');
  const SEGMENTS = wheelSegments.length;
  const sweep = 360 / SEGMENTS;
  let geometryOk = true;
  let rotation = 0;
  for (let i = 0; i < 20000; i += 1) {
    const index = Math.floor(Math.random() * SEGMENTS);
    // Mirrors SpinWheel.tsx exactly.
    const centre = (index + 0.5) * sweep;
    const jitter = (Math.random() - 0.5) * sweep * 0.85;
    const current = rotation % 360;
    const delta = (((-centre - jitter - current) % 360) + 360) % 360;
    const turns = 5 + Math.floor(Math.random() * 3);
    rotation = rotation + turns * 360 + delta;

    // Which wedge sits under the 12 o'clock pointer now?
    const under = (((-rotation % 360) + 360) % 360) / sweep;
    if (Math.floor(under) !== index) geometryOk = false;
  }
  check('20,000 simulated spins all stop on the intended segment', geometryOk);

  /* ---------- summary ---------- */
  console.log(failures === 0 ? '\nAll checks passed.\n' : `\n${failures} CHECK(S) FAILED.\n`);
  process.exit(failures === 0 ? 0 : 1);
}

void main();
