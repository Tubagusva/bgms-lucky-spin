import { useMemo, useState } from 'react';
import { wheelSegments } from '@/config/prizes';
import { claimPrize, voidResult } from '@/lib/engine';
import { formatDateTime } from '@/lib/format';
import type { AppState, PrizeKey, SpinResult } from '@/types';

/* ==================================================================
   WINNER HISTORY (admin)
   Search by name or claim code, filter by prize and claim status,
   mark as claimed, and undo an accidental result (which returns the
   unit to stock).
   ================================================================== */

type ClaimFilter = 'all' | 'claimed' | 'unclaimed' | 'voided';

export default function WinnerHistory({ state }: { state: AppState }) {
  const [query, setQuery] = useState('');
  const [prizeFilter, setPrizeFilter] = useState<PrizeKey | 'all'>('all');
  const [claimFilter, setClaimFilter] = useState<ClaimFilter>('all');

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...state.results]
      .reverse() // newest first
      .filter((r) => {
        if (prizeFilter !== 'all' && r.prizeKey !== prizeFilter) return false;
        if (claimFilter === 'claimed' && !r.claimed) return false;
        if (claimFilter === 'unclaimed' && (r.claimed || r.voided)) return false;
        if (claimFilter === 'voided' && !r.voided) return false;
        if (!needle) return true;
        return (
          r.participantName.toLowerCase().includes(needle) ||
          r.claimCode.toLowerCase().includes(needle) ||
          (r.participantReference ?? '').toLowerCase().includes(needle)
        );
      });
  }, [state.results, query, prizeFilter, claimFilter]);

  return (
    <div>
      {/* ---------------------- filter bar ---------------------- */}
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        <label className="block">
          <span className="sr-only">Search by participant name, reference or claim code</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, reference or claim code…"
            className="field-input"
          />
        </label>

        <label className="block">
          <span className="sr-only">Filter by prize</span>
          <select
            value={prizeFilter}
            onChange={(e) => setPrizeFilter(e.target.value as PrizeKey | 'all')}
            className="field-input"
          >
            <option value="all">All prizes</option>
            {wheelSegments.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="sr-only">Filter by claim status</span>
          <select
            value={claimFilter}
            onChange={(e) => setClaimFilter(e.target.value as ClaimFilter)}
            className="field-input"
          >
            <option value="all">Any status</option>
            <option value="unclaimed">Unclaimed</option>
            <option value="claimed">Claimed</option>
            <option value="voided">Voided</option>
          </select>
        </label>
      </div>

      <p className="mb-2 font-sans text-xs uppercase tracking-[0.2em] text-brand-ink/60">
        {rows.length} record{rows.length === 1 ? '' : 's'}
      </p>

      {/* ------------------------- table ------------------------- */}
      <div className="overflow-x-auto border-[3px] border-brand-ink bg-white">
        <table className="w-full min-w-[820px] border-collapse text-left">
          <caption className="sr-only">Winner history</caption>
          <thead>
            <tr className="bg-brand-ink text-brand-paper">
              {['Claim code', 'Participant', 'Prize', 'Size', 'Spin time', 'Status', 'Actions'].map((h) => (
                <th key={h} scope="col" className="p-3 font-display text-sm uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="p-6 text-center font-sans text-sm text-brand-ink/60">
                  No records match these filters.
                </td>
              </tr>
            )}
            {rows.map((r, i) => (
              <Row key={r.id} result={r} zebra={i % 2 === 0} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Row({ result, zebra }: { result: SpinResult; zebra: boolean }) {
  const status = result.voided ? 'VOIDED' : result.claimed ? 'CLAIMED' : 'UNCLAIMED';
  const statusTone = result.voided
    ? 'bg-brand-ink text-brand-paper'
    : result.claimed
      ? 'bg-brand-blue text-brand-paper'
      : 'bg-brand-yellow text-brand-ink';

  return (
    <tr className={zebra ? 'bg-brand-paper/60' : 'bg-white'}>
      <th scope="row" className="whitespace-nowrap p-3 font-slab text-sm font-normal">
        {result.claimCode}
      </th>
      <td className="p-3 font-sans text-sm">
        {result.participantName}
        {result.participantReference && (
          <span className="block text-xs text-brand-ink/55">{result.participantReference}</span>
        )}
      </td>
      <td className="p-3 font-sans text-sm">{result.prize}</td>
      <td className="p-3 font-sans text-sm">{result.tshirtSize ?? '—'}</td>
      <td className="whitespace-nowrap p-3 font-sans text-xs text-brand-ink/70">
        {formatDateTime(result.spinTimestamp)}
      </td>
      <td className="p-3">
        <span className={`inline-block border-[2px] border-brand-ink px-2 py-0.5 font-display text-xs ${statusTone}`}>
          {status}
        </span>
      </td>
      <td className="p-3">
        <div className="flex flex-wrap gap-2">
          {!result.claimed && !result.voided && (
            <button
              type="button"
              onClick={() => claimPrize(result.id)}
              className="border-[2px] border-brand-ink bg-brand-blue px-2 py-1 font-display text-xs uppercase text-brand-paper"
            >
              Mark claimed
            </button>
          )}
          {!result.voided && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Undo ${result.claimCode}? The item returns to stock.`)) {
                  voidResult(result.id);
                }
              }}
              className="border-[2px] border-brand-ink bg-brand-red px-2 py-1 font-display text-xs uppercase text-brand-paper"
            >
              Undo
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
