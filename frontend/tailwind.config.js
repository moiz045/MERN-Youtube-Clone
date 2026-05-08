/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        yt: {
          bg: "#0f0f0f",
          surface: "#181818",
          hover: "#272727",
          border: "#3f3f3f",
          red: "#ff0000",
          text: "#ffffff",
          muted: "#aaaaaa",
        },
      },
      fontFamily: {
        sans: ["Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};
