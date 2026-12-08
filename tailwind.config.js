/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        labyrinth: {
          bg: '#0D0A12',
          surface: '#161120',
          panel: '#1C1528',
          border: '#2F2342',
        },
        soulgem: {
          magenta: '#E11D48',
          glow: '#FB7185',
          deep: '#9F1239',
        },
        antique: {
          gold: '#D4AF37',
          light: '#F2D675',
          muted: '#8C7228',
        },
        parchment: '#F3ECE1',
      },
      fontFamily: {
        display: ['"Cinzel"', '"Noto Serif KR"', 'Georgia', 'serif'],
        serif: ['"Noto Serif KR"', 'Georgia', 'serif'],
        sans: ['"Pretendard"', '"Noto Sans KR"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        'rune-gothic': ['"MadokaRunes-Gothic"', 'serif'],
        'rune-handwritten': ['"MadokaRunes-Handwritten"', 'cursive'],
      },
      boxShadow: {
        magenta: '0 0 24px rgba(225, 29, 72, 0.25)',
        gold: '0 0 20px rgba(212, 175, 55, 0.18)',
        labyrinth: '0 12px 40px rgba(0, 0, 0, 0.65)',
      },
    },
  },
  plugins: [],
};
