import type { Config } from 'tailwindcss';
const v = (n: number) => `rgb(var(--c-${n}) / <alpha-value>)`;
const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 50: v(50), 100: v(100), 200: v(200), 400: v(400), 500: v(500), 700: v(700), 800: v(800), 900: v(900) },
        eco: { DEFAULT: '#34d399', soft: '#6ee7b7' },
        heat: '#fb923c',
        cold: '#38bdf8',
        alarm: '#f87171',
      },
      keyframes: {
        pop: { '0%': { transform: 'scale(.96)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        slide: { '0%': { transform: 'translateY(-10px)', opacity: '0', maxHeight: '0' }, '100%': { transform: 'none', opacity: '1', maxHeight: '200px' } },
      },
      animation: { pop: 'pop .22s cubic-bezier(.2,.8,.2,1)', slide: 'slide .4s cubic-bezier(.2,.8,.2,1)' },
    },
  },
  plugins: [],
};
export default config;
