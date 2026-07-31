/* ==================================================================
   GOOGLE SHEETS LOGGING
   Every spin result is fired off to a Google Apps Script Web App,
   which appends one row per participant: Name | Phone | Prize.

   Setup:
   1. Create a Google Sheet with headers  No | Nama | Nomor HP | Hadiah
      (put =ARRAYFORMULA(IF(B2:B="";"";ROW(B2:B)-1)) in A2 for auto numbering).
   2. Extensions → Apps Script → paste the doPost() handler from the
      project README → Deploy → New deployment → Web app
      (Execute as: Me, Who has access: Anyone).
   3. Paste the resulting /exec URL below.

   This call never blocks or fails the spin: the prize is already
   decided and persisted locally (see lib/engine.ts) before this runs,
   so a flaky connection at the booth can never cost someone their
   prize — it just means that row gets logged a little late, or needs
   a manual backfill from /admin's CSV export.
   ================================================================== */

const GOOGLE_SHEETS_WEB_APP_URL =
  'https://script.google.com/macros/s/AKfycbyVhNzhzzyNxQiXee-5deCDgjMHa1U26oi9SXoOF7qbtTjrwgNiZlmsT7YJoBksCwDR/exec';

export interface SheetLogEntry {
  name: string;
  phone: string | null;
  prize: string;
  claimCode: string;
}

export function logSpinToSheet(entry: SheetLogEntry): void {
  if (!GOOGLE_SHEETS_WEB_APP_URL || GOOGLE_SHEETS_WEB_APP_URL.startsWith('PASTE_')) {
    console.warn('[BGMS] Google Sheets URL not configured — skipping row log.');
    return;
  }

  // Fire-and-forget: no-cors means we can't read the response, so we
  // don't await it or let it affect the UI in any way.
  fetch(GOOGLE_SHEETS_WEB_APP_URL, {
    method: 'POST',
    mode: 'no-cors',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({
      fullName: entry.name,
      phone: entry.phone ?? '',
      prize: entry.prize,
      claimCode: entry.claimCode,
    }),
  }).catch((err) => {
    console.warn('[BGMS] Could not log spin to Google Sheets:', err);
  });
}
