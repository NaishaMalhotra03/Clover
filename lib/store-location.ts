export type StoreLocation = {latitude?: number|null; longitude?: number|null; address?: string|null; placeId?: string|null; locationVerified?: boolean; name: string; locality?: string; city?: string; state?: string; demo?: boolean};
export function validPin(lat: unknown, lng: unknown): boolean {
 return typeof lat==='number' && typeof lng==='number' && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat)<=90 && Math.abs(lng)<=180 && !(lat===0 && lng===0);
}
export function mapsUrl(s: StoreLocation): string|null {
 if(s.demo || !s.locationVerified || !validPin(s.latitude,s.longitude)) return null;
 const q=new URLSearchParams({api:'1',destination:`${s.latitude},${s.longitude}`});
 if(s.placeId?.trim()) q.set('destination_place_id',s.placeId.trim());
 return 'https://www.google.com/maps/dir/?'+q.toString();
}
export function pinPreview(lat:number,lng:number): string|null {
 return validPin(lat,lng)?'https://www.google.com/maps/search/?'+new URLSearchParams({api:'1',query:`${lat},${lng}`}).toString():null;
}
export function productLocation(p: {store:string;locality:string;city?:string;cityState?:string;storeLatitude?:number;storeLongitude?:number;storePlaceId?:string;storeLocationVerified?:boolean;storeAddress?:string}): StoreLocation {
 return {name:p.store,locality:p.locality,city:p.city,state:p.cityState,latitude:p.storeLatitude,longitude:p.storeLongitude,placeId:p.storePlaceId,locationVerified:p.storeLocationVerified,address:p.storeAddress};
}
