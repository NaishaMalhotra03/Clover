'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {createContext, useContext, useEffect, useState, type ReactNode} from 'react';
import {Compass, Store, Heart, Package, UserRound, Smartphone, ArrowUpRight, Download, Share2, Check, WifiOff} from 'lucide-react';
import QRCode from '@/lib/vendor/qr';
import {downloadLink, safeHttps, isLocalHost} from '@/lib/app-links';

type InstallEvent = Event & {prompt:()=>Promise<void>; userChoice:Promise<{outcome:'accepted'|'dismissed';platform:string}>};
type AppState = {prompt:InstallEvent|null; standalone:boolean; ios:boolean; android:boolean; online:boolean; url:string; shareable:boolean; install:()=>Promise<void>};
const AppContext = createContext<AppState>({prompt:null,standalone:false,ios:false,android:false,online:true,url:'',shareable:false,install:async()=>{}});
export const useCloverApp = ()=>useContext(AppContext);
export function CloverAppProvider({children}:{children:ReactNode}) {
  const [prompt,setPrompt]=useState<InstallEvent|null>(null);
  const [standalone,setStandalone]=useState(false);
  const [ios,setIos]=useState(false), [android,setAndroid]=useState(false);
  const [online,setOnline]=useState(true), [url,setUrl]=useState(''), [shareable,setShareable]=useState(false);
  useEffect(()=>{
    const detect=()=>setStandalone(window.matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & {standalone?:boolean}).standalone));
    detect();
    setIos(/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1));
    setAndroid(/Android/i.test(navigator.userAgent));
    const target=downloadLink(window.location.origin,process.env.NEXT_PUBLIC_SITE_URL);
    setUrl(target); const parsed=new URL(target); setShareable(parsed.protocol==='https:' && !isLocalHost(parsed.hostname));
    const event=(e:Event)=>{e.preventDefault();setPrompt(e as InstallEvent)};
    const installed=()=>{setPrompt(null);detect()};
    const connectivity=()=>setOnline(navigator.onLine); connectivity();
    const media=window.matchMedia('(display-mode: standalone)');
    window.addEventListener('beforeinstallprompt',event);window.addEventListener('appinstalled',installed);
    window.addEventListener('online',connectivity);window.addEventListener('offline',connectivity);media.addEventListener?.('change',detect);
    if(process.env.NODE_ENV==='production' && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(err=>console.warn('Clover offline setup unavailable:',err));
    return()=>{window.removeEventListener('beforeinstallprompt',event);window.removeEventListener('appinstalled',installed);window.removeEventListener('online',connectivity);window.removeEventListener('offline',connectivity);media.removeEventListener?.('change',detect)};
  },[]);
  async function install(){if(!prompt)return;try{await prompt.prompt();await prompt.userChoice;}catch{}finally{setPrompt(null)}}
  return <AppContext.Provider value={{prompt,standalone,ios,android,online,url,shareable,install}}>{!online&&<div className="mobile-offline" role="status"><WifiOff size={16}/> Offline · reconnect before submitting requests</div>}{children}<MobileNavigation/></AppContext.Provider>;
}
function MobileNavigation(){
 const path=usePathname();
 const tabs=[{path:'/',href:'/catalogue.html#discover',label:'Discover',Icon:Compass},{path:'/stores',href:'/stores',label:'Stores',Icon:Store},{path:'/saved',href:'/saved',label:'Saved',Icon:Heart},{path:'/orders',href:'/orders',label:'Orders',Icon:Package},{path:'/profile',href:'/profile',label:'Account',Icon:UserRound}];
 const visible=path==='/' || ['/stores','/store/','/product/','/saved','/orders','/reserve','/profile','/download','/explore'].some(p=>path.startsWith(p));
 if(!visible)return null;
 const active=path.startsWith('/store')?'/stores':path.startsWith('/product')||path==='/explore'?'/':path==='/reserve'?'/orders':path;
 return <><div className="mobile-tab-spacer"/><nav className="mobile-tabbar" aria-label="Clover mobile navigation">{tabs.map(({path:tab,href,label,Icon})=><Link key={tab} href={href} aria-current={active===tab?'page':undefined} className={active===tab?'mobile-tab-active':''}><Icon size={22} strokeWidth={active===tab?2.5:1.7}/><span>{label}</span></Link>)}</nav></>;
}
export function AppQR({url}:{url:string}) {
  if(!url)return null;
  try {
    const qr=new QRCode(-1,0); // M error correction.
    qr.addData(url);qr.make();const n=qr.getModuleCount();let d='';
    for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;
    return <svg className="app-qr" viewBox={`0 0 ${n+8} ${n+8}`} role="img" aria-label="QR code to open the Clover app download page" xmlns="http://www.w3.org/2000/svg" shapeRendering="crispEdges"><rect width={n+8} height={n+8} fill="white"/><path d={d} fill="#0e203d"/></svg>;
  } catch {return <p>QR unavailable. Use the download link instead.</p>}
}
export function AppBanner(){
 const app=useCloverApp();if(app.standalone)return null;
 return <section className="app-promo" id="get-app"><div className="app-promo-copy"><div className="eyebrow blue-eye">CLOVER ON YOUR PHONE</div><h2>Local finds.<br/><em>Always within reach.</em></h2><p>Install Clover on Android or iPhone. Discover, save, reserve and track your local finds from your home screen.</p><Link className="primary-btn" href="/download"><Smartphone size={17}/> Get the app <ArrowUpRight size={15}/></Link><span className="app-platform-note">Android · iPhone · No separate account required</span></div><div className="app-promo-visual"><div className="app-preview"><img src="/icons/icon-192.png" alt="Clover app icon" width={88} height={88}/><b>Clover</b><span>Find it close to home.</span></div><div className="app-qr-card">{app.shareable?<><AppQR url={app.url}/><b>Scan to install</b><small>Open with your phone camera</small></>:<><Smartphone size={44}/><b>Install on mobile</b><small>QR appears when deployed at a public HTTPS address.</small></>}<Link href="/download">Installation guide <ArrowUpRight size={12}/></Link></div></div></section>;
}
export function AppDownload(){
 const app=useCloverApp();const [copied,setCopied]=useState(false);const [copyError,setCopyError]=useState('');
 const androidStore=safeHttps(process.env.NEXT_PUBLIC_ANDROID_APP_URL),iosStore=safeHttps(process.env.NEXT_PUBLIC_IOS_APP_URL);
 async function copy(){try{await navigator.clipboard.writeText(app.url);setCopied(true);setCopyError('')}catch{setCopyError('Copy the address shown below from your browser.')}}
 return <main className="subpage app-download"><nav className="subnav"><Link href="/" className="brand"><span className="brand-mark">c</span><span>clover<span className="brand-period">.</span></span></Link><Link href="/">← Back to discovery</Link></nav><div className="subwrap"><div className="app-download-hero"><div><div className="eyebrow blue-eye">YOUR CITY, IN YOUR POCKET</div><h1>Clover.<br/><em>Go local, anywhere.</em></h1><p>Same local shopping experience, designed to open straight from your phone. Keep your finds, reservations and orders close.</p>{app.standalone?<div className="app-installed"><Check size={20}/> You're using the Clover app.</div>:app.prompt?<button className="primary-btn" onClick={()=>void app.install()}><Download size={18}/> Install Clover</button>:<a className="primary-btn" href="#install-steps"><Smartphone size={18}/> How to install</a>}<div className="app-platform-note">Free to install · Android and iOS · Internet required for live stock and transactions</div></div><div className="app-download-icon"><img src="/icons/icon-512.png" alt="Clover cobalt and white home screen app icon" width={144} height={144}/><strong>Clover</strong><span>Home-screen icon</span></div></div><div className="app-install-grid" id="install-steps"><section className="subcard app-install-card"><div className="eyebrow blue-eye">ANDROID</div><h2>Install with Chrome</h2><ol><li>Open this page in Chrome on your Android device.</li><li>Tap Install Clover if shown, or open the Chrome menu and choose Install app / Add to Home screen.</li><li>Confirm, then open Clover from your app launcher.</li></ol>{androidStore&&<a className="primary-btn" href={androidStore} target="_blank" rel="noreferrer">Android download <ArrowUpRight size={15}/></a>}</section><section className="subcard app-install-card"><div className="eyebrow blue-eye">IPHONE / IPAD</div><h2>Install with Safari</h2><ol><li>Open this page in Safari.</li><li>Tap Share <Share2 size={15} style={{display:'inline'}}/> and select Add to Home Screen.</li><li>Enable Open as Web App if offered, then tap Add.</li></ol>{iosStore&&<a className="primary-btn" href={iosStore} target="_blank" rel="noreferrer">iOS download <ArrowUpRight size={15}/></a>}</section><section className="subcard app-install-card app-download-qr"><div className="eyebrow blue-eye">ON ANOTHER DEVICE?</div><h2>Scan and install</h2>{app.shareable?<AppQR url={app.url}/>:<p>The public QR code becomes available once Clover is hosted on a reachable HTTPS domain. Localhost cannot be opened from another phone.</p>}{app.url&&<><a className="app-address" href={app.url}>{app.url}</a><button className="app-copy" onClick={()=>void copy()}>{copied?<><Check size={16}/> Copied</>:'Copy install link'}</button>{copyError&&<p role="status">{copyError}</p>}</>}</section></div><div className="notice">Clover is currently distributed as an installable web app, not a signed APK or App Store download. It uses the same website and backend. Demo data remains device-local; live functionality depends on the configured Supabase and provider services.</div></div></main>;
}
