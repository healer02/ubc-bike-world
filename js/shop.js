// Everything riders can choose or buy, and the picture sheet (img/shop.webp) that shows each thing as it looks in the game.
import {RIDES,SUITS,KINDS,HATS,BACKS,GEAR,WHEELS,HAIRS,SIZES,BIKES,FACES} from './rider.js';
import {TRAILS} from './fx.js';
export const BELLS=[['bell','Bike bell',0],['duck','Duck',40],['moo','Cow',60],['train','Train',80],['horn','Truck horn',80],['magic','Magic chime',110],['roar','Dinosaur roar',160]];
export const PAINT=[['#ff4d5e',0],['#2f8fe8',0],['#35b56a',0],['#8b5cf6',0],['#ff9f1c',40],['#9b5de5',40],['#22b8a6',40],['#f4f4f1',50],['#ff7ab8',60],['#111827',60],['#7ddc3a',80],['#ff3df0',120],['#ffd700',200]];
export const SHOP={ride:RIDES,suit:SUITS,kind:KINDS,hat:HATS,back:BACKS,gear:GEAR,wheels:WHEELS,trail:TRAILS,bell:BELLS,face:FACES};
export const COLS=10, ICONS=[...Object.entries({...SHOP,hair:HAIRS,size:SIZES,bike:BIKES}).flatMap(([k,L])=>L.map(x=>k+':'+x[0])),'extra:glasses','extra:bag'], ROWS=Math.ceil(ICONS.length/COLS);
export const icon=(k,id)=>{ const i=ICONS.indexOf(k+':'+id); return `<i class="ic" style="background-position:${i%COLS/(COLS-1)*100}% ${(i/COLS|0)/(ROWS-1)*100}%"></i>`; };
export const ACORN='<svg viewBox="0 0 24 24" aria-label="acorns"><path d="M5 10c0 7 4 9 7 12 3-3 7-5 7-12z" fill="#e29a3c"/><path d="M3 10c0-4 4-6 9-6s9 2 9 6z" fill="#8a5229"/><path d="M12 4V1" stroke="#8a5229" stroke-width="2.5" stroke-linecap="round"/></svg>';
export const ownKey=(k,id)=>k==='hat'||k==='frame'?id:k+':'+id;           // hats and colours keep their old names, so earlier saves still count
const PRICE=new Map([...PAINT,...Object.entries(SHOP).flatMap(([k,L])=>L.map(([id,,p])=>[ownKey(k,id),p]))]);
export const spent=owned=>owned.reduce((s,k)=>s+(PRICE.get(k)??0),0);
