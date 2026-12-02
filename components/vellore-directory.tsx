'use client';
import {useEffect,useState} from 'react';
import {Search,Store,Navigation,ExternalLink,MapPin} from 'lucide-react';
import {velloreDirectory,directoryMaps,filterDirectory,type DirectoryEntry} from '@/lib/vellore-directory';
import type {StoreProfile} from '@/lib/store-profile';

function DirectoryCard({entry,partner}:{entry:DirectoryEntry;partner?:StoreProfile}){
 const [broken,setBroken]=useState(false);
 const photo=partner?.photos?.[0];
 return <article className="subcard shop-card directory-card">
  <div className="directory-photo-wrap">{photo&&!broken?<img className="shop-photo" src={photo} alt={`${entry.label} · retailer-provided shop photo`} loading="lazy" onError={()=>setBroken(true)}/>:<div className="directory-identity" aria-label="No verified shop photograph available"><Store size={28}/><strong>{entry.label.split(' · ')[0]}</strong><small>{entry.category} · Vellore</small></div>}</div>
  <div className="directory-tag">{entry.category} · {partner?'Clover inventory partner':'Public listing'}</div><h2>{entry.label}</h2><p><MapPin size={14} style={{display:'inline'}}/> {partner?.address||'Vellore area, Tamil Nadu'}</p>
  <p className="directory-stock-note">{partner?'View retailer-reported product availability before visiting.':'Contact the shop to confirm products, prices and availability.'}</p>
  {partner&&<a className="text-link" href={`/store/${partner.slug}`}>View Clover shop profile</a>}
  <a className="directions-btn" href={directoryMaps(entry,true)} target="_blank" rel="noopener noreferrer"><Navigation size={15}/> Get directions</a>
  <a className="text-link" href={directoryMaps(entry)} target="_blank" rel="noopener noreferrer">Photos & details on Google Maps <ExternalLink size={14}/></a>
 </article>;
}
export function VelloreDirectory({home=false,search='',productCategory='All finds'}:{home?:boolean;search?:string;productCategory?:string}){
 const [category,setCategory]=useState('All'),[query,setQuery]=useState(''),[partners,setPartners]=useState<StoreProfile[]>([]);
 useEffect(()=>{let active=true;fetch('/api/stores?city=vellore').then(r=>r.ok?r.json():null).then(d=>{if(active&&Array.isArray(d?.stores))setPartners(d.stores)}).catch(()=>{});return()=>{active=false}},[]);
 const visible=filterDirectory(home?productCategory:category,home?search:query);
 return <section id="vellore-directory" className="vellore-directory"><div className="eyebrow blue-eye">VELLORE SHOPPING DIRECTORY</div><h2>{home?'Explore real shops in Vellore':`Explore ${velloreDirectory.length} real shop locations.`}</h2><p>Browse physical stores and open their Google Maps listing for photos and directions. Shop cards show retailer-provided photos only when an approved shop has uploaded one.</p>{!home&&<div className="directory-controls"><label className="directory-search"><Search size={18}/><input aria-label="Search real shops" placeholder="Search shop or locality" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="category-row">{['All','Clothing','Footwear','Accessories'].map(c=><button key={c} className={category===c?'category-active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>}
 <p className="directory-stock-note">{visible.length} of {velloreDirectory.length} locations · Public listings are not confirmed stock. {home?'Shop matches use name and general category, not product size, price, exact distance or stock.':''}</p><div className="shop-grid">{visible.map(entry=><DirectoryCard key={entry.id} entry={entry} partner={partners.find(p=>p.placeId===entry.id)}/>)}</div>{!visible.length&&<p>No matching shops. Try a shop name or a category such as footwear.</p>}</section>;
}
