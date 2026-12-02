import type { Metadata, Viewport } from 'next';
import {CloverAppProvider} from '@/components/mobile-app';
import './globals.css';
export const metadata: Metadata = { title: 'Clover — Find it close to home', description: 'Discover what is in stock at independent stores around you. Compare local finds, check your size and walk in with confidence.', manifest:'/manifest.webmanifest', icons:{icon:[{url:'/favicon.ico'},{url:'/icons/icon-192.png',sizes:'192x192',type:'image/png'}],apple:[{url:'/icons/apple-touch-icon.png',sizes:'180x180'}]}, appleWebApp:{capable:true,title:'Clover',statusBarStyle:'default'}, applicationName:'Clover' };
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#2864d7'};
export default function RootLayout({ children }: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body><CloverAppProvider>{children}</CloverAppProvider></body></html>; }
