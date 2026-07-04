/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#f5f3ff",
          100: "#ede9fe",
          200: "#ddd6fe",
          300: "#c4b5fd",
          400: "#a78bfa",
          500: "#230359",
          600: "#1d0248",
          700: "#170236",
          800: "#110124",
          900: "#0a0112",
        },
        secondary: {
          50: "#f7f7f7",
          100: "#e3e3e3",
          200: "#c7c7c7",
          300: "#a3a3a3",
          400: "#7e7e7e",
          500: "#5a5a5a",
          600: "#4a4a4a",
          700: "#3a3a3a",
          800: "#1a1a1a",
          900: "#000000",
        },
      },
      boxShadow: {
        soft: "0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)",
      },
    },
  },
  plugins: [],
};
