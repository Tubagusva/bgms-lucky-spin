import type { PrizeKey, SkuConfig, SkuKey, TShirtSizeOption, WheelSegmentConfig } from '@/types';

/* ==================================================================
   PRIZE INVENTORY — the one file the event team edits.
   Source: APMF stock plan (600 potential participants).
   ================================================================== */

export const prizeInventory: Record<SkuKey, SkuConfig> = {
  tshirt: {
    label: 'T-Shirt',
    stock: 140,
  },
  keychain: {
    label: 'Keychain',
    stock: 150,
  },
  toteBag: {
    label: 'Tote Bag',
    stock: 150,
  },
};

/* ------------------------------------------------------------------
   WHEEL SEGMENTS
   Five public segments. All three T-shirt SKUs sit behind one segment;
   the size is chosen by the winner after the spin.

   Colours alternate red / yellow / blue / paper so no two neighbours
   clash, and every combination clears WCAG AA at this type size.
   ------------------------------------------------------------------ */

export const wheelSegments: WheelSegmentConfig[] = [
  {
    key: 'toteBag1',
    label: 'Tote Bag',
    short: 'TOTE BAG',
    skus: ['toteBag'],
    fill: '#ED3022',
    text: '#EAEAE2',
    // image: '/assets/prizes/tote-bag.png',
  },
  {
    key: 'keychain1',
    label: 'Keychain',
    short: 'KEYCHAIN',
    skus: ['keychain'],
    fill: '#EAEAE2',
    text: '#2E2322',
    // image: '/assets/prizes/keychain.png',
  },
  {
    key: 'toteBag2',
    label: 'Tote Bag',
    short: 'TOTE BAG',
    skus: ['toteBag'],
    fill: '#2E2322',
    text: '#EAEAE2',
    // image: '/assets/prizes/tote-bag.png',
  },
  {
    key: 'keychain2',
    label: 'Keychain',
    short: 'KEYCHAIN',
    skus: ['keychain'],
    fill: '#212CEB',
    text: '#EAEAE2',
    // image: '/assets/prizes/keychain.png',
  },
  {
    key: 'tshirt',
    label: 'T-Shirt',
    short: 'T-SHIRT',
    skus: ['tshirt'],
    fill: '#FAE260',
    text: '#2E2322',
    // image: '/assets/prizes/tshirt.png',
  },
];

/* ------------------------------------------------------------------
   T-SHIRT SIZES
   Currently unused: the T-Shirt segment has no size step anymore, it's
   a single flat prize. Left as an empty array (rather than ripping the
   size-picker feature out) in case sizes come back later.
   ------------------------------------------------------------------ */

export const tshirtSizeOptions: TShirtSizeOption[] = [];

/** Fast lookups. */
export const segmentByKey = Object.fromEntries(
  wheelSegments.map((s) => [s.key, s]),
) as Record<PrizeKey, WheelSegmentConfig>;

export const skuKeys = Object.keys(prizeInventory) as SkuKey[];

/** Initial stock map, derived from prizeInventory so there is one source of truth. */
export function initialStock(): Record<SkuKey, number> {
  return skuKeys.reduce(
    (acc, key) => {
      acc[key] = prizeInventory[key].stock;
      return acc;
    },
    {} as Record<SkuKey, number>,
  );
}
