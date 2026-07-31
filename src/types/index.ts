/* ------------------------------------------------------------------
   Shared domain types.
   ------------------------------------------------------------------ */

/** A physical SKU that holds real stock in the warehouse / crew box. */
export type SkuKey = 'tshirt' | 'keychain' | 'toteBag';

/**
 * A public wheel segment. The wheel has 5 wedges: one T-Shirt, two
 * Keychain, and two Tote Bag — the duplicate pairs share the same
 * physical stock pool (see prizes.ts) but each gets its own wedge.
 */
export type PrizeKey = 'tshirt' | 'keychain1' | 'keychain2' | 'toteBag1' | 'toteBag2' | 'zine';

export interface SkuConfig {
  label: string;
  stock: number;
}

export interface WheelSegmentConfig {
  key: PrizeKey;
  /** Long label used in modals and records. */
  label: string;
  /** Short label printed on the wheel itself. */
  short: string;
  /** Physical SKUs this segment draws from. */
  skus: SkuKey[];
  /** Segment fill + text colours (brand palette only). */
  fill: string;
  text: string;
  /** Optional override image, e.g. '/assets/prizes/zine.png'. */
  image?: string;
  /** Needs the size-selection step after winning. */
  requiresSize?: boolean;
  /**
   * Optional probability multiplier, independent of stock. 1 = normal
   * (chance proportional to remaining stock, same as every other prize).
   * 0.3 means "only 30% as likely to be picked as its stock alone would
   * suggest" — useful for a prize you have plenty of but want to feel
   * rare. Does not change how much stock exists, only how often it's
   * drawn from the wheel.
   */
  weight?: number;
}

export interface TShirtSizeOption {
  /** Stable id stored on the result record. */
  id: string;
  /** Label shown to the winner. */
  label: string;
  /** Which SKU this size draws stock from. */
  sku: SkuKey;
  /** Internal allocation = crew / staff only. */
  internal?: boolean;
  /** Short helper line under the size button. */
  note?: string;
}

export interface SpinResult {
  id: string;
  participantName: string;
  participantReference: string | null;
  /** Public prize name, e.g. "Sticker Pack". */
  prize: string;
  prizeKey: PrizeKey;
  /** Resolved SKU. Null until a T-shirt winner confirms a size. */
  skuKey: SkuKey | null;
  tshirtSize: string | null;
  claimCode: string;
  spinTimestamp: string;
  claimed: boolean;
  claimedTimestamp: string | null;
  /** Set by an admin "undo" — voided results return stock and are excluded from stats. */
  voided?: boolean;
}

/** The single object persisted to localStorage. */
export interface AppState {
  version: number;
  /** Remaining stock per SKU. Never allowed below zero. */
  stock: Record<SkuKey, number>;
  /** Segments an admin has switched off (still rendered, never selectable). */
  disabledSegments: PrizeKey[];
  results: SpinResult[];
  /** Monotonic counter behind the claim codes (BGMS-2026-0001…). */
  claimCounter: number;
}
