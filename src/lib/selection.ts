import { segmentByKey, wheelSegments } from '@/config/prizes';
import type { AppState, PrizeKey, SkuKey, WheelSegmentConfig } from '@/types';

/* ==================================================================
   PRIZE SELECTION
   Stock-weighted, availability-first. The winner is decided BEFORE the
   animation starts; the wheel is then told which index to stop on.
   ================================================================== */

/**
 * T-shirt stock is only decremented once the winner confirms a size.
 * Between the spin and that confirmation the shirt is "soft reserved"
 * so the next participant cannot be promised a shirt that is already
 * spoken for. A reservation = a live result with no SKU resolved yet.
 */
export function pendingReservations(state: AppState, prizeKey: PrizeKey): number {
  return state.results.filter((r) => r.prizeKey === prizeKey && r.skuKey === null && !r.voided).length;
}

/** Physical units left behind a wheel segment, minus soft reservations. */
export function segmentAvailable(state: AppState, segment: WheelSegmentConfig): number {
  const physical = segment.skus.reduce((sum, sku) => sum + (state.stock[sku] ?? 0), 0);
  return Math.max(0, physical - pendingReservations(state, segment.key));
}

export function isSegmentDisabled(state: AppState, segment: WheelSegmentConfig): boolean {
  return state.disabledSegments.includes(segment.key);
}

/** A segment can be won only if it is enabled AND has units left. */
export function isSegmentSelectable(state: AppState, segment: WheelSegmentConfig): boolean {
  return !isSegmentDisabled(state, segment) && segmentAvailable(state, segment) > 0;
}

export function selectableSegments(state: AppState): WheelSegmentConfig[] {
  return wheelSegments.filter((s) => isSegmentSelectable(state, s));
}

/**
 * The segments the wheel should actually draw right now: only prizes
 * that still have stock (and aren't manually disabled). If `pinnedKey`
 * is supplied (used when restoring an already-decided result after a
 * page refresh) and that segment has since sold out, it's appended so
 * the pointer still has a wedge to land on.
 */
export function wheelDisplaySegments(state: AppState, pinnedKey?: PrizeKey | null): WheelSegmentConfig[] {
  const live = selectableSegments(state);
  if (pinnedKey && !live.some((s) => s.key === pinnedKey)) {
    const pinned = segmentByKey[pinnedKey];
    if (pinned) return [...live, pinned];
  }
  return live;
}

export function totalRemaining(state: AppState): number {
  // Dedupe by physical SKU — several wheel segments can share one SKU
  // (e.g. the two Keychain wedges), and each unit should only count once.
  const skus = new Set(wheelSegments.flatMap((s) => s.skus));
  return Array.from(skus).reduce((sum, sku) => sum + (state.stock[sku] ?? 0), 0);
}

/**
 * Stock-weighted random pick.
 * P(segment) = available(segment) / Σ available — so a 300-unit zine is
 * 2× as likely as a 150-unit tote, and a sold-out prize is impossible.
 *
 * `rng` is injectable so the logic can be unit-tested deterministically.
 */
export function pickSegment(state: AppState, rng: () => number = Math.random): WheelSegmentConfig | null {
  const pool = selectableSegments(state);
  if (pool.length === 0) return null;

  const weights = pool.map((s) => segmentAvailable(state, s) * (s.weight ?? 1));
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;

  let ticket = rng() * total;
  for (let i = 0; i < pool.length; i += 1) {
    ticket -= weights[i];
    if (ticket < 0) return pool[i];
  }
  // Floating-point guard: only reachable if rng() returns exactly 1.
  return pool[pool.length - 1];
}

/**
 * Resolve which physical SKU a non-size prize comes from.
 * For single-SKU segments this is trivial; for hypothetical multi-SKU
 * segments we take the one with the deepest stock so the boxes drain
 * evenly. Returns null when the segment needs a size choice first.
 */
export function resolveSku(state: AppState, segment: WheelSegmentConfig): SkuKey | null {
  if (segment.requiresSize) return null;
  const withStock = segment.skus.filter((sku) => (state.stock[sku] ?? 0) > 0);
  if (withStock.length === 0) return null;
  return withStock.reduce((best, sku) => ((state.stock[sku] ?? 0) > (state.stock[best] ?? 0) ? sku : best), withStock[0]);
}

/** Index of a segment on the wheel — this is what the animation stops on. */
export function segmentIndex(key: PrizeKey): number {
  return wheelSegments.findIndex((s) => s.key === key);
}

export { segmentByKey, wheelSegments };
