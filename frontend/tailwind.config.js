/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // white → dark card surface so bg-white becomes the card color everywhere
        white: '#2a2748',

        // slate → dark equivalents so all slate-* classes go dark automatically
        slate: {
          50:  '#12111d',  // app background
          100: '#1e1c30',  // sidebar / deeper surfaces
          200: '#2a2748',  // card surface / dividers
          300: '#3d3966',  // borders
          400: '#7a75a0',  // placeholders / muted
          500: '#9b8fe0',  // secondary text
          600: '#b8b0e8',  // body text
          700: '#cdc8f0',  // lighter body text
          800: '#ddd9f5',  // near-heading
          900: '#e8e4f8',  // primary text (near-white lavender)
        },

        // primary → violet
        primary: {
          50:  '#f3f0ff',
          100: '#ede8ff',
          200: '#d4ccff',
          300: '#b8acff',
          400: '#9b8fe0',
          500: '#7c6fd4',
          600: '#6b5de8',
          700: '#5548c8',
          800: '#3d3499',
          900: '#252166',
        },

        // accent → lighter violet / lavender
        accent: {
          50:  '#f0eeff',
          100: '#e4e0ff',
          200: '#c9c2ff',
          300: '#a99af9',
          400: '#8e7ef5',
          500: '#7c6fd4',
          600: '#6b5de8',
          700: '#5548c8',
          800: '#3d3499',
          900: '#252166',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in':    'fadeIn 0.5s ease-in-out',
        'slide-up':   'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn:  { from: { opacity: '0' },                                    to: { opacity: '1' } },
        slideUp: { from: { transform: 'translateY(20px)', opacity: '0' },     to: { transform: 'translateY(0)', opacity: '1' } },
      },
    },
  },
  plugins: [],
};
