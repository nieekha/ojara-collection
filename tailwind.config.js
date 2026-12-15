/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans Variable', 'DM Sans', 'Inter Variable', 'system-ui', 'sans-serif'],
        display: ['Inter Variable', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        black: '#0A0A0A',
        error: '#D94F3D',
      },
    },
  },
  plugins: [],
}
