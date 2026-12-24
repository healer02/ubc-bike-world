// Fences round the sports fields. Lines and heights were measured in the 2022 laser scan; gaps are left where real paths go through.
import * as T from '../vendor/three.module.min.js';
import {Kit} from './kit.js';
const hyp=Math.hypot;
// [kind, height, points]  kind: mesh = chain link, rail = low mesh fence, net = tall ball net on poles
const LINES=[
  ['net',7,[1875.75,1910,1933.25,1878.75]],['net',7,[1923.25,1998,1981.25,1967.5]],['rail',1.2,[1875.75,1910,1923.25,1998]],['rail',1.2,[1933.25,1878.75,1981.25,1967.5]],            // hockey field
  ['rail',1.2,[1800.5,1948.75,1848.75,2040.5]],['rail',1.2,[1864.5,1913.75,1913.75,2008]],                                                                                          // Harry Warren Field
  ['mesh',3.7,[1885,2030,1920,2096]],['mesh',4.4,[1985,1975,2022.5,2040.5]],                                                                                                        // South Turf
  ['mesh',2.6,[2000.5,1968,1945.5,1865]],['mesh',3.8,[1945.5,1865,2077.5,1795.5]],['mesh',2.6,[2077.5,1795.5,2132.5,1893.75]],['mesh',1.9,[2080,1931,2123.75,1908.75]],                // grass field
  ['mesh',2.5,[1920,2132.5,1921.25,2147.5,1927.5,2165,1940,2180,1953.75,2191.25,1967.5,2198,1982.5,2201.75,2000,2202.5,2017.5,2200,2032.5,2193.75,2045,2185,2056.25,2174.5,2070,2166.75]],   // baseball
  ['rail',1.3,[2056.25,2174.5,2048.75,2150,2037,2115]],['rail',1.3,[1920,2132.5,1940,2117.5,1990,2084]],['mesh',2.4,[2048.75,2150,2059.25,2145,2070,2166.75]],['mesh',2.4,[1940,2117.5,1935,2107,1912.5,2119.5,1920,2132.5]],['mesh',2.3,[1983.75,2077.5,2025,2051.25,2072.5,2136,2059.25,2145]],
  ['mesh',1.8,[2098,1960,2083.75,1982.5,2078.75,1993.75,2069.25,2002.5,2092.5,2050,2117.5,2095,2125,2110,2133.75,2120,2145,2126.25,2162.5,2129.5,2180,2127.5,2195,2120,2205,2108.75,2210,2095,2213.75,2090,2228,2083,2200,2030,2172.5,1980,2155,1942.5,2147.5,1933.75]],['rail',1.1,[2061.25,1981.25,2098,1958.75,2150,1932.5]],   // track
  ['mesh',2.3,[1560,2213.75,1552.5,2235,1552,2255,1555,2280,1561.25,2297.5,1572.5,2315,1585,2332.5,1600,2347.5,1615,2360,1637.5,2367.5]],['mesh',2.1,[1687.5,2352.5,1700,2342.5,1707.5,2322.5,1707.5,2300,1703.75,2283.75]],['mesh',2.4,[1588.75,2175,1600,2170.75,1617.5,2170,1632.5,2170.5,1647.5,2172,1660,2181]],   // stadium
  ['mesh',1.9,[2499.5,2757.5,2500.5,2770,2505,2780,2512.5,2788.75,2521.25,2796.25,2532.5,2800.5,2545,2802.25,2557.5,2800.5,2567.5,2796.25,2578.75,2788.75]],['net',10.6,[2499.5,2757.5,2546.25,2730.5]],['net',10,[2567.5,2747.5,2579.5,2788.5]],   // Nobel Park ball field
  ['mesh',3,[1203.5,1871.25,1231.25,1860,1245,1891.25,1216.75,1903.75,1203.5,1871.25]],['mesh',2.4,[1203.5,1871.25,1184,1882,1199,1914,1216.75,1903.75]]                                 // Totem Park courts
];
// gates: [x, z, half width, a spot inside]. Seen in the scan, or put where people walk in
const GATES=[[2119.8,2099,2.6,2150,2040],[2160,1953,2.4,2150,2040],[1972.5,1915,2.4,2035,1880],[2105,1845,2.4,2035,1880],[2045.5,2140,2,1995,2150],[1957,2106.2,2.2,1995,2150],[2550,2802,2.4,2540,2770],[1899,1953,2,1928,1938],[1957,1922.5,2,1928,1938],[1573,2316,2.4,1625,2270],[1238,1875.5,1.6,1225,1880],[1192,1899,1.8,1200,1890]];

const cross=(a,b,c,d,e,f,g,h)=>{ const rx=c-a,rz=d-b,sx=g-e,sz=h-f,q=rx*sz-rz*sx; if(!q) return -1; const t=((e-a)*sz-(f-b)*sx)/q,u=((e-a)*rz-(f-b)*rx)/q; return t>=0&&t<=1&&u>=0&&u<=1?t:-1; };
export function prepFence(W){                                             // runs before the path network is tidied up
  W.fences=[]; const E=(x0,z0,x1,z1)=>{ const L=[],seen=new Set(); for(let j=(z0>>6)-1;j<=(z1>>6)+1;j++) for(let i=(x0>>6)-1;i<=(x1>>6)+1;i++) for(const u of W.ncell.get(j*100+i)??[]) for(let k=0;k<W.adj[u].length;k+=2){ const v=W.adj[u][k],q=u<v?u+','+v:v+','+u; if(seen.has(q)) continue; seen.add(q); L.push([W.nX[u],W.nZ[u],W.nX[v],W.nZ[v]]); } return L; };
  for(const [kind,h,P] of LINES){
    for(let i=0;i+3<P.length;i+=2){ const ax=P[i],az=P[i+1],bx=P[i+2],bz=P[i+3],L=hyp(bx-ax,bz-az),net=E(Math.min(ax,bx),Math.min(az,bz),Math.max(ax,bx),Math.max(az,bz)), holes=[];
      for(const s of net){ const t=cross(ax,az,bx,bz,...s); if(t>=0){ const l=hyp(s[2]-s[0],s[3]-s[1])||1,sn=Math.abs((bx-ax)/L*(s[3]-s[1])/l-(bz-az)/L*(s[2]-s[0])/l); holes.push([t*L,2.1/Math.max(.35,sn)]); } }
      for(const [x,z,w] of GATES){ const t=((x-ax)*(bx-ax)+(z-az)*(bz-az))/L; if(t>-w&&t<L+w&&Math.abs((x-ax)*(bz-az)-(z-az)*(bx-ax))/L<3.5) holes.push([t,w]); }
      holes.sort((a,b)=>a[0]-a[1]-(b[0]-b[1])); let at=0; const run=(s,e)=>{ if(e-s<.6) return; const step=kind==='net'?6:2.8,n=Math.max(1,Math.round((e-s)/step)); for(let k=0;k<n;k++){ const f=(s+(e-s)*k/n)/L,g=(s+(e-s)*(k+1)/n)/L,q=[ax+(bx-ax)*f,az+(bz-az)*f,ax+(bx-ax)*g,az+(bz-az)*g]; if(W.surface((q[0]+q[2])/2,(q[1]+q[3])/2)===9) continue; W.fences.push({kind,h,q}); W.blockLine(...q,h); } }; for(const [c,w] of holes){ if(c-w>at) run(at,c-w); at=Math.max(at,c+w); } run(at,L); } }
  // let the guide find its way into each field and out again
  const add=(x,z)=>{ const i=W.nX.length; W.nX=Float32Array.from([...W.nX,x]); W.nZ=Float32Array.from([...W.nZ,z]); W.adj.push([]); const k=(z>>6)*100+(x>>6); if(!W.ncell.has(k)) W.ncell.set(k,[]); W.ncell.get(k).push(i); return i; }, link=(u,v)=>{ const c=hyp(W.nX[u]-W.nX[v],W.nZ[u]-W.nZ[v])*1.3; W.adj[u].push(v,c); W.adj[v].push(u,c); };
  const old=W.nX.length,mid=new Map(); W.gates=[]; for(const [x,z,,ix,iz] of GATES){ const key=ix+','+iz; if(!mid.has(key)) mid.set(key,add(ix,iz)); const g=add(x,z); link(g,mid.get(key)); const L=[]; for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) for(const u of W.ncell.get(((z>>6)+j)*100+(x>>6)+i)??[]) if(u<old&&W.adj[u].length>2){ const d=hyp(W.nX[u]-x,W.nZ[u]-z); if(d<70) L.push([d,u]); } L.sort((a,b)=>a[0]-b[0]); let n=0; for(const [,u] of L){ if(W.sight(x,z,W.nX[u],W.nZ[u])<1) continue; link(g,u); if(++n>1) break; } W.gates.push([x,z,n]); }
}
function meshTex(){ const c=document.createElement('canvas'); c.width=c.height=128; const g=c.getContext('2d'); g.strokeStyle='#fff'; g.lineWidth=5; g.lineCap='round'; for(let i=-1;i<5;i++) for(const s of[1,-1]){ g.beginPath(); g.moveTo(i*64-32,s>0?-32:160); g.lineTo(i*64+160,s>0?160:-32); g.stroke(); } const t=new T.CanvasTexture(c); t.wrapS=t.wrapT=T.RepeatWrapping; t.anisotropy=8; return t; }
export function buildFence(W,scene){
  const cells=new Map(),post=new T.MeshLambertMaterial({vertexColors:true}),map=meshTex(),wire=new T.MeshLambertMaterial({color:'#aab3b6',map,transparent:true,side:T.DoubleSide,depthWrite:false,alphaTest:.02}),net=new T.MeshLambertMaterial({color:'#39444a',map,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false}); const G=[];
  for(const f of W.fences){ const k=(f.q[1]>>6)*100+(f.q[0]>>6); if(!cells.has(k)) cells.set(k,[]); cells.get(k).push(f); }
  for(const L of cells.values()){ const kit=new Kit(),P={mesh:[],net:[]},U={mesh:[],net:[]},N={mesh:[],net:[]}; let cx=0,cz=0; const g=new T.Group();
    for(const {kind,h,q:[ax,az,bx,bz]} of L){ cx+=ax/L.length; cz+=az/L.length; const ya=W.ground(ax,az),yb=W.ground(bx,bz),t=kind==='net'?'net':'mesh',l=hyp(bx-ax,bz-az),c=kind==='net'?'#5b666b':'#8d979b',lo=kind==='net'?.1:.04; for(const [x,y,z] of[[ax,ya,az],[bx,yb,bz]]){ kit.tube([x,y-.3,z],[x,y+h,z],kind==='net'?.09:.035,c,{n:kind==='net'?8:6}); if(kind!=='net') kit.ball(.05,c,x,y+h,z,{n:6}); } if(kind==='net') kit.tube([ax,ya+h-.05,az],[bx,yb+h-.05,bz],.018,c,{n:4}); else { kit.tube([ax,ya+h-.02,az],[bx,yb+h-.02,bz],.024,c,{n:5}); if(kind==='rail') kit.tube([ax,ya+.08,az],[bx,yb+.08,bz],.02,c,{n:5}); }
      const A=[ax,ya+lo,az],B=[bx,yb+lo,bz],C=[bx,yb+h-.03,bz],D=[ax,ya+h-.03,az],s=t==='net'?.5:.24,nx=(bz-az)/l,nz=-(bx-ax)/l; P[t].push(...A,...B,...C,...A,...C,...D); U[t].push(0,0,l/s,0,l/s,h/s,0,0,l/s,h/s,0,h/s); for(let i=0;i<6;i++) N[t].push(nx*.6,.8,nz*.6); }
    const m=kit.mesh(post); m.castShadow=true; g.add(m); for(const t of['mesh','net']) if(P[t].length){ const b=new T.BufferGeometry(); b.setAttribute('position',new T.Float32BufferAttribute(P[t],3)); b.setAttribute('uv',new T.Float32BufferAttribute(U[t],2)); b.setAttribute('normal',new T.Float32BufferAttribute(N[t],3)); const w=new T.Mesh(b,t==='net'?net:wire); w.renderOrder=1; g.add(w); }
    for(const o of g.children){ o.matrixAutoUpdate=false; } scene.add(g); G.push([g,cx,cz,m]); }
  return {move(x,z){ for(const [g,cx,cz,m] of G){ const d=hyp(cx-x,cz-z); g.visible=d<260; m.castShadow=d<70; } },count:G.length};
}
