import { segmentByKey, tshirtSizeOptions } from '@/config/prizes';
import { formatClaimCode, uid } from '@/lib/format';
import { pickSegment, resolveSku, segmentIndex } from '@/lib/selection';
import { mutate, setSessionResultId } from '@/lib/storage';
import type { AppState, SpinResult } from '@/types';

/* ==================================================================
   GAME ENGINE
   Every function here is a single atomic `mutate()` call, so the state
   on disk is always internally consistent: a result record can never
   exist without its stock decrement, and vice versa.
   ================================================================== */

export interface SpinOutcome {
  result: SpinResult;
  /** Index of the winning segment on the wheel — drives the animation. */
  wheelIndex: number;
}

export interface Participant {
  name: string;
  reference: string | null;
}

/**
 * Decide the prize, take the stock, write the record — all at once.
 * Returns null when nothing is left to give away.
 *
 * Ordering matters: the outcome is fixed BEFORE any animation runs, so
 * the wheel is merely a presentation of a decision already made and
 * already persisted. Closing the tab mid-spin cannot desync stock.
 */
export function spin(participant: Participant): SpinOutcome | null {
  // Held on an object so TypeScript keeps the union type across the closure.
  const box: { outcome: SpinOutcome | null } = { outcome: null };

  mutate((draft: AppState) => {
    const segment = pickSegment(draft);
    if (!segment) return draft; // everything sold out or disabled

    const sku = resolveSku(draft, segment);

    // Non-size prizes: take the unit now.
    // T-shirts: leave stock alone — it is held as a soft reservation
    // (see selection.ts) and decremented when the size is confirmed.
    if (sku) {
      draft.stock[sku] = Math.max(0, draft.stock[sku] - 1);
    }

    draft.claimCounter += 1;

    const result: SpinResult = {
      id: uid(),
      participantName: participant.name,
      participantReference: participant.reference,
      prize: segment.label,
      prizeKey: segment.key,
      skuKey: sku,
      tshirtSize: null,
      claimCode: formatClaimCode(draft.claimCounter),
      spinTimestamp: new Date().toISOString(),
      claimed: false,
      claimedTimestamp: null,
    };

    draft.results.push(result);
    box.outcome = { result, wheelIndex: segmentIndex(segment.key) };
    return draft;
  });

  // Lock this browser to the result it just produced. A refresh now
  // replays the same record instead of generating a new prize.
  if (box.outcome) setSessionResultId(box.outcome.result.id);

  return box.outcome;
}

/**
 * Confirm a T-shirt size. This is the moment the shirt leaves inventory.
 * Guarded so a double-click, a refresh, or a stale tab cannot decrement
 * twice or pull from a size that ran out in the meantime.
 */
export function confirmTshirtSize(resultId: string, sizeId: string): { ok: boolean; reason?: string } {
  let ok = false;
  let reason: string | undefined;

  mutate((draft) => {
    const record = draft.results.find((r) => r.id === resultId);
    if (!record) {
      reason = 'Result not found.';
      return draft;
    }
    if (record.skuKey !== null) {
      // Already resolved — treat as success so the UI can move on.
      ok = true;
      return draft;
    }

    const option = tshirtSizeOptions.find((o) => o.id === sizeId);
    if (!option) {
      reason = 'Unknown size.';
      return draft;
    }
    if ((draft.stock[option.sku] ?? 0) <= 0) {
      reason = 'That size just ran out. Please pick another.';
      return draft;
    }

    draft.stock[option.sku] -= 1;
    record.skuKey = option.sku;
    record.tshirtSize = option.label + (option.internal ? ' (Internal)' : '');
    ok = true;
    return draft;
  });

  return { ok, reason };
}

/** Crew marks the prize as handed over. */
export function claimPrize(resultId: string): boolean {
  let ok = false;
  mutate((draft) => {
    const record = draft.results.find((r) => r.id === resultId);
    if (!record || record.claimed || record.voided) return draft;
    // A T-shirt cannot be claimed before a size is locked in.
    if (segmentByKey[record.prizeKey]?.requiresSize && !record.skuKey) return draft;
    record.claimed = true;
    record.claimedTimestamp = new Date().toISOString();
    ok = true;
    return draft;
  });
  return ok;
}

/* --------------------------- admin actions --------------------------- */

/** Undo a mis-fire: void the record and return its unit to the shelf. */
export function voidResult(resultId: string): boolean {
  let ok = false;
  mutate((draft) => {
    const record = draft.results.find((r) => r.id === resultId);
    if (!record || record.voided) return draft;
    if (record.skuKey) {
      draft.stock[record.skuKey] += 1;
    }
    record.voided = true;
    record.claimed = false;
    record.claimedTimestamp = null;
    ok = true;
    return draft;
  });
  return ok;
}

/** Manual stock correction (recount, damaged box, extra carton arrived). */
export function adjustStock(sku: keyof AppState['stock'], delta: number) {
  mutate((draft) => {
    draft.stock[sku] = Math.max(0, draft.stock[sku] + delta);
    return draft;
  });
}

export function setStock(sku: keyof AppState['stock'], value: number) {
  mutate((draft) => {
    draft.stock[sku] = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
    return draft;
  });
}

/** Toggle a whole prize category off the wheel (e.g. shirts held back for VIPs). */
export function toggleSegment(key: SpinResult['prizeKey']) {
  mutate((draft) => {
    draft.disabledSegments = draft.disabledSegments.includes(key)
      ? draft.disabledSegments.filter((k) => k !== key)
      : [...draft.disabledSegments, key];
    return draft;
  });
}
