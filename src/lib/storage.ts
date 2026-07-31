import { initialStock, skuKeys } from '@/config/prizes';
import type { AppState, SkuKey } from '@/types';

/* ==================================================================
   PERSISTENCE LAYER (prototype: localStorage)

   Design notes
   ------------
   • The whole app state lives under ONE key. Every mutation goes
     through `mutate()`, which re-reads from localStorage, applies the
     change, and writes back in a single synchronous pass. Because JS
     is single-threaded and localStorage writes are synchronous, one
     tab can never interleave a read-modify-write with itself — that is
     what makes "select prize + decrement stock + append record"
     atomic, so a refresh can never double-spend stock.
   • Two tabs on the SAME browser can still race in theory (tab A reads,
     tab B writes, tab A writes). We mitigate by re-reading inside
     mutate() and by hard-clamping stock at 0. A real event with more
     than one device MUST use a server — see README §"Going to
     production".
   ================================================================== */

const STORAGE_KEY = 'bgms_lucky_spin_state_v1';
/** Points at the result this browser already produced (survives refresh). */
const SESSION_KEY = 'bgms_lucky_spin_session_result_id';
const MUTE_KEY = 'bgms_lucky_spin_muted';

const STATE_VERSION = 1;

function freshState(): AppState {
  return {
    version: STATE_VERSION,
    stock: initialStock(),
    disabledSegments: [],
    results: [],
    claimCounter: 0,
  };
}

/** Defensive parse: a corrupted or outdated blob must never brick the booth. */
function parse(raw: string | null): AppState {
  if (!raw) return freshState();
  try {
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || parsed.version !== STATE_VERSION) return freshState();

    const stock = { ...initialStock() };
    for (const key of skuKeys) {
      const value = parsed.stock?.[key];
      // Never trust a stored negative / NaN value.
      stock[key] = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : stock[key];
    }

    return {
      version: STATE_VERSION,
      stock,
      disabledSegments: Array.isArray(parsed.disabledSegments) ? parsed.disabledSegments : [],
      results: Array.isArray(parsed.results) ? parsed.results : [],
      claimCounter: typeof parsed.claimCounter === 'number' ? parsed.claimCounter : 0,
    };
  } catch {
    return freshState();
  }
}

let cache: AppState | null = null;
const listeners = new Set<() => void>();

function read(): AppState {
  if (typeof window === 'undefined') return freshState();
  return parse(window.localStorage.getItem(STORAGE_KEY));
}

function write(state: AppState) {
  cache = state;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    // Private mode / quota. The session continues in memory so the
    // participant in front of the booth is not blocked.
    console.warn('[BGMS] Could not persist state:', err);
  }
  listeners.forEach((fn) => fn());
}

export function getState(): AppState {
  if (cache === null) cache = read();
  return cache;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The ONLY way to change state. Receives a deep copy of the freshest
 * state on disk; whatever it returns is persisted.
 */
export function mutate(mutator: (draft: AppState) => AppState | void): AppState {
  const draft: AppState = JSON.parse(JSON.stringify(read())) as AppState;
  const next = (mutator(draft) ?? draft) as AppState;

  // Global invariant: stock is an integer >= 0, always.
  for (const key of skuKeys) {
    next.stock[key] = Math.max(0, Math.floor(next.stock[key] ?? 0));
  }

  write(next);
  return next;
}

/** Keep tabs in sync when another tab writes. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY) {
      cache = read();
      listeners.forEach((fn) => fn());
    }
  });
}

/* ---------------------------- session ---------------------------- */

export function getSessionResultId(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(SESSION_KEY);
}

export function setSessionResultId(id: string) {
  window.localStorage.setItem(SESSION_KEY, id);
  listeners.forEach((fn) => fn());
}

export function clearSessionResultId() {
  window.localStorage.removeItem(SESSION_KEY);
  listeners.forEach((fn) => fn());
}

/* ------------------------------ sound ----------------------------- */

export function getMuted(defaultMuted: boolean): boolean {
  if (typeof window === 'undefined') return defaultMuted;
  const raw = window.localStorage.getItem(MUTE_KEY);
  return raw === null ? defaultMuted : raw === '1';
}

export function setMuted(muted: boolean) {
  window.localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
}

/* ------------------------------ admin ----------------------------- */

/** Wipe everything — inventory, winners, claim counter, session lock. */
export function resetAll() {
  window.localStorage.removeItem(SESSION_KEY);
  write(freshState());
}

export type { SkuKey };
