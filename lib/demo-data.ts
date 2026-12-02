export type Product = {
  id: string; name: string; category: string; price: number; oldPrice?: number; image: string;
  store: string; locality: string; city?: string; cityState?: string; distance?: number; sizes: string[]; colors: string[];
  stock: 'in_stock' | 'low_stock' | 'out_of_stock'; isStar: boolean; material: string; fit: string;
  storePhone: string; storeSlug: string; storeLatitude?: number; storeLongitude?: number; storePlaceId?: string; storeAddress?: string; storeLocationVerified?: boolean;
};
