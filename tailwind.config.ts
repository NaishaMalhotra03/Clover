import type { Config } from 'tailwindcss';
const config: Config = { content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'], theme: { extend: { colors: { ink:'#10243A', navy:'#102C4E', blue:'#2864D7', mist:'#F4F7FB', line:'#E4EAF1', mint:'#DDF4EB' }, boxShadow: { soft:'0 16px 45px rgba(16,36,58,.08)' } } }, plugins: [] };
export default config;
