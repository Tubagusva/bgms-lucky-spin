import { useId, useState } from 'react';
import { appConfig } from '@/config/app';
import { cleanName } from '@/lib/format';
import type { Participant } from '@/lib/engine';

/* ==================================================================
   PARTICIPANT FORM
   Gate in front of the wheel: nothing can spin until a name exists and
   the participant ticks the confirmation box.
   ================================================================== */

interface Props {
  onSubmit: (participant: Participant) => void;
  /** Locked state after the participant has continued. */
  participant: Participant | null;
  onEdit: () => void;
  disabled?: boolean;
}

export default function ParticipantForm({ onSubmit, participant, onEdit, disabled }: Props) {
  const nameId = useId();
  const refId = useId();
  const confirmId = useId();

  const [name, setName] = useState('');
  const [reference, setReference] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; confirm?: string; reference?: string }>({});

  /* ------------------------- locked state ------------------------- */
  if (participant) {
    return (
      <section
        aria-labelledby="participant-locked-heading"
        className="ink-box bg-brand-yellow p-5 shadow-hard sm:p-6"
      >
        <h2
          id="participant-locked-heading"
          className="font-display text-xs uppercase tracking-[0.25em] text-brand-ink/70"
        >
          Player
        </h2>
        <p className="mt-1 break-words font-display text-3xl uppercase leading-none sm:text-4xl">
          {participant.name}
        </p>
        {participant.reference && (
          <p className="mt-2 font-sans text-sm text-brand-ink/75">Ref: {participant.reference}</p>
        )}
        <button
          type="button"
          onClick={onEdit}
          disabled={disabled}
          className="mt-4 border-b-2 border-brand-ink font-sans text-xs font-bold uppercase tracking-[0.18em]
                     disabled:cursor-not-allowed disabled:opacity-40"
        >
          Not you? Change name
        </button>
      </section>
    );
  }

  /* ------------------------- editable form ------------------------ */
  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    const cleaned = cleanName(name);
    const nextErrors: typeof errors = {};

    if (cleaned.length < 2) nextErrors.name = 'Please enter your full name.';
    if (appConfig.form.requireReference && !reference.trim()) {
      nextErrors.reference = 'Please enter your phone number.';
    }
    if (!confirmed) nextErrors.confirm = 'Please confirm your information before continuing.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({ name: cleaned, reference: reference.trim() || null });
  }

  return (
    <section aria-labelledby="participant-heading" className="ink-box bg-brand-paper p-5 shadow-hard sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="tag bg-brand-red text-brand-paper">Step 01</span>
        <h2 id="participant-heading" className="font-display text-2xl uppercase leading-none">
          Your Details
        </h2>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-4">
          <label htmlFor={nameId} className="field-label">
            Full Name <span aria-hidden="true">*</span>
          </label>
          <input
            id={nameId}
            name="fullName"
            type="text"
            autoComplete="name"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? `${nameId}-error` : undefined}
            className="field-input"
            placeholder="e.g. Slamet Riyadi"
          />
          {errors.name && (
            <p id={`${nameId}-error`} role="alert" className="mt-1 font-sans text-sm font-bold text-brand-red">
              {errors.name}
            </p>
          )}
        </div>

        {appConfig.form.showReferenceField && (
          <div className="mb-4">
            <label htmlFor={refId} className="field-label">
              {appConfig.form.referenceLabel}{' '}
              {!appConfig.form.requireReference && (
                <span className="font-normal normal-case tracking-normal text-brand-ink/50">(optional)</span>
              )}
            </label>
            <input
              id={refId}
              name="reference"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              value={reference}
              maxLength={20}
              onChange={(e) => setReference(e.target.value)}
              aria-invalid={Boolean(errors.reference)}
              className="field-input"
              placeholder="e.g. 0812xxxxxxx"
            />
            {errors.reference && (
              <p role="alert" className="mt-1 font-sans text-sm font-bold text-brand-red">
                {errors.reference}
              </p>
            )}
          </div>
        )}

        <div className="mb-5 flex items-start gap-3 border-[3px] border-dashed border-brand-ink/40 p-3">
          <input
            id={confirmId}
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            aria-describedby={errors.confirm ? `${confirmId}-error` : undefined}
            className="mt-0.5 h-6 w-6 flex-none accent-[#ED3022]"
          />
          <label htmlFor={confirmId} className="font-sans text-sm leading-snug">
            I confirm that the information above is correct.
          </label>
        </div>
        {errors.confirm && (
          <p id={`${confirmId}-error`} role="alert" className="-mt-3 mb-4 font-sans text-sm font-bold text-brand-red">
            {errors.confirm}
          </p>
        )}

        <button type="submit" className="btn-red w-full">
          Continue to Spin
        </button>

        <p className="mt-3 font-sans text-xs leading-relaxed text-brand-ink/60">
          One spin per participant. {appConfig.rules.publicStockNote}
        </p>
      </form>
    </section>
  );
}
