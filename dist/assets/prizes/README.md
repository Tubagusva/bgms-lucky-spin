# Prize images

The app ships with built-in vector illustrations, so **this folder can stay empty**
and nothing will break.

To use real product cut-outs instead:

1. Export transparent PNGs (square, ~800×800px, product centred with ~10% padding):

   ```
   /public/assets/prizes/zine.png
   /public/assets/prizes/tshirt.png
   /public/assets/prizes/sticker-pack.png
   /public/assets/prizes/keychain.png
   /public/assets/prizes/tote-bag.png
   ```

2. Uncomment the matching `image:` line in `src/config/prizes.ts`:

   ```ts
   {
     key: 'zine',
     label: 'Zine',
     …
     image: '/assets/prizes/zine.png',
   }
   ```

3. Reload. If a file is missing or fails to load, the component silently
   falls back to the vector illustration — there are no broken image icons.

Note: paths are absolute from the site root (`/assets/…`), not relative,
because Vite serves `public/` from the root.
