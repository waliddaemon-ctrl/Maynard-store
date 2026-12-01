/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { cairo: ['var(--font-cairo)', 'sans-serif'], kufi: ['var(--font-cairo)', 'sans-serif'], cinzel: ['var(--font-cinzel)', 'Georgia', 'serif'] },
      colors: {
        gold: { 300: '#f3dc9a', 400: '#e6c36a', 500: '#d4af37', 600: '#b8922a' },
        ink: { 900: '#07070a', 800: '#0d0d12', 700: '#14141b' }
      }
    }
  },
  plugins: []
};
