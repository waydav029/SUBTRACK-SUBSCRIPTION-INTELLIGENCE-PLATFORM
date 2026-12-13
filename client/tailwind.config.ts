import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        border: '#EAEAEA',
        background: '#FFFFFF',
        surface: '#F8F8F8',
        sidebar: '#FAFAFA',
        hover: '#F3F3F3',
        primary: {
          DEFAULT: '#171717',
          foreground: '#FFFFFF',
        },
        secondary: {
          DEFAULT: '#737373',
          foreground: '#171717',
        },
        muted: {
          DEFAULT: '#F8F8F8',
          foreground: '#A3A3A3',
        },
      },
      borderRadius: {
        lg: '12px',
        md: '10px',
        sm: '8px',
      },
    },
  },
  plugins: [],
};

export default config;
