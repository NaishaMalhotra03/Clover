// Curated place IDs for distinct physical branches. Labels are editorial search labels,
// not live inventory or an indication of a merchant relationship.
export type DirectoryCategory = 'Clothing' | 'Footwear' | 'Accessories';
export type DirectoryEntry = {id:string; label:string; category:DirectoryCategory};
const entries: [string,string,DirectoryCategory][] = [
 ['ChIJ4XR3UTE5rTsRjBuGnS9nZeE','EasyBuy · Kosapet','Clothing'],
 ['ChIJBXc6HTM5rTsRls8bCQQrASk','Unlimited · Thottapalayam','Clothing'],
 ['ChIJaTjxT9JHrTsR9CjW7Ha0R9c','Style Union · Katpadi','Clothing'],
 ['ChIJX8oknWlHrTsRdYtKaqkXlFo','Unlimited · Katpadi','Clothing'],
 ['ChIJ-dkvpj1HrTsRCQ_dV_d4ekw','EasyBuy · Gandhi Nagar','Clothing'],
 ['ChIJY5h2FAA5rTsRqf9vTnVX4Bw','AVM Ennam Silk and Readymades','Clothing'],
 ['ChIJB3u2Sws5rTsRjsmhThsINIU','Fastrack · CMC','Accessories'],
 ['ChIJyV0Oflk5rTsRk101PBHZMPU','Sleek · Officers Line','Footwear'],
 ['ChIJGe0Q4ZU4rTsRXkU2z46_uts','Pachaiyappas Silks','Clothing'],
 ['ChIJ_yhVf944rTsRq5CaIf3QeSw','Fastrack · Officers Line','Accessories'],
 ['ChIJEUH6inQ5rTsRHTTeNaKH6Vw','Hotspot','Clothing'],
 ['ChIJm6_ncpZHrTsRCRjwHTjExDk','Fastrack · Thiru Nagar','Accessories'],
 ['ChIJP2IMLHE5rTsRYzzGpk7iKMo','Avantra by Trends','Clothing'],
 ['ChIJY7qti-NHrTsRH-zfGS2-2og','Sleek · Gandhi Nagar','Footwear'],
 ['ChIJhWkpKK1HrTsRlal51pIDPwg','Ramraj Cotton · Katpadi','Clothing'],
 ['ChIJGeMYId44rTsRkvuzZSTbvlk','Titan World · Thiyagarajapuram','Accessories'],
 ['ChIJt1awM3dHrTsR30AiANd-MCs','Metro Shoes · Dharapadavedu','Footwear'],
 ['ChIJod2Ugso5rTsRE48f-1eGCyI','Bata · Anna Salai','Footwear'],
 ['ChIJxT-2XABHrTsRIdQMzNOkX3k','Zudio · Gandhi Nagar','Clothing'],
 ['ChIJHcHEXd04rTsRJeF7M9rJ-zY','Max · Officers Line','Clothing'],
 ['ChIJnSvubpc5rTsRyU-GcO8Cohk','Manyavar · Officers Line','Clothing'],
 ['ChIJtwo9jmZHrTsRokhhxIejk6g','Basics Life · Katpadi','Clothing'],
 ['ChIJLWdBCiA5rTsRG3hu4N70BPo',"Levi’s · New Katpadi Road",'Clothing'],
 ['ChIJpb_kGpI5rTsRxFCW_p_4USI','Puma · Officers Line','Footwear'],
 ['ChIJE5HVMSJHrTsRdoE9qmeHc-8','Foot Lounge · Gandhi Nagar','Footwear'],
 ['ChIJq2aHs5U5rTsRHKbwF1Le6r0','Skechers Reebok Puma · Officers Line','Footwear'],
 ['ChIJh8PTjPJHrTsRm2XzkMNxJXw','Bata · Thottapalayam','Footwear'],
 ['ChIJgcUCaeY5rTsR27JbRxwNfAc','Amrutha Fashion Studio','Clothing'],
 ['ChIJT6o14-k4rTsROgEeMcFVpGs','Seeni Shoe Stores','Footwear'],
];
export const velloreDirectory:DirectoryEntry[]=entries.map(([id,label,category])=>({id,label,category}));
export function directoryMaps(entry:DirectoryEntry,directions=false){const q=new URLSearchParams({api:'1'});q.set(directions?'destination':'query',entry.label+' Vellore Tamil Nadu India');q.set(directions?'destination_place_id':'query_place_id',entry.id);return `https://www.google.com/maps/${directions?'dir':'search'}/?${q}`;}

// Broad category discovery only; never claim that a particular item is in stock.
export function filterDirectory(category:string,query:string){
 const group=['Clothing','Shirts','T-Shirts','Jeans','Ethnic & Fusion'].includes(category)?'Clothing':category==='Watches'?'Accessories':category;
 const q=query.trim().toLowerCase();
 const aliases:Record<DirectoryCategory,string>={Clothing:'clothing clothes fashion shirt shirts t-shirt tee jeans dress ethnic wear kurta saree silk',Footwear:'footwear shoes shoe sneakers sandals slippers boots',Accessories:'accessories accessory watches watch'};
 return velloreDirectory.filter(s=>(group==='All'||group==='All finds'||s.category===group)&&(!q||`${s.label.toLowerCase()} ${aliases[s.category]}`.includes(q)));
}
