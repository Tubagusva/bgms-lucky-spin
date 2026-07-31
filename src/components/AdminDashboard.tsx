import { useState } from 'react';
import InventoryTable from '@/components/InventoryTable';
import WinnerHistory from '@/components/WinnerHistory';
import { NordSmithMark } from '@/components/brand/BrandDecor';
import { appConfig } from '@/config/app';
import { downloadCsv } from '@/lib/csv';
import { clearSessionResultId, resetAll } from '@/lib/storage';
import { totalRemaining } from '@/lib/selection';
import { useAppState } from '@/hooks/useAppState';

/* ==================================================================
   ADMIN DASHBOARD  —  /admin  (or #/admin)

   ⚠️ PROTOTYPE AUTH
   The password is compared in the browser against a value bundled into
   the JavaScript. Anyone who opens devtools can read it. It is a
   "keep honest people out" lock for a booth laptop, nothing more.
   Production: move state to a server and gate this route with real
   server-side auth. See README §"Going to production".
   ================================================================== */

const SESSION_AUTH_KEY = 'bgms_admin_authed';

export default function AdminDashboard({ onExit }: { onExit: () => void }) {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION_AUTH_KEY) === '1');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const state = useAppState();

  /* --------------------------- login --------------------------- */
  if (!authed) {
    return (
      <div className="flex min-h-screen items-center justify-center p-5">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (password === appConfig.admin.password) {
              sessionStorage.setItem(SESSION_AUTH_KEY, '1');
              setAuthed(true);
              setError(null);
            } else {
              setError('Incorrect password.');
            }
          }}
          className="w-full max-w-sm border-[4px] border-brand-ink bg-brand-paper p-6 shadow-hard-lg"
        >
          <div className="mb-5 flex items-center gap-3">
            <NordSmithMark className="h-9 w-9 text-brand-red" />
            <div>
              <h1 className="font-display text-2xl uppercase leading-none">Crew Access</h1>
              <p className="font-sans text-xs uppercase tracking-[0.2em] text-brand-ink/55">Lucky Spin control</p>
            </div>
          </div>

          <label htmlFor="admin-password" className="field-label">
            Password
          </label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field-input"
          />
          {error && (
            <p role="alert" className="mt-2 font-sans text-sm font-bold text-brand-red">
              {error}
            </p>
          )}

          <button type="submit" className="btn-red mt-5 w-full">
            Enter
          </button>
          <button
            type="button"
            onClick={onExit}
            className="mt-3 w-full font-sans text-xs uppercase tracking-[0.2em] text-brand-ink/60 underline-offset-4 hover:underline"
          >
            Back to the wheel
          </button>
        </form>
      </div>
    );
  }

  /* ------------------------- dashboard ------------------------- */
  const live = state.results.filter((r) => !r.voided);
  const participants = new Set(live.map((r) => `${r.participantName}|${r.participantReference ?? ''}`)).size;
  const claimed = live.filter((r) => r.claimed).length;
  const awaitingSize = live.filter((r) => r.skuKey === null).length;

  return (
    <div className="min-h-screen pb-16">
      <header className="border-b-[4px] border-brand-ink bg-brand-ink px-5 py-5 text-brand-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <NordSmithMark className="h-8 w-8" />
            <div>
              <h1 className="font-display text-2xl uppercase leading-none">Lucky Spin — Control Room</h1>
              <p className="font-sans text-[0.65rem] uppercase tracking-[0.25em] opacity-60">
                {appConfig.brand.name}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onExit} className="btn-yellow text-sm">
              Back to wheel
            </button>
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem(SESSION_AUTH_KEY);
                setAuthed(false);
                setPassword('');
              }}
              className="btn-paper text-sm"
            >
              Lock
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
        {/* ------------------------- stats ------------------------- */}
        <section aria-labelledby="stats-heading">
          <h2 id="stats-heading" className="mb-3 font-display text-lg uppercase">
            At a glance
          </h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Stat label="Participants" value={participants} tone="bg-brand-yellow" />
            <Stat label="Total spins" value={live.length} tone="bg-brand-red text-brand-paper" />
            <Stat label="Claimed" value={claimed} tone="bg-brand-blue text-brand-paper" />
            <Stat label="Awaiting size" value={awaitingSize} tone="bg-white" />
            <Stat label="Prizes left" value={totalRemaining(state)} tone="bg-white" />
          </div>
        </section>

        {/* ----------------------- inventory ----------------------- */}
        <section aria-labelledby="inventory-heading">
          <h2 id="inventory-heading" className="mb-3 font-display text-lg uppercase">
            Inventory
          </h2>
          <InventoryTable state={state} />
        </section>

        {/* ------------------------ history ------------------------ */}
        <section aria-labelledby="history-heading">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 id="history-heading" className="font-display text-lg uppercase">
              Winner history
            </h2>
            <button
              type="button"
              onClick={() => downloadCsv(state.results)}
              disabled={state.results.length === 0}
              className="btn-blue text-sm"
            >
              Export CSV
            </button>
          </div>
          <WinnerHistory state={state} />
        </section>

        {/* ---------------------- danger zone ---------------------- */}
        <section aria-labelledby="danger-heading" className="border-[3px] border-brand-red bg-brand-paper p-5">
          <h2 id="danger-heading" className="font-display text-lg uppercase text-brand-red">
            Danger zone
          </h2>
          <p className="mt-1 max-w-prose font-sans text-sm text-brand-ink/75">
            Resetting restores every SKU to its configured starting stock, clears the winner history and the
            claim-code counter, and unlocks this browser to spin again. Export the CSV first.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset ALL inventory and winner history? This cannot be undone.')) {
                  resetAll();
                }
              }}
              className="btn-red text-sm"
            >
              Reset inventory & history
            </button>
            <button
              type="button"
              onClick={() => {
                clearSessionResultId();
                window.alert('This browser can spin again.');
              }}
              className="btn-paper text-sm"
            >
              Unlock this browser
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className={`border-[3px] border-brand-ink p-4 shadow-hard-sm ${tone}`}>
      <p className="font-sans text-[0.6rem] font-bold uppercase tracking-[0.2em] opacity-70">{label}</p>
      <p className="mt-1 font-display text-4xl leading-none tabular-nums">{value}</p>
    </div>
  );
}
