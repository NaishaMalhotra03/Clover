import type {StoreLocation} from './store-location';
export type StoreProfile=StoreLocation & {id:string;slug:string;photos:string[];description?:string;landmark?:string;phone?:string;whatsapp?:string};
