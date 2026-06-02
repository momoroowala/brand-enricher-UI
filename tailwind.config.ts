import type { Config } from 'tailwindcss';

/**
 * Brand Enrichment UI — design tokens.
 * Lifted verbatim from infra/bobby-central so this tool is visually native
 * to the Ivy / Mr. Bobby family: olive + terracotta on warm cream.
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        olive: {
          50: '#F2F5F2',
          100: '#E0E6E1',
          200: '#C1CEC3',
          300: '#A3B5A5',
          400: '#7D8B7E',
          500: '#5C6B5E',
          600: '#4A564B',
          700: '#3C4A3E',
          800: '#2E3830',
          900: '#1F2720',
        },
        terra: {
          50: '#FDF5F0',
          100: '#FAE8DB',
          200: '#F5D5B8',
          300: '#D4A889',
          400: '#B07A5A',
          500: '#9B4A3A',
          600: '#834032',
          700: '#6A3429',
        },
        // Surfaces retinted toward the brand hue (green): very light green page,
        // near-white raised cards, near-black green-tinted ink for contrast pop.
        cream: '#F7FBF3',
        paper: '#FCFEFA',
        sage: '#EAF2DF',
        ink: '#161A11',
        muted: '#586051',
        rule: '#DDE6D1',
        surface: {
          50: '#FCFEFA',
          100: '#E9F0DE',
          200: '#DDE7CF',
          300: '#C9D7B6',
          900: '#161A11',
        },
        ok: '#5F7A52',
        warn: '#C29A4E',
        err: '#A8443A',
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs': ['11px', { lineHeight: '1.4' }],
        xs: ['12px', { lineHeight: '1.5' }],
        sm: ['13px', { lineHeight: '1.55' }],
        base: ['15px', { lineHeight: '1.65' }],
        md: ['17px', { lineHeight: '1.55' }],
        lg: ['19px', { lineHeight: '1.45' }],
        xl: ['22px', { lineHeight: '1.3' }],
        '2xl': ['28px', { lineHeight: '1.2' }],
        '3xl': ['36px', { lineHeight: '1.1' }],
      },
      letterSpacing: {
        track: '0.12em',
      },
      transitionTimingFunction: {
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'out-quart': 'cubic-bezier(0.25, 1, 0.5, 1)',
      },
      borderRadius: {
        xs: '3px',
        sm: '5px',
        md: '7px',
        lg: '10px',
      },
      boxShadow: {
        rim: 'inset 0 0 0 1px rgba(31,27,22,0.06)',
        soft: '0 1px 0 rgba(31,27,22,0.04), 0 4px 12px -4px rgba(31,27,22,0.08)',
        lift: '0 1px 0 rgba(31,27,22,0.06), 0 8px 24px -8px rgba(31,27,22,0.12)',
        pop: '0 1px 0 rgba(31,27,22,0.06), 0 16px 48px -12px rgba(31,27,22,0.22)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(2px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'value-pop': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'pulse-dot': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'flash-ok': {
          '0%': { backgroundColor: 'rgba(95,122,82,0.42)' },
          '100%': { backgroundColor: 'rgba(95,122,82,0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out',
        'fade-up': 'fade-up 480ms cubic-bezier(0.16,1,0.3,1) both',
        'value-pop': 'value-pop 340ms cubic-bezier(0.16,1,0.3,1) both',
        'pulse-dot': 'pulse-dot 1.6s ease-in-out infinite',
        'flash-ok': 'flash-ok 1200ms cubic-bezier(0.16,1,0.3,1)',
      },
    },
  },
  plugins: [],
};

export default config;
