import type { Config } from 'tailwindcss';
const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { 50: 'rgb(var(--c-50) / <alpha-value>)', 100: 'rgb(var(--c-100) / <alpha-value>)', 200: 'rgb(var(--c-200) / <alpha-value>)', 400: 'rgb(var(--c-400) / <alpha-value>)', 500: 'rgb(var(--c-500) / <alpha-value>)', 700: 'rgb(var(--c-700) / <alpha-value>)', 800: 'rgb(var(--c-800) / <alpha-value>)', 900: 'rgb(var(--c-900) / <alpha-value>)' },
        eco: { DEFAULT: '#10b981', soft: '#34d399' },
      },
      keyframes: { pop: { '0%': { transform: 'scale(.97)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } }, slide: { '0%': { transform: 'translateY(-6px)', opacity: '0' }, '100%': { transform: 'none', opacity: '1' } } },
      animation: { pop: 'pop .18s ease-out', slide: 'slide .25s ease-out' },
    },
  },
  plugins: [],
};
export default config;
