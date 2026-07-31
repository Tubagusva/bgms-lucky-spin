# Bakso Gepeng Mas Slamet — Lucky Spin

Interactive prize wheel for the Bakso Gepeng Mas Slamet × Nord & Smith activation.
React + TypeScript + Vite + Tailwind. Runs entirely in the browser; no backend required
for the prototype.

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```bash
npm run build      # typecheck + production build → dist/
npm run preview    # serve the production build locally
npm run typecheck  # tsc --noEmit
npm run verify     # logic audit (see below) — 24 assertions, no test framework needed
```

Node 18+ required (Node 22 recommended).

---

## Folder structure

```
bgms-lucky-spin/
├── index.html                     # font links + root
├── tailwind.config.js             # brand palette, typefaces, hard shadows
├── vercel.json / netlify.toml     # SPA rewrites so /admin survives a refresh
├── public/assets/prizes/          # optional PNG overrides (empty by default)
├── scripts/verify-logic.ts        # headless audit of the spin/stock rules
└── src/
    ├── config/
    │   ├── prizes.ts              # ← INVENTORY + WHEEL SEGMENTS + T-SHIRT SIZES
    │   └── app.ts                 # ← copy, spin timing, admin password, form options
    ├── types/index.ts
    ├── lib/
    │   ├── storage.ts             # atomic localStorage layer
    │   ├── selection.ts           # stock-weighted picking, availability rules
    │   ├── engine.ts              # spin / confirm size / claim / void / adjust
    │   ├── csv.ts                 # CSV export
    │   ├── sound.ts               # Web Audio synthesis (no audio files)
    │   └── format.ts              # claim codes, ids, dates
    ├── hooks/                     # useAppState, useReducedMotion, useRoute
    ├── components/
    │   ├── ParticipantForm.tsx
    │   ├── SpinWheel.tsx
    │   ├── PrizeWheelSegment.tsx
    │   ├── WinnerModal.tsx
    │   ├── TShirtSizeSelector.tsx
    │   ├── ClaimConfirmation.tsx
    │   ├── AdminDashboard.tsx
    │   ├── InventoryTable.tsx
    │   ├── WinnerHistory.tsx
    │   ├── Modal.tsx, Confetti.tsx, SoundToggle.tsx
    │   └── brand/                 # PrizeIllustration, BrandDecor (cart, bowl, stool…)
    └── pages/SpinPage.tsx
```

---

## Configuration

### Inventory — `src/config/prizes.ts`

```ts
export const prizeInventory = {
  zine:              { label: 'Zine',                      stock: 300 },
  stickerPack:       { label: 'Sticker Pack',              stock: 300 },
  tshirtExternalLXL: { label: 'T-Shirt External — L–XL',   stock:  75 },
  tshirtExternalXXL: { label: 'T-Shirt External — XXL',    stock:  75 },
  tshirtInternal:    { label: 'T-Shirt Internal — S–XXL',  stock:  24 },
  keychain:          { label: 'Keychain',                  stock: 150 },
  toteBag:           { label: 'Tote Bag',                  stock: 150 },
};
```

1,074 units total against ~600 expected participants.

The five **public** wheel segments live in `wheelSegments` just below it — all three
T-shirt SKUs sit behind a single `T-Shirt` segment. Size options and which box each
size draws from are in `tshirtSizeOptions`.

Editing stock in this file only affects a **fresh** browser. Once someone has spun,
the live numbers live in localStorage — use the admin panel's manual adjustment or
**Reset inventory** to re-seed from the config.

### Copy, timing, password — `src/config/app.ts`

Headline copy, spin duration (default 6.2s, 5–7 rotations), the optional reference
field, the public "Limited prizes available." note and the admin password.

---

## How the prize logic works

**Order of operations on every spin:**

1. `pickSegment()` builds the pool of segments that are *enabled* **and** have
   `available > 0`.
2. It picks one with probability proportional to remaining stock
   (300-unit zine ≈ 2× a 150-unit tote). A sold-out or disabled prize has weight 0
   and is unreachable.
3. Stock is decremented and the result record is written **in the same atomic
   `mutate()` call** — before a single frame of animation.
4. Only then is the wheel told which index to stop on.

**Why the wheel always lands correctly.** Segments run clockwise from 12 o'clock,
where the pointer sits, so segment *i* is centred at `(i + 0.5) × 72°`. Rotating by
`R` puts that centre at `centre + R`; the wheel therefore rotates to
`R ≡ −centre (mod 360)`, plus 5–7 whole turns and a random offset smaller than half
a wedge. `npm run verify` simulates 20,000 spins and checks the pointer lands in the
intended wedge every time.

**T-shirts** are the one deferred case. Stock can't be taken at spin time because the
size isn't known yet, so the win is held as a *soft reservation*: the shirt is
subtracted from the wheel's available count immediately (nobody else can be promised
it), but the physical box is only decremented when the winner confirms a size. If a
size sells out in between, the engine rejects the confirmation and asks for another.

---

## Anti-duplicate rules (prototype)

| Rule | Mechanism |
| --- | --- |
| One spin per browser | Result id stored in localStorage; the wheel is disabled once set |
| Refresh replays the same prize | `useSessionResult()` restores the record instead of spinning again |
| No double stock deduction | Decrement and record creation share one atomic write |
| No repeat clicks mid-spin | Button disabled while `spinning` |
| No form resubmission | Form locks after "Continue to Spin" |
| Stock never negative | Clamped at 0 in `mutate()` on every write |

**Limits, stated plainly:** localStorage is per-browser. A participant with a second
browser, a private window, or a different phone can spin again. That is fine for a
single crew-operated booth tablet; it is not fine for a public link.

### Going to production (real backend)

Replace `src/lib/storage.ts` — it is the only file that touches persistence — with
API calls, and move `spin()` server-side:

1. **Database.** `participants`, `inventory` (one row per SKU) and `results` tables.
   Supabase, Postgres, Firebase or a Google Sheet + Apps Script endpoint all work.
2. **One endpoint: `POST /api/spin`.** Inside a transaction: `SELECT … FOR UPDATE`
   the inventory rows, pick the weighted prize, decrement, insert the result, commit.
   The transaction is what makes concurrent booths safe — this is the part
   localStorage cannot do.
3. **Identity.** Unique-constrain the participant (ticket number, phone, or email) in
   the database and reject a second spin server-side. Optionally issue a signed
   one-time token per QR code so a link can't be shared.
4. **Admin auth.** Delete `appConfig.admin.password` and put `/admin` behind real
   server-side auth (session cookie, SSO, or a signed JWT). The current password is
   bundled into the JavaScript and is readable by anyone with devtools — it is a
   "keep honest people out" lock, nothing more.
5. **Front end.** Swap `useAppState()` for a fetch/SWR hook. Components and the wheel
   need no changes: the engine already decides the prize before animating, which is
   exactly the shape a server response takes.

---

## Running the booth

### Kiosk vs public mode — `src/config/app.ts` → `rules.mode`

| | `'kiosk'` (default) | `'public'` |
| --- | --- | --- |
| Setup | One tablet, crew-operated | QR code / link on each guest's phone |
| Next guest | "Next Participant →" button clears the screen | Each phone spins once |
| Duplicate control | The crew standing there | localStorage (defeatable — see below) |

In kiosk mode the flow per guest is: type name → confirm → spin → hand over the
prize → **Next Participant →**. Nothing in the inventory or the winner history is
touched by that reset; only the screen clears. The button appears in the result
card and at the bottom of the claim receipt.

In public mode the browser is locked after one spin. A guest can still spin again
from a second browser or a private window — if that matters, you need the
server-side flow in §"Going to production", not a client-side rule.

### Recording the results

Everything is written to that browser's localStorage as it happens. To recap:

`/admin` → **Export CSV** → columns: claim code, participant name, reference,
prize, T-shirt size, spin time, claimed, claim time, status (valid / voided).

Also on that screen: participants, total spins, claimed, awaiting size, prizes left,
plus per-SKU remaining stock.

> **This is the operational constraint to plan around.** Data and inventory live in
> the browser that ran the spin. Two tablets = two separate inventories that both
> think they have 300 zines, and two CSVs you have to merge by hand. For a single
> booth station that is fine. For two or more stations running at once, you need the
> shared backend described below — do not try to solve it with two tablets and a
> spreadsheet.

Export before you close the browser, and before anyone hits **Reset inventory**.

---

## Admin dashboard

Go to `/admin` (or `#/admin` on a host without SPA rewrites), or use the "Crew access"
link in the page footer.

Default password: **`baksogepeng2026`** — change it in `src/config/app.ts`.

Included: participants / spins / claimed / awaiting-size / prizes-left counters,
per-SKU inventory with ±1 and direct-set adjustment, per-segment enable/disable,
searchable winner history (name, reference, claim code) with prize and status
filters, mark-as-claimed, undo (returns the unit to stock), CSV export, reset
inventory, and "unlock this browser".

---

## Replacing the placeholder prize images

The app ships with built-in vector illustrations, so nothing is missing out of the box.
To use real product cut-outs:

1. Drop transparent PNGs (square, ~800×800, product centred with ~10% padding) into
   `public/assets/prizes/`:
   `zine.png`, `tshirt.png`, `sticker-pack.png`, `keychain.png`, `tote-bag.png`
2. Uncomment the matching `image:` line on that segment in `src/config/prizes.ts`.
3. Reload. If a file is missing or fails to load, the component falls back to the
   vector drawing — no broken image icons, ever.

---

## Deployment

**Vercel**

```bash
npm i -g vercel
vercel            # preview
vercel --prod     # production
```

Or connect the Git repo: framework **Vite**, build `npm run build`, output `dist`.
`vercel.json` already rewrites all paths to `index.html` so `/admin` survives a refresh.

**Netlify**

```bash
npm i -g netlify-cli
npm run build
netlify deploy --prod --dir=dist
```

`netlify.toml` carries the build settings and the SPA redirect.

**Any static host** (S3, Nginx, a laptop at the booth): `npm run build`, serve `dist/`,
and add a catch-all rewrite to `index.html`. Without one, use the `#/admin` route.

> Offline booth: the four Google Fonts are the only external request. Download them
> into `public/fonts` and swap the `<link>` in `index.html` for a local `@font-face`
> block, and the app runs with no network at all.

---

## Accessibility & motion

Keyboard-operable throughout, focus trapped inside modals with Escape to close,
`aria-live` status line under the wheel, labelled form fields with inline errors,
AA contrast on every colour pairing, and 44px+ touch targets. `prefers-reduced-motion`
shortens the spin to 0.9s with a single rotation and disables the confetti — the
pointer still lands on the same prize.

Sound is synthesised with the Web Audio API (ticks, launch sweep, win arpeggio), so
there are no audio files to fail. The context is created on the first user gesture,
never on load, and the mute toggle sits bottom-right and persists.

---

## Verification

```bash
npm run verify
```

Runs the real engine headlessly and asserts: the full 1,074-unit inventory drains
exactly once with no negative stock; each SKU hands out exactly its configured
quantity; claim codes are unique and sequential; draw frequencies track remaining
stock within ±2pp over 20,000 draws; sold-out and disabled prizes are never selected;
T-shirt sizes decrement the correct box and cannot double-decrement; admin undo
returns the unit; and 20,000 simulated spins all stop on the intended wedge.
