import { prizeInventory, skuKeys, wheelSegments } from '@/config/prizes';
import { adjustStock, setStock, toggleSegment } from '@/lib/engine';
import { segmentAvailable, pendingReservations } from '@/lib/selection';
import type { AppState } from '@/types';

/* ==================================================================
   INVENTORY TABLE (admin)
   Per-SKU remaining stock with manual correction, plus a master
   on/off switch per wheel segment.
   ================================================================== */

export default function InventoryTable({ state }: { state: AppState }) {
  return (
    <div className="space-y-6">
      {/* ------------------------- per SKU ------------------------- */}
      <div className="overflow-x-auto border-[3px] border-brand-ink bg-white">
        <table className="w-full min-w-[560px] border-collapse text-left">
          <caption className="sr-only">Remaining stock per SKU</caption>
          <thead>
            <tr className="bg-brand-red text-brand-paper">
              <th scope="col" className="p-3 font-display text-sm uppercase tracking-wider">Item</th>
              <th scope="col" className="p-3 font-display text-sm uppercase tracking-wider">Initial</th>
              <th scope="col" className="p-3 font-display text-sm uppercase tracking-wider">Given</th>
              <th scope="col" className="p-3 font-display text-sm uppercase tracking-wider">Remaining</th>
              <th scope="col" className="p-3 font-display text-sm uppercase tracking-wider">Adjust</th>
            </tr>
          </thead>
          <tbody>
            {skuKeys.map((sku, i) => {
              const initial = prizeInventory[sku].stock;
              const remaining = state.stock[sku] ?? 0;
              const given = Math.max(0, initial - remaining);
              return (
                <tr key={sku} className={i % 2 === 0 ? 'bg-brand-paper/60' : 'bg-white'}>
                  <th scope="row" className="p-3 font-slab text-sm font-normal">
                    {prizeInventory[sku].label}
                  </th>
                  <td className="p-3 font-sans text-sm tabular-nums">{initial}</td>
                  <td className="p-3 font-sans text-sm tabular-nums">{given}</td>
                  <td className="p-3">
                    <span
                      className={`inline-block border-[2px] border-brand-ink px-2 py-0.5 font-display text-base tabular-nums ${
                        remaining === 0 ? 'bg-brand-red text-brand-paper' : 'bg-brand-yellow'
                      }`}
                    >
                      {remaining}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => adjustStock(sku, -1)}
                        aria-label={`Decrease ${prizeInventory[sku].label} by one`}
                        className="h-8 w-8 border-[2px] border-brand-ink bg-white font-display leading-none"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => adjustStock(sku, 1)}
                        aria-label={`Increase ${prizeInventory[sku].label} by one`}
                        className="h-8 w-8 border-[2px] border-brand-ink bg-white font-display leading-none"
                      >
                        +
                      </button>
                      <input
                        type="number"
                        min={0}
                        defaultValue={remaining}
                        key={`${sku}-${remaining}`}
                        onBlur={(e) => setStock(sku, Number(e.target.value))}
                        aria-label={`Set ${prizeInventory[sku].label} stock`}
                        className="h-8 w-20 border-[2px] border-brand-ink px-2 font-sans text-sm tabular-nums"
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* --------------------- per wheel segment -------------------- */}
      <div>
        <h3 className="mb-3 font-display text-lg uppercase">Wheel Segments</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {wheelSegments.map((segment) => {
            const disabled = state.disabledSegments.includes(segment.key);
            const available = segmentAvailable(state, segment);
            const held = pendingReservations(state, segment.key);
            return (
              <div key={segment.key} className="border-[3px] border-brand-ink bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg uppercase leading-none">{segment.label}</p>
                    <p className="mt-1 font-sans text-xs text-brand-ink/70">
                      {available} available
                      {held > 0 && ` · ${held} awaiting size`}
                    </p>
                  </div>
                  <span
                    className="mt-0.5 h-6 w-6 flex-none border-[2px] border-brand-ink"
                    style={{ backgroundColor: segment.fill }}
                    aria-hidden="true"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => toggleSegment(segment.key)}
                  aria-pressed={!disabled}
                  className={`mt-3 w-full border-[3px] border-brand-ink px-3 py-2 font-display text-sm uppercase tracking-wide ${
                    disabled ? 'stripes bg-brand-paper text-brand-ink/70' : 'bg-brand-blue text-brand-paper'
                  }`}
                >
                  {disabled ? 'Disabled — enable' : 'Enabled — disable'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
