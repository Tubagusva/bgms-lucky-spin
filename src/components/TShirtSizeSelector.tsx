import { useState } from 'react';
import Modal from '@/components/Modal';
import { tshirtSizeOptions } from '@/config/prizes';
import { confirmTshirtSize } from '@/lib/engine';
import { useAppState } from '@/hooks/useAppState';

/* ==================================================================
   T-SHIRT SIZE SELECTOR
   Only sizes with stock are offered, and the stock is decremented at
   the moment of confirmation — not at the moment of winning. If a size
   sells out between rendering and tapping, the engine rejects it and
   the participant is asked to pick again.
   ================================================================== */

interface Props {
  open: boolean;
  resultId: string;
  onConfirmed: () => void;
  onClose: () => void;
}

export default function TShirtSizeSelector({ open, resultId, onConfirmed, onClose }: Props) {
  const state = useAppState();
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const options = tshirtSizeOptions.map((option) => ({
    ...option,
    remaining: state.stock[option.sku] ?? 0,
  }));
  const available = options.filter((o) => o.remaining > 0);

  function handleConfirm() {
    if (!selected) {
      setError('Please select a size.');
      return;
    }
    const outcome = confirmTshirtSize(resultId, selected);
    if (!outcome.ok) {
      setError(outcome.reason ?? 'Something went wrong. Please call the crew.');
      setSelected(null);
      return;
    }
    onConfirmed();
  }

  return (
    <Modal open={open} onClose={onClose} labelledBy="size-heading" tone="bg-brand-paper">
      <div className="border-b-[4px] border-brand-ink bg-brand-blue px-6 py-6 text-brand-paper">
        <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.3em] opacity-80">Step 02</p>
        <h2 id="size-heading" className="mt-1 font-display text-3xl uppercase leading-none">
          Choose Your T-Shirt Size
        </h2>
      </div>

      <div className="p-5 sm:p-6">
        {available.length === 0 ? (
          <p role="alert" className="border-[3px] border-brand-ink bg-brand-red p-4 font-display uppercase text-brand-paper">
            All sizes are gone. Please speak to the event crew.
          </p>
        ) : (
          <>
            <fieldset>
              <legend className="sr-only">Available sizes</legend>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {available.map((option) => {
                  const isSelected = selected === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setSelected(option.id);
                        setError(null);
                      }}
                      aria-pressed={isSelected}
                      className={`flex min-h-[92px] flex-col items-center justify-center border-[3px] border-brand-ink
                                  px-2 py-3 transition-transform active:translate-y-[2px]
                                  ${isSelected ? 'bg-brand-red text-brand-paper shadow-hard' : 'bg-white text-brand-ink shadow-hard-sm'}`}
                    >
                      <span className="font-display text-2xl uppercase leading-none">{option.label}</span>
                      {option.internal && (
                        <span className="mt-1 font-sans text-[0.6rem] font-bold uppercase tracking-widest">
                          Internal
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {/* Notes, not numbers — participants never see stock counts. */}
            <p className="mt-4 font-sans text-xs leading-relaxed text-brand-ink/60">
              Sizes shown are the ones still available. Internal allocation is reserved for crew.
            </p>

            {error && (
              <p role="alert" className="mt-4 border-[3px] border-brand-ink bg-brand-yellow p-3 font-sans text-sm font-bold">
                {error}
              </p>
            )}

            <button type="button" onClick={handleConfirm} disabled={!selected} className="btn-red mt-5 w-full">
              Confirm Size
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-3 w-full border-b-2 border-brand-ink/50 py-1 font-sans text-xs font-bold uppercase tracking-[0.2em] text-brand-ink/70"
        >
          Back
        </button>
      </div>
    </Modal>
  );
}
