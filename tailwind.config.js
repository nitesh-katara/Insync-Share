/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#000000',
        surface: {
          DEFAULT: '#0A0A0A',
          elevated: '#121212',
          hover: '#1A1A1A',
        },
        border: {
          subtle: '#1A1A1A',
          DEFAULT: '#242424',
          strong: '#333333',
        },
        accent: {
          DEFAULT: '#2563EB',
          hover: '#3B82F6',
          muted: 'rgba(37, 99, 235, 0.14)',
          dim: 'rgba(37, 99, 235, 0.28)',
        },
        ink: {
          DEFAULT: '#F5F5F5',
          secondary: '#A3A3A3',
          muted: '#666666',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        credit: ['Syne', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'page-enter': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.96)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        'toast-in': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.97)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'toast-out': {
          '0%': { opacity: '1', transform: 'translateY(0) scale(1)' },
          '100%': { opacity: '0', transform: 'translateY(6px) scale(0.97)' },
        },
        'choice-in': {
          '0%': { opacity: '0', transform: 'translateY(5px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'check-draw': {
          '0%': { strokeDashoffset: '40' },
          '100%': { strokeDashoffset: '0' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.9)', opacity: '0.5' },
          '100%': { transform: 'scale(1.45)', opacity: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.28s cubic-bezier(0.22, 1, 0.36, 1) both',
        'page-enter': 'page-enter 0.24s ease-out both',
        'fade-in': 'fade-in 0.22s ease-out both',
        'pop-in': 'pop-in 0.24s cubic-bezier(0.22, 1, 0.36, 1) both',
        'toast-in': 'toast-in 0.26s cubic-bezier(0.22, 1, 0.36, 1) both',
        'toast-out': 'toast-out 0.18s cubic-bezier(0.4, 0, 1, 1) both',
        'choice-in': 'choice-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both',
        'check-draw': 'check-draw 0.45s ease-out 0.1s forwards',
        'pulse-ring': 'pulse-ring 1.5s ease-out infinite',
      },
    },
  },
  plugins: [],
};
