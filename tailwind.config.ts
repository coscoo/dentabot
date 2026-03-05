import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        medical: {
          blue: {
            50: "#eef6fc",
            100: "#d9eaf7",
            200: "#b9dbf0",
            300: "#88c5e6",
            400: "#51a6d6",
            500: "#2d8bc2",
            600: "#1d6fa5",
            700: "#195987",
            800: "#194b6f",
            900: "#1a3f5c",
            950: "#11293d",
          },
        },
      },
    },
  },
  plugins: [],
};
export default config;
