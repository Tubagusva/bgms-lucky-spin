import { useSyncExternalStore } from 'react';
import { getSessionResultId, getState, subscribe } from '@/lib/storage';
import type { AppState, SpinResult } from '@/types';

/** Reactive view of the persisted state. Re-renders on every mutation. */
export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}

/**
 * The result this browser already produced, if any.
 * This is what makes a refresh replay the previous prize instead of
 * handing out a second one.
 */
export function useSessionResult(): SpinResult | null {
  const state = useAppState();
  const sessionId = useSyncExternalStore(subscribe, getSessionResultId, () => null);
  if (!sessionId) return null;
  const record = state.results.find((r) => r.id === sessionId);
  // A voided record frees the browser to spin again (admin "undo").
  return record && !record.voided ? record : null;
}
