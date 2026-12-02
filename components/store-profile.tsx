import Link from 'next/link';
import {MapPin,Store,Navigation} from 'lucide-react';
import {mapsUrl} from '@/lib/store-location';
import type {StoreProfile} from '@/lib/store-profile';
export function ShopPhoto({store}:{store:StoreProfile}){return store.photos?.[0]?<img className="shop-photo" src={store.photos[0]} alt={`${store.name} storefront`} loading="lazy"/>:<div className="shop-photo shop-placeholder"><Store size={32}/><span>{store.demo?'Sample listing':'Photo not uploaded'}</span></div>}
export function ShopDirections({store}:{store:StoreProfile}){const url=mapsUrl(store);return url?<a href={url} target="_blank" rel="noopener noreferrer" className="directions-btn"><Navigation size={15}/> Get directions</a>:<p className="notice">{store.demo?'Sample shop — no real location or directions.':'Shop pin awaiting confirmation. Contact the retailer before visiting.'}</p>}
export function ShopAddress({store}:{store:StoreProfile}){return <p><MapPin size={15} style={{display:'inline'}}/> {store.address||[store.locality,store.city,store.state,'India'].filter(Boolean).join(', ')}{store.landmark&&` · ${store.landmark}`}</p>}
