/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          'sans-serif'
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'monospace'
        ],
      },
      colors: {
        app: 'var(--bg)',
        surface: {
          DEFAULT: 'var(--surface)',
          muted: 'var(--surface-muted)',
        },
        line: 'var(--line)',
        fg: 'var(--text)',
        muted: 'var(--text-muted)',
        primary: {
          50: 'rgb(var(--primary-50) / <alpha-value>)',
          100: 'rgb(var(--primary-100) / <alpha-value>)',
          200: 'rgb(var(--primary-200) / <alpha-value>)',
          300: 'rgb(var(--primary-300) / <alpha-value>)',
          400: 'rgb(var(--primary-400) / <alpha-value>)',
          500: 'rgb(var(--primary-500) / <alpha-value>)',
          600: 'rgb(var(--primary-600) / <alpha-value>)',
          700: 'rgb(var(--primary-700) / <alpha-value>)',
          800: 'rgb(var(--primary-800) / <alpha-value>)',
          900: 'rgb(var(--primary-900) / <alpha-value>)',
        },
        success: {
          bg: 'var(--success-bg)',
          fg: 'var(--success-fg)',
          line: 'var(--success-line)',
        },
        warning: {
          bg: 'var(--warning-bg)',
          fg: 'var(--warning-fg)',
          line: 'var(--warning-line)',
        },
        danger: {
          bg: 'var(--danger-bg)',
          fg: 'var(--danger-fg)',
          line: 'var(--danger-line)',
        },
        info: {
          bg: 'var(--info-bg)',
          fg: 'var(--info-fg)',
          line: 'var(--info-line)',
        },
        status: {
          available: {
            bg: 'var(--status-available-bg)',
            fg: 'var(--status-available-fg)',
            dot: 'var(--status-available-dot)',
          },
          occupied: {
            bg: 'var(--status-occupied-bg)',
            fg: 'var(--status-occupied-fg)',
            dot: 'var(--status-occupied-dot)',
          },
          reserved: {
            bg: 'var(--status-reserved-bg)',
            fg: 'var(--status-reserved-fg)',
            dot: 'var(--status-reserved-dot)',
          },
          dirty: {
            bg: 'var(--status-dirty-bg)',
            fg: 'var(--status-dirty-fg)',
            dot: 'var(--status-dirty-dot)',
          },
          cleaning: {
            bg: 'var(--status-cleaning-bg)',
            fg: 'var(--status-cleaning-fg)',
            dot: 'var(--status-cleaning-dot)',
          },
          maintenance: {
            bg: 'var(--status-maintenance-bg)',
            fg: 'var(--status-maintenance-fg)',
            dot: 'var(--status-maintenance-dot)',
          },
        },
        brand: {
          50: '#f0fdf4',
          100: '#dcfce7',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        navy: {
          800: '#1e293b',
          900: '#0f172a',
          950: '#090d16',
        },
        'champagne-gold': {
          50: '#fcf8f2',
          100: '#f7eee1',
          200: '#edd8bc',
          300: '#e3c298',
          400: '#d4ab73',
          500: '#C5A059',
          600: '#b08b45',
          700: '#907036',
          800: '#755a2d',
          900: '#5e4826',
        }
      }
    },
  },
  plugins: [],
}
