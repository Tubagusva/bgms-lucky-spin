/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Bakso Gepeng Mas Slamet / Nord & Smith palette (from the brand moodboard)
        brand: {
          red: '#ED3022',
          yellow: '#FAE260',
          blue: '#212CEB',
          paper: '#EAEAE2',
          ink: '#2E2322',
        },
      },
      fontFamily: {
        // Bold condensed display (posters, headlines)
        display: ['Anton', 'Impact', 'Haettenschweiler', 'sans-serif'],
        // Retro slab (labels, stamps, packaging)
        slab: ['"Alfa Slab One"', 'Rockwell', 'Georgia', 'serif'],
        // Script accent (the "Bakso Gepeng" signature look)
        script: ['Yellowtail', '"Brush Script MT"', 'cursive'],
        // Clean sans for forms + instructions
        sans: ['Archivo', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        // Hard "screen-printed" offset shadows — no soft blur anywhere
        hard: '4px 4px 0 0 #2E2322',
        'hard-sm': '2px 2px 0 0 #2E2322',
        'hard-lg': '8px 8px 0 0 #2E2322',
        'hard-red': '6px 6px 0 0 #ED3022',
      },
      keyframes: {
        stampIn: {
          '0%': { transform: 'scale(2.4) rotate(-18deg)', opacity: '0' },
          '60%': { transform: 'scale(0.92) rotate(-6deg)', opacity: '1' },
          '100%': { transform: 'scale(1) rotate(-4deg)', opacity: '1' },
        },
        popIn: {
          '0%': { transform: 'scale(0.85) translateY(16px)', opacity: '0' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        wobble: {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
        slowSpin: {
          from: { transform: 'rotate(0deg)' },
          to: { transform: 'rotate(360deg)' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        stampIn: 'stampIn 520ms cubic-bezier(.2,1.4,.4,1) both',
        popIn: 'popIn 260ms ease-out both',
        wobble: 'wobble 2.4s ease-in-out infinite',
        slowSpin: 'slowSpin 14s linear infinite',
        marquee: 'marquee 28s linear infinite',
      },
    },
  },
  plugins: [],
};
