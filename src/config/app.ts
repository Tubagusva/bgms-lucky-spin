/* ==================================================================
   APP CONFIGURATION
   Everything the event team may want to tweak on site.
   ================================================================== */

export const appConfig = {
  brand: {
    name: 'Bakso Gepeng Mas Slamet',
    title: 'LUCKY SPIN',
    tagline: 'Ready to Bakso-kan the Day?',
    subline: 'Enter your name and spin the wheel to win exclusive merchandise.',
    partner: 'Nord & Smith',
    footNote: 'Siap Membaksokan Jabodetabek',
  },

  /** Claim codes render as PREFIX-YEAR-0001. */
  claimCode: {
    prefix: 'BGMS',
    year: 2026,
    padding: 4,
  },

  spin: {
    /** Spin duration in ms. Brief calls for a satisfying 5–7s. */
    durationMs: 6200,
    /** Duration used when the visitor prefers reduced motion. */
    reducedDurationMs: 900,
    /** Full rotations before settling. */
    minTurns: 5,
    maxTurns: 7,
  },

  form: {
    /** Show the optional reference field (ticket no. / email / phone / ID). */
    showReferenceField: true,
    referenceLabel: 'Nomor HP',
    /** Set true to make the reference mandatory (useful for ticketed events). */
    requireReference: true,
  },

  rules: {
    /**
     * 'kiosk'  — crew-operated tablet at the booth. After a prize is handed
     *            over, "Next Participant" clears the screen for the next
     *            person in the queue. The crew standing there IS the
     *            anti-duplicate control, so no browser lock is needed.
     * 'public' — a link or QR code participants open on their own phone.
     *            One spin per browser, enforced via localStorage. Note this
     *            is defeatable with a second browser — for a real public
     *            link you need the server-side flow in README §"Going to
     *            production".
     */
    mode: 'kiosk' as 'kiosk' | 'public',
    /** Public stock indicator copy. Detailed numbers stay in /admin. */
    publicStockNote: 'Limited prizes available.',
  },

  admin: {
    /**
     * ⚠️ PROTOTYPE ONLY.
     * This password lives in the client bundle, so anyone who opens
     * devtools can read it. It stops a curious participant, not an
     * attacker. In production, move inventory + results to a real
     * backend and put the dashboard behind proper server-side auth
     * (session cookie, SSO, or a signed JWT). See README §"Going to
     * production".
     */
    password: 'baksogepeng2026',
    /** Route the dashboard answers to. Hash route also works: #/admin */
    path: '/admin',
  },

  sound: {
    /** Sounds are synthesised with the Web Audio API — no audio files to ship. */
    enabledByDefault: true,
  },
} as const;
