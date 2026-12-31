import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        rink: {
          950: '#07131d',
          900: '#0b1c28',
          800: '#102634',
          700: '#1c3746',
          500: '#64dbc0',
          400: '#8ce8d2'
        }
      }
    }
  },
  plugins: []
};

export default config;
