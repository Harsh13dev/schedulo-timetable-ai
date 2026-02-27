/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'deep': '#020617',
                'deep-purple': '#1e1b4b',
                'indigo-glow': '#6366f1',
                'mint': '#10b981',
                'rose-gold': '#fb7185',
                'glass': 'rgba(255,255,255,0.05)',
            },
            fontFamily: {
                'lexend': ['Lexend', 'sans-serif'],
                'inter': ['Inter', 'sans-serif'],
            },
            backdropBlur: {
                'xs': '2px',
            },
            boxShadow: {
                'glow-indigo': '0 0 30px rgba(99,102,241,0.4)',
                'glow-mint': '0 0 30px rgba(16,185,129,0.4)',
                'glow-rose': '0 0 30px rgba(251,113,133,0.4)',
                'glass': '0 8px 32px rgba(0,0,0,0.4)',
            },
            animation: {
                'float': 'float 8s ease-in-out infinite',
                'float-slow': 'float 15s ease-in-out infinite',
                'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
                'laser-scan': 'laserScan 1.5s ease-in-out infinite',
                'spin-slow': 'spin 8s linear infinite',
                'orbit': 'orbit 12s linear infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0px)' },
                    '50%': { transform: 'translateY(-20px)' },
                },
                pulseGlow: {
                    '0%, 100%': { opacity: '0.6', transform: 'scale(1)' },
                    '50%': { opacity: '1', transform: 'scale(1.05)' },
                },
                laserScan: {
                    '0%': { transform: 'translateY(-100%)', opacity: '0' },
                    '50%': { opacity: '1' },
                    '100%': { transform: 'translateY(200%)', opacity: '0' },
                },
                orbit: {
                    '0%': { transform: 'rotate(0deg) translateX(120px) rotate(0deg)' },
                    '100%': { transform: 'rotate(360deg) translateX(120px) rotate(-360deg)' },
                },
            },
        },
    },
    plugins: [],
}
