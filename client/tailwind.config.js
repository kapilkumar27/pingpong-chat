/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        sidebar: 'var(--bg-sidebar)',
        surface: 'var(--bg-surface)',
        recessed: 'var(--bg-recessed)',
        active: 'var(--bg-active)',
        'active-ink': 'var(--text-active)',
        'ink-border': 'var(--border-ink)',
        'border-subtle': 'var(--border-subtle)',
        'border-accent': 'var(--border-accent)',
        cream: 'var(--text-cream)',
        secondary: 'var(--text-secondary)',
        muted: 'var(--text-muted)',
        gold: {
          DEFAULT: '#F6D345',
          hover: '#EFC622',
          soft: '#C89E0E',
          border: 'var(--border-ink)',
          ink: '#111111',
          cream: '#111111',
          tint: '#3D3205',
          bright: '#F6D345',
        },
        status: {
          connected: 'var(--status-connected)',
          'connected-border': 'var(--border-ink)',
          'connected-dot': 'var(--status-connected-dot)',
          'connected-text': 'var(--status-connected-text)',
          reconnecting: '#FDE047',
          'reconnecting-border': 'var(--border-ink)',
          'reconnecting-dot': '#111111',
          'reconnecting-text': '#111111',
        },
        danger: {
          bg: 'var(--danger-bg)',
          border: 'var(--danger-border)',
          text: 'var(--danger-text)',
        },
      },
      fontFamily: {
        display: ['"Archivo Black"', '"Arial Black"', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        brutal: '4px 4px 0px var(--shadow-ink)',
        'brutal-sm': '2px 2px 0px var(--shadow-ink)',
      },
    },
  },
  plugins: [],
};
