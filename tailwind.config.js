/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      colors: {
        marca: { 50: '#eef3ff', 100: '#dce6ff', 200: '#b9ccff', 500: '#3b6cf6', 600: '#2f58d6', 700: '#2546ad' },
        tinta: { 900: '#16213a', 700: '#3a4560', 500: '#6b7490', 300: '#a9b0c4' },
      },
      boxShadow: { suave: '0 1px 2px rgba(16,24,40,.04), 0 1px 3px rgba(16,24,40,.06)' },
    },
  },
  plugins: [],
}
