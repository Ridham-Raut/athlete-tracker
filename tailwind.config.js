/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        surface: {
          950: '#07090d',
          900: '#0c1017',
          850: '#11161f',
          800: '#161c27',
          700: '#212938',
          600: '#2d3748',
        },
      },
    },
  },
  plugins: [],
};
