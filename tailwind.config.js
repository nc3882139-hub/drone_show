/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          bg: '#0a0a0f',
          card: '#12121a',
          cardHover: '#1a1a25',
        },
        neon: {
          violet: '#9b59b6',
          cyan: '#00d4ff',
          gold: '#ffd700',
        },
        soft: {
          white: '#e8e8f0',
          lightGray: '#4a4a5a',
        },
      },
    },
  },
  plugins: [],
}