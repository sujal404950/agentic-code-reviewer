/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        panel: "#101a33",
        panel2: "#0c1428",
        accent: "#38bdf8",
        accent2: "#6366f1",
      },
    },
  },
  plugins: [],
};
