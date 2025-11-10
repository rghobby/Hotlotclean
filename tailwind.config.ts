import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: { colors: { brand: { navy:"#0F172A", teal:"#0EA5A4", coral:"#FF6B6B", bg:"#F8FAFC" } } } },
  plugins: [],
};
export default config;
