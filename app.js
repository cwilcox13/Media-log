"use strict";
{
const VERSION="109";
const TYPES=[["show","TV show","TV"],["film","Movie","MOV"],["book","Book","BK"],["game","Game","GM"],["manga","Manga","MG"],["pod","Podcast","POD",1],["other","Other","…",1],["music","Album","ALB",1]];
/* entries with a retired type (4th field) still show, but the type is no longer offered */
const OFFER=TYPES.filter(t=>!t[3]);
/* types that can belong to a series, with an example for the form */
const SERIES={film:"Dune",book:"The Expanse",game:"The Legend of Zelda"};
const plural=l=>/manga$/i.test(l)?l:l+"s";
const typeOpts=cur=>TYPES.filter(t=>!t[3]||t[0]===cur).map(t=>`<option value="${t[0]}">${t[1]}</option>`).join("");
const ST={want:"Want to",doing:"In progress",done:"Finished",drop:"Dropped"};
const $=s=>document.getElementById(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const newId=()=>crypto.randomUUID?crypto.randomUUID():[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,"0")).join("");
/* ratings: 1–10 in steps of 0.25; 0 means not rated */
const toScore=v=>v>0?Math.max(1,Math.min(10,Math.round(v*4)/4)):0;
const score=v=>v?String(+(+v).toFixed(2)):"";
/* TV shows and manga are rated 1–5 in whole steps; s5 marks a rating already on that scale */
const five=t=>t==="show"||t==="manga";
const to5=v=>v>0?Math.max(1,Math.min(5,Math.round(v))):0;
const fit=(v,t)=>five(t)?to5(v):t==="book"?(v>0?Math.max(1,Math.min(10,Math.round(v*2)/2)):0):toScore(v); /* books: steps of 0.5 */
const outOf=t=>five(t)?" / 5":" / 10";
const stepOf=t=>five(t)?1:t==="book"?.5:.25;
const nrm=x=>x.s?(x.s5?x.s*2:x.s):0; /* for comparing across scales */
const RSET=(el,t)=>{el.min=1;el.max=five(t)?5:10;el.step=stepOf(t);el.setAttribute("aria-label","Rating out of "+(five(t)?5:10))};
/* TV: w = watched episodes {"1x3":"2024-05-01" or "" if the date is unknown}, sl = episodes per season {"1":10} */
const cleanW=w=>{const o={};if(w&&typeof w==="object")for(const k of Object.keys(w).slice(0,20000)){const m=k.match(/^(\d{1,4})x(\d{1,5})$/);if(m&&+m[2]>0)o[+m[1]+"x"+ +m[2]]=/^\d{4}-\d{2}-\d{2}$/.test(w[k])?w[k]:""}return o};
const cleanSl=v=>{const o={};if(v&&typeof v==="object")for(const k of Object.keys(v).slice(0,500))if(/^\d{1,4}$/.test(k)&&+v[k]>=0&&+v[k]<=9999)o[+k]=Math.floor(+v[k]);return o};
const isDay=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"");
const cleanTv=v=>{if(!v||typeof v!=="object")return null;const str=(x,n)=>String(x||"").slice(0,n);
  if(v.none)return {none:1,at:+v.at||Date.now()};if(!(+v.id>0))return null;
  const e={};if(v.e&&typeof v.e==="object")for(const k of Object.keys(v.e).slice(0,20000)){const m=k.match(/^(\d{1,4})x(\d{1,5})$/),t=v.e[k];if(m&&+m[2]>0&&Array.isArray(t))e[+m[1]+"x"+ +m[2]]=[str(t[0],150),isDay(t[1])?t[1]:""]}
  return {id:Math.floor(+v.id),name:str(v.name,200),net:str(v.net,80),st:str(v.st,30),pr:isDay(v.pr)?v.pr:"",en:isDay(v.en)?v.en:"",gen:(Array.isArray(v.gen)?v.gen:[]).slice(0,8).map(g=>str(g,40)),sum:str(v.sum,3000),rt:Math.min(999,Math.max(0,Math.floor(+v.rt||0))),img:IMGHOST.test(v.img||"")?v.img:"",web:str(v.web,80),nw:str(v.nw,80),nwc:/^[A-Z]{2}$/.test(v.nwc||"")?v.nwc:"",imdb:/^tt\d{5,10}$/.test(v.imdb||"")?v.imdb:"",site:/^https?:\/\/[^\s"'<>]{3,300}$/.test(v.site||"")?v.site:"",v:+v.v||0,e,at:+v.at||0}};
/* where to watch (TMDB): id, country, when, link, and provider lists [name, logo path] */
const LOGO=/^\/[\w-]{4,80}\.(jpg|png|svg)$/;
const cleanWp=v=>{if(!v||typeof v!=="object"||!/^[A-Z]{2}$/.test(v.c||""))return null;const o={c:v.c,at:+v.at||Date.now()};
  if(v.none)return {...o,none:1};if(!(+v.id>0))return null;
  const L=a=>(Array.isArray(a)?a:[]).slice(0,30).filter(p=>Array.isArray(p)&&p[0]).map(p=>[String(p[0]).slice(0,60),LOGO.test(p[1]||"")?p[1]:""]);
  return {...o,id:Math.floor(+v.id),link:/^https:\/\/www\.themoviedb\.org\/[^\s"'<>]{1,300}$/.test(v.link||"")?v.link:"",f:L(v.f),fr:L(v.fr),r:L(v.r),b:L(v.b)}};
/* where to read (AniList): id, when, page, matched title, links [site, url, language, kind R=read / I=official info] */
const cleanMl=v=>{if(!v||typeof v!=="object")return null;const o={at:+v.at||Date.now()};if(v.none)return {...o,none:1};if(!(+v.id>0))return null;
  const U=u=>/^https:\/\/[^\s"'<>]{3,400}$/.test(u||"")?u:"";
  return {...o,id:Math.floor(+v.id),url:U(v.url),t:String(v.t||"").slice(0,200),l:(Array.isArray(v.l)?v.l:[]).slice(0,30).filter(x=>Array.isArray(x)&&x[0]&&U(x[1])).map(x=>[String(x[0]).slice(0,60),x[1],String(x[2]||"").slice(0,30),x[3]==="I"?"I":"R"]),...("bn" in v?{bn:BNHOST.test(v.bn||"")?v.bn:""}:{}),ch:Math.min(99999,Math.max(0,Math.floor(+v.ch||0))),vo:Math.min(9999,Math.max(0,Math.floor(+v.vo||0))),ast:/^[A-Z_]{1,20}$/.test(v.ast||"")?v.ast:""}};
/* where to read books (Open Library): work key, how it can be read online (public / borrowable), an Internet Archive id, a lending edition */
const cleanBk=v=>{if(!v||typeof v!=="object")return null;const o={at:+v.at||Date.now()};if(v.none)return {...o,none:1};
  if(!/^\/works\/OL\d+W$/.test(v.key||""))return null;
  return {...o,key:v.key,t:String(v.t||"").slice(0,200),acc:/^(public|borrowable)$/.test(v.acc)?v.acc:"",ia:/^[\w.-]{1,100}$/.test(v.ia||"")?v.ia:"",le:/^OL\d+M$/.test(v.le||"")?v.le:""}};
/* where to play (Wikidata): item id, matched title, platforms, store pages [store, url] */
const cleanGm=v=>{if(!v||typeof v!=="object")return null;const o={at:+v.at||Date.now()};if(v.none)return {...o,none:1};if(!/^Q\d{1,12}$/.test(v.id||""))return null;
  return {...o,id:v.id,t:String(v.t||"").slice(0,200),pl:(Array.isArray(v.pl)?v.pl:[]).slice(0,30).map(x=>String(x).slice(0,60)).filter(Boolean),
    st:(Array.isArray(v.st)?v.st:[]).slice(0,20).filter(x=>Array.isArray(x)&&x[0]&&/^https:\/\/[^\s"'<>]{3,400}$/.test(x[1]||"")).map(x=>[String(x[0]).slice(0,40),x[1]])}};
/* banner: a wide image for the top of an entry's screen. u = where it came from, b = 1 saved here / 0 shown from there,
   none = nothing found, off = you chose the blurred cover, c = your own picture, k = a TMDB key was set when looked up */
const BNHOST=/^https:\/\/(image\.tmdb\.org|static\.tvmaze\.com|s4\.anilist\.co|(cdn|shared)\.akamai\.steamstatic\.com)\/[^\s"'<>]{1,400}$/;
const cleanBn=v=>{if(!v||typeof v!=="object")return null;const o={at:+v.at||Date.now()};
  if(v.off||v.c)return null; /* banners are always automatic now */
  if(v.none)return {...o,none:1,...(v.k?{k:1}:{})};
  if(v.r&&!BNHOST.test(v.u||""))return {...o,none:1,r:1};
  return BNHOST.test(v.u||"")?{...o,u:v.u,b:v.b===0?0:1,...(v.r?{r:1}:{})}:null};
const IMGHOST=/^https:\/\/(upload\.wikimedia\.org|static\.tvmaze\.com|covers\.openlibrary\.org|books\.google\.com)\/[^\s"'<>]{1,500}$/;
const cleanPi=v=>{if(!v||typeof v!=="object")return null;const o={at:+v.at||Date.now()};
  if(v.own)return {...o,own:1,b:1,off:1};if(v.none)return {...o,none:1,...(v.off?{off:1}:{})};
  if(!IMGHOST.test(v.u||""))return null;return {...o,u:v.u,...(v.b===1||v.b===0?{b:v.b}:{}),...(v.r?{r:1}:{})}};
const clean=o=>({
  t:String(o.t||"").trim().slice(0,200),
  type:TYPES.some(x=>x[0]===o.type)?o.type:"other",
  st:ST[o.st]?o.st:"want",
  ...(()=>{const t=TYPES.some(x=>x[0]===o.type)?o.type:"other",v=o.s!=null&&o.s!==""?+o.s:(+o.r||0)*2;
    if(five(t))return {s:o.s5?to5(v):to5(v/2),s5:1};
    return {s:fit(o.s5?v*2:v,t)}})(),
  c:String(o.c||"").slice(0,120),
  pf:PLAT[o.type]?(v=>o.type==="game"&&/^PC( \(Steam\))?$/i.test(v)?"Steam":v)(String(o.pf||"").trim().slice(0,60)):"",
  se:String(o.se||"").trim().slice(0,150),
  sn:String(o.sn??"").trim().slice(0,12),
  ib:/^[\w-]{1,64}$/.test(o.ib||"")?o.ib:"", /* which import created it, if any */
  d:/^\d{4}-\d{2}-\d{2}$/.test(o.d||"")?o.d:"",
  n:String(o.n||"").slice(0,4000),
  w:cleanW(o.w),sl:cleanSl(o.sl),
  rd:/^\d{4}(-\d{2}-\d{2})?$/.test(o.rd||"")?o.rd:"",ry:+o.ry>0?+o.ry:0, /* release date or year; when it was last looked for */
  im:/^tt\d{5,10}$/.test(o.im||"")?o.im:"",
  wp:cleanWp(o.wp),
  ml:cleanMl(o.ml),
  bk:cleanBk(o.bk),
  gm:cleanGm(o.gm),
  bn:cleanBn(o.bn),
  sm:cleanSm(o.sm),
  mc:o.type==="manga"?cleanMc(o.mc):null,
  sr:["film","book","game"].includes(o.type)?cleanSr(o.sr):null,
  mr:o.type==="film"?cleanMr(o.mr):null,
  rl:["game","book","manga"].includes(o.type)?cleanRl(o.rl):null,
  tv:cleanTv(o.tv),
  pi:cleanPi(o.pi),
  at:+o.at||Date.now(),
  up:+o.up||Date.now()
});

/* ---- on-device storage (IndexedDB) ---- */
let idb=null;
const openDb=()=>new Promise((res,rej)=>{
  const r=indexedDB.open("media-log",2);
  r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains("items"))d.createObjectStore("items",{keyPath:"id"});if(!d.objectStoreNames.contains("meta"))d.createObjectStore("meta");if(!d.objectStoreNames.contains("img"))d.createObjectStore("img")};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
});
let writing=0;
/* iPhone sometimes drops the storage connection while the app is in the background:
   reconnect and try once more before reporting a failed save */
const hookDb=()=>{if(!idb)return;idb.onclose=()=>{idb=null};idb.onversionchange=()=>{try{idb.close()}catch(e){}idb=null}};
let reopening=null;
const reopenDb=()=>reopening||(reopening=(async()=>{try{if(idb)idb.close()}catch(e){}idb=null;try{idb=await openDb();hookDb()}finally{reopening=null}})());
const tx=async(store,mode,fn)=>{
  if(!idb)await reopenDb();
  try{return await tx1(store,mode,fn)}
  catch(e){if(e&&e.name==="QuotaExceededError")throw e;await sleep(150);await reopenDb();return await tx1(store,mode,fn)}};
const tx1=(store,mode,fn)=>new Promise((res,rej)=>{
  const t=idb.transaction(store,mode),s=t.objectStore(store);let out;
  const w=mode==="readwrite";if(w)writing++;
  const done=()=>{if(w){writing--;setTimeout(maybeReload,0)}};
  const q=fn(s);if(q)q.onsuccess=()=>{out=q.result};
  t.oncomplete=()=>{done();res(out)};t.onerror=t.onabort=()=>{done();rej(t.error)};
});
const dbAll=()=>tx("items","readonly",s=>s.getAll());
const dbPut=(id,x)=>tx("items","readwrite",s=>{s.put({id,...x})});
const dbPutMany=rows=>tx("items","readwrite",s=>{for(const r of rows)s.put(r)});
const dbDel=id=>tx("items","readwrite",s=>{s.delete(id)});
const metaGet=k=>tx("meta","readonly",s=>s.get(k));
const metaSet=(k,v)=>tx("meta","readwrite",s=>{s.put(v,k)});

const isApp=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;
const isIOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
/* two lists: "Up next" (in progress, want to) and "Finished" (finished, dropped) */
/* three lists: Up next (want to), In progress, Finished (finished and dropped) */
const TABS={now:["want"],doing:["doing"],done:["done","drop"]},TABN={now:"Up next",doing:"In progress",done:"Finished"},TORDER=["now","doing","done"];
let tab="now",sorts={now:"upd",doing:"upd",done:"date"};try{const t=localStorage.getItem("tab");if(TABS[t])tab=t;Object.assign(sorts,JSON.parse(localStorage.getItem("sorts")||"{}"))}catch(e){}
const tabOf=x=>TORDER.find(t=>TABS[t].includes(x.st))||"now";
let items=new Map(),ftype="show",edit=null,rating=0,undo=null,ready=false;

/* one category at a time (remembered); entries of retired types get their own chip only if you have any */
try{const t=localStorage.getItem("type");if(OFFER.some(o=>o[0]===t)||t==="old")ftype=t}catch(e){}
const retired=x=>!OFFER.some(o=>o[0]===x.type);
let chipSig="";
function drawChips(searching){
  const old=[...items.values()].filter(retired).length;if(ftype==="old"&&!old)ftype="show";
  const sig=old+"|"+ftype+"|"+searching;if(sig===chipSig)return;chipSig=sig;
  $("types").innerHTML=OFFER.map(t=>[t[0],t[1]]).concat(old?[["old","Older types"]]:[]).map(t=>`<button class="chip" type="button" data-t="${t[0]}" aria-pressed="${!searching&&t[0]===ftype}">${esc(t[1])}</button>`).join("");
}
$("fy").innerHTML=typeOpts("");

let rType="film";
function drawRate(){
  const t=$("fy").value||"film";if(t!==rType){if(rating)rating=five(t)&&!five(rType)?to5(rating/2):!five(t)&&five(rType)?fit(rating*2,t):fit(rating,t);rType=t}
  RSET($("rr"),t);$("rminus").setAttribute("aria-label","Lower rating by "+stepOf(t));$("rplus").setAttribute("aria-label","Raise rating by "+stepOf(t));
  $("rr").value=rating||(five(t)?3:5.5);$("rr").classList.toggle("unset",!rating);
  $("ro").textContent=rating?score(rating)+outOf($("fy").value):"Not rated";$("rclr").classList.toggle("hide",!rating);
}
$("rr").addEventListener("input",()=>{rating=fit(+$("rr").value,$("fy").value);drawRate()});
$("rminus").onclick=()=>{const t=$("fy").value;rating=rating?fit(rating-stepOf(t),t):five(t)?3:5;drawRate()};
$("rplus").onclick=()=>{const t=$("fy").value;rating=rating?fit(rating+stepOf(t),t):five(t)?3:5;drawRate()};
$("rclr").onclick=()=>{rating=0;drawRate()};

/* long lists are drawn a page at a time; more load as you scroll */
const PAGE=200;let shown=PAGE;
const moreObs="IntersectionObserver" in window?new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))showMore()},{rootMargin:"600px"}):null;
function showMore(){shown+=PAGE;render()}
const emptyTxt=()=>(ftype==="old"?"No older entries":"No "+plural(label(ftype)).toLowerCase().replace(/^tv/,"TV"))+" "+{now:"on your list.",doing:"in progress.",done:"finished yet."}[tab];
function resetRender(){shown=PAGE;render()}
function render(){$("recs").classList.toggle("hide",ftype!=="show");
  sortOpts();
  const q=$("q").value.trim().toLowerCase(),fs=$("fs").value,so=$("so").value;
  drawChips(!!q);
  /* a search looks through every category */
  const hits=[...items.entries()].filter(([,x])=>(q||(ftype==="old"?retired(x):x.type===ftype))&&(!q||(x.t+" "+x.c+" "+x.se+" "+x.n).toLowerCase().includes(q)));
  const n={now:0,doing:0,done:0};for(const [,x] of hits)n[tabOf(x)]++;
  $("cnow").textContent=n.now;$("cdoing").textContent=n.doing;$("cdone").textContent=n.done;
  const a=hits.filter(([,x])=>tabOf(x)===tab&&(!fs||x.st===fs));
  const rel=x=>x.rd||(x.type==="show"&&x.tv&&x.tv.pr)||"";
  /* episodes aired but not watched; caught-up shows and shows without an episode list go last */
  const leftOf=new Map(),left=x=>{if(!leftOf.has(x)){const p=x.type==="show"?progress(x):x.type==="manga"?mcProg(x):null;leftOf.set(x,p&&p.tot&&p.tot>p.seen?p.tot-p.seen:null)}return leftOf.get(x)};
  const byLeft=dir=>(a,b)=>{const l=left(a[1]),r=left(b[1]);return (l==null)-(r==null)||(l==null?0:dir*(l-r))||b[1].up-a[1].up};
  const cmp={leftfew:byLeft(1),leftmost:byLeft(-1),relnew:(a,b)=>(!rel(a[1]))-(!rel(b[1]))||rel(b[1]).localeCompare(rel(a[1])),relold:(a,b)=>(!rel(a[1]))-(!rel(b[1]))||rel(a[1]).localeCompare(rel(b[1])),upd:(a,b)=>b[1].up-a[1].up,rate:(a,b)=>nrm(b[1])-nrm(a[1])||b[1].up-a[1].up,date:(a,b)=>(b[1].d||"").localeCompare(a[1].d||""),series:(a,b)=>(!a[1].se)-(!b[1].se)||a[1].se.localeCompare(b[1].se)||(parseFloat(a[1].sn)||0)-(parseFloat(b[1].sn)||0)||a[1].t.localeCompare(b[1].t),az:(a,b)=>a[1].t.localeCompare(b[1].t)}[so];
  /* in Up next, things in progress come before things you want to get to */
  const grouped=false;
  a.sort(grouped?(p,r)=>(p[1].st!=="doing")-(r[1].st!=="doing")||cmp(p,r):cmp);
  let lastSt="";const head=x=>{if(!grouped||x.st===lastSt)return "";lastSt=x.st;const c=a.filter(([,y])=>y.st===x.st).length;return `<h3 class="grp">${ST[x.st]} · ${c}</h3>`};
  const keep=new Map();for(const im of $("list").querySelectorAll(".tag img"))keep.set(im.getAttribute("src"),im);
  $("list").innerHTML=a.slice(0,shown).map(([id,x])=>{const T=TYPES.find(t=>t[0]===x.type),tv=tvBits(id,x);return `${head(x)}<div class="item" data-id="${esc(id)}" tabindex="0" role="button"><div class="sw">
    ${posterOf(id,x)?`<div class="tag poster" aria-hidden="true"><img src="${esc(posterOf(id,x))}" alt=""></div>`:`<div class="tag" aria-hidden="true">${T[2]}</div>`}<h2>${esc(x.t)}</h2>
    <div class="meta">${(""+(rel(x)?" · "+esc(rel(x).slice(0,4)):"")+(x.se?" · "+esc(x.se)+(x.sn?" #"+esc(x.sn):""):"")+" · "+ST[x.st]+(x.pf&&!(x.st==="doing"&&PLAT[x.type])?" · "+esc(x.pf):"")).replace(/^ · /,"")}${x.c?" · "+esc(x.c):""}${x.d&&x.st==="done"?" · "+esc(x.d):""}${tv[0]}</div>
    ${x.st==="doing"&&PLAT[x.type]?`<div class="pfline">${pfSelect(id,x.type,x.pf||"","pfsel",`data-pfid="${esc(id)}" aria-label="${esc(PLAT[x.type].q)} for ${esc(x.t)}"`)}</div>`:""}
    ${(r=>r?`<div class="side">${r}</div>`:"")((tv[2]||"")+`${x.st==="want"&&!tv[2]?`<button class="nx" type="button" data-start="${esc(id)}" aria-label="Start ${esc(x.t)}">▶ Start</button>`:x.st==="doing"&&x.type!=="show"?`<button class="nx" type="button" data-fin="${esc(id)}" aria-label="Mark ${esc(x.t)} finished">✓ Finished</button>`:""}${x.s?`<button class="nx score" type="button" data-rate="${esc(id)}" aria-label="Rated ${score(x.s)}${outOf(x.type)}. Change rating">${score(x.s)}</button>`:x.st==="done"?`<button class="nx" type="button" data-rate="${esc(id)}">Rate</button>`:""}`)}${tv[1]}${x.n?`<div class="note">${esc(x.n)}</div>`:""}</div><button class="sdel" type="button" data-del="${esc(id)}" tabindex="-1">Delete</button></div>`}).join("")+(a.length>shown?`<button class="btn more" id="more" type="button">Show more · ${a.length-shown} more</button>`:"");
  for(const im of $("list").querySelectorAll(".tag img")){const o=keep.get(im.getAttribute("src"));if(o&&o!==im){keep.delete(im.getAttribute("src"));im.replaceWith(o)}}
  if(moreObs){moreObs.disconnect();if($("more"))moreObs.observe($("more"))}
  /* the numbers describe what's on screen: this tab and category (or search) */
  const all=a.map(([,x])=>x),rated=all.filter(x=>x.s);
  $("stats").innerHTML=[[all.length,"Entries"],[rated.length?(rated.every(x=>x.s5)?score(rated.reduce((n,x)=>n+x.s,0)/rated.length)+" / 5":score(rated.reduce((n,x)=>n+nrm(x),0)/rated.length)):"–","Average rating"],[rated.length,"Rated"]].map(s=>`<div><b>${s[0]}</b><span>${s[1]}</span></div>`).join("");
  if(ready)lookNote();
  if(ready){const others=TORDER.filter(t=>t!==tab&&n[t]);
    $("msg").innerHTML=!items.size?"Nothing logged yet. Tap + Add to log your first movie, book or game."
      :others.length?(q?"Nothing matches here. ":emptyTxt()+" ")+others.map(t=>`<button class="lnk" type="button" data-go="${t}">${n[t]} in ${TABN[t]}</button>`).join(" · ")
      :q||fs?"Nothing matches.":emptyTxt();
    $("msg").classList.toggle("hide",!!a.length)}
}
$("q").oninput=resetRender;$("fs").onchange=resetRender;
/* sort choices that make sense here: no ratings in Up next, finish dates only in Finished, series only for books and games */
const SORTS=[["upd","Recently updated"],["leftfew","Fewest episodes left"],["leftmost","Most episodes left"],["relnew","Release date, newest"],["relold","Release date, oldest"],["rate","Highest rated"],["date","Finished date"],["az","Title A–Z"],["series","Series order"]];
let sortSig="";
function sortOpts(){const searching=!!$("q").value.trim(),sig=tab+"|"+ftype+"|"+searching+"|"+sorts[tab];if(sig===sortSig)return;sortSig=sig;
  const ok=k=>/^left/.test(k)?tab==="doing"&&(ftype==="show"||ftype==="manga")&&!searching:k==="rate"?tab!=="now":k==="date"?tab==="done":k==="series"?!searching&&!!SERIES[ftype]:true;
  $("so").innerHTML=SORTS.filter(s=>ok(s[0])).map(s=>`<option value="${s[0]}">${ftype==="manga"?s[1].replace(" episodes left"," left to read"):s[1]}</option>`).join("");
  $("so").value=ok(sorts[tab])?sorts[tab]:"upd";if(!$("so").value)$("so").value="upd"}
$("so").onchange=()=>{setTimeout(()=>{lookNote();if(/^rel/.test($("so").value)&&!pBusy)queueAllPosters()},0);sorts[tab]=$("so").value;try{localStorage.setItem("sorts",JSON.stringify(sorts))}catch(e){}resetRender()};
function setTab(t){tab=t;try{localStorage.setItem("tab",t)}catch(e){}
  $("fs").classList.toggle("hide",TABS[t].length<2);
  for(const b of $("tnow").parentNode.children){const on=b.dataset.tab===t;b.setAttribute("aria-selected",on);b.tabIndex=on?0:-1}
  $("fs").innerHTML='<option value="">'+"Any status"+"</option>"+TABS[t].map(s=>`<option value="${s}">${ST[s]}</option>`).join("");
  window.scrollTo({top:0});resetRender()}
$("tnow").parentNode.onclick=e=>{const b=e.target.closest("[data-tab]");if(b&&b.dataset.tab!==tab)setTab(b.dataset.tab)};
$("tnow").parentNode.onkeydown=e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();const i=TORDER.indexOf(tab)+(e.key==="ArrowRight"?1:-1);setTab(TORDER[(i+3)%3]);$({now:"tnow",doing:"tdoing",done:"tdone"}[tab]).focus()}};
$("msg").onclick=e=>{const b=e.target.closest("[data-go]");if(b)setTab(b.dataset.go)};
setTab(tab);
$("types").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;ftype=b.dataset.t;setTimeout(()=>{lookNote();if(typeof pQ!=="undefined"&&pQ.length)queueAllPosters()},0);try{localStorage.setItem("type",ftype)}catch(e){}if($("q").value){$("q").value=""}shown=PAGE;render()};

function openForm(id){$("fmc").dataset.for="-";
  edit=id;
  const last=[...items.values()].filter(v=>OFFER.some(o=>o[0]===v.type)).sort((a,b)=>b.up-a.up)[0];
  const x=id?items.get(id):clean({type:OFFER.some(o=>o[0]===ftype)?ftype:last?last.type:"film",st:TABS[tab][0],d:tab==="done"?today():""});
  $("dt").textContent=id?x.t:"Add entry";typeSetByHand=false;
  $("ft").value=x.t;$("fy").innerHTML=typeOpts(x.type);$("fy").value=x.type;$("fst").value=x.st;$("fc").value=x.c;$("fse").value=x.se;$("fpf").value=x.pf||"";$("fsn").value=x.sn;$("fd").value=x.d;$("frd").value=x.rd||(x.type==="show"&&x.tv&&x.tv.pr?x.tv.pr.slice(0,4):"");$("fn").value=x.n;rating=x.s;rType=x.type;drawRate();
  $("fdel").classList.toggle("hide",!id);syncSeries();formPoster=null;pickedPoster=null;pickedSm=null;pickedSr=null;drawFormPoster();drawBn(id,$("fbn"));if(id)$("dt").tabIndex=-1;else $("dt").removeAttribute("tabindex");$("dt").toggleAttribute("autofocus",!!id);$("ft").toggleAttribute("autofocus",!id);$("dlg").showModal();drawSm(id);if(id){$("dt").focus({preventScroll:true})}if(id){ensureBn(id);ensureSm(id);drawSr(id);ensureSr(id)}else $("fsr").innerHTML="";if(id&&items.get(id).type==="manga"){drawMl(id);ensureMl(id)}else if(id&&items.get(id).type==="book"){drawBk(id);ensureBk(id)}else if(id&&items.get(id).type==="game"){drawGm(id);ensureGm(id)}else if(id){drawTm(id,$("ftm"));ensureWp(id)}else $("ftm").innerHTML="";
}
$("add").onclick=()=>openForm(null);
/* closing a window hands focus back to the row you tapped, which then shows a focus ring: drop it unless you're using a keyboard */
let usingKeys=false;addEventListener("keydown",e=>{if(e.key==="Tab")usingKeys=true},true);addEventListener("pointerdown",()=>{usingKeys=false},true);
for(const d of document.querySelectorAll("dialog"))d.addEventListener("close",()=>setTimeout(()=>{const a=document.activeElement;if(!usingKeys&&a&&a!==document.body&&a.closest&&a.closest("#list"))a.blur()},0));
const openItem=id=>{const x=items.get(id);if(x&&x.type==="show")openEps(id);else openForm(id)};
$("list").onclick=e=>{if(e.target.id==="more"){showMore();return}if(e.target.closest(".pfline"))return;const nb=e.target.closest("[data-nx]");if(nb){quickMark(nb.dataset.nx);return}const cb=e.target.closest("[data-ch]");if(cb){nextChapter(cb.dataset.ch);return}const fb=e.target.closest("[data-fin]");if(fb){finishItem(fb.dataset.fin);return}const sb=e.target.closest("[data-start]");if(sb){startItem(sb.dataset.start);return}const rb=e.target.closest("[data-rate]");if(rb){openRate(rb.dataset.rate);return}const it=e.target.closest(".item");if(it)openItem(it.dataset.id)};
$("list").onkeydown=e=>{if(e.target.closest("button,select"))return;if(e.key==="Enter"||e.key===" "){const it=e.target.closest(".item");if(it){e.preventDefault();openItem(it.dataset.id)}}};

/* ---- banners: a wide image across the top of an entry's screen, saved on this device like posters.
   Movies and shows: TMDB backdrop (with your key), shows also TVmaze. Manga: AniList. Games: Steam art.
   Nothing found: the cover, blurred. ---- */
const banners=new Map(),bnBusy=new Set(),bnMl=new Set();
function setBanner(id,blob){const old=banners.get(id);if(old)URL.revokeObjectURL(old);if(blob)banners.set(id,URL.createObjectURL(blob));else banners.delete(id)}
const bannerOf=(id,x)=>!x.bn||x.bn.off?"":x.bn.b===1?banners.get(id)||"":x.bn.b===0?x.bn.u:"";
const bnWant=(id,x)=>{const b=x.bn;if(!b||b.r)return true;if(b.c||b.off)return false;
  if(b.none)return Date.now()-b.at>30*864e5||(!b.k&&!!wKey&&!!WPT[x.type]);
  return b.b===1&&!banners.has(id)};
async function bnFind(x){
  if(WPT[x.type]&&wKey){const tid=await tmdbId(x);
    if(tid){const j=await tmdb("/"+WPT[x.type]+"/"+tid);if(j&&j.backdrop_path)return "https://image.tmdb.org/t/p/w780"+j.backdrop_path}}
  if(x.type==="show"&&x.tv&&x.tv.id){const r=await fetch("https://api.tvmaze.com/shows/"+encodeURIComponent(x.tv.id)+"/images",{credentials:"omit",referrerPolicy:"no-referrer"});
    if(r.ok){const a=(await r.json().catch(()=>[]))||[],bg=a.filter(i=>i&&i.type==="background").sort((p,q)=>(q.main?1:0)-(p.main?1:0))[0],rz=bg&&bg.resolutions||{};
      const u=(rz.medium&&rz.medium.url)||(rz.original&&rz.original.url)||"";if(BNHOST.test(u))return u}}
  if(x.type==="manga"&&x.ml&&x.ml.bn)return x.ml.bn;
  if(x.type==="game"&&x.gm&&x.gm.st){const s=x.gm.st.find(s=>/steam/i.test(s[0])),m=s&&s[1].match(/store\.steampowered\.com\/app\/(\d{1,10})/);
    if(m)return "https://cdn.akamai.steamstatic.com/steam/apps/"+m[1]+"/library_hero.jpg"}
  return ""}
async function ensureBn(id){
  const x=items.get(id);if(!x||bnBusy.has(id)||!bnWant(id,x)||!navigator.onLine)return;
  /* wait for the lookups a banner depends on */
  if(x.type==="manga"&&(!x.ml||(!x.ml.none&&!("bn" in x.ml)))){if(x.ml&&!bnMl.has(id)&&!mBusy.has(id)){bnMl.add(id);ensureMl(id,true)}return}
  if(x.type==="game"&&!x.gm)return;
  if(x.type==="show"&&!x.tv&&!wKey)return;
  bnBusy.add(id);
  try{let url=await bnFind(x);
    if(!url){const o=x.bn&&x.bn.r&&x.bn.u;await patchItem(id,{bn:o?{u:x.bn.u,b:x.bn.b,at:Date.now()}:{none:1,at:Date.now(),...(wKey?{k:1}:{})}});return}
    try{let r=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer"});
      if(r.status===404&&/library_hero\.jpg$/.test(url)){url=url.replace("library_hero.jpg","header.jpg");r=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer"})}
      const b=r.ok?await r.blob():null;
      if(!b||!/^image\//.test(b.type)||b.size>4e6)throw new Error("not an image");
      await imgPut("bn:"+id,b);setBanner(id,b);await patchItem(id,{bn:{u:url,b:1,at:Date.now()}})}
    catch(e){if(!navigator.onLine)throw e;await patchItem(id,{bn:{u:url,b:0,at:Date.now()}})}}
  catch(e){}
  finally{bnBusy.delete(id);bnRedraw(id)}}
function bnRedraw(id){if(eid===id&&$("edlg").open)drawBn(id,$("ebn"));if(edit===id&&$("dlg").open)drawBn(id,$("fbn"))}
function drawBn(id,el){
  const x=id&&items.get(id);if(!x){el.classList.add("hide");el.innerHTML="";return}
  const real=bannerOf(id,x),cover=posterOf(id,x),src=real||cover;
  el.classList.toggle("hide",!src);el.classList.toggle("blur",!real);if(!src){el.innerHTML="";return}
  el.innerHTML=`<img alt="" src="${esc(src)}">`;
  const im=el.querySelector("img");im.onerror=()=>{
    /* not every Steam game has the wide art: fall back to its header, then to the cover */
    if(/library_hero\.jpg$/.test(im.src)){im.src=im.src.replace("library_hero.jpg","header.jpg");return}
    if(cover&&im.src!==cover){el.classList.add("blur");im.onerror=null;im.src=cover}else el.classList.add("hide")}}

/* ---- recommendations (TV): TMDB's "recommended" shows for the ones you rated highest.
   TMDB sees which shows those are, never the ratings. Kept on this device for 3 days. ---- */
let recs=null,recBusy=false,recErr="",recHide=new Set();
/* liked shows (4–5 out of 5, or 3s when there are few) steer towards; shows rated 1–2 steer away */
const recSeeds=()=>{const r=[...items.entries()].filter(([,x])=>x.type==="show"&&x.s>0).sort((a,b)=>b[1].s-a[1].s||b[1].up-a[1].up);
  const top=r.filter(([,x])=>x.s>=4);return (top.length>=3?top:r.filter(([,x])=>x.s>=3)).slice(0,20)};
const recNeg=()=>[...items.entries()].filter(([,x])=>x.type==="show"&&x.s>0&&x.s<=2).slice(0,8);
/* the log entry a recommendation is, matched by TMDB id or title */
function recMatch(r){for(const [id,x] of items)if(x.type==="show"&&((x.wp&&x.wp.id===r.id)||nameKey(x.t)===nameKey(r.n)||(x.tv&&nameKey(x.tv.name)===nameKey(r.n))))return id;return null}
/* TMDB TV genres that are rarely what you mean unless you already watch them: reality, talk, news, kids, soap */
const RG_NICHE=new Set([10764,10767,10763,10762,10766]);
async function recSeedData(id,x){
  let tid=x.wp&&x.wp.id;if(!tid){tid=await tmdbId({...x,type:"show"});if(tid){const cur=items.get(id);if(cur&&!cur.wp){const y=clean({...cur,wp:{id:tid,c:wCC||"US",at:1}});items.set(id,y);put(id,y)}}}
  if(!tid)return null;
  const j=await tmdb("/tv/"+tid+"?append_to_response=recommendations,similar");if(!j)return null;
  const list=(a,n)=>((a&&a.results)||[]).slice(0,n);
  return {tid,g:(j.genres||[]).map(g=>g.id),lang:j.original_language||"",rec:list(j.recommendations,20),sim:list(j.similar,10)}}
async function buildRecs(){
  if(recBusy||!wKey)return;recBusy=true;recErr="";drawRecs();
  try{const seeds=recSeeds(),pool=new Map(),gW=new Map(),langs=new Map(),used=[];let n=0;
    const data=[];
    for(const [id,x] of seeds){const d=await recSeedData(id,x);if(d){data.push([x,d]);used.push(x.t)}await sleep(120)}
    /* what you like: genres and languages of your favourites, weighted by rating */
    for(const [x,d] of data){const w=x.s-2;for(const g of d.g)gW.set(g,(gW.get(g)||0)+w);if(d.lang)langs.set(d.lang,(langs.get(d.lang)||0)+w)}
    const gTot=[...gW.values()].reduce((a,b)=>a+b,0)||1,lTot=[...langs.values()].reduce((a,b)=>a+b,0)||1;
    const add=(x,r,i,base,why)=>{if(!r||!r.id||!r.name)return;
      const e=pool.get(r.id)||{id:r.id,n:String(r.name).slice(0,200),y:String(r.first_air_date||"").slice(0,10),p:/^\/[\w.-]{1,80}$/.test(r.poster_path||"")?r.poster_path:"",
        o:String(r.overview||"").slice(0,400),v:+r.vote_average||0,vc:+r.vote_count||0,g:r.genre_ids||[],l:r.original_language||"",sc:0,hits:0,why:[]};
      e.sc+=base*(1-i/30);if(why){e.hits++;if(e.why.length<3&&!e.why.some(t=>t[0]===x.t))e.why.push([x.t,x.s])}pool.set(r.id,e)};
    for(const [x,d] of data){const w=Math.pow(x.s-1,2);d.rec.forEach((r,i)=>add(x,r,i,w,1));d.sim.forEach((r,i)=>add(x,r,i,w*.4,0))}
    /* shows you rated low pull their recommendations down */
    for(const [id,x] of recNeg()){const d=await recSeedData(id,x).catch(()=>null);if(d)d.rec.forEach((r,i)=>{const e=pool.get(r.id);if(e)e.sc-=4*(1-i/30)});await sleep(120)}
    for(const e of pool.values()){
      const gm=e.g.length?e.g.reduce((a,g)=>a+(gW.get(g)||0),0)/gTot:0;   /* how much it matches the genres you like */
      const niche=e.g.some(g=>RG_NICHE.has(g)&&!gW.has(g));
      const lang=e.l&&!langs.has(e.l)?.55:1;
      const qual=e.vc<25?.35:Math.min(1.15,Math.max(.5,(e.v-5)/3));          /* well rated by viewers */
      const agree=1+.35*(e.hits-1);                                           /* suggested by several favourites */
      e.score=e.sc*(.45+Math.min(1,gm*1.6))*lang*qual*agree*(niche?.15:1)}
    const l=[...pool.values()].filter(e=>e.score>0&&e.why.length).sort((a,b)=>b.score-a.score).slice(0,60)
      .map(({id,n,y,p,o,v,why})=>({id,n,y,p,o,v,why,sc:0}));
    recs={ver:2,at:Date.now(),seeds:data.length,used:used.slice(0,20),l};
    await metaSet("recs:show",recs).catch(()=>{})}
  catch(e){recErr=e.message==="badkey"?"badkey":navigator.onLine?"failed":"offline"}
  finally{recBusy=false;drawRecs()}}
function drawRecs(){
  const el=$("xlist");
  if(!wKey){$("xnote").innerHTML='Recommendations come from TMDB. Add your free TMDB key in <button class="lnk" type="button" data-x="set">Settings → Where to watch</button>.';el.innerHTML="";return}
  const seeds=recSeeds();
  if(!seeds.length){$("xnote").textContent="Rate a few TV shows (4 or 5 out of 5 works best) and recommendations based on them will appear here.";el.innerHTML="";return}
  const err=recErr==="badkey"?"TMDB didn't accept your key.":recErr==="offline"?"You're offline.":recErr?"Couldn't reach TMDB.":"";
  if(!recs){$("xnote").textContent=recBusy?"Finding shows like the ones you rated highest…":err||"";el.innerHTML=recBusy||err?"":"";if(!recBusy&&err)$("xnote").innerHTML=esc(err)+' <button class="lnk" type="button" data-x="refresh">Try again</button>';return}
  /* in progress, finished or dropped shows are left out; ones already on Up next stay, marked */
  const rows=recs.l.filter(r=>!recHide.has(r.id)).map(r=>{const id=recMatch(r),x=id&&items.get(id);return {r,id,x}}).filter(o=>!o.x||o.x.st==="want").slice(0,40);
  $("xnote").innerHTML=`Based on the ${recs.seeds} TV show${recs.seeds===1?"":"s"} you rated highest${recs.used&&recs.used.length?` (<button class="lnk" type="button" data-x="seeds">which?</button>)`:""}<span class="hide" id="xseeds">: ${esc((recs.used||[]).join(", "))}</span> · from TMDB · updated ${esc(nice(new Date(recs.at).toISOString().slice(0,10)))}${recBusy?" · refreshing…":""} ${err?esc(err)+" ":""}<button class="lnk" type="button" data-x="refresh">Refresh</button>`;
  el.innerHTML=rows.length?rows.map(({r,x})=>`<div class="rec${x?" onlist":""}">
    ${r.p?`<img class="fp" src="https://image.tmdb.org/t/p/w185${esc(r.p)}" alt="" loading="lazy">`:'<div class="fp tag">TV</div>'}
    <div class="recb"><h3>${esc(r.n)}${r.y?` <small>${esc(r.y.slice(0,4))}</small>`:""}</h3>
    ${x?'<p class="onl">✓ On your Up next</p>':""}
    <p class="src">Because you rated ${r.why.map(w=>`${esc(w[0])} ${score(w[1])}/5`).join(", ")}</p>
    ${r.o?`<p class="note">${esc(r.o)}</p>`:""}
    <div class="btns">${x?"":`<button class="btn pri" type="button" data-x="add" data-id="${r.id}">+ Up next</button>`}<button class="lnk xhide" type="button" data-x="hide" data-id="${r.id}">Not interested</button></div></div></div>`).join(""):'<p class="src">No new recommendations right now. Rate more shows, or tap Refresh later.</p>'
  for(const im of el.querySelectorAll("img.fp"))im.onerror=()=>{const d=document.createElement("div");d.className="fp tag";d.textContent="TV";im.replaceWith(d)}}
function openRecs(){recErr="";drawRecs();$("xdlg").showModal();if(wKey&&recSeeds().length&&(!recs||Date.now()-recs.at>3*864e5))buildRecs()}
$("recs").onclick=openRecs;
$("xdone").onclick=()=>$("xdlg").close();
$("xdlg").addEventListener("click",async e=>{if(e.target===$("xdlg")){$("xdlg").close();return}
  const b=e.target.closest("[data-x]");if(!b)return;const k=b.dataset.x;
  if(k==="set"){$("xdlg").close();$("set").click();return}
  if(k==="refresh"){buildRecs();return}
  if(k==="seeds"){$("xseeds").classList.toggle("hide");return}
  const r=recs&&recs.l.find(r=>r.id===+b.dataset.id);if(!r)return;
  if(k==="hide"){recHide.add(r.id);metaSet("recHide",[...recHide]).catch(()=>{});drawRecs();
    toast("Hidden “"+r.n.slice(0,30)+"”",()=>{recHide.delete(r.id);metaSet("recHide",[...recHide]).catch(()=>{});drawRecs()});return}
  if(k==="add"){if(recMatch(r))return;const id=newId(),x=clean({t:r.n,type:"show",st:"want",rd:r.y,up:Date.now(),at:Date.now(),wp:{id:r.id,c:wCC||"US",at:1}});
    items.set(id,x);render();await put(id,x);showBackup();queueTv([id],true);drawRecs();
    toast("Added “"+r.n.slice(0,30)+"” to Up next",()=>{items.delete(id);render();dbDel(id).catch(()=>{});drawRecs()})}});

/* ---- series: which series a movie (TMDB collection), book or game (Wikidata) belongs to, and its other entries ---- */
const SRT=["film","book","game"],srBusy=new Set();
const srStale=x=>!x.sr||Date.now()-x.sr.at>(x.sr.none?14:30)*864e5;
const wdVal=c=>c&&c.mainsnak&&c.mainsnak.datavalue&&c.mainsnak.datavalue.value;
const wdYear=cl=>{const v=wdVal(((cl||{}).P577||[])[0]);const m=v&&typeof v.time==="string"&&v.time.match(/^\+(\d{4})/);return m?m[1]:""};
const wdOrd=c=>{const q=c&&c.qualifiers&&c.qualifiers.P1545;const v=q&&q[0]&&q[0].datavalue&&q[0].datavalue.value;return typeof v==="string"?v.slice(0,12):""};
async function srMovie(x){
  if(!wKey)return null;const tid=await tmdbId(x);if(!tid)return {none:1};
  const m=await tmdb("/movie/"+tid),bc=m&&m.belongs_to_collection;if(!bc||!bc.id)return {none:1};
  const c=await tmdb("/collection/"+bc.id),parts=((c&&c.parts)||[]).filter(p=>p&&p.id&&p.title).sort((a,b)=>(a.release_date||"9999").localeCompare(b.release_date||"9999"));
  const i=parts.findIndex(p=>p.id===tid);
  return {src:"TMDB",n:String(bc.name||c.name||"").replace(/\s+collection$/i,""),i:i>=0?String(i+1):"",u:"https://www.themoviedb.org/collection/"+bc.id,
    l:parts.slice(0,40).map((p,k)=>[p.title,String(p.release_date||"").slice(0,4),p.id===tid?1:0,String(k+1)])}}
async function srWiki(x){
  let q=x.type==="game"&&x.gm&&x.gm.id;
  if(!q){const sr=await wd("action=wbsearchentities&type=item&language=en&uselang=en&limit=8&search="+encodeURIComponent(x.t));
    const ok=r=>{const d=r.description||"";return x.type==="game"?/video game|computer game|mobile game/i.test(d)&&!/series|franchise/i.test(d):/\b(novel|novella|book|literary work)\b/i.test(d)&&!/series|trilogy|saga|franchise|film|game/i.test(d)};
    const hits=((sr&&sr.search)||[]).filter(ok),want=nameKey(x.t);const h=hits.find(r=>nameKey(r.label)===want)||hits[0];q=h&&h.id}
  if(!q)return {none:1};
  const ej=await wd("action=wbgetentities&props=claims&ids="+q),cl=(ej&&ej.entities&&ej.entities[q]&&ej.entities[q].claims)||{};
  const sc=(cl.P179||[]).find(c=>{const v=wdVal(c);return v&&v.id});if(!sc)return {none:1};
  const sid=wdVal(sc).id,num=wdOrd(sc);
  const {n,l}=await wdParts(sid,q);
  return {src:"Wikidata",n,i:num,u:"https://www.wikidata.org/wiki/"+sid,l}}
async function ensureSr(id,force){
  const x=items.get(id);if(!x||!SRT.includes(x.type)||srBusy.has(id))return;
  if(!force&&!srStale(x))return;if(!navigator.onLine)return;if(x.type==="film"&&!wKey)return;
  srBusy.add(id);drawSr(id);
  try{const r=x.type==="film"?await srMovie(x):await srWiki(x);if(!r)return;
    const sr={at:Date.now(),...r};if(!sr.none&&!sr.n)Object.assign(sr,{none:1});
    const cur=items.get(id);if(!cur)return;const ch={sr};
    /* fill the Series and Number boxes when you haven't */
    if(!sr.none&&!String(cur.se||"").trim()){ch.se=sr.n;if(sr.i&&!String(cur.sn||"").trim())ch.sn=sr.i;
      if(edit===id&&$("dlg").open){if(!$("fse").value.trim())$("fse").value=sr.n;if(sr.i&&!$("fsn").value.trim())$("fsn").value=sr.i}}
    const y=clean({...cur,...ch});items.set(id,y);await put(id,y);render()}
  catch(e){}
  finally{srBusy.delete(id);drawSr(id)}}
/* add every entry of a series that isn't in your log yet, in series order, to Up next; one Undo removes them all */
function addSeriesParts(type,name,parts,redraw,skip,extra){const ids=[];
  for(const p of parts){if(!p||!p[0]||(skip&&skip(p))||srFind(p[0],type))continue;const id=newId();
    const y=clean({t:p[0],type,st:"want",rd:p[1],se:name||"",sn:name?p[3]||"":"",...(extra||{}),up:Date.now()-ids.length,at:Date.now()});items.set(id,y);put(id,y);ids.push(id)}
  if(!ids.length)return 0;render();showBackup();queuePosters(ids);redraw();
  const w={film:"movie",book:"book",game:"game"}[type];
  toast(ids.length===1?"Added “"+items.get(ids[0]).t.slice(0,30)+"” to Up next":"Added "+ids.length+" "+w+"s to Up next",()=>{for(const id of ids){items.delete(id);dbDel(id).catch(()=>{})}render();redraw()});
  return ids.length}
/* the other entries: already in your log (tap to open) or one tap to add to Up next */
const srFind=(t,type)=>{const k=nameKey(t);for(const [id,x] of items)if(x.type===type&&nameKey(x.t)===k)return id;return null};
function drawSr(id){const el=$("fsr");if(!$("dlg").open||edit!==id)return;
  const x=id&&items.get(id);if(!x||!SRT.includes(x.type)){el.innerHTML="";return}
  const sr=x.sr&&!x.sr.none?x.sr:null;
  if(!sr){el.innerHTML=srBusy.has(id)?'<h3>Series</h3><p class="src">Looking up the series…</p>':"";return}
  const word={film:"film",book:"book",game:"game"}[x.type],tot=sr.l.length;
  /* "2 of 3" only when the list is the whole series, numbered 1 to N */
  const whole=tot>1&&sr.l.some(p=>p[2])&&sr.l.every((p,k)=>p[3]===String(k+1));
  el.innerHTML=`<h3>Series</h3><p class="sline"><b>${esc(sr.n)}</b>${sr.i?` · ${word} ${esc(sr.i)}${whole?" of "+tot:""}`:""}</p>`
    +(tot>1?`<ol class="srl">${sr.l.map(([t,y,me],k)=>{const o=me?id:srFind(t,x.type),ox=o&&items.get(o);
      return `<li class="${me?"me":""}"><span class="srn">${esc(sr.l[k][3]||"·")}</span><span class="srt">${esc(t)}${y?` <small>${esc(y)}</small>`:""}</span>${me?'<span class="src">This one</span>':ox?`<button class="lnk" type="button" data-sro="${esc(o)}">${esc(TABN[tabOf(ox)])}</button>`:`<button class="btn" type="button" data-sra="${k}">+ Up next</button>`}</li>`}).join("")}</ol>`:"")
    +srAllBtn(sr.l.filter(p=>!p[2]&&!srFind(p[0],x.type)).length,word)
    +`<p class="src">From <a class="lnk" href="${esc(sr.u)}" target="_blank" rel="noopener noreferrer">${esc(sr.src)}</a></p>`}
const srAllBtn=(n,word,min=2)=>{const w=word==="film"?"movie":word;return n>=min?`<div class="btns"><button class="btn pri" type="button" data-srall>${n===1?`Add the other ${w}`:`Add the other ${n} ${w}s`} to Up next</button></div>`:""};
/* in the Add form: the series of the title you picked, looked up before you save */
let pickedSr=null; /* {t,type,busy,sr} */
function drawPickSr(){const el=$("fsr");if(!$("dlg").open||edit)return;const p=pickedSr;
  if(!p||(!p.busy&&!(p.sr&&p.sr.l&&p.sr.l.length>1))){el.innerHTML="";return}
  if(p.busy){el.innerHTML='<h3>Series</h3><p class="src">Checking for a series…</p>';return}
  const sr=p.sr,word={film:"movie",book:"book",game:"game"}[p.type],nk=nameKey(p.t);
  el.innerHTML=`<h3>Series</h3><p class="sline">Part of <b>${esc(sr.n)}</b> · ${sr.l.length} ${word}s</p><ol class="srl">${sr.l.map(([t,y,me],k)=>{const o=srFind(t,p.type),ox=o&&items.get(o),self=me||nameKey(t)===nk;
      return `<li class="${self?"me":""}"><span class="srn">${esc(sr.l[k][3]||"·")}</span><span class="srt">${esc(t)}${y?` <small>${esc(y)}</small>`:""}</span>${self?'<span class="src">This one</span>':ox?`<span class="src">${esc(TABN[tabOf(ox)])}</span>`:""}</li>`}).join("")}</ol>`
    +srAllBtn(sr.l.filter(q=>!q[2]&&nameKey(q[0])!==nk&&!srFind(q[0],p.type)).length,p.type,1)
    +`<p class="src">This one is added when you tap Save. From <a class="lnk" href="${esc(sr.u)}" target="_blank" rel="noopener noreferrer">${esc(sr.src)}</a></p>`}
async function pickSeries(x){
  if(!SRT.includes(x.type)||!navigator.onLine||(x.type==="film"&&!wKey)){pickedSr=null;drawPickSr();return}
  const me={t:x.t,type:x.type,busy:true,sr:null};pickedSr=me;drawPickSr();
  try{const r=x.type==="film"?await srMovie({t:x.t,type:"film",rd:x.y,c:x.c}):await srWiki({t:x.t,type:x.type,c:x.c});
    if(r&&!r.none&&r.n)me.sr={at:Date.now(),...r}}catch(e){}
  me.busy=false;if(pickedSr!==me)return;
  if(me.sr&&$("ft").value===me.t&&!$("fse").value.trim()){$("fse").value=me.sr.n;if(me.sr.i&&!$("fsn").value.trim())$("fsn").value=me.sr.i}
  drawPickSr()}
$("fsr").addEventListener("click",e=>{if(!e.target.closest("[data-srall]"))return;
  if(edit){const x=items.get(edit);if(!x||!x.sr||!x.sr.l)return;const id=edit;addSeriesParts(x.type,x.sr.n,x.sr.l,()=>drawSr(id),p=>p[2]);return}
  const p=pickedSr;if(!p||!p.sr)return;const nk=nameKey(p.t);addSeriesParts(p.type,p.sr.n,p.sr.l,drawPickSr,q=>q[2]||nameKey(q[0])===nk)});
$("fsr").addEventListener("click",async e=>{const id=edit,x=id&&items.get(id);if(!x||!x.sr)return;
  const o=e.target.closest("[data-sro]");if(o){const to=o.dataset.sro;$("dlg").close();setTimeout(()=>openItem(to),50);return}
  const a=e.target.closest("[data-sra]");if(!a)return;const p=x.sr.l[+a.dataset.sra];if(!p||srFind(p[0],x.type))return;
  const nid=newId(),y=clean({t:p[0],type:x.type,st:"want",rd:p[1],se:x.sr.n,sn:p[3]||"",up:Date.now(),at:Date.now()});
  items.set(nid,y);render();await put(nid,y);showBackup();queuePosters([nid]);drawSr(id);
  toast("Added “"+p[0].slice(0,30)+"” to Up next",()=>{items.delete(nid);render();dbDel(nid).catch(()=>{});drawSr(id)})});

/* ---- adding a whole series: a series picked from the title suggestions opens its entries ---- */
async function wdParts(sid,me){
  const sj=await wd("action=wbgetentities&props=labels|claims&languages=en&ids="+sid),se=sj&&sj.entities&&sj.entities[sid];
  const parts=((se&&se.claims&&se.claims.P527)||[]).filter(c=>{const v=wdVal(c);return v&&v.id}).slice(0,50);
  let l=[];
  if(parts.length){const ids=parts.map(c=>wdVal(c).id);const pj=await wd("action=wbgetentities&props=labels|claims&languages=en&ids="+ids.join("|")),pe=(pj&&pj.entities)||{};
    l=parts.map((c,k)=>{const pid=wdVal(c).id,e=pe[pid];return {t:wdl(e),y:wdYear(e&&e.claims),os:wdOrd(c),o:parseFloat(wdOrd(c))||(1000+k),me:pid===me}}).filter(p=>p.t)
      .sort((a,b)=>a.o-b.o||a.y.localeCompare(b.y)).map(p=>[p.t,p.y,p.me?1:0,p.os])}
  /* many series only show up the other way round: each game or book says which series it's part of */
  try{const q=await wdSeriesMembers(sid,me);if(q&&q.length>l.length)l=q}catch(e){}
  return {n:wdl(se),l}}
async function wdSeriesMembers(sid,me){if(!/^Q\d{1,12}$/.test(sid))return null;
  const sparql=`SELECT ?item ?itemLabel ?ord (MIN(?d) AS ?date) WHERE {
 { wd:${sid} p:P527 ?st. ?st ps:P527 ?item. OPTIONAL{?st pq:P1545 ?ord} } UNION { ?item p:P179 ?st2. ?st2 ps:P179 wd:${sid}. OPTIONAL{?st2 pq:P1545 ?ord} }
 OPTIONAL{?item wdt:P577 ?d}
 FILTER NOT EXISTS{?item wdt:P31 wd:Q209163} FILTER NOT EXISTS{?item wdt:P31 wd:Q1066707} FILTER NOT EXISTS{?item wdt:P31 wd:Q7058673}
 SERVICE wikibase:label{bd:serviceParam wikibase:language "en".}
} GROUP BY ?item ?itemLabel ?ord LIMIT 300`;
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),20000);
  try{const r=await fetch("https://query.wikidata.org/sparql?format=json&query="+encodeURIComponent(sparql),{signal:ctl.signal,headers:{Accept:"application/sparql-results+json"},credentials:"omit",referrerPolicy:"no-referrer"});
    if(!r.ok)return null;const j=await r.json(),by=new Map();
    for(const b of (j&&j.results&&j.results.bindings)||[]){const u=b.item&&b.item.value||"",id=(u.match(/(Q\d{1,12})$/)||[])[1],t=cut(b.itemLabel&&b.itemLabel.value,200);
      if(!id||!t||/^Q\d+$/.test(t))continue;const y=((b.date&&b.date.value)||"").slice(0,4),ord=cut(b.ord&&b.ord.value,12);
      const cur=by.get(id);if(!cur)by.set(id,{t,y:/^\d{4}$/.test(y)?y:"",ord,me:id===me});else if(!cur.ord&&ord)cur.ord=ord}
    const ps=[...by.values()];const numbered=ps.filter(p=>parseFloat(p.ord)>0).length>=ps.length*0.8;
    ps.sort((a,b)=>numbered?(parseFloat(a.ord)||1e4)-(parseFloat(b.ord)||1e4)||a.y.localeCompare(b.y):(a.y||"9999").localeCompare(b.y||"9999")||a.t.localeCompare(b.t));
    return ps.slice(0,80).map(p=>[p.t,p.y,p.me?1:0,numbered?p.ord:""])}
  finally{clearTimeout(tm)}}
/* which kind of series a Wikipedia description is, if any */
const seriesType=d=>{const D=String(d||"").toLowerCase();if(/television|\btv\b|anime|comic|manga|web series|podcast|radio/.test(D))return null;
  const t=/\b(video game|game) (series|franchise)\b|^series of (\w+ )*(video )?games\b/.test(D)?"game"
    :/\b(film|movie) (series|franchise|trilogy|saga)\b|^series of (\w+ )*films\b/.test(D)?"film"
    :/\b(series|trilogy|saga|sequence|cycle)\b/.test(D)&&/\b(novels?|books?|novellas?)\b/.test(D)&&!/^\d{4}\b|^novel\b/.test(D)?"book":null;
  return t&&OFFER.some(o=>o[0]===t)?t:null};
let zser=null;const zBusy={v:false};
async function openSeries(s){zser={...s,l:null,err:""};$("dlg").close();$("zt").textContent=s.t;drawZ();$("zdlg").showModal();
  try{if(s.ser.src==="tmdb"){const c=await tmdb("/collection/"+s.ser.id),parts=((c&&c.parts)||[]).filter(p=>p&&p.title).sort((a,b)=>(a.release_date||"9999").localeCompare(b.release_date||"9999"));
      zser.l=parts.slice(0,40).map((p,k)=>[p.title,String(p.release_date||"").slice(0,4),0,String(k+1)])}
    else if(s.ser.src==="author")zser.l=await authorBooks(s.t,s.ser.k);
    else{const r=await wdParts(s.ser.q,"");zser.l=r.l}}
  catch(e){zser.err=navigator.onLine?"Couldn't load this series. Try again in a moment.":"You're offline.";zser.l=[]}
  drawZ()}
const zWord={film:"movie",book:"book",game:"game"};
function drawZ(){const s=zser;if(!s)return;
  const au=s.ser.src==="author";
  if(!s.l){$("znote").textContent=au?"Looking up books by "+s.t+"…":"Looking up the "+zWord[s.type]+"s in this series…";$("zlist").innerHTML="";$("zall").classList.add("hide");return}
  const rows=s.l.map((p,k)=>({p,k,id:srFind(p[0],s.type)})),left=rows.filter(r=>!r.id).length;
  $("znote").textContent=s.err||(au?(s.l.length?`${s.l.length} book${s.l.length===1?"":"s"}, oldest first${left<s.l.length?" · "+(s.l.length-left)+" already in your log":""} · from Open Library and Google Books`:"Couldn't find books by this author.")
    :s.l.length?`${s.l.length} ${zWord[s.type]}${s.l.length===1?"":"s"} in order${left<s.l.length?" · "+(s.l.length-left)+" already in your log":""} · from ${s.ser.src==="tmdb"?"TMDB":"Wikidata"}`
    :`${s.ser.src==="tmdb"?"TMDB":"Wikidata"} doesn't list the ${zWord[s.type]}s in this series. Search for a title from it instead.`);
  $("zlist").innerHTML=rows.map(({p,k,id})=>{const ox=id&&items.get(id);return `<li><span class="srn">${esc(p[3]||"·")}</span><span class="srt">${esc(p[0])}${p[1]?` <small>${esc(p[1])}</small>`:""}</span>${ox?`<button class="lnk" type="button" data-zo="${esc(id)}">${esc(TABN[tabOf(ox)])}</button>`:`<button class="btn" type="button" data-za="${k}">+ Up next</button>`}</li>`}).join("");
  $("zall").classList.toggle("hide",left<2);$("zall").textContent="Add all "+left+" to Up next"}
function zAdd(ks){const s=zser,au=s.ser.src==="author";addSeriesParts(s.type,au?"":s.t,ks.map(k=>s.l[k]),drawZ,null,au?{c:s.t}:null)}
$("zlist").addEventListener("click",e=>{const o=e.target.closest("[data-zo]");if(o){const id=o.dataset.zo;$("zdlg").close();setTimeout(()=>openItem(id),50);return}
  const a=e.target.closest("[data-za]");if(a)zAdd([+a.dataset.za])});
$("zall").onclick=()=>{if(zser&&zser.l)zAdd(zser.l.map((p,k)=>k))};
$("zx").onclick=()=>$("zdlg").close();

/* ---- refresh all online data: lookups run again; nothing you entered or chose yourself changes ---- */
let rfOn=false;
function rfStat(){const n=tvQ.length+pQ.length;$("rfstat").textContent=rfOn?(n?"Refreshing… "+[tvQ.length?tvQ.length+" TV show"+(tvQ.length===1?"":"s"):"",pQ.length?pQ.length+" poster"+(pQ.length===1?"":"s")+" and years":""].filter(Boolean).join(" and ")+" left"+(navigator.onLine?"":" when you're online"):"Done. Other details update as you open each entry."):"";
  if(rfOn&&n&&$("sdlg").open)setTimeout(rfStat,1500);if(!n)rfOn=false}
$("rfall").onclick=async()=>{
  if(!navigator.onLine){toast("You're offline. Try again when you're online.");return}
  const ch=[];const old=a=>a?{...a,at:1}:a;
  for(const [id,x] of items){const y={...x};
    if(y.pi&&!y.pi.own&&!y.pi.off){if(y.pi.none)y.pi=null;else y.pi={...y.pi,r:1}}
    if(!y.rd)y.ry=0;
    if(y.bn){y.bn=y.bn.none?null:{...y.bn,r:1}}
    y.wp=old(y.wp);y.ml=old(y.ml);y.bk=old(y.bk);y.gm=old(y.gm);y.sm=y.sm&&y.sm.none?null:old(y.sm);y.sr=y.sr&&y.sr.none?null:old(y.sr);
    if(y.tv&&y.tv.none)y.tv={...y.tv,at:1};
    const z=clean(y);items.set(id,z);ch.push({id,...z})}
  await dbPutMany(ch).catch(()=>{});
  recs=null;metaSet("recs:show",null).catch(()=>{});
  rfOn=true;
  queueTv([...items].filter(([,x])=>x.type==="show").sort((a,b)=>b[1].up-a[1].up).map(([id])=>id));
  queueAllPosters();showPosterStats();render();rfStat();
  toast("Refreshing all online data in the background")};

/* ---- summaries: a short "what it's about" for movies, books, games and manga.
   Movies: TMDB overview (with your key). Otherwise the opening of the Wikipedia article; books fall back to Open Library. ---- */
const smBusy=new Set();
const cleanRl=v=>{if(!v||typeof v!=="object")return null;const o={at:+v.at||Date.now()};if(v.none)return {...o,none:1};return isDay(v.d)?{...o,d:v.d,...(+v.v>0&&+v.v<1e4?{v:Math.floor(+v.v)}:{})}:null};
const cleanMr=v=>{if(!v||typeof v!=="object"||!/^[A-Z]{2}$/.test(v.c||""))return null;const o={c:v.c,at:+v.at||Date.now()};if(v.none)return {...o,none:1};if(isDay(v.th))o.th=v.th;if(isDay(v.dg))o.dg=v.dg;return o};
const cleanSr=v=>{if(!v||typeof v!=="object")return null;const o={at:+v.at||Date.now()};if(v.none)return {...o,none:1};const str=(x,n)=>String(x||"").slice(0,n);
  if(!str(v.n,150).trim()||!/^https:\/\/www\.(themoviedb|wikidata)\.org\//.test(v.u||""))return null;
  return {...o,src:v.src==="TMDB"?"TMDB":"Wikidata",n:str(v.n,150),i:str(v.i,12),u:str(v.u,200),l:(Array.isArray(v.l)?v.l:[]).slice(0,50).filter(p=>Array.isArray(p)&&p[0]).map(p=>[str(p[0],200),/^\d{4}$/.test(p[1]||"")?p[1]:"",p[2]?1:0,str(p[3],12)])}};
const cleanMc=v=>{if(!v||typeof v!=="object")return null;const n=(x,m)=>Math.min(m,Math.max(0,Math.round((+x||0)*10)/10));const o={c:n(v.c,99999),v:n(v.v,9999)};return o.c||o.v?o:null};
const cleanSm=v=>{if(!v||typeof v!=="object")return null;const o={at:+v.at||Date.now()};if(v.none)return {...o,none:1};
  const t=String(v.t||"").replace(/\s+/g," ").trim().slice(0,1500);if(!t)return null;
  return {...o,t,s:["TMDB","Wikipedia","Open Library","AniList","Google Books"].includes(v.s)?v.s:"",u:/^https:\/\/[^\s"'<>]{3,300}$/.test(v.u||"")?v.u:""}};
const smStale=x=>!x.sm||Date.now()-x.sm.at>(x.sm.none?14:60)*864e5;
async function wikiIntro(title){
  const u="https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=extracts&exintro=1&explaintext=1&exsentences=5&titles="+encodeURIComponent(title);
  const r=await fetch(u,{credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("http");
  const pg=(((await r.json()).query||{}).pages||[])[0];const t=pg&&!pg.missing&&String(pg.extract||"").replace(/\s*\([^()]*\)/,"").trim();
  return t?{t,s:"Wikipedia",u:"https://en.wikipedia.org/wiki/"+encodeURIComponent(pg.title.replace(/ /g,"_"))}:null}
async function ensureSm(id){
  const x=items.get(id);if(!x||x.type==="show"||!KIND[x.type]||smBusy.has(id)||!smStale(x)||!navigator.onLine)return;
  smBusy.add(id);drawSm(id);
  try{const sm=await findSummary(x);
    await patchItem(id,{sm:sm?{...sm,at:Date.now()}:{none:1,at:Date.now()}})}
  catch(e){}
  finally{smBusy.delete(id);drawSm(id)}}
/* where a summary comes from: TMDB for movies (with a key), else Wikipedia, else Open Library for books */
async function findSummary(x){let sm=null;
    if(x.type==="film"&&wKey){const tid=await tmdbId(x);if(tid){const j=await tmdb("/movie/"+tid);if(j&&j.overview)sm={t:j.overview,s:"TMDB",u:"https://www.themoviedb.org/movie/"+tid}}}
    if(!sm){const f=await wikiFind(x);if(f.title)sm=await wikiIntro(f.title)}
    if(!sm&&x.type==="book"&&x.bk&&x.bk.key){const r=await fetch("https://openlibrary.org"+x.bk.key+".json",{credentials:"omit",referrerPolicy:"no-referrer"});
      if(r.ok){const j=await r.json(),d=j&&(typeof j.description==="string"?j.description:j.description&&j.description.value);if(d)sm={t:d.split(/\n\s*\n|-{3,}|\(\[source\]/)[0],s:"Open Library",u:"https://openlibrary.org"+x.bk.key}}}
    return sm}
/* summary of a suggestion picked in the Add form, shown before saving and kept with the entry */
let pickedSm=null; /* {t,busy,sm} */
function drawPickSm(){const el=$("fsum");if(!$("dlg").open||edit)return;
  const p=pickedSm;if(!p||(!p.busy&&!p.sm)){el.classList.add("hide");el.innerHTML="";return}
  el.classList.remove("hide");
  el.innerHTML=p.busy?'<p class="src">Looking up a summary…</p>':`<p class="sumt" role="button" tabindex="0" title="Show more">${esc(p.sm.t)}</p><p class="src">From ${p.sm.u?`<a class="lnk" href="${esc(p.sm.u)}" target="_blank" rel="noopener noreferrer">${esc(p.sm.s)}</a>`:esc(p.sm.s)}</p>`}
async function pickSummary(x){
  const me={t:x.t,busy:true,sm:null};pickedSm=me;
  if(x.d)me.sm={t:x.d,s:x.ds||"AniList",u:x.du||""};
  if(me.sm||!navigator.onLine){me.busy=false;drawPickSm();return}
  drawPickSm();
  try{ if(x.w)me.sm=await wikiIntro(x.w);
    if(!me.sm&&x.type==="film"&&wKey||!me.sm&&x.k){me.sm=await findSummary({t:x.t,type:x.type,c:x.c,rd:x.y,bk:x.k?{key:x.k}:null})}
    if(!me.sm&&!x.w&&KIND[x.type])me.sm=await findSummary({t:x.t,type:x.type,c:x.c,rd:x.y,bk:null});
  }catch(e){}
  me.busy=false;if(pickedSm===me)drawPickSm()}
function drawSm(id){const el=$("fsum");if(!$("dlg").open||edit!==id)return;
  const x=id&&items.get(id);if(!x||x.type==="show"){el.classList.add("hide");return}
  const sm=x.sm&&!x.sm.none?x.sm:null;
  if(!sm){el.classList.toggle("hide",!smBusy.has(id));el.innerHTML='<p class="src">Looking up a summary…</p>';return}
  el.classList.remove("hide");
  el.innerHTML=`<p class="sumt" role="button" tabindex="0" title="Show more">${esc(sm.t)}</p><p class="src">${sm.s?"From "+(sm.u?`<a class="lnk" href="${esc(sm.u)}" target="_blank" rel="noopener noreferrer">${esc(sm.s)}</a>`:esc(sm.s)):""}</p>`}
/* tap a summary to see all of it */
document.addEventListener("click",e=>{const t=e.target.closest(".sumt");if(t)t.classList.toggle("open")});

/* ---- TV tracking. Watched episodes live only on this device. Show details and episode lists come from
   TVmaze (api.tvmaze.com): only the show's IMDb ID or name is sent, never what you watched or rated. ---- */
const epKey=(a,e)=>a+"x"+e,splitKey=k=>k.split("x").map(Number);
const seasonsOf=x=>{const n={},bump=(a,e)=>{n[a]=Math.max(n[a]||0,e)};
  for(const [k,v] of Object.entries(x.sl||{}))bump(+k,v);
  for(const k of Object.keys(x.w||{}))bump(...splitKey(k));
  if(x.tv&&x.tv.e)for(const k of Object.keys(x.tv.e))bump(...splitKey(k));
  return Object.keys(n).map(Number).sort((a,b)=>(a===0)-(b===0)||a-b).map(a=>[a,n[a]])};
const epInfo=(x,k)=>x.tv&&x.tv.e&&x.tv.e[k];
/* an episode counts once it has aired; ones you added yourself always count */
const aired=(x,k)=>{const t=epInfo(x,k);return !t||(!!t[1]&&t[1]<=today())};
function progress(x){let tot=0,seen=0,next=null,up=null;const ss=seasonsOf(x).filter(z=>z[0]>0);
  for(const [a,n] of ss)for(let e=1;e<=n;e++){const k=epKey(a,e);
    if(k in x.w){tot++;seen++}else if(aired(x,k)){tot++;if(!next)next=[a,e]}
    /* an ended show's undated leftovers will never air, so they don't count as upcoming */
    else if(!up&&!(x.tv&&x.tv.st==="Ended"&&!(epInfo(x,k)||[])[1]))up=[a,e,(epInfo(x,k)||[])[1]||""]}
  return {tot,seen,next,up,ss}}
const epName=(a,e)=>"S"+a+"E"+e;
const nice=d=>{if(!d)return "";const t=new Date(d+"T12:00:00");return isNaN(t)?d:t.toLocaleDateString([], {day:"numeric",month:"short",year:"numeric"})};
async function changeShow(id,fn){const x=items.get(id);if(!x)return null;const y=clean({...x,w:{...x.w},sl:{...x.sl},up:Date.now()});fn(y);items.set(id,y);render();if($("edlg").open&&eid===id)drawEps();await put(id,y);askRating(id,x);return x}
/* watching the last episode of a show that has ended marks it Finished */
/* an ended show you're caught up on is Finished, dated by the last episode you watched (or today if no dates are known) */
function autoFinish(y){if(y.type==="show"&&y.tv&&y.tv.st==="Ended"&&y.st!=="done"&&y.st!=="drop"){const p=progress(y);if(p.tot&&!p.next&&!p.up){y.st="done";if(!y.d)y.d=Object.values(y.w).filter(Boolean).sort().pop()||today()}}}
/* shows already in the log that are caught up on and have ended */
function finishCaughtUp(){const ch=[];for(const [id,x] of items){if(x.type!=="show")continue;const y=clean({...x,w:{...x.w}});autoFinish(y);if(y.st!==x.st){items.set(id,y);ch.push({id,...y,was:[x.st,x.d]})}}
  if(ch.length){render();dbPutMany(ch.map(({was,...r})=>r)).catch(()=>{});toast("Marked "+ch.length+(ch.length===1?" ended show":" ended shows")+" you're caught up on as Finished",async()=>{for(const r of ch){const x=items.get(r.id);if(!x)continue;const y=clean({...x,st:r.was[0],d:r.was[1]});items.set(r.id,y);await put(r.id,y)}render()},8000)}}
const watch=(k,d)=>y=>{y.w[k]=d;if(y.st==="want")y.st="doing";autoFinish(y)};
/* platforms you read or play on, offered when you start a book, game or manga */
const PLAT={
  book:{q:"Reading on",verb:"reading",o:["Print","Kindle","Nook","Apple Books","Kobo","Google Play Books","Libby","Audible","Library book"]},
  manga:{q:"Reading on",verb:"reading",o:["Print","MANGA Plus","VIZ / Shonen Jump","K MANGA","Azuki","Webtoon","BookWalker","Kindle","Apple Books","Comikey"]},
  game:{q:"Playing on",verb:"playing",o:["Nintendo Switch 2","Nintendo Switch","PlayStation 5","PlayStation 4","Xbox Series X|S","Xbox One","Steam","Steam Deck","iPhone / iPad","Android","Mac"]}};
const GMAP=[[/^microsoft windows$|^windows$|^pc$/i,"Steam"],[/^macos$|^mac os/i,"Mac"],[/^ios$|^ipados$/i,"iPhone / iPad"],[/^xbox series/i,"Xbox Series X|S"],[/^nintendo switch 2$/i,"Nintendo Switch 2"]];
function platOpts(id,t){const P=PLAT[t];if(!P)return [];const x=id&&items.get(id),seen=new Set(),out=[];
  const add=v=>{v=String(v||"").trim();const k=v.toLowerCase();if(v&&!seen.has(k)){seen.add(k);out.push(v)}};
  /* what the game is actually on, and where the manga is published, come first */
  if(x&&t==="game"&&x.gm&&x.gm.pl)for(const p of x.gm.pl){const m=GMAP.find(g=>g[0].test(p));add(m?m[1]:p)}
  if(x&&t==="manga"&&x.ml&&x.ml.l)for(const l of x.ml.l)if(!l[2]||/english/i.test(l[2]))add(l[0]);
  const known=t==="game"&&out.length>0;
  /* then what you used before for this type */
  for(const y of items.values())if(y.type===t&&y.pf)add(y.pf);
  if(known)return out.slice(0,14);
  for(const v of P.o)add(v);return out.slice(0,16)}
let pId=null,pChange=false;
function askPlatform(id,change){const x=items.get(id),P=x&&PLAT[x.type];if(!P||$("pdlg").open)return;pId=id;pChange=!!change;
  $("pt").textContent=(change?"Platform for “":"Start “")+x.t.slice(0,60)+"”";$("pskip").textContent=change?"Cancel":"Skip";$("pgo").textContent=change?"Save":"Start";$("psub").textContent="What are you "+P.verb+" on?";
  const ps=posterOf(id,x);$("pimg").classList.toggle("hide",!ps);if(ps)$("pimg").src=ps;
  $("popts").innerHTML=platOpts(id,x.type).map(v=>`<button type="button" class="chip" data-pf="${esc(v)}">${esc(v)}</button>`).join("");
  $("pother").value="";$("pgo").disabled=true;$("pdlg").showModal()}
const pDone=(id,v)=>{$("pdlg").close();if(pChange){if(v)setPlatform(id,v)}else startItem(id,v)};
async function setPlatform(id,v){const x=items.get(id);if(!x)return;v=String(v||"").trim().slice(0,60);if(v===(x.pf||""))return;await patchItem(id,{pf:v});render()}
$("popts").onclick=e=>{const b=e.target.closest("[data-pf]");if(!b)return;pDone(pId,b.dataset.pf)};
$("pother").oninput=()=>{$("pgo").disabled=!$("pother").value.trim()};
$("pother").onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();if($("pother").value.trim())$("pgo").click()}};
$("pgo").onclick=()=>{const v=$("pother").value.trim();if(!v)return;pDone(pId,v)};
$("pskip").onclick=()=>pDone(pId,"");
/* a platform dropdown: what it's likely on first, then Other… for anything else */
const pfSelect=(id,t,cur,cls,extra)=>{const o=platOpts(id,t);if(cur&&!o.some(v=>v.toLowerCase()===cur.toLowerCase()))o.unshift(cur);
  return `<select class="${cls}" ${extra}><option value=""${cur?"":" selected"}>${cur?"No platform":(PLAT[t].q+"…")}</option>${o.map(v=>`<option value="${esc(v)}"${v===cur?" selected":""}>${esc(v)}</option>`).join("")}<option value="__other">Other…</option></select>`};
$("list").addEventListener("change",e=>{const s=e.target.closest(".pfsel");if(!s)return;const id=s.dataset.pfid;
  if(s.value==="__other"){const x=items.get(id);s.value=x&&x.pf||"";askPlatform(id,true);return}setPlatform(id,s.value)});
$("pdlg").addEventListener("click",e=>{if(e.target===$("pdlg"))$("pdlg").close()});
function finishItem(id){const x=items.get(id);if(!x||x.st!=="doing")return;const y=clean({...x,st:"done",d:today(),up:Date.now(),...(x.type==="manga"&&x.ml&&x.ml.ast==="FINISHED"?{mc:{c:x.ml.ch||(x.mc&&x.mc.c)||0,v:x.ml.vo||(x.mc&&x.mc.v)||0}}:{})});
  items.set(id,y);render();put(id,y);
  toast("Finished “"+x.t.slice(0,30)+"”. Moved to Finished",()=>{items.set(id,x);render();put(id,x)});askRating(id,x)}
function startItem(id,pf){const x=items.get(id);if(!x||x.st!=="want")return;
  if(PLAT[x.type]&&pf===undefined){askPlatform(id);return}const y=clean({...x,st:"doing",up:Date.now(),...(pf?{pf}:{})});
  items.set(id,y);render();put(id,y);
  toast("Started “"+x.t.slice(0,30)+"”"+(y.pf?" on "+y.pf:"")+". Moved to In progress",()=>{items.set(id,x);render();put(id,x)})}
async function quickMark(id){const x=items.get(id);const p=x&&progress(x);if(!p||!p.next)return;const k=epKey(...p.next);
  const y0=await changeShow(id,watch(k,today()));const y=items.get(id);
  toast("Watched "+epName(...p.next)+" of “"+x.t.slice(0,30)+"”"+(y.st==="done"&&x.st!=="done"?". That's the last one: marked Finished":tabOf(y)!==tabOf(x)?". Moved to "+TABN[tabOf(y)]:""),()=>{items.set(id,x);render();put(id,x)})}
function tvBits(id,x){
  if(x.type==="manga")return mcBits(id,x);
  if(x.type!=="show")return ["",""];const p=progress(x);
  const upTxt=p.up?(p.up[2]?epName(p.up[0],p.up[1])+" airs "+nice(p.up[2]):"More episodes announced"):"";
  if(!p.tot)return [upTxt?" · "+esc(upTxt):"",""];
  const nx=x.st==="drop"||x.st==="done"&&!p.next?"":p.next?`<button class="nx" type="button" data-nx="${esc(id)}" aria-label="Mark ${epName(...p.next)} watched">✓ ${epName(...p.next)}</button>`:`<span class="caught">Caught up${upTxt?" · "+esc(upTxt):""}</span>`;
  const lf=/^left/.test($("so").value)&&p.tot>p.seen?` · ${p.tot-p.seen} left`:"";
  const btn=/^<button/.test(nx);
  return [` · ${p.seen}/${p.tot} episodes${lf}${btn?"":nx}`,`<progress max="${p.tot}" value="${p.seen}" aria-label="${p.seen} of ${p.tot} episodes watched"></progress>`,btn?nx:""];
}

/* -- TVmaze -- */
const TVM="https://api.tvmaze.com";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const plain=h=>{try{const d=new DOMParser().parseFromString(String(h||""),"text/html");d.querySelectorAll("script,style").forEach(n=>n.remove());return (d.body.textContent||"").trim()}catch(e){return ""}};
async function tvGet(path,tries=0){
  const r=await fetch(TVM+path,{credentials:"omit",referrerPolicy:"no-referrer",cache:"no-store"});
  if(r.status===404)return null;
  if(r.status===429&&tries<4){await sleep(2500*(tries+1));return tvGet(path,tries+1)}
  if(!r.ok)throw new Error("TVmaze answered "+r.status);
  return r.json();
}
function tvFrom(j){
  const e={};for(const ep of (j._embedded&&j._embedded.episodes)||[]){if(!(ep&&ep.season>=0&&ep.number>0))continue;e[epKey(ep.season,ep.number)]=[String(ep.name||"").slice(0,150),/^\d{4}-\d{2}-\d{2}$/.test(ep.airdate)?ep.airdate:""]}
  return {id:j.id,name:j.name,net:(j.network&&j.network.name)||(j.webChannel&&j.webChannel.name)||"",st:j.status||"",pr:j.premiered||"",en:j.ended||"",gen:j.genres||[],sum:plain(j.summary),rt:j.averageRuntime||j.runtime||0,img:(j.image&&(j.image.medium||j.image.original))||"",web:(j.webChannel&&j.webChannel.name)||"",nw:(j.network&&j.network.name)||"",nwc:(j.network&&j.network.country&&j.network.country.code)||"",imdb:(j.externals&&j.externals.imdb)||"",site:j.officialSite||"",v:2,e,at:Date.now()};
}
const tvLoad=async tid=>{const j=await tvGet("/shows/"+(+tid)+"?embed=episodes");return j&&tvFrom(j)};
const nameKey=s=>String(s||"").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g,"").replace(/&/g,"and").replace(/[^a-z0-9]+/g," ").trim();
async function tvFind(x){
  if(x.im){const j=await tvGet("/lookup/shows?imdb="+encodeURIComponent(x.im));if(j&&j.id)return j.id}
  const r=await tvGet("/search/shows?q="+encodeURIComponent(x.t))||[];const k=nameKey(x.t);
  const hit=r.find(h=>h.show&&nameKey(h.show.name)===k)||r[0];return hit&&hit.show?hit.show.id:null;
}
async function fetchTv(id,pick){
  const x=items.get(id);if(!x||x.type!=="show")return;
  const tid=pick||(x.tv&&x.tv.id)||await tvFind(x);
  const tv=tid?await tvLoad(tid):null;
  const cur=items.get(id);if(!cur)return;
  const y=clean({...cur,tv:tv||{none:1,at:Date.now()}});
  if(tv)autoFinish(y);
  items.set(id,y);render();if(eid===id&&$("edlg").open)drawEps();await put(id,y);
  if(wantInfo(id,y))queuePosters([id],eid===id);
}
const tvQ=[];let tvBusy=false,tvErr="";
const airsNear=x=>{if(!x.tv||!x.tv.e)return false;const a=dayAdd(today(),-1),b=dayAdd(today(),1);return Object.values(x.tv.e).some(v=>v[1]&&v[1]>=a&&v[1]<=b)};
const stale=x=>x.type==="show"&&(!x.tv||(x.tv.none?Date.now()-x.tv.at>7*864e5:(x.tv.v<2||x.tv.st!=="Ended"&&(Date.now()-x.tv.at>2*864e5||(x.st==="want"||x.st==="doing")&&airsNear(x)&&Date.now()-x.tv.at>6*36e5))));
function queueTv(ids,front){for(const id of ids){const i=tvQ.indexOf(id);if(i>=0)tvQ.splice(i,1);front?tvQ.unshift(id):tvQ.push(id)}if(!tvBusy)runTv()}
async function runTv(){
  tvBusy=true;tvErr="";
  while(tvQ.length){
    if(!navigator.onLine){tvErr="offline";break}
    const id=tvQ[0];
    try{await fetchTv(id);tvQ.shift()}catch(e){tvErr=e.message||"failed";break} /* leave the rest for next time the app opens */
    if(eid&&$("edlg").open)drawEps();
    await sleep(600);
  }
  tvBusy=false;if(eid&&$("edlg").open)drawEps();setTimeout(maybeReload,0);checkNews();
}
function queueStale(){queueTv([...items].filter(([,x])=>stale(x)).sort((a,b)=>b[1].up-a[1].up).map(([id])=>id))}


/* ---- manga progress: chapters and volumes read; totals come from AniList when the series has ended ---- */
const mcTot=x=>{const m=x.ml&&!x.ml.none?x.ml:null;return {ch:m?m.ch:0,vo:m?m.vo:0,done:!!m&&m.ast==="FINISHED",run:!!m&&m.ast==="RELEASING"}};
/* counted in volumes when the series has them (or you count volumes), otherwise in chapters */
const byVol=x=>{const t=mcTot(x);return t.vo>0||!!(x.mc&&x.mc.v)};
function mcProg(x){const t=mcTot(x),c=(x.mc&&x.mc.c)||0,v=(x.mc&&x.mc.v)||0;
  return byVol(x)?(t.vo?{tot:t.vo,seen:Math.min(v,t.vo),unit:"volumes"}:null):t.ch?{tot:t.ch,seen:Math.min(c,t.ch),unit:"chapters"}:null}
const fmtN=n=>String(Math.round(n*10)/10);
function mcBits(id,x){const t=mcTot(x),c=(x.mc&&x.mc.c)||0,v=(x.mc&&x.mc.v)||0;
  const parts=[];if(c||t.ch)parts.push("Ch "+fmtN(c)+(t.ch?"/"+t.ch:""));if(v||t.vo)parts.push("Vol "+fmtN(v)+(t.vo?"/"+t.vo:""));
  const p=mcProg(x),lf=/^left/.test($("so").value)&&p&&p.tot>p.seen?` · ${fmtN(p.tot-p.seen)} ${p.unit} left`:"";
  const meta=(parts.length&&x.st!=="want"?" · "+parts.join(" · "):"")+lf+(x.st==="doing"&&t.run?" · ongoing":"");
  const bar=p&&x.st!=="want"?`<progress max="${p.tot}" value="${p.seen}" aria-label="${fmtN(p.seen)} of ${p.tot} ${p.unit} read"></progress>`:"";
  const vol=byVol(x),cur=vol?v:c,tot=vol?t.vo:t.ch,nxt=Math.floor(cur)+1;
  const btn=x.st==="doing"&&!(tot&&cur>=tot)?`<button class="nx" type="button" data-ch="${esc(id)}" aria-label="Mark ${vol?"volume":"chapter"} ${nxt} read">✓ ${vol?"Vol":"Ch"} ${nxt}</button>`:"";
  return [meta,bar,btn]}
async function nextChapter(id){const x=items.get(id);if(!x||x.type!=="manga")return;const t=mcTot(x),vol=byVol(x),c0=(x.mc&&x.mc.c)||0,v0=(x.mc&&x.mc.v)||0;
  const n=Math.floor(vol?v0:c0)+1,tot=vol?t.vo:t.ch,word=vol?"volume":"chapter";
  const y=clean({...x,mc:vol?{c:c0,v:n}:{c:n,v:v0},st:x.st==="want"?"doing":x.st,up:Date.now()});items.set(id,y);render();await put(id,y);
  const undo=()=>{items.set(id,x);render();put(id,x)};
  if(t.done&&tot&&n>=tot){finishItem(id);const z=items.get(id);if(z&&z.st==="done")toast("Read "+word+" "+n+", the last one: marked Finished",undo);return}
  toast("Read "+word+" "+n+" of “"+x.t.slice(0,30)+"”"+(tot?" · "+(tot-n)+" left":""),undo)}
/* the Chapters / Volumes boxes in the edit form */
function drawMc(){const on=$("fy").value==="manga";$("mcrow").classList.toggle("hide",!on);if(!on)return;
  const x=edit&&items.get(edit),t=x?mcTot(x):{ch:0,vo:0};
  $("fmcof").textContent=t.ch?"of "+t.ch:"";$("fmvof").textContent=t.vo?"of "+t.vo:"";
  if($("fmc").dataset.for!==String(edit)){$("fmc").dataset.for=String(edit);$("fmc").value=x&&x.mc&&x.mc.c?fmtN(x.mc.c):"";$("fmv").value=x&&x.mc&&x.mc.v?fmtN(x.mc.v):""}}
for(const [inp,d] of [["fmc",1],["fmv",1]])for(const [b,s] of [[inp+"m",-1],[inp+"p",1]])$(b).onclick=()=>{const v=Math.max(0,(parseFloat($(inp).value)||0)+s*d);$(inp).value=v?fmtN(v):""};
/* totals for the manga you're reading, looked up quietly in the background */
async function queueMangaTotals(){for(const [id,x] of [...items].filter(([,x])=>x.type==="manga"&&x.st==="doing"&&(!x.ml||(!x.ml.none&&!x.ml.ast)))){
  if(!navigator.onLine)break;const y=items.get(id);if(!y||(y.ml&&(y.ml.none||y.ml.ast)))continue;await ensureMl(id,true).catch(()=>{});await sleep(2500)}}
/* new releases */
/* ---- new releases: a pop-up when a new episode of a show, or a movie, on your lists comes out (checked on this phone, nothing stored elsewhere) ---- */
let newsOn=true,newsSince={},newsSeen={},newsPending=null,newsLoaded=false;const mrQ=[];let mrBusy=false;
const dayAdd=(d,n)=>{const t=new Date(d+"T12:00:00");t.setDate(t.getDate()+n);return t.toISOString().slice(0,10)};
const RLT=["game","book","manga"];
const newsTracked=x=>["show","film",...RLT].includes(x.type)&&(x.st==="want"||x.st==="doing");
/* movie release dates for your country, from TMDB: th = in theaters, dg = out to rent or buy */
const mrStale=x=>{const m=x.mr;if(!m||m.c!==wCC)return true;const age=Date.now()-m.at,last=[m.th,m.dg].filter(Boolean).sort().pop();
  return last&&last<dayAdd(today(),-60)?age>30*864e5:age>(m.none?7:2)*864e5};
function queueMr(){if(!wKey)return;for(const [id,x] of items)if(x.type==="film"&&newsTracked(x)&&mrStale(x)&&!mrQ.includes(id))mrQ.push(id);if(!mrBusy)runMr()}
async function runMr(){mrBusy=true;
  try{while(mrQ.length&&navigator.onLine&&wKey){const id=mrQ.shift(),x=items.get(id);if(!x||x.type!=="film")continue;
    let mr={c:wCC,at:Date.now()};
    try{const tid=await tmdbId(x);
      if(!tid)mr.none=1;else{
        const j=await tmdb("/movie/"+tid+"/release_dates"),rs=(j&&j.results)||[];
        const pick=(c,types)=>{const r=rs.find(r=>r.iso_3166_1===c);const ds=((r&&r.release_dates)||[]).filter(d=>types.includes(+d.type)).map(d=>String(d.release_date||"").slice(0,10)).filter(isDay).sort();return ds[0]||""};
        mr.th=pick(wCC,[3])||pick(wCC,[2]);mr.dg=pick(wCC,[4]);
        if(!mr.th&&!mr.dg){mr.th=pick("US",[3])||pick("US",[2]);mr.dg=pick("US",[4])}
        if(!mr.th&&!mr.dg)mr.none=1}}
    catch(e){if(e.message==="badkey")break;continue}
    const cur=items.get(id);if(!cur)continue;const y=clean({...cur,mr});items.set(id,y);await put(id,y).catch(()=>{});await sleep(250)}}
  finally{mrBusy=false;checkNews()}}
/* release days of games (Wikidata) and books (Google Books), for the pop-up */
const rlQ=[];let rlBusy=false;
const rlStale=x=>{const r=x.rl;if(!r)return true;const age=Date.now()-r.at;return r.d&&r.d<dayAdd(today(),-60)?age>60*864e5:age>(r.none?7:2)*864e5};
function queueRl(){for(const [id,x] of items)if(RLT.includes(x.type)&&newsTracked(x)&&rlStale(x)&&!rlQ.includes(id))rlQ.push(id);if(!rlBusy)runRl()}
async function gameDay(x){
  let q=x.gm&&/^Q\d{1,12}$/.test(x.gm.id||"")?x.gm.id:"";
  if(!q){const sr=await wd("action=wbsearchentities&type=item&language=en&uselang=en&limit=8&search="+encodeURIComponent(x.t));
    const hits=((sr&&sr.search)||[]).filter(r=>/video game|computer game|mobile game/i.test(r.description||"")&&!/series|franchise/i.test(r.description||"")),want=nameKey(x.t);
    const h=hits.find(r=>nameKey(r.label)===want)||null;q=h&&h.id}
  if(!q)return "";
  const ej=await wd("action=wbgetentities&props=claims&ids="+q),cl=(ej&&ej.entities&&ej.entities[q]&&ej.entities[q].claims)||{};
  /* one date per platform or region: the first full date is when it came out */
  return ((cl.P577||[]).map(wdVal).filter(v=>v&&v.precision>=11&&typeof v.time==="string").map(v=>v.time.slice(1,11)).filter(isDay).sort()[0])||""}
async function bookDay(x){
  const r=await fetch("https://www.googleapis.com/books/v1/volumes?maxResults=10&printType=books&fields=items(volumeInfo(title,authors,publishedDate))&q="+encodeURIComponent('intitle:"'+x.t+'"'+(x.c?' inauthor:"'+x.c+'"':""))+(gKey?"&key="+encodeURIComponent(gKey):""),{credentials:"omit",referrerPolicy:"no-referrer"});
  if(!r.ok)throw new Error("http");const j=await r.json(),want=nameKey(x.t),who=x.c?nameKey(x.c).split(" ").pop():"";
  const ds=((j&&j.items)||[]).map(i=>i&&i.volumeInfo).filter(v=>v&&nameKey(v.title)===want&&(!who||(v.authors||[]).some(a=>nameKey(a).includes(who))))
    .map(v=>String(v.publishedDate||"")).filter(isDay).sort();
  return ds[0]||""}
/* the newest English volume of a manga, from Google Books ("Title, Vol. 12") */
async function mangaDay(x){
  const r=await fetch("https://www.googleapis.com/books/v1/volumes?maxResults=30&printType=books&orderBy=newest&fields=items(volumeInfo(title,subtitle,publishedDate))&q="+encodeURIComponent('intitle:"'+x.t+'"')+(gKey?"&key="+encodeURIComponent(gKey):""),{credentials:"omit",referrerPolicy:"no-referrer"});
  if(!r.ok)throw new Error("http");const j=await r.json(),base=nameKey(x.t),t=today();let best=null;
  for(const it of (j&&j.items)||[]){const v=it&&it.volumeInfo;if(!v||!isDay(v.publishedDate||"")||v.publishedDate>t)continue;
    const full=nameKey((v.title||"")+" "+(v.subtitle||""));if(!full.startsWith(base)||GBJUNK.test(v.title+" "+(v.subtitle||"")))continue;
    const m=full.slice(base.length).match(/^\s*(?:vol(?:ume)?\s*|#\s*)?(\d{1,4})\b/);if(!m)continue;
    if(!best||v.publishedDate>best.d)best={d:v.publishedDate,v:+m[1]}}
  return best}
async function runRl(){rlBusy=true;
  try{while(rlQ.length&&navigator.onLine){const id=rlQ.shift(),x=items.get(id);if(!x||!RLT.includes(x.type))continue;
    let rl;try{if(x.type==="manga"){const m=await mangaDay(x);rl=m?{...m,at:Date.now()}:{none:1,at:Date.now()}}
      else{const d=x.type==="game"?await gameDay(x):await bookDay(x);rl=d?{d,at:Date.now()}:{none:1,at:Date.now()}}}catch(e){continue}
    const cur=items.get(id);if(!cur)continue;const y=clean({...cur,rl});items.set(id,y);await put(id,y).catch(()=>{});await sleep(300)}}
  finally{rlBusy=false;checkNews()}}
/* what's new: unwatched episodes and movie releases from the last two weeks, since you started tracking the item */
function findNews(){
  const t=today(),from=dayAdd(t,-14),out=[];let changed=false;
  for(const [id,x] of items){if(!newsTracked(x))continue;
    if(!newsSince[id]){newsSince[id]=t;changed=true}
    const since=newsSince[id]>from?newsSince[id]:from;
    if(x.type==="show"&&x.tv&&x.tv.e){const eps=[];
      for(const [k,v] of Object.entries(x.tv.e)){const d=v[1];if(!d||d<since||d>t||(x.w&&x.w[k])||newsSeen["e:"+id+":"+k])continue;const [s,e]=splitKey(k);if(s<1)continue;eps.push({k,s,e,n:v[0],d})}
      eps.sort((a,b)=>a.s-b.s||a.e-b.e);if(eps.length)out.push({id,x,keys:eps.map(e=>"e:"+id+":"+e.k),d:eps[eps.length-1].d,
        lines:eps.length>3?[`${eps.length} new episodes · S${eps[0].s}E${eps[0].e}–S${eps[eps.length-1].s}E${eps[eps.length-1].e}`]:eps.map(e=>`S${e.s}E${e.e}${e.n?" · "+e.n:""} · ${e.d===t?"out today":"aired "+nice(e.d)}`)})}
    if(x.type==="film"&&x.mr&&!x.mr.none){const ls=[],keys=[];
      for(const [f,txt] of [["th","In theaters"],["dg","Out to rent or buy"]]){const d=x.mr[f];if(d&&d>=since&&d<=t&&!newsSeen["m:"+id+":"+f]){ls.push(`${txt} ${d===t?"today":"since "+nice(d)}`);keys.push("m:"+id+":"+f)}}
      if(ls.length)out.push({id,x,keys,d:[x.mr.th,x.mr.dg].filter(d=>d&&d<=t).sort().pop(),lines:ls})}
    if(RLT.includes(x.type)&&x.rl&&x.rl.d){const d=x.rl.d,k="r:"+id+":"+d;
      if(d>=since&&d<=t&&!newsSeen[k])out.push({id,x,keys:[k],d,lines:[(x.type==="game"?"Out now":x.type==="manga"?"New volume"+(x.rl.v?" "+x.rl.v:"")+" out":"Published")+" · "+(d===t?"today":"since "+nice(d))]})}}
  if(changed)metaSet("newsSince",newsSince).catch(()=>{});
  return out.sort((a,b)=>a.d<b.d?1:-1)}
function checkNews(){if(!newsOn||!ready||!newsLoaded)return;const n=findNews();if(!n.length)return;newsPending=n;showNews()}
function showNews(){if(!newsPending||$("ndlg").open)return;if(document.querySelector("dialog[open]"))return;const n=newsPending;
  $("nlist").innerHTML=n.map(({id,x,lines})=>`<button class="nrow" type="button" data-id="${esc(id)}">
    ${posters.get(id)?`<img class="fp" src="${posters.get(id)}" alt="">`:`<span class="fp tag">${{show:"TV",film:"MOV",game:"GAME",book:"BOOK",manga:"MANGA"}[x.type]||""}</span>`}
    <span class="nb"><b>${esc(x.t)}</b>${lines.map(l=>`<span class="src">${esc(l)}</span>`).join("")}</span></button>`).join("");
  $("ndlg").showModal()}
async function newsDone(){const n=newsPending;newsPending=null;if(!n)return;const t=today();
  for(const r of n)for(const k of r.keys)newsSeen[k]=t;
  const old=dayAdd(t,-40);for(const k of Object.keys(newsSeen))if(newsSeen[k]<old)delete newsSeen[k];
  await metaSet("newsSeen",newsSeen).catch(()=>{})}
$("ndlg").addEventListener("close",newsDone);
$("nok").onclick=()=>$("ndlg").close();
$("nlist").onclick=e=>{const b=e.target.closest(".nrow");if(!b)return;$("ndlg").close();const id=b.dataset.id;if(items.has(id))setTimeout(()=>openItem(id),50)};
for(const d of document.querySelectorAll("dialog"))if(d.id!=="ndlg")d.addEventListener("close",()=>setTimeout(showNews,400));
$("newson").onchange=async()=>{newsOn=$("newson").checked;await metaSet("newsOn",newsOn).catch(()=>{});if(newsOn){queueMr();queueRl();checkNews()}};

/* ---- posters: found on Wikipedia (TVmaze for shows), downloaded once and kept on this device ---- */
const posters=new Map(); /* entry id -> object URL of the saved image */
const imgGet=()=>new Promise(res=>{const out=[];try{const c=idb.transaction("img").objectStore("img").openCursor();c.onsuccess=()=>{const r=c.result;if(r){out.push([r.key,r.value]);r.continue()}else res(out)};c.onerror=()=>res(out)}catch(e){res(out)}});
const imgPut=(id,b)=>tx("img","readwrite",s=>{s.put(b,id)});
const imgDel=ids=>tx("img","readwrite",s=>{for(const id of ids)s.delete(id)});
function setPoster(id,blob){const old=posters.get(id);if(old)URL.revokeObjectURL(old);if(blob)posters.set(id,URL.createObjectURL(blob));else posters.delete(id)}
const posterOf=(id,x)=>!x.pi?"":x.pi.b?posters.get(id)||"":x.pi.u&&x.pi.b===0?x.pi.u:"";
async function loadPosters(){
  const gone=[];for(const [k,b] of await imgGet()){const bn=String(k).startsWith("bn:");if(items.has(bn?k.slice(3):k)&&b instanceof Blob)bn?setBanner(k.slice(3),b):setPoster(k,b);else gone.push(k)}
  if(gone.length)imgDel(gone).catch(()=>{});
}
async function patchItem(id,p){const cur=items.get(id);if(!cur)return null;const y=clean({...cur,...p});items.set(id,y);await put(id,y);return y}
const yearOf=d=>{const m=String(d||"").match(/\b(1[89]\d\d|20\d\d)\b/);return m?m[1]:""};
const wantYear=x=>x.type!=="show"&&OFFER.some(o=>o[0]===x.type)&&!x.rd&&(!x.ry||Date.now()-x.ry>30*864e5);
const wantInfo=(id,x)=>wantPoster(id,x)||wantYear(x);
const wantPoster=(id,x)=>!x.pi?!(x.type==="show"&&!x.tv):x.pi.off?false:x.pi.r?true:x.pi.none?Date.now()-x.pi.at>30*864e5:!!x.pi.u&&(x.pi.b===undefined||x.pi.b===1&&!posters.has(id));
const tidy=s=>nameKey(String(s||"").replace(/\s*\([^)]*\)\s*$/,""));
async function wikiFind(x){
  const k=KIND[x.type];if(!k)return {};
  const u="https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=description|pageimages&piprop=thumbnail&pithumbsize=300&pilicense=any&generator=search&gsrlimit=10&gsrsearch="+encodeURIComponent(x.t+" "+k.k);
  const r=await fetch(u,{credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout?AbortSignal.timeout(15000):undefined});if(!r.ok)throw new Error("Wikipedia answered "+r.status);
  const pages=((await r.json()).query||{}).pages||[];const want=tidy(x.t),who=nameKey(x.c).split(" ").pop();
  let best=null,bs=0;
  for(const pg of pages){if(!pg.description||classify(pg.description)!==x.type||tidy(pg.title)!==want)continue;
    const sc=2+(who&&nameKey(pg.description).includes(who)?1:0)+(pg.thumbnail?.5:0)-(pg.index||0)/100;if(sc>bs){bs=sc;best=pg}}
  return best?{title:best.title,thumb:best.thumbnail&&IMGHOST.test(best.thumbnail.source)?best.thumbnail.source:"",year:yearOf(best.description)||yearOf((best.title.match(/\(([^)]*)\)\s*$/)||[])[1])}:{};
}
async function fetchPoster(id){
  let x=items.get(id);if(!x)return;const needP=wantPoster(id,x),needY=wantYear(x);if(!needP&&!needY)return;
  const again=needP&&x.pi&&x.pi.r;
  let url=needP&&!again&&x.pi&&x.pi.u||"";
  if(needP&&!url&&x.type==="show"&&x.tv&&x.tv.img)url=x.tv.img;
  if((needP&&!url)||needY){const f=await wikiFind(x);if(needP&&!url)url=f.thumb||"";
    if(x.type==="book"&&((needP&&!url)||(needY&&!f.year))){const o=await olCover(x);if(o){if(needP&&!url)url=o.u;if(!f.year&&o.y)f.year=o.y}}
    if(needY){await patchItem(id,f.year?{rd:f.year}:{ry:Date.now()});if(f.year)render()}}
  if(!needP)return;
  if(!url){await patchItem(id,{pi:again?{u:x.pi.u,b:x.pi.b,at:Date.now()}:{none:1,at:Date.now()}});return}
  if(again&&url===x.pi.u&&posterOf(id,x)){await patchItem(id,{pi:{u:url,b:x.pi.b,at:Date.now()}});return}
  try{
    const r=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer"});
    const b=r.ok?await r.blob():null;
    if(!b||!/^image\//.test(b.type)||b.size>3e6)throw new Error("not an image");
    await imgPut(id,b);setPoster(id,b);await patchItem(id,{pi:{u:url,b:1,at:Date.now()}});
  }catch(e){
    if(!navigator.onLine)throw e;
    /* the image host didn't allow saving a copy: show it straight from there instead */
    await patchItem(id,{pi:{u:url,b:0,at:Date.now()}});
  }
  paintPoster(id);if(eid===id&&$("edlg").open)drawEps();bnRedraw(id);
}
function paintPoster(id){
  const row=[...$("list").children].find(e=>e.dataset&&e.dataset.id===id),x=items.get(id);if(!row||!x)return;
  const src=posterOf(id,x),tag=row.querySelector(".tag");if(!src||!tag)return;
  const im=new Image();im.alt="";im.onload=()=>{const t=document.createElement("div");t.className="tag poster";t.setAttribute("aria-hidden","true");t.appendChild(im);if(tag.isConnected)tag.replaceWith(t)};im.src=src;
}
const pQ=[];let pBusy=false;
function queuePosters(ids,front){for(const id of ids){const i=pQ.indexOf(id);if(i>=0)pQ.splice(i,1);front?pQ.unshift(id):pQ.push(id)}if(!pBusy)runPosters()}
async function runPosters(){
  pBusy=true;
  let fails=0;
  const worker=async()=>{while(pQ.length&&navigator.onLine&&fails<8){const id=pQ.shift();
    try{await fetchPoster(id);fails=0}catch(e){if(!navigator.onLine){pQ.unshift(id);return}fails++;
      /* note the attempt so this entry waits its turn instead of blocking the queue */
      const x=items.get(id);if(x&&wantYear(x))await patchItem(id,{ry:Date.now()}).catch(()=>{});await sleep(1500*fails)}
    if($("sdlg").open)showPosterStats();lookNote();await sleep(150)}};
  await Promise.all([worker(),worker(),worker()]);
  pBusy=false;if($("sdlg").open)showPosterStats();lookNote();setTimeout(maybeReload,0);
}
function queueAllPosters(){const here=([,x])=>tabOf(x)===tab&&x.type===ftype?0:x.type===ftype?1:2;
  queuePosters([...items].filter(([id,x])=>wantInfo(id,x)).sort((a,b)=>here(a)-here(b)||b[1].up-a[1].up).map(([id])=>id))}
/* while sorting by release date, say how many dates in this view are still being looked up */
function lookNote(){const so=$("so").value;if(!/^rel/.test(so)){$("look").classList.add("hide");return}
  const n=[...items.values()].filter(x=>tabOf(x)===tab&&x.type===ftype&&wantYear(x)).length;
  $("look").textContent=n?(pBusy&&navigator.onLine?"Finding release dates… "+n+" left in this list":navigator.onLine?n+" without a release date yet":"Release dates are looked up when you're online"):"";$("look").classList.toggle("hide",!n)}
function showPosterStats(){
  const all=[...items];const have=all.filter(([id,x])=>posterOf(id,x)).length,none=all.filter(([,x])=>x.pi&&x.pi.none&&!x.pi.off).length,left=all.filter(([id,x])=>wantPoster(id,x)).length;
  $("pstat").textContent=have+" of "+all.length+" entries have a poster"+(none?" · "+none+" not found":"")+(left?" · "+left+" still to look up"+(pBusy?"…":navigator.onLine?"":" when you're online"):"");
  $("pagain").classList.toggle("hide",!none);
  const nr=all.filter(([,x])=>x.type!=="show"&&OFFER.some(o=>o[0]===x.type)),rdN=nr.filter(([,x])=>x.rd).length,rdLeft=nr.filter(([,x])=>wantYear(x)).length;
  $("rstat").textContent="Release dates: "+rdN+" of "+nr.length+" movies, books, games and manga"+(rdLeft?" · "+rdLeft+" still to look up":"")+" (TV shows use TVmaze's dates)";
}
/* ---- duplicates: same title (ignoring capitals, punctuation, spaces, accents, & vs and) and same type ---- */
const dupKey=x=>nameKey(x.t).replace(/ /g,"")+"|"+x.type;
let dupIgnore=new Set(),dupGroups=[];
const dupSig=ids=>[...ids].sort().join(",");
function findDups(){
  const by=new Map();for(const [id,x] of items){const k=dupKey(x);if(!k.startsWith("|")){if(!by.has(k))by.set(k,[]);by.get(k).push(id)}}
  return [...by.values()].filter(ids=>ids.length>1&&!dupIgnore.has(dupSig(ids))).sort((a,b)=>items.get(a[0]).t.localeCompare(items.get(b[0]).t));
}
function showDupCount(){const n=findDups().length;$("dupn").textContent=n?n+(n===1?" possible duplicate":" possible duplicates")+" found.":"No duplicates found.";$("dup").textContent=n?"Review duplicates":"Check again"}
function srcOf(x){const l=x.ib&&importLog.find(l=>l.id===x.ib);return l?"Imported from "+l.name:x.ib?"Imported":"Added "+new Date(x.at).toLocaleDateString([], {dateStyle:"medium"})}
function drawDups(){
  dupGroups=findDups();
  $("dlist").innerHTML=dupGroups.length?dupGroups.map((ids,g)=>{const x0=items.get(ids[0]);
    return `<section class="dgrp"><h3>${esc(x0.t)} <small>${esc(label(x0.type))} · ${ids.length} entries</small></h3>${ids.map(id=>{const x=items.get(id),p=x.type==="show"?progress(x):null,ps=posterOf(id,x);
      return `<div class="drow">${ps?`<img class="fp" src="${esc(ps)}" alt="">`:""}<div><b>${esc(x.t)}</b><small>${esc([TABN[tabOf(x)]+(x.st==="drop"?" (dropped)":""),x.s?"Rated "+score(x.s):"Not rated",x.st==="done"&&x.d?"Finished "+nice(x.d):"",p&&p.tot?p.seen+"/"+p.tot+" episodes":"",x.c,x.se?x.se+(x.sn?" #"+x.sn:""):"",x.n?"Has notes":""].filter(Boolean).join(" · "))}</small><small>${esc(srcOf(x))}</small></div><button class="btn" type="button" data-keep="${g}:${esc(id)}">Keep this one</button></div>`}).join("")}
      <div class="btns"><button class="btn pri" type="button" data-merge="${g}">Merge</button><button class="btn" type="button" data-notdup="${g}">Not duplicates</button></div></section>`}).join("")
    :'<p class="src">No duplicates found.</p>';
}
const RANK={done:4,drop:3,doing:2,want:1};
async function mergeDups(ids){
  const xs=ids.map(id=>({id,...items.get(id)}));
  const base=[...xs].sort((a,b)=>RANK[b.st]-RANK[a.st]||b.up-a.up)[0];
  const rated=xs.filter(x=>x.s).sort((a,b)=>b.up-a.up)[0];
  const first=k=>base[k]||(xs.find(x=>x[k])||{})[k]||"";
  const w={};for(const x of xs)for(const [k,v] of Object.entries(x.w||{}))if(!(k in w)||(!w[k]&&v))w[k]=v;
  const sl={};for(const x of xs)for(const [k,v] of Object.entries(x.sl||{}))sl[k]=Math.max(sl[k]||0,v);
  const notes=[...new Set(xs.map(x=>x.n.trim()).filter(Boolean))].join("\n\n");
  const ds=xs.filter(x=>x.st==="done"&&x.d).map(x=>x.d).sort();
  const withPoster=xs.find(x=>x.id===base.id&&posterOf(x.id,x))||xs.find(x=>posterOf(x.id,x));
  const {id:_,...b}=base;
  /* the best-written title: "Spider-Man: Into the Spider-Verse" over "spider man into the spiderverse" */
  const caps=t=>(t.match(/[A-Z]/g)||[]).length;
  const title=xs.map(x=>x.t).sort((p,q)=>q.length-p.length||caps(q)-caps(p))[0];
  const m=clean({...b,t:title,s:rated?rated.s:0,c:first("c"),se:first("se"),sn:first("sn"),n:notes,w,sl,
    d:base.st==="done"?(base.d||ds.pop()||""):base.d,tv:(base.tv&&base.tv.id?base.tv:(xs.find(x=>x.tv&&x.tv.id)||{}).tv)||base.tv,im:first("im"),rd:first("rd"),
    pi:withPoster?withPoster.pi:base.pi,at:Math.min(...xs.map(x=>x.at)),up:Date.now()});
  if(withPoster&&withPoster.id!==base.id&&withPoster.pi&&withPoster.pi.b){
    const blob=await tx("img","readonly",s=>s.get(withPoster.id)).catch(()=>null);
    if(blob){await imgPut(base.id,blob).catch(()=>{});setPoster(base.id,blob)}else m.pi=null;
  }
  const gone=xs.filter(x=>x.id!==base.id);
  await tx("items","readwrite",s=>{s.put({id:base.id,...m});for(const x of gone)s.delete(x.id)});
  items.set(base.id,m);for(const x of gone)items.delete(x.id);
  return {xs,base:base.id};
}
async function keepDup(keep,ids){
  const xs=ids.map(id=>({id,...items.get(id)})),gone=xs.filter(x=>x.id!==keep);
  await tx("items","readwrite",s=>{for(const x of gone)s.delete(x.id)});for(const x of gone)items.delete(x.id);
  return {xs};
}
function undoDups(xs){return async()=>{for(const x of xs){const{id,...y}=x;items.set(id,y)}await dbPutMany(xs).catch(()=>{});render();if($("ddlg").open)drawDups();if($("sdlg").open)showDupCount()}}
$("dup").onclick=()=>{drawDups();$("ddlg").showModal()};
$("dx").onclick=()=>$("ddlg").close();
$("ddlg").addEventListener("close",()=>{if($("sdlg").open){showDupCount();showBackup()}setTimeout(maybeReload,0)});
$("dlist").onclick=async e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
  try{
    if(d.merge!=null){const ids=dupGroups[+d.merge];if(!ids)return;const t=items.get(ids[0]).t;const r=await mergeDups(ids);toast("Merged "+ids.length+" entries for “"+t.slice(0,30)+"”",undoDups(r.xs),10000)}
    else if(d.keep!=null){const [g,id]=[d.keep.slice(0,d.keep.indexOf(":")),d.keep.slice(d.keep.indexOf(":")+1)];const ids=dupGroups[+g];if(!ids||!ids.includes(id))return;const r=await keepDup(id,ids);toast("Kept one, deleted "+(ids.length-1),undoDups(r.xs),10000)}
    else if(d.notdup!=null){const ids=dupGroups[+d.notdup];if(!ids)return;const sig=dupSig(ids);dupIgnore.add(sig);metaSet("dupIgnore",[...dupIgnore]).catch(()=>{});
      toast("Won't flag these again",()=>{dupIgnore.delete(sig);metaSet("dupIgnore",[...dupIgnore]).catch(()=>{});if($("ddlg").open)drawDups()})}
  }catch(err){toast(saveErr(err),null,8000)}
  render();drawDups();
};
$("pagain").onclick=async()=>{const ids=[...items].filter(([,x])=>x.pi&&x.pi.none&&!x.pi.off).map(([id])=>id);
  for(const id of ids){const y=clean({...items.get(id),pi:null});items.set(id,y)}
  await dbPutMany(ids.map(id=>({id,...items.get(id)}))).catch(()=>{});showPosterStats();queuePosters(ids)};

/* the entry form: your own picture, or remove */
let formPoster=null,pickedPoster=null; /* {blob} | {remove:1} | null ;  Wikipedia thumbnail of a picked suggestion */
function drawFormPoster(){
  const x=edit?items.get(edit):null;
  const src=formPoster&&formPoster.url?formPoster.url:formPoster&&formPoster.remove?"":x?posterOf(edit,x):"";
  $("fpimg").classList.toggle("hide",!src);if(src)$("fpimg").src=src;else $("fpimg").removeAttribute("src");
  $("fprm").classList.toggle("hide",!src);
  $("fpnote").textContent=src?"":pickedPoster?"Poster will be added":x&&x.pi&&x.pi.off?"No poster":x&&x.pi&&x.pi.none?"No poster found":x&&!x.pi&&pQ.includes(edit)?"Looking for a poster…":"A poster is looked up when you save";
}
$("fprm").onclick=()=>{if(formPoster&&formPoster.url)URL.revokeObjectURL(formPoster.url);formPoster={remove:1};drawFormPoster()};
async function applyFormPoster(id,x,old){
  const fp=formPoster;formPoster=null;
  if(fp&&fp.blob){await imgPut(id,fp.blob).catch(()=>{});setPoster(id,fp.blob);URL.revokeObjectURL(fp.url);await patchItem(id,{pi:{own:1,b:1,off:1,at:Date.now()}});render();return}
  if(fp&&fp.remove){setPoster(id,null);imgDel([id]).catch(()=>{});await patchItem(id,{pi:{none:1,off:1,at:Date.now()}});render();return}
  const retitled=old&&(old.t!==x.t||old.type!==x.type);
  if(!old&&pickedSm&&pickedSm.t===x.t&&pickedSm.sm&&x.type!=="show")await patchItem(id,{sm:{...pickedSm.sm,at:Date.now()}});
  pickedSm=null;
  if(!old&&pickedSr&&pickedSr.t===x.t&&pickedSr.type===x.type&&pickedSr.sr){const nk=nameKey(x.t),sr={...pickedSr.sr,l:pickedSr.sr.l.map(q=>[q[0],q[1],q[2]||nameKey(q[0])===nk?1:0,q[3]])};await patchItem(id,{sr})}
  pickedSr=null;
  if(pickedPoster&&pickedPoster.t===x.t){await patchItem(id,{pi:{u:pickedPoster.u,at:Date.now()}});queuePosters([id],true)}
  else if(!old||retitled&&!(old.pi&&old.pi.own)){if(old){setPoster(id,null);imgDel([id]).catch(()=>{})}await patchItem(id,{pi:null});if(x.type!=="show")queuePosters([id],true)}
  pickedPoster=null;
}

/* -- Episodes screen -- */
let eid=null,openS=new Set(),eSearch=null;
function openEps(id){eid=id;eSearch=null;const x=items.get(id),p=progress(x);openS=new Set([p.next?p.next[0]:p.up?p.up[0]:p.ss.length?p.ss[p.ss.length-1][0]:1]);drawEps();$("edlg").showModal();
  if(stale(x))queueTv([id],true);ensureWp(id);ensureBn(id)}
function drawEps(){
  /* let a half-edited box finish its own change before it is redrawn */
  const fa=document.activeElement;if(fa&&$("eseas").contains(fa))fa.blur();
  const x=items.get(eid);if(!x){$("edlg").close();return}
  const p=progress(x),last=p.ss[p.ss.length-1],tv=x.tv&&!x.tv.none?x.tv:null,busy=tvQ.includes(eid);
  drawBn(eid,$("ebn"));$("et").textContent=x.t;const ps=posterOf(eid,x);$("eimg").classList.toggle("hide",!ps);if(ps)$("eimg").src=ps;
  const yrs=tv&&tv.pr?tv.pr.slice(0,4)+(tv.en?(tv.en.slice(0,4)!==tv.pr.slice(0,4)?"–"+tv.en.slice(0,4):""):tv.st==="Running"?"–":""):"";
  $("einfo").innerHTML=tv?`<p class="src">${esc([tv.net,yrs,tv.st==="Running"?"Still running":tv.st==="Ended"?"Ended":tv.st,tv.rt?tv.rt+" min":"",(tv.gen||[]).join(", ")].filter(Boolean).join(" · "))}</p>
      ${tv.sum?`<p class="sumt" role="button" tabindex="0" title="Show more">${esc(tv.sum)}</p>`:""}
      <p class="src">Show details from TVmaze${tv.name&&nameKey(tv.name)!==nameKey(x.t)?" (matched as “"+esc(tv.name)+"”)":""} · updated ${esc(nice(new Date(tv.at).toISOString().slice(0,10)))} <button class="lnk" type="button" data-tv="refresh">Refresh</button> <button class="lnk" type="button" data-tv="search">Wrong show?</button></p>`
    :busy?`<p class="src">Looking up episodes on TVmaze…</p>`
    :x.tv&&x.tv.none?`<p class="src">TVmaze didn't find this show. <button class="lnk" type="button" data-tv="search">Search by another name</button></p>`
    :`<p class="src">${tvErr==="offline"?"Offline: episodes will be looked up when you're online.":tvErr?"Couldn't reach TVmaze. ":""}<button class="lnk" type="button" data-tv="refresh">Look up episodes</button></p>`;
  if(eSearch)$("einfo").innerHTML+=`<div class="tvs"><div class="row"><input id="eq" value="${esc(eSearch.q)}" aria-label="Show name" autocomplete="off"><button class="btn" type="button" data-tv="go">Search</button></div>${eSearch.busy?'<p class="src">Searching…</p>':eSearch.err?`<p class="src">${esc(eSearch.err)}</p>`:eSearch.res?eSearch.res.length?eSearch.res.map(s=>`<button class="pick" type="button" data-pick="${+s.id}"><b>${esc(s.name)}</b><small>${esc([s.premiered?s.premiered.slice(0,4):"",(s.network&&s.network.name)||(s.webChannel&&s.webChannel.name)||"",s.status].filter(Boolean).join(" · "))}</small></button>`).join(""):'<p class="src">No shows found.</p>':""}</div>`;
  $("eprog").textContent=(p.tot?p.seen+" of "+p.tot+" episodes watched":tv?"No episodes have aired yet.":"No episodes yet.")+" · "+ST[x.st]+(p.up&&p.up[2]?" · "+epName(p.up[0],p.up[1])+" airs "+nice(p.up[2]):"");
  $("epb").max=p.tot||1;$("epb").value=p.seen;drawTm();drawWp(x,tv);
  $("enext").innerHTML=p.next?`<button class="btn pri" type="button" data-mk="${epKey(...p.next)}">✓ Watched ${epName(...p.next)}${epInfo(x,epKey(...p.next))&&epInfo(x,epKey(...p.next))[0]?" · "+esc(epInfo(x,epKey(...p.next))[0]):""}</button>`
    :last&&!tv&&!busy?`<span class="src">All listed episodes watched. If more are out:</span><button class="btn" type="button" data-mk="${epKey(last[0],last[1]+1)}">✓ ${epName(last[0],last[1]+1)}</button><button class="btn" type="button" data-mk="${epKey(last[0]+1,1)}">✓ ${epName(last[0]+1,1)}</button>`:"";
  $("eseas").innerHTML=seasonsOf(x).map(([a,n])=>{let c=0,av=0;const eps=[];
    for(let e=1;e<=n;e++){const k=epKey(a,e),on=k in x.w,inf=epInfo(x,k),ok=aired(x,k);if(on)c++;if(on||ok)av++;
      const when=on?(x.w[k]?"Watched "+nice(x.w[k]):"Watched"):inf&&inf[1]?(ok?"Aired ":"Airs ")+nice(inf[1]):inf?"Date not announced":"";
      eps.push(`<label class="chk${ok||on?"":" soon"}"><input type="checkbox" data-ep="${k}"${on?" checked":""}><span>E${e}${inf&&inf[0]?" · "+esc(inf[0]):""}${when?`<small>${esc(when)}</small>`:""}</span></label>`)}
    return `<details data-s="${a}"${openS.has(a)?" open":""}><summary>${a?"Season "+a:"Specials"}<small>${c}/${av} watched${n>av?" · "+(n-av)+" upcoming":""}</small></summary><div class="eps${tv?" named":""}">${eps.join("")}</div>
      <div class="srow">${tv?"":`<label>Episodes<input type="number" inputmode="numeric" min="0" max="9999" data-sl="${a}" value="${n}"></label>`}${av?`<button class="btn" type="button" data-all="${a}">${c>=av?"Unmark all":"Mark all watched"}</button>`:""}${tv?"":`<button class="btn" type="button" data-addep="${a}">+ Add episode</button>`}</div></details>`}).join("");
  $("eadds").classList.toggle("hide",!!tv);
}
const countOf=(x,a)=>(seasonsOf(x).find(z=>z[0]===a)||[0,0])[1];
async function tvSearch(q){eSearch={q,busy:true};drawEps();
  try{const r=await tvGet("/search/shows?q="+encodeURIComponent(q))||[];eSearch={q,res:r.slice(0,8).map(h=>h.show).filter(Boolean)}}
  catch(e){eSearch={q,err:navigator.onLine?"Couldn't reach TVmaze.":"You're offline."}}
  if($("edlg").open)drawEps();
}
$("eseas").addEventListener("toggle",e=>{const d=e.target.closest&&e.target.closest("details");if(d&&d.dataset.s!=null){const a=+d.dataset.s;d.open?openS.add(a):openS.delete(a)}},true);
$("edlg").addEventListener("click",async e=>{const b=e.target.closest("button");if(!b||!eid)return;const d=b.dataset,id=eid;
  if(d.mk){openS.add(splitKey(d.mk)[0]);changeShow(id,watch(d.mk,today()))}
  else if(d.all){const a=+d.all,x=items.get(id),n=countOf(x,a);const ks=[];for(let i=1;i<=n;i++){const k=epKey(a,i);if(k in x.w||aired(x,k))ks.push(k)}const all=ks.every(k=>k in x.w);
    /* marking a whole season at once: the date is left unknown rather than claiming today */
    changeShow(id,y=>{for(const k of ks){if(all)delete y.w[k];else if(!(k in y.w))y.w[k]=""}if(!all){if(y.st==="want")y.st="doing";autoFinish(y)}});
    if(all)toast("Unmarked season "+a,()=>{items.set(id,x);render();drawEps();put(id,x)})}
  else if(d.addep){const a=+d.addep;changeShow(id,y=>{y.sl[a]=countOf(y,a)+1})}
  else if(d.tv==="refresh"){queueTv([id],true);drawEps()}
  else if(d.tv==="search"){tvSearch(items.get(id).t)}
  else if(d.tv==="go"){const q=$("eq").value.trim();if(q)tvSearch(q)}
  else if(d.pick){eSearch=null;const old=items.get(id);
    /* a different show: forget the old episode list (your ticks stay) */
    const y=clean({...old,tv:{id:+d.pick,none:0,at:0,e:{}}});items.set(id,y);await put(id,y);
    try{await fetchTv(id,+d.pick)}catch(err){toast("Couldn't reach TVmaze")}drawEps();ensureWp(id,true)}
});
$("einfo").addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.id==="eq"){e.preventDefault();const q=e.target.value.trim();if(q)tvSearch(q)}});
$("eseas").addEventListener("change",e=>{const t=e.target,d=t.dataset;
  if(d.ep){const on=t.checked;changeShow(eid,on?watch(d.ep,today()):y=>{delete y.w[d.ep]})}
  else if(d.sl!=null){const v=Math.max(0,Math.min(9999,parseInt(t.value,10)||0)),a=+d.sl,x=items.get(eid);
    let hi=0;for(const k of Object.keys(x.w)){const [s2,e2]=splitKey(k);if(s2===a)hi=Math.max(hi,e2)}
    if(v<hi)toast("Season "+a+" has episode "+hi+" marked watched, so it can't have fewer episodes. Untick it first.");
    changeShow(eid,y=>{y.sl[a]=v})}
});
$("eadds").onclick=()=>{const x=items.get(eid);if(!x)return;const a=seasonsOf(x).filter(z=>z[0]>0).reduce((m,z)=>Math.max(m,z[0]),0)+1;openS.add(a);
  changeShow(eid,y=>{y.sl[a]=0}).then(()=>{const i=$("eseas").querySelector(`[data-sl="${a}"]`);if(i){i.focus();i.select()}})};
$("ex").onclick=()=>$("edlg").close();

/* ---- "Rate it": asked when something you just finished has no rating ---- */
let rId=null,rVal=0;
function openRate(id,justNow){const x=items.get(id);if(!x||$("rdlg").open)return;rId=id;rVal=x.s||0;
  $("qt").textContent=justNow?"Finished! Rate it?":x.s?"Change rating":"Rate it";$("qskip").textContent=x.s?"Cancel":"Not now";$("qsave").textContent=x.s?"Save":"Save rating";$("qsub").textContent=x.t+" · "+label(x.type);
  const ps=posterOf(id,x);$("qimg").classList.toggle("hide",!ps);if(ps)$("qimg").src=ps;
  drawQ();$("rdlg").showModal()}
function drawQ(){const t=(items.get(rId)||{}).type;RSET($("qrr"),t);$("qro").textContent=rVal?score(rVal)+outOf(t):"Not rated";$("qrr").value=rVal||(five(t)?3:5.5);$("qrr").classList.toggle("unset",!rVal);$("qsave").disabled=!rVal}
/* after you finish something yourself (not after imports or background updates) */
function askRating(id,before){const x=items.get(id);if(x&&x.st==="done"&&!x.s&&(!before||before.st!=="done"))setTimeout(()=>openRate(id,true),250)}
$("qrr").oninput=()=>{rVal=fit(+$("qrr").value,(items.get(rId)||{}).type);drawQ()};
$("qrminus").onclick=()=>{const t=(items.get(rId)||{}).type;rVal=rVal?fit(rVal-stepOf(t),t):five(t)?3:5;drawQ()};
$("qrplus").onclick=()=>{const t=(items.get(rId)||{}).type;rVal=rVal?fit(rVal+stepOf(t),t):five(t)?3:5;drawQ()};
$("qskip").onclick=()=>$("rdlg").close();
$("qsave").onclick=async()=>{const id=rId;$("rdlg").close();if(!rVal||!items.get(id))return;const y=clean({...items.get(id),s:rVal,up:Date.now()});items.set(id,y);render();if(eid===id&&$("edlg").open)drawEps();await put(id,y);toast("Rated “"+y.t.slice(0,30)+"” "+score(rVal))};
$("rdlg").addEventListener("close",()=>{rId=null;setTimeout(maybeReload,0)});
/* tapping outside Settings or Episodes closes them (not the entry form, so nothing typed is lost) */
for(const d of ["sdlg","edlg"])$(d).addEventListener("click",e=>{if(e.target===$(d)){const r=$(d).getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)$(d).close()}});
$("eedit").onclick=()=>openForm(eid);
$("dlg").addEventListener("close",()=>{if($("edlg").open)drawEps()});
$("edlg").addEventListener("close",()=>{eid=null;eSearch=null;setTimeout(maybeReload,0)});
$("fx").onclick=()=>$("dlg").close();
$("pfrow").addEventListener("change",e=>{if(e.target.id!=="fpfs")return;const v=e.target.value;
  if(v==="__other"){$("fpf").value="";$("fpf").classList.remove("hide");$("fpf").focus()}else{$("fpf").value=v;$("fpf").classList.add("hide")}});$("fxx").onclick=()=>$("dlg").close();
/* the X inside a text box empties it */
document.addEventListener("pointerdown",e=>{if(e.target.closest("[data-clear]"))e.preventDefault()}); /* keep the box focused */
document.addEventListener("click",e=>{const b=e.target.closest("[data-clear]");if(!b)return;const i=$(b.dataset.clear);if(!i)return;
  i.value="";i.dispatchEvent(new Event("input",{bubbles:true}));i.focus()});
$("fst").onchange=()=>{const done=$("fst").value==="done";if(done&&!$("fd").value)$("fd").value=today();if(!done&&$("fd").value===today())$("fd").value=""};

window.addEventListener("error",e=>toast("Error: "+(e.message||"unknown")));
window.addEventListener("unhandledrejection",e=>toast("Error: "+((e.reason&&e.reason.message)||e.reason||"unknown")));
/* a toast shown while a window is open has to live inside that window, or the window blocks its Undo button */
function toastHost(){const c=document.elementFromPoint(innerWidth/2,innerHeight/2);const d=c&&c.closest("dialog[open]");return d||[...document.querySelectorAll("dialog[open]")].pop()||document.body}
document.addEventListener("close",e=>{if(e.target.tagName==="DIALOG"&&e.target.contains($("toast")))document.body.appendChild($("toast"))},true);
function toast(m,fn,ms){const h=toastHost();if($("toast").parentNode!==h)h.appendChild($("toast"));$("tm").textContent=m;undo=fn;$("tu").classList.toggle("hide",!fn);$("toast").style.display="flex";clearTimeout(toast.t);toast.t=setTimeout(()=>{$("toast").style.display="none"},ms||5000)}
$("tu").onclick=()=>{if(undo)undo();undo=null;$("toast").style.display="none"};

const saveErr=e=>e&&e.name==="QuotaExceededError"?"Could not save: this phone's storage is full":"Could not save on this device. Close SuperTrack completely and open it again";
async function put(id,x){try{await dbPut(id,x)}catch(e){toast(saveErr(e),null,8000)}}
$("f").onsubmit=async e=>{
  e.preventDefault();
  const old=edit?items.get(edit):null;
  const x=clean({...(old||{}),t:$("ft").value,type:$("fy").value,st:$("fst").value,s:rating,s5:five($("fy").value)?1:0,c:$("fc").value,pf:$("fpf").value,mc:$("fy").value==="manga"?{c:$("fmc").value,v:$("fmv").value}:null,se:SERIES[$("fy").value]?$("fse").value:"",sn:SERIES[$("fy").value]?$("fsn").value:"",d:$("fd").value,rd:$("frd").value.trim(),n:$("fn").value,at:old?old.at:Date.now(),up:Date.now()});
  if(old&&(old.t!==x.t||old.type!==x.type||old.c!==x.c)){x.wp=null;x.ml=null;x.bk=null;x.gm=null;x.sm=null;if(old.t!==x.t||old.type!==x.type)x.sr=null;if((old.t!==x.t||old.type!==x.type))x.bn=null} /* a different title or type: look up where to watch again */
  if(!x.t)return;
  const id=edit||newId();
  const look=x.type==="show"&&(!old||old.type!=="show"||!x.tv||(old.t!==x.t&&!x.im));
  if(look&&old&&old.t!==x.t&&!x.im)x.tv=null;
  $("dlg").close();items.set(id,x);render();await put(id,x);showBackup();
  if(tabOf(x)!==tab&&(!old||tabOf(old)!==tabOf(x)))toast("Saved to "+TABN[tabOf(x)]);
  askRating(id,old);
  if(look)queueTv([id],true);
  await applyFormPoster(id,items.get(id),old);
};
async function deleteEntry(id){
  const x=items.get(id);if(!x)return;items.delete(id);render();
  try{await dbDel(id)}catch(e){items.set(id,x);render();toast("Could not delete");return}
  showBackup();
  toast("Deleted “"+x.t.slice(0,30)+"”",()=>{items.set(id,x);render();put(id,x)},8000);
}
$("fdel").onclick=()=>{const id=edit;$("dlg").close();deleteEntry(id)};

/* ---- swipe a row left to show Delete ---- */
const SW=96;let swOpen=null,swGesture=null,swJustMoved=false;
const swRow=el=>el&&el.closest&&el.closest(".item");
function swSet(row,x,anim){const c=row.querySelector(".sw");row.classList.toggle("dragging",!anim);c.style.transform=x?`translateX(${x}px)`:"";row.querySelector(".sdel").tabIndex=x?0:-1;document.body.classList.toggle("sw-open",!!x)}
function swClose(){if(swOpen&&swOpen.isConnected)swSet(swOpen,0,true);swOpen=null;document.body.classList.remove("sw-open");swJustMoved=true;clearTimeout(swClose.t);swClose.t=setTimeout(()=>{swJustMoved=false},400)}
/* touch: decide on the first movement whether it's a sideways swipe (ours) or a scroll (the page's) */
function swStart(target,x,y){const row=swRow(target);if(!row||target.closest(".sdel,.pfline"))return;if(swOpen&&swOpen!==row)swClose();
  swGesture={row,x0:x,y0:y,base:swOpen===row?-SW:0,dir:null}}
function swMove(x,y,ev){const g=swGesture;if(!g)return;const dx=x-g.x0,dy=y-g.y0;
  if(!g.dir){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;g.dir=Math.abs(dx)>Math.abs(dy)*1.2?"x":"y"}
  if(g.dir!=="x")return;if(ev.cancelable)ev.preventDefault();swSet(g.row,Math.max(-SW*1.4,Math.min(0,g.base+dx)),false)}
function swEnd(){const g=swGesture;swGesture=null;if(!g||g.dir!=="x")return;swJustMoved=true;clearTimeout(swClose.t);swClose.t=setTimeout(()=>{swJustMoved=false},350);
  const m=new DOMMatrixReadOnly(getComputedStyle(g.row.querySelector(".sw")).transform).m41;
  if(m<-SW/2){swSet(g.row,-SW,true);swOpen=g.row}else{swSet(g.row,0,true);if(swOpen===g.row)swOpen=null}}
$("list").addEventListener("touchstart",e=>{if(e.touches.length!==1){swGesture=null;return}swStart(e.target,e.touches[0].clientX,e.touches[0].clientY)},{passive:true});
$("list").addEventListener("touchmove",e=>{if(e.touches.length===1)swMove(e.touches[0].clientX,e.touches[0].clientY,e)},{passive:false});
$("list").addEventListener("touchend",swEnd);$("list").addEventListener("touchcancel",swEnd);
/* mouse (computers): drag works the same way */
$("list").addEventListener("pointerdown",e=>{if(e.pointerType==="mouse"&&e.button===0)swStart(e.target,e.clientX,e.clientY)});
document.addEventListener("pointermove",e=>{if(e.pointerType==="mouse"&&swGesture)swMove(e.clientX,e.clientY,e)});
document.addEventListener("pointerup",e=>{if(e.pointerType==="mouse")swEnd()});
/* taps: Delete deletes; a tap anywhere else while a row is open just closes it */
$("list").addEventListener("click",e=>{
  const d=e.target.closest(".sdel");if(d){e.stopImmediatePropagation();const row=swRow(d);swOpen=null;row.classList.add("gone");setTimeout(()=>deleteEntry(d.dataset.del),180);return}
  if(swJustMoved||swOpen){e.stopImmediatePropagation();if(swOpen)swClose()}},true);
document.addEventListener("pointerdown",e=>{if(swOpen&&!swOpen.contains(e.target))swClose()});
document.addEventListener("scroll",()=>{if(swOpen)swClose()},{passive:true});

/* ---- title suggestions ----
   Only the text typed in the Title box is sent, to Wikipedia (and AniList for manga)
   only. Saved entries never leave the device. */
/* A description qualifies only when its main noun is the media type: "2018 video game developed by…"
   passes; "Playthrough of a video game…" (speedrunning) or "Video game genre" do not. */
const KIND={
  film:{k:"film",ok:h=>/\b(film|movie|documentary)$/i.test(h)},
  show:{k:"television series",ok:h=>/\b(sitcom|miniseries|docuseries|soap opera|talk show|game show|reality show|telenovela)$/i.test(h)||(/\b(television|tv|web|streaming|anime|animated|cartoon)\b/i.test(h)&&/\b(series|show|programme|program|serial)$/i.test(h))},
  book:{k:"novel",ok:h=>/\b(novel|novella|book|memoir|comic|comic book|graphic novel|biography|autobiography|novel series|book series|(short story|poetry|essay) collection)$/i.test(h)},
  manga:{k:"manga",ok:h=>/\b(manga|manhwa|manhua)( series)?$/i.test(h)||/\b(manga|manhwa|manhua)\b.*\bfranchise$/i.test(h)},
  game:{k:"video game",ok:h=>/\b(game|visual novel)$/i.test(h)},
  pod:{k:"podcast",ok:h=>/\bpodcast( series)?$/i.test(h)},
  music:{k:"album",ok:h=>/\balbum$/i.test(h)}
};
const NOT=/\b(director|actor|actress|producer|critic|writer|novelist|author|poet|illustrator|publisher|studio|company|developer|designer|host|presenter|comedian|journalist|character|festival|award|ceremony|website|magazine|newspaper|network|channel|composer|musician|singer|rapper|band|song|single|soundtrack|engine|console|genre|list|disambiguation|episode|season|location|city|town|surname|given name|mechanic|mechanics|concept|term|technique|practice|activity|community|culture|industry|tournament|competition|league|team|type|form|style|electronic)\b/i;
/* the part of a description that says what the thing is: before "by", "of", "in", "that"… and without (dates) */
const headOf=d=>d.replace(/\([^)]*\)/g," ").split(/\b(by|developed|published|directed|created|written|produced|hosted|designed|edited|illustrated|translated|narrated|released|from|based|starring|of|in|on|for|that|which|where|about|with|played|used|featuring|set)\b|[,;:–—]/i)[0].replace(/\s+/g," ").trim();
const cache=new Map();let typeSetByHand=false;
$("fy").addEventListener("change",()=>{typeSetByHand=true;syncSeries();drawRate()});
function syncSeries(){const ex=SERIES[$("fy").value];$("serrow").classList.toggle("hide",!ex);if(ex)$("fse").placeholder="e.g. "+ex;syncPf()}
function syncPf(){drawMc();const t=$("fy").value,P=PLAT[t];$("pfrow").classList.toggle("hide",!P);if(!P)return;
  $("pflab").textContent=P.q;$("fpf").placeholder="Type a platform";
  const cur=$("fpf").value.trim();$("fpfs").outerHTML=pfSelect(curId(),t,cur,"","id=\"fpfs\" aria-labelledby=\"pflab\"");$("fpf").classList.add("hide");
  $("pflist").innerHTML=platOpts(curId(),t).map(v=>`<option value="${esc(v)}"></option>`).join("")}
const curId=()=>edit||null;
let sugCtl=null,sugTimer=0,sugList=[],sugIdx=-1;
const cut=(v,n)=>String(v||"").slice(0,n);
/* which offered type a Wikipedia description belongs to, or null */
const classify=d=>{const h=headOf(d);if(!h||NOT.test(h)||/\b(bible|quran|torah|scripture)\b/i.test(d))return null;
  /* games first so "visual novel" is a game, not a book */
  return ["game","film","show","manga","book"].find(t=>OFFER.some(o=>o[0]===t)&&KIND[t].ok(h))||null};
const label=type=>(TYPES.find(t=>t[0]===type)||["","",""])[1];
function fromWiki(pages){
  const out=[];
  for(const pg of pages){
    const d=cut(pg.description,200);if(!d)continue;
    const st=seriesType(d),q=pg.pageprops&&/^Q\d{1,12}$/.test(pg.pageprops.wikibase_item||"")?pg.pageprops.wikibase_item:"";
    if(st&&q){out.push({t:cut(pg.title,200).replace(/\s*\([^)]*\)\s*$/,""),type:st,ser:{src:"wd",q},m:"Series · "+{film:"Movies",book:"Books",game:"Games"}[st]+" · tap to see them all"});continue}
    const type=classify(d);if(!type)continue;
    const by=(d.match(/\bby\s+(.+)$/i)||[])[1]||"";
    out.push({t:cut(pg.title,200).replace(/\s*\([^)]*\)\s*$/,""),c:cut(by,120),type,y:yearOf(d),w:String(pg.title||"").slice(0,300),m:label(type)+" · "+d,p:pg.thumbnail&&IMGHOST.test(pg.thumbnail.source)?pg.thumbnail.source:""});
  }
  return out;
}
async function wiki(q,signal){
  const base="https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=description|pageimages|pageprops&ppprop=wikibase_item&piprop=thumbnail&pithumbsize=300&pilicense=any&redirects=1&";
  const get=async u=>{const r=await fetch(base+u,{signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("lookup failed");const j=await r.json();return ((j.query&&j.query.pages)||[]).sort((a,b)=>(a.index||0)-(b.index||0))};
  /* titles that start with what you typed, plus a full-text search (which finds "Dragon Quest I & II HD-2D Remake"
     from "dragon quest 1 and 2 remake"), also tried with & for "and" and Roman numerals for numbers */
  const vs=qVariants(q);
  const all=await Promise.all([get("generator=prefixsearch&gpslimit=50&gpssearch="+encodeURIComponent(q)),
    ...vs.map(v=>get("generator=search&gsrlimit=20&gsrsearch="+encodeURIComponent(v)).catch(()=>[]))]);
  const seen=new Set(),res=[];
  for(const x of all.flatMap(fromWiki)){const k=x.t+"|"+x.type+"|"+(x.ser?1:0);if(seen.has(k))continue;seen.add(k);res.push(x)}
  return res;
}
const ROMAN=["","I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI"];
function qVariants(q){const out=[q];
  const amp=q.replace(/\s+and\s+/gi," & ");
  const rom=amp.replace(/\b(1[0-6]|[1-9])\b/g,(m)=>ROMAN[+m]);
  for(const v of [amp,rom])if(!out.includes(v))out.push(v);
  return out.slice(0,3)}
/* games from Wikidata: matches names and other names a game goes by, for games Wikipedia files under a series page */
async function wdGames(q,signal){
  const vs=qVariants(q),seen=new Set(),out=[];
  const rs=await Promise.all(vs.map(v=>fetch("https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&type=item&language=en&uselang=en&limit=12&search="+encodeURIComponent(v),{signal,credentials:"omit",referrerPolicy:"no-referrer"}).then(r=>r.ok?r.json():null).catch(()=>null)));
  for(const j of rs)for(const r of (j&&j.search)||[]){const d=String(r.description||"");
    if(/^Q\d{1,12}$/.test(r.id||"")&&/\b(video game (series|franchise)|series of (\w+ )*(video )?games|game series)\b/i.test(d)&&!seen.has(r.id)){seen.add(r.id);const t=cut(r.label,200);
      if(t)out.push({t,type:"game",ser:{src:"wd",q:r.id},m:"Series · Games · tap to see them all"});continue}
    if(!/^Q\d{1,12}$/.test(r.id||"")||!/\b(video game|computer game|mobile game)\b/i.test(d)||/\b(series|franchise|character|soundtrack|engine|console)\b/i.test(d)||seen.has(r.id))continue;
    seen.add(r.id);const t=cut(r.label,200);if(!t)continue;out.push({t,type:"game",y:yearOf(d),m:label("game")+" · "+cut(d,150),p:""})}
  return out}
/* authors: typing a writer's name offers them; tapping lists their books */
async function olAuthors(q,signal){
  const r=await fetch("https://openlibrary.org/search/authors.json?limit=5&fields=key,name,work_count,top_work&q="+encodeURIComponent(q),{signal,credentials:"omit",referrerPolicy:"no-referrer"});
  if(!r.ok)throw new Error("lookup failed");const j=await r.json(),want=nameKey(q),seen=new Set();
  return ((j&&j.docs)||[]).filter(d=>d&&d.name&&/^OL\d+A$/.test(d.key||"")&&+d.work_count>0)
    .filter(d=>{const n=nameKey(d.name);if(!(n===want||n.startsWith(want)||n.split(" ").pop()===want.split(" ").pop()&&want.includes(" ")))return false;if(seen.has(n))return false;seen.add(n);return true})
    .sort((a,b)=>b.work_count-a.work_count).slice(0,2)
    .map(d=>({t:cut(d.name,120),type:"book",ser:{src:"author",k:d.key},m:"Author"+(d.top_work?" of "+cut(d.top_work,80):"")+" · tap to see their books"}))}
async function authorBooks(name,key){
  const ok=t=>t&&!GBJUNK.test(t)&&!/\b(collection|omnibus|complete works|boxed?)\b/i.test(t);
  const [ol,gb]=await Promise.all([
    fetch("https://openlibrary.org/search.json?limit=100&sort=editions&fields=title,first_publish_year,edition_count&author_key="+encodeURIComponent(key),{credentials:"omit",referrerPolicy:"no-referrer"}).then(r=>r.ok?r.json():null).catch(()=>null),
    fetch("https://www.googleapis.com/books/v1/volumes?maxResults=40&printType=books&orderBy=relevance&fields=items(volumeInfo(title,authors,publishedDate))&q="+encodeURIComponent('inauthor:"'+name+'"')+(gKey?"&key="+encodeURIComponent(gKey):""),{credentials:"omit",referrerPolicy:"no-referrer"}).then(r=>r.ok?r.json():null).catch(()=>null)]);
  if(!ol&&!gb)throw new Error("lookup failed");
  const seen=new Map(),who=nameKey(name);
  for(const d of (ol&&ol.docs)||[]){const t=cut(d&&d.title,200).trim();if(!ok(t))continue;const k=nameKey(t);if(!seen.has(k))seen.set(k,[t,+d.first_publish_year>0?String(d.first_publish_year):"",0,""])}
  for(const it of (gb&&gb.items)||[]){const v=it&&it.volumeInfo;if(!v)continue;const t=cut(v.title,200).trim();if(!ok(t)||!(v.authors||[]).some(a=>nameKey(a)===who))continue;
    const k=nameKey(t),y=(String(v.publishedDate||"").match(/^\d{4}/)||[""])[0];if(!seen.has(k))seen.set(k,[t,y,0,""]);else if(y&&!seen.get(k)[1])seen.get(k)[1]=y}
  return [...seen.values()].sort((a,b)=>(a[1]||"9999").localeCompare(b[1]||"9999")||a[0].localeCompare(b[0])).slice(0,80)}
/* books from Open Library: finds the many books Wikipedia has no article for */
async function olSug(q,signal){
  const r=await fetch("https://openlibrary.org/search.json?limit=8&fields=key,title,author_name,first_publish_year,cover_i,edition_count&q="+encodeURIComponent(q),{signal,credentials:"omit",referrerPolicy:"no-referrer"});
  if(!r.ok)throw new Error("lookup failed");const j=await r.json();
  return ((j&&j.docs)||[]).filter(d=>d&&d.title).sort((a,b)=>(b.edition_count||0)-(a.edition_count||0)).map(d=>{const by=cut((d.author_name||[])[0],120),y=+d.first_publish_year>0?String(d.first_publish_year):"";
    return {t:cut(d.title,200),c:by,type:"book",y,k:/^\/works\/OL\d+W$/.test(d.key||"")?d.key:"",m:label("book")+" · "+(y?y+" ":"")+(by?"by "+by:"book"),p:+d.cover_i>0?"https://covers.openlibrary.org/b/id/"+Math.floor(+d.cover_i)+"-M.jpg":""}})}
const olCover=async x=>{try{const r=await fetch("https://openlibrary.org/search.json?limit=3&fields=title,cover_i,first_publish_year&title="+encodeURIComponent(x.t)+(x.c?"&author="+encodeURIComponent(x.c):""),{credentials:"omit",referrerPolicy:"no-referrer"});
  const j=r.ok?await r.json():null,d=((j&&j.docs)||[]).find(d=>+d.cover_i>0&&nameKey(d.title)===nameKey(x.t))||((j&&j.docs)||[]).find(d=>+d.cover_i>0);
  return d?{u:"https://covers.openlibrary.org/b/id/"+Math.floor(+d.cover_i)+"-M.jpg",y:+d.first_publish_year>0?String(d.first_publish_year):""}:null}catch(e){return null}};
/* books from Google Books: the biggest catalogue, so new, indie and Kindle-only books turn up. Works without a key
   until Google's shared daily limit runs out; a free key of your own (Settings) lifts that */
let gKey="",gNote="";
const GBJUNK=/\b(summary (of|and analysis)|study guide|sparknotes|cliffsnotes|workbook|analysis of|trivia|quiz|coloring book|book review|conversation starters|boxed set|box set|collection set)\b/i;
async function gbSug(q,signal){
  const r=await fetch("https://www.googleapis.com/books/v1/volumes?maxResults=20&printType=books&orderBy=relevance&fields=items(id,volumeInfo(title,subtitle,authors,publishedDate,imageLinks/thumbnail,description,canonicalVolumeLink,language))&q="+encodeURIComponent(q)+(gKey?"&key="+encodeURIComponent(gKey):""),{signal,credentials:"omit",referrerPolicy:"no-referrer"});
  if(r.status===429||r.status===403){gNote=gKey?"Google Books didn't accept your key, or its daily limit is used up.":"Google Books is busy right now. A free key in Settings → Book search fixes this.";throw new Error("limit")}
  if(!r.ok)throw new Error("lookup failed");gNote="";const j=await r.json(),seen=new Set(),out=[];
  for(const it of (j&&j.items)||[]){const v=it&&it.volumeInfo;if(!v||!v.title||!/^[\w-]{6,20}$/.test(it.id||""))continue;
    const t=cut(v.title,200).trim(),sub=cut(v.subtitle,150).trim(),by=cut((v.authors||[])[0],120);
    if(!by||GBJUNK.test(t+" "+sub))continue;
    const k=nameKey(t)+"|"+nameKey(by).split(" ").pop();if(seen.has(k))continue;seen.add(k);
    const y=(String(v.publishedDate||"").match(/^\d{4}/)||[""])[0];
    /* "The Expanse, Book 1" or "A Mistborn Novel #2" in the subtitle tells the series */
    const sm=sub.match(/^(?:(?:an?|the)\s+)?(.+?)(?:,|\s+series|\s+novel|\s+saga|\s+trilogy)?\s*(?:book|volume|vol\.|#|part)\s*(\d{1,3})\b/i);
    const d=String(v.description||"").replace(/<\/p>\s*<p>/gi,"\n\n").replace(/<br\s*\/?>/gi,"\n").replace(/<[^>]*>/g,"").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,"&").split(/\n\s*\n/)[0].trim().slice(0,1500);
    const th=v.imageLinks&&v.imageLinks.thumbnail?"https://books.google.com/books/content?id="+encodeURIComponent(it.id)+"&printsec=frontcover&img=1&zoom=1":"";
    out.push({t,c:by,type:"book",y,se:sm?cut(sm[1],150):"",sn:sm?sm[2]:"",d,ds:"Google Books",du:/^https:\/\/(books|play)\.google\.com\//.test(v.canonicalVolumeLink||"")?v.canonicalVolumeLink:"",
      m:label("book")+" · "+(sub?sub+" · ":"")+(y?y+" ":"")+"by "+by,p:th})}
  return out}
/* manga from AniList: finds series Wikipedia files under an anime or "media franchise" page */
const SUGQ="query($s:String){Page(perPage:6){media(search:$s,type:MANGA,sort:SEARCH_MATCH,isAdult:false){title{english romaji}format countryOfOrigin startDate{year}siteUrl description(asHtml:false) staff(perPage:1,sort:RELEVANCE){nodes{name{full}}}}}}";
async function anilistSug(q,signal){
  const r=await fetch("https://graphql.anilist.co",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({query:SUGQ,variables:{s:q}}),signal,credentials:"omit",referrerPolicy:"no-referrer"});
  if(!r.ok)throw new Error("lookup failed");const j=await r.json();
  return (((j.data||{}).Page||{}).media||[]).filter(m=>m&&["MANGA","ONE_SHOT"].includes(m.format)).map(m=>{
    const t=cut((m.title&&(m.title.english||m.title.romaji))||"",200).trim(),y=m.startDate&&+m.startDate.year>0?String(m.startDate.year):"";
    const by=cut(m.staff&&m.staff.nodes&&m.staff.nodes[0]&&m.staff.nodes[0].name&&m.staff.nodes[0].name.full,120);
    const kind=m.countryOfOrigin==="KR"?"Korean manhwa":m.countryOfOrigin==="CN"||m.countryOfOrigin==="TW"?"Chinese manhua":m.countryOfOrigin==="JP"?"Japanese manga":"Manga";
    const d=String(m.description||"").replace(/<br\s*\/?>/gi,"\n").replace(/<[^>]*>/g,"").replace(/\(Source:[^)]*\)/gi,"").replace(/&quot;/g,'"').replace(/&#039;|&apos;/g,"'").replace(/&amp;/g,"&").split(/\n\s*\n/)[0].trim().slice(0,1500);
    return t?{t,c:by,type:"manga",y,d,du:/^https:\/\/anilist\.co\//.test(m.siteUrl||"")?m.siteUrl:"",m:label("manga")+" · "+kind+(y?" from "+y:"")+(by?" by "+by:""),p:""}:null}).filter(Boolean)}
/* search every category at once; titles starting with what you typed come first */
async function search(q,signal){
  const ql=q.toLowerCase(),qk=qVariants(q).map(nameKey).filter(Boolean);
  const [w,a,tc,ol,gb,au,wg]=await Promise.all([wiki(q,signal).catch(()=>null),OFFER.some(o=>o[0]==="manga")?anilistSug(q,signal).catch(()=>null):[],
    wKey&&q.length>=3?tmdb("/search/collection?query="+encodeURIComponent(q)).catch(()=>null):null,
    OFFER.some(o=>o[0]==="book")&&q.length>=3?olSug(q,signal).catch(()=>null):null,
    OFFER.some(o=>o[0]==="book")&&q.length>=3?gbSug(q,signal).catch(()=>null):null,
    OFFER.some(o=>o[0]==="book")&&q.length>=4?olAuthors(q,signal).catch(()=>null):null,
    OFFER.some(o=>o[0]==="game")&&q.length>=3?wdGames(q,signal).catch(()=>null):null]);
  const cols=((tc&&tc.results)||[]).filter(c=>c&&c.id&&c.name).slice(0,2).map(c=>({t:String(c.name).replace(/\s+collection$/i,"").slice(0,200),type:"film",ser:{src:"tmdb",id:+c.id},m:"Series · Movies · tap to see them all"}));
  if(!w&&!a&&!ol&&!gb&&!au&&!wg)throw new Error("lookup failed");
  const wl=(w||[]).filter(x=>!(x.ser&&x.type==="film"&&cols.length)).slice(0,10).concat(cols),have=new Set(wl.filter(x=>x.type==="manga").map(x=>nameKey(x.t)));
  const al=(a||[]).filter(x=>!have.has(nameKey(x.t))).slice(0,4);
  const haveB=new Set(wl.filter(x=>x.type==="book"&&!x.ser).map(x=>nameKey(x.t))),seenB=new Set();
  const haveG=new Set(wl.filter(x=>x.type==="game"&&!x.ser).map(x=>nameKey(x.t)));
  const haveS=new Set(wl.filter(x=>x.ser).map(x=>nameKey(x.t)));
  const gl2=(wg||[]).filter(x=>{const k=nameKey(x.t);if(x.ser){if(haveS.has(k))return false;haveS.add(k);return true}if(haveG.has(k))return false;haveG.add(k);return true}).slice(0,6);
  const fresh=x=>{const k=nameKey(x.t);if(haveB.has(k)||seenB.has(k))return false;seenB.add(k);return true};
  const gl=(gb||[]).filter(fresh).slice(0,8),bl=(ol||[]).filter(fresh).slice(0,gl.length?2:4);
  const all=wl.map((x,i)=>({x,i})).concat(al.map((x,j)=>({x,i:1.5+j*2})),gl.map((x,j)=>({x,i:0.9+j*1.3})),(au||[]).map((x,j)=>({x,i:-1+j})),gl2.map((x,j)=>({x,i:1.1+j*1.4})),bl.map((x,j)=>({x,i:2.2+j*2})))   /* AniList manga mixed in near the top */
    .map(o=>({...o,s:o.x.t.toLowerCase().startsWith(ql)||qk.some(k=>nameKey(o.x.t).startsWith(k))?0:1}));
  all.sort((a,b)=>a.s-b.s||a.i-b.i);
  return {src:[wl.length&&"Wikipedia",al.length&&"AniList",gl.length&&"Google Books",(bl.length||(au&&au.length))&&"Open Library",gl2.length&&"Wikidata"].filter(Boolean).join(", ").replace(/, ([^,]*)$/," and $1")||"Wikipedia",list:all.map(a=>a.x)};
}
function hideSug(){$("sug").classList.add("hide");$("sugsrc").classList.add("hide");$("ft").setAttribute("aria-expanded","false");sugList=[];sugIdx=-1}
function drawSug(online,src){
  const q=$("ft").value.trim().toLowerCase();
  const mine=q.length<2?[]:[...items.entries()].filter(([id,x])=>id!==edit&&x.t.toLowerCase().includes(q)).slice(0,3).map(([id,x])=>({id,t:x.t,type:x.type,m:"Already in your log · "+TYPES.find(t=>t[0]===x.type)[1]+" · tap to open"}));
  const seen=new Set(mine.map(x=>x.t.toLowerCase()+"|"+x.type));
  const web=(online||[]).filter(x=>{if(!x.t||(!x.ser&&seen.has(x.t.toLowerCase()+"|"+x.type)))return false;const k=x.t.toLowerCase()+"|"+x.m;if(seen.has(k))return false;seen.add(k);return true}).slice(0,20);
  const exact=web.find(x=>!x.ser&&x.t.toLowerCase()===q);
  if(exact&&!edit&&!typeSetByHand&&[...$("fy").options].some(o=>o.value===exact.type)){$("fy").value=exact.type;syncSeries()}
  sugList=mine.concat(web);sugIdx=-1;
  if(!sugList.length){hideSug();if(gNote&&q.length>=3&&online){$("sugsrc").textContent=gNote;$("sugsrc").classList.remove("hide")}return}
  $("sug").innerHTML=sugList.map((x,i)=>`<li role="option" id="sug${i}" data-i="${i}" aria-selected="false"${x.id?' class="mine"':""}><b>${esc(x.t)}</b>${x.m?`<small>${esc(x.m)}</small>`:""}</li>`).join("");
  $("sug").classList.remove("hide");$("ft").setAttribute("aria-expanded","true");
  const gn=gNote&&q.length>=3?" · "+gNote:"";$("sugsrc").textContent=(web.length&&src?"Suggestions from "+src:"")+gn;$("sugsrc").classList.toggle("hide",!(web.length&&src)&&!gn);
}
function lookup(){
  clearTimeout(sugTimer);if(sugCtl)sugCtl.abort();
  const q=$("ft").value.trim();
  if(q.length<2){hideSug();return}
  drawSug(null);
  const key=q.toLowerCase();
  if(cache.has(key)){const c=cache.get(key);drawSug(c.list,c.src);return}
  sugTimer=setTimeout(async()=>{
    const ctl=sugCtl=new AbortController();
    try{
      const c=await search(q,ctl.signal);
      if(!gNote)cache.set(key,c);if(ctl===sugCtl&&$("dlg").open&&$("ft").value.trim()===q)drawSug(c.list,c.src);
    }catch(e){/* offline or blocked: keep any matches from your own log */if(gNote&&ctl===sugCtl&&$("dlg").open&&$("ft").value.trim()===q)drawSug([],"")}
  },300);
}
function pick(i){
  const x=sugList[i];if(!x)return;
  if(x.id){$("dlg").close();openForm(x.id);return}
  if(x.ser){hideSug();openSeries(x);return}
  $("ft").value=x.t;if(x.type&&[...$("fy").options].some(o=>o.value===x.type)){$("fy").value=x.type;syncSeries()}if(x.c&&!$("fc").value.trim())$("fc").value=x.c;if(x.y&&!$("frd").value.trim())$("frd").value=x.y;
  pickedPoster=x.p&&x.type!=="show"?{t:x.t,u:x.p}:null;drawFormPoster();
  if(x.se&&!$("fse").value.trim()){$("fse").value=x.se;if(x.sn&&!$("fsn").value.trim())$("fsn").value=x.sn}
  if(!edit){pickSummary(x);pickSeries(x)}
  hideSug();$("ft").blur(); /* a suggestion fills the title, so put the keyboard away */
}
if(window.visualViewport){const vv=()=>document.documentElement.style.setProperty("--vvh",Math.round(visualViewport.height)+"px");visualViewport.addEventListener("resize",vv);vv()}
$("ft").addEventListener("input",()=>{if(pickedSm&&$("ft").value!==pickedSm.t){pickedSm=null;drawPickSm()}if(pickedSr&&$("ft").value!==pickedSr.t){pickedSr=null;drawPickSr()}lookup()});
$("sug").addEventListener("pointerdown",e=>e.preventDefault());
$("sug").addEventListener("click",e=>{const li=e.target.closest("li");if(li)pick(+li.dataset.i)});
$("ft").addEventListener("keydown",e=>{
  if(!sugList.length)return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();sugIdx=(sugIdx+(e.key==="ArrowDown"?1:-1)+sugList.length)%sugList.length;for(const li of $("sug").children)li.setAttribute("aria-selected",+li.dataset.i===sugIdx);$("ft").setAttribute("aria-activedescendant","sug"+sugIdx)}
  else if(e.key==="Enter"&&sugIdx>=0){e.preventDefault();pick(sugIdx)}
  else if(e.key==="Escape"){e.preventDefault();e.stopPropagation();hideSug()}
});
$("ft").addEventListener("blur",()=>setTimeout(()=>{if(document.activeElement!==$("ft"))hideSug()},150));
$("dlg").addEventListener("close",()=>{clearTimeout(sugTimer);if(sugCtl)sugCtl.abort();hideSug()});

/* ---- backup: a file you keep, made and read entirely on the device ---- */
async function showBackup(){const t=await metaGet("lastBackup").catch(()=>null);const n=await tx("items","readonly",s=>s.count()).catch(()=>"?");$("bk").textContent=(t?"Last backup: "+new Date(t).toLocaleDateString():"No backup yet.")+" · "+n+(n===1?" entry":" entries")+" saved on this device · "+(isApp?"Home Screen app":"browser")+" · v"+VERSION}
$("exp").onclick=async()=>{
  const data=JSON.stringify({app:"media-log",v:2,exported:new Date().toISOString(),items:[...items.entries()].map(([id,x])=>({id,...x}))},null,1);
  const name="supertrack-"+today()+".json";
  const file=new File([data],name,{type:"application/json"});
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name})}
    else{const u=URL.createObjectURL(file),a=document.createElement("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
    await metaSet("lastBackup",Date.now());showBackup();
  }catch(e){if(e&&e.name!=="AbortError")toast("Export failed")}
};
/* ---- import: CSV / pasted lists / backups, parsed entirely on the device ---- */
const MAXROWS=10000;
function parseDelimited(text){
  text=text.replace(/^﻿/,"");
  const first=text.split(/\r?\n/,1)[0];
  const count=ch=>first.split(ch).length-1;
  const del=["\t",",",";"].sort((a,b)=>count(b)-count(a))[0];
  if(!count(del))return text.split(/\r?\n/).map(l=>[l]);
  const rows=[];let row=[],f="",q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
    else if(c==='"'&&f==="")q=true;
    else if(c===del){row.push(f);f=""}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);rows.push(row);row=[];f="";if(rows.length>MAXROWS)break}
    else f+=c;
  }
  if(f!==""||row.length){row.push(f);rows.push(row)}
  return rows;
}
/* [field, label, exact header names, looser fallback]; a public score (IMDb, TMDB, average…) is never taken as your rating */
const PUBLIC=/\b(imdb|tmdb|tvdb|trakt|metacritic|metascore|rotten|tomatometer|letterboxd|goodreads|average|avg|community|critic|critics|public|global|audience|popularity|votes?)\b/;
const FIELDS=[
  ["t","Title",[/^(title|item title|original title)$/,/^(book title|film title|movie title|game title|manga title|name|item name|item|film|movie|book|game|manga)$/],/^(?!.*\b(series|show|collection|author|director|publisher|studio|developer|file)\b).*\b(title|name)$/],
  ["se","Series",[/^(series|book series|series name|series title|saga|sequence)$/],/^(?!.*\b(tv|show|number|no|index|#)\b).*\bseries\b/],
  ["sn","Series number",[/^(series number|series no|series #|series index|series position|number in series|book number|book no|book #|volume|vol|volume number|#|no|position)$/],/\b(series (number|no|index|position)|volume)\b/],
  ["r","Rating",/^(rating|my rating|your rating|user rating|personal rating|score|my score|your score|user score|stars|my stars|rated|rating \(?out of \d+\)?)$/,/\b(rating|score|stars)\b/],
  ["d","Date finished",[/^(date completed|completed|completed (on|at|date)|date finished|finished|finished (on|at|date)|end date|date ended)$/,/^(date watched|watched|watched (on|at|date)|last watched|date seen|seen|seen on|date read|read|read on|date played|played|played on|logged|logged (date|on)|date)$/,/^(date rated|rated on|rated at)$/],/\b(completed|finished|watched|seen|logged|ended)\b|^date (read|played)$/],
  ["n","Notes",/^(notes?|review|reviews?|comments?|thoughts|my notes|my review|personal notes|description)$/,/\b(notes?|review|comments?)$/],
  ["c","Creator",/^(director|directors|directed by|author|authors|creator|creators|created by|studio|developer|developers|host|hosts|network|publisher)$/,/\b(director|author|creator|studio|developer)s?$/],
  ["type","Type column",/^(type|media type|media|category|kind|format|item type|content type)$/,/\b(type|category)$/],
  ["st","Status column",/^(status|state|list|shelf|progress|watch status|read status|play status)$/,/\b(status|state|list|shelf)$/]
];
const pickCol=(head,f,used)=>{
  const ok=(i,re)=>!used.has(i)&&re.test(norm(head[i]))&&!(f[0]==="r"&&PUBLIC.test(norm(head[i])));
  for(const re of [].concat(f[2],f[3])){const i=head.findIndex((h,i)=>ok(i,re));if(i>=0)return i}
  return -1;
};
let imp=null; /* {name, head:[...], rows:[[...]]} */
/* categories to bring in when the file says each row's type; TV shows start unticked, and the choice is remembered.
   Rows of retired types (podcasts, albums) are always left out. */
let excl=new Set(["show"]),sofaExcl=new Set();const incl={has:t=>!(imp&&imp.sofa?sofaExcl:excl).has(t)};
const norm=h=>String(h||"").trim().replace(/([a-z])([A-Z])/g,"$1 $2").toLowerCase().replace(/[_\-.:]+/g," ").replace(/\s+/g," ").trim();
/* Sofa Time export: a list of shows and movies; each show lists the episodes you watched, by season.
   A date in 1970 means Sofa Time doesn't know it. */
function sofaTable(lists,name){
  const day=v=>{if(!v)return "";const d=new Date(v);if(isNaN(d)||d.getFullYear()<1980)return "";return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
  const head=["Media Type","Title","Status","Date Completed","IMDb ID","Release Date"],rows=[],eps=[];
  for(const [key,arr] of lists)for(const o of arr.slice(0,MAXROWS)){
    if(!o||typeof o!=="object"||!String(o.title||"").trim()||rows.length>=MAXROWS)continue;
    const tv=o.type==="tv"||Array.isArray(o.seasons),w={};let last="";
    if(tv)for(const se of Array.isArray(o.seasons)?o.seasons:[])for(const e of se&&Array.isArray(se.episodes)?se.episodes:[]){
      const a=parseInt(se.number,10),n=parseInt(e&&e.number,10);if(!(a>=0&&n>0)||(e.plays!=null&&!(+e.plays>0)))continue;
      const d=day(e.watchedAt||e.addedDate);w[a+"x"+n]=d;if(d>last)last=d}
    const listed=/watch ?list|want|plan|queue|later/i.test(key+" "+(name||""));
    const st=typeof o.status==="string"&&o.status?o.status:listed?"want":tv?(Object.keys(w).length?"watching":"want"):(+o.plays>0||day(o.watchedAt)||!o.listedAt?"completed":"want");
    const rel=/^\d{4}-\d{2}-\d{2}/.test(o.release_date||"")&&!/^1970-01-01/.test(o.release_date)?o.release_date.slice(0,10):"";
    rows.push([tv?"TV Show":"Movie",String(o.title).trim(),st,tv?last:day(o.watchedAt),String(o.imdb||""),rel]);eps.push(tv?w:null);
  }
  if(!rows.length)throw new Error("Couldn't find any shows or movies in that file.");
  return {name,head,rows,eps,sofa:true};
}
function toTable(text,name){
  text=String(text||"");if(!text.trim())throw new Error("There's nothing to import.");
  const tt=text.trim();
  if(tt[0]==="{"||tt[0]==="["){
    let j;try{j=JSON.parse(tt)}catch(e){throw new Error("That file isn't valid JSON.")}
    if(j&&j.app==="media-log"&&Array.isArray(j.items))return {backup:j.items};
    const lists=Array.isArray(j)?[["",j]]:Object.entries(j||{}).filter(([,v])=>Array.isArray(v));
    if(lists.some(([,a])=>a.slice(0,50).some(o=>o&&typeof o==="object"&&typeof o.title==="string"&&(Array.isArray(o.seasons)||/^(tv|movie)$/.test(o.type)&&("tmdb" in o||"imdb" in o)))))return sofaTable(lists,name);
    const arr=Array.isArray(j)?j:Object.values(j||{}).find(Array.isArray);
    if(!arr||!arr.length||typeof arr[0]!=="object")throw new Error("Couldn't find a list of entries in that file.");
    const head=[...new Set(arr.slice(0,MAXROWS).flatMap(o=>Object.keys(o||{})))].slice(0,40);
    return {name,head,rows:arr.slice(0,MAXROWS).map(o=>head.map(h=>{const v=o&&o[h];return v==null?"":typeof v==="object"?(Array.isArray(v)?v.join(", "):JSON.stringify(v)):String(v)}))};
  }
  return tableFromRows(parseDelimited(text),name);
}
function tableFromRows(rows,name){
  rows=rows.map(r=>r.map(c=>c==null?"":String(c))).filter(r=>r.some(c=>c.trim()));
  if(!rows.length)throw new Error("There's nothing to import.");
  const known=rows[0].some(h=>FIELDS.some(f=>[].concat(f[2],f[3]).some(re=>re.test(norm(h)))));
  if(rows[0].length===1&&!known){ /* a plain list of titles */
    return {name,head:["Title"],rows:rows.map(r=>[String(r[0]).replace(/^\s*(?:[-*•·▪◦☐☑✓✔]|\d+[.)])\s+/,"").trim()]).filter(r=>r[0])};
  }
  if(!known&&rows[0].length>1)return {name,head:rows[0].map((h,i)=>"Column "+(i+1)+(String(h).trim()?" (e.g. "+String(h).trim().slice(0,24)+")":"")),rows,guess:true};
  return {name,head:rows[0].map((h,i)=>String(h).trim()||"Column "+(i+1)),rows:rows.slice(1)};
}
const statusOf=v=>{v=norm(v);if(!v)return null;
  if(/want|watchlist|wishlist|to (watch|read|play|listen)|plan|backlog|queue|later|not started|unwatched|unread/.test(v))return "want";
  if(/drop|abandon|dnf|did not finish|gave up|quit/.test(v))return "drop";
  if(/(watching|reading|playing|listening|in progress|current|started|ongoing|paused|on hold)/.test(v))return "doing";
  if(/watched|read|played|finish|complete|done|seen|beaten|yes|true|✓|✔/.test(v))return "done";
  return null};
const typeOf=v=>{v=norm(v);if(!v)return null;
  if(/podcast/.test(v))return "pod";if(/(tv|show|series|season|episode|anime)/.test(v))return "show";
  if(/(film|movie|documentary)/.test(v))return "film";if(/(manga|manhwa|manhua)/.test(v))return "manga";if(/(book|novel|comic|audiobook)/.test(v))return "book";
  if(/game/.test(v))return "game";return "other"};
function ratingOf(v,scale){
  v=String(v||"").trim();if(!v)return 0;
  if(/[★⭐]/.test(v))return toScore(Math.min(5,(v.match(/[★⭐]/g)||[]).length+(/½/.test(v)?.5:0))*2);
  const m=v.replace(",",".").match(/(\d+(?:\.\d+)?)\s*(?:\/\s*(\d+))?/);if(!m)return 0;
  const n=+m[1],of=m[2]?+m[2]:scale;if(!of||!n)return 0;
  return toScore(n/of*10);
}
const pad=n=>String(n).padStart(2,"0");
function dateOf(v,order){
  v=String(v||"").trim();if(!v)return "";
  let m=v.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/),y,mo,d;
  if(/^\d{5}(\.\d+)?$/.test(v)){const t=new Date(Date.UTC(1899,11,30)+Math.floor(+v)*864e5);y=t.getUTCFullYear();mo=t.getUTCMonth()+1;d=t.getUTCDate()} /* spreadsheet date serial */
  else if(m){y=+m[1];mo=+m[2];d=+m[3]}
  else if(m=v.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/)){y=+m[3];if(y<100)y+=y<70?2000:1900;[mo,d]=order==="dmy"?[+m[2],+m[1]]:[+m[1],+m[2]]}
  else if(/[a-z]{3}/i.test(v)&&!isNaN(Date.parse(v))){const t=new Date(v);y=t.getFullYear();mo=t.getMonth()+1;d=t.getDate()}
  else return "";
  if(mo<1||mo>12||d<1||d>31||y<1900||y>2100)return "";
  return y+"-"+pad(mo)+"-"+pad(d);
}
/* ---- .xlsx (Excel, Google Sheets, Numbers): a zip of XML files, read with the browser's own unzip and XML parser ---- */
async function unzip(buf){
  const u=new Uint8Array(buf),dv=new DataView(buf),files={};
  let e=-1;for(let i=u.length-22;i>=Math.max(0,u.length-65557);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error("That doesn't look like an .xlsx file.");
  let p=dv.getUint32(e+16,true);const n=dv.getUint16(e+10,true);let total=0;
  for(let k=0;k<n;k++){
    if(dv.getUint32(p,true)!==0x02014b50)throw new Error("That .xlsx file is damaged.");
    const method=dv.getUint16(p+10,true),csize=dv.getUint32(p+20,true),usize=dv.getUint32(p+24,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),off=dv.getUint32(p+42,true);
    const name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
    if(!/^(xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml))$/.test(name))continue;
    if((total+=usize)>60e6)throw new Error("That spreadsheet is too large.");
    const start=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true),data=u.subarray(start,start+csize);
    if(method===0)files[name]=new TextDecoder().decode(data);
    else if(method===8){
      if(typeof DecompressionStream==="undefined")throw new Error("This browser can't open .xlsx files. Update your phone, or use CSV.");
      const out=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer();
      if(out.byteLength>usize+1024)throw new Error("That .xlsx file is damaged.");
      files[name]=new TextDecoder().decode(out);
    }else throw new Error("That .xlsx file uses an unsupported format.");
  }
  return files;
}
const xml=t=>{const d=new DOMParser().parseFromString(t||"<x/>","application/xml");if(d.getElementsByTagName("parsererror").length)throw new Error("That .xlsx file is damaged.");return d};
const kids=(el,tag)=>[...el.getElementsByTagNameNS("*",tag)];
const colNum=ref=>{let n=0;for(const ch of String(ref).replace(/\d+$/,""))n=n*26+ch.charCodeAt(0)-64;return n-1};
async function readXlsx(buf){
  const f=await unzip(buf);
  if(!f["xl/workbook.xml"])throw new Error("That doesn't look like an .xlsx file.");
  const strings=kids(xml(f["xl/sharedStrings.xml"]),"si").map(si=>kids(si,"t").filter(t=>!t.parentNode||t.parentNode.localName!=="rPh").map(t=>t.textContent).join(""));
  const rels={};for(const r of kids(xml(f["xl/_rels/workbook.xml.rels"]),"Relationship"))rels[r.getAttribute("Id")]=r.getAttribute("Target");
  const sheets=[];
  for(const sh of kids(xml(f["xl/workbook.xml"]),"sheet")){
    const rid=sh.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships","id")||sh.getAttribute("r:id");
    let t=String(rels[rid]||"").replace(/^\//,"");if(!t)continue;if(!t.startsWith("xl/"))t="xl/"+t;
    if(!f[t])continue;
    const rows=[];
    for(const row of kids(xml(f[t]),"row")){
      const out=[];let next=0;
      for(const c of kids(row,"c")){
        const i=c.getAttribute("r")?colNum(c.getAttribute("r")):next;next=i+1;if(i>200)continue;
        const ty=c.getAttribute("t"),v=(kids(c,"v")[0]||{}).textContent||"";
        out[i]=ty==="s"?(strings[+v]??""):ty==="inlineStr"?kids(c,"t").map(t=>t.textContent).join(""):ty==="b"?(v==="1"?"TRUE":"FALSE"):ty==="e"?"":v;
      }
      rows.push(Array.from(out,x=>x??""));if(rows.length>MAXROWS)break;
    }
    if(rows.some(r=>r.some(c=>String(c).trim())))sheets.push({name:sh.getAttribute("name")||"Sheet",rows});
  }
  if(!sheets.length)throw new Error("That spreadsheet has no data.");
  return sheets;
}
const colOf=k=>{const v=$("im_"+k)&&$("im_"+k).value;return v===""||v==null?-1:+v};
function buildEntries(){
  const ci={};for(const f of FIELDS)ci[f[0]]=colOf(f[0]);
  const cell=(r,k)=>ci[k]>=0?String(r[ci[k]]??""):"";
  let scale=$("iscale").value;
  if(scale==="auto"){const mx=Math.max(0,...imp.rows.slice(0,2000).map(r=>parseFloat(cell(r,"r").replace(",","."))||0));scale=mx<=5?5:mx<=10?10:100}
  let order=$("idmy").value;
  if(order==="auto")order=imp.rows.some(r=>{const m=cell(r,"d").match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/);return m&&+m[1]>12})?"dmy":"mdy";
  const fixedType=$("itype").value,fixedSt=$("ist").value,now=Date.now();
  /* extra columns some trackers export (e.g. Sequel): show name, episode, and rated-on as a fallback date */
  const hx=re=>imp.head.findIndex((h,i)=>re.test(norm(h))&&!Object.values(ci).includes(i));
  const relCol=hx(/^(release date|released|original release date|release_date|first aired|publication date|published)$/),relYCol=hx(/^(release year|year|year released|original publication year|year published)$/);
  const imCol=hx(/^(imdb|imdb id|const)$/),showCol=hx(/^(show title|show name|series title|series name)$/),epCol=hx(/^(episode|episode number)$/),ratedCol=hx(/^(date rated|rated on|rated at)$/);
  const raw=(r,c)=>c>=0?String(r[c]??"").trim():"";
  let skipped=0;const left={};
  const list=imp.rows.map((r,i)=>{
    /* individual episodes and seasons are not separate entries */
    const rowType=typeOf(cell(r,"type"));
    const inSeries=!!SERIES[fixedType==="col"?rowType:fixedType];
    if(/\b(episode|season)s?\b/i.test(cell(r,"type"))||(!inSeries&&raw(r,epCol)&&raw(r,showCol))){skipped++;return null}
    let t=cell(r,"t").trim()||(inSeries?"":raw(r,showCol));if(!t)return null;
    let se=cell(r,"se").trim(),sn=cell(r,"sn").trim();
    if(inSeries&&!se&&raw(r,showCol)&&raw(r,showCol)!==t){se=raw(r,showCol);if(!sn)sn=raw(r,epCol)}
    /* Goodreads-style "Leviathan Wakes (The Expanse, #1)" */
    const gm=inSeries&&(fixedType==="col"?rowType:fixedType)==="book"&&t.match(/^(.+?)\s*\(([^()]+?),?\s*#\s*(\d+(?:\.\d+)?)\)\s*$/);
    if(gm){t=gm[1];if(!se)se=gm[2].trim();if(!sn)sn=gm[3]}
    const rt=ratingOf(cell(r,"r"),+scale),d=dateOf(cell(r,"d"),order)||dateOf(raw(r,ratedCol),order);
    const type=fixedType==="col"?(typeOf(cell(r,"type"))||"other"):fixedType;
    if(fixedType==="col"&&(!incl.has(type)||!OFFER.some(o=>o[0]===type))){left[type]=(left[type]||0)+1;return null}
    let st=fixedSt==="col"?statusOf(cell(r,"st")):fixedSt;
    if(!st)st=rt||d?"done":"want";
    return clean({t,type,st,s:rt,d:st==="done"?d:"",w:type==="show"&&imp.eps?imp.eps[i]:null,im:raw(r,imCol),rd:dateOf(raw(r,relCol),order)||(raw(r,relYCol).match(/^(1[89]|20)\d\d$/)||[""])[0],c:cell(r,"c"),n:cell(r,"n"),se:SERIES[type]?se:"",sn:SERIES[type]?sn.replace(/^#/,""):"",at:now-i,up:now-i});
  }).filter(Boolean);
  return {list,skipped,left};
}
function importPlan(){
  const {list:all,skipped,left}=buildEntries(),have=new Set([...items.values()].map(x=>x.t.toLowerCase()+"|"+x.type)),seen=new Set(),add=[];let dup=0;
  const byKey=new Map();for(const [id,x] of items){const k=x.t.toLowerCase()+"|"+x.type;if(!byKey.has(k))byKey.set(k,id)}
  const eps=new Map(); /* show id -> episodes in the file it doesn't have yet */
  for(const x of all){const k=x.t.toLowerCase()+"|"+x.type,k2=k+"|"+x.d;
    if($("iskip").checked&&have.has(k)&&x.type==="show"){const id=byKey.get(k),cur=items.get(id).w,nw=eps.get(id)||{};
      for(const [ek,v] of Object.entries(x.w))if(!(ek in cur))nw[ek]=v;if(Object.keys(nw).length)eps.set(id,nw)}
    if(($("iskip").checked&&have.has(k))||seen.has(k2)){dup++;continue}seen.add(k2);add.push(x)}
  /* optionally bring in the file's rating for titles already in the log (same title and type);
     if the file lists a title more than once, its latest-dated rating wins */
  const upd=new Map();
  if($("iupd").checked){
    const idx=new Map();for(const [id,x] of items){const k=x.t.toLowerCase()+"|"+x.type;if(!idx.has(k))idx.set(k,[]);idx.get(k).push(id)}
    for(const x of all){if(!x.s)continue;for(const id of idx.get(x.t.toLowerCase()+"|"+x.type)||[]){const p=upd.get(id);if(!p||(x.d||"")>=(p.d||""))upd.set(id,{s:x.s,d:x.d})}}
    for(const [id,u] of upd)if(items.get(id).s===u.s)upd.delete(id);
  }
  return {add,dup,skipped,left,upd,eps};
}
function drawImport(){
  const {add,dup,skipped,left,upd,eps}=importPlan();
  const byCol=$("itype").value==="col";$("iinc").classList.toggle("hide",!byCol);
  if(byCol){
    const ci=colOf("type"),n={};for(const r of imp.rows){const v=ci>=0?String(r[ci]??""):"";if(/\b(episode|season)s?\b/i.test(v))continue;const t=typeOf(v)||"other";n[t]=(n[t]||0)+1}
    $("iincl").innerHTML=OFFER.filter(t=>n[t[0]]).map(t=>`<label class="chk"><input type="checkbox" data-t="${t[0]}"${incl.has(t[0])?" checked":""}> ${esc(plural(t[1]))} (${n[t[0]]})</label>`).join("");
  }
  const leftN=Object.values(left||{}).reduce((a,b)=>a+b,0);
  $("iprev").innerHTML=add.slice(0,5).map(x=>`<div><b>${esc(x.t)}</b><br><small>${esc(label(x.type))}${x.se?" · "+esc(x.se)+(x.sn?" #"+esc(x.sn):""):""} · ${ST[x.st]}${x.s?" · "+score(x.s)+outOf(x.type).replace(/ /g,""):""}${x.d?" · "+esc(x.d):""}${Object.keys(x.w).length?" · "+Object.keys(x.w).length+" episodes watched":""}${x.c?" · "+esc(x.c):""}${x.n?" · "+esc(x.n.slice(0,60)):""}</small></div>`).join("")||"<div>Nothing to import with these settings.</div>";
  const ups=[...upd].slice(0,5).map(([id,u])=>{const x=items.get(id);return `<div><b>${esc(x.t)}</b><br><small>Rating ${x.s?score(x.s):"none"} → ${score(u.s)}</small></div>`}).join("");
  const epl=[...eps].slice(0,5).map(([id,nw])=>`<div><b>${esc(items.get(id).t)}</b><br><small>+${Object.keys(nw).length} watched ${Object.keys(nw).length===1?"episode":"episodes"}</small></div>`).join("");
  if(ups||epl)$("iprev").innerHTML=(add.length?$("iprev").innerHTML:"")+ups+epl;
  const epN=[...eps.values()].reduce((n,o)=>n+Object.keys(o).length,0);
  const parts=[];if(add.length)parts.push("Import "+add.length+(add.length===1?" entry":" entries"));if(upd.size)parts.push((parts.length?"update ":"Update ")+upd.size+(upd.size===1?" rating":" ratings"));if(eps.size)parts.push((parts.length?"add ":"Add ")+epN+(epN===1?" episode":" episodes")+" to "+eps.size+(eps.size===1?" show":" shows"));
  $("igo").textContent=parts.join(" · ")||"Import";$("igo").disabled=!parts.length;
  $("ifound").textContent=imp.rows.length+(imp.rows.length===1?" row":" rows")+" found"+(imp.name?" in "+imp.name:"")+(dup?" · "+dup+" already in your log or repeated, will be skipped":"")+(skipped?" · "+skipped+(skipped===1?" episode or season row":" episode or season rows")+" left out":"")+(leftN?" · "+leftN+" in unticked or removed categories, left out":"")+(upd.size?" · "+upd.size+(upd.size===1?" rating":" ratings")+" will be updated":"")+".";
}
function showMapping(){
  const opts=sel=>'<option value="">Not in file</option>'+imp.head.map((h,i)=>`<option value="${i}"${i===sel?" selected":""}>${esc(h)}</option>`).join("");
  const used=new Set();
  $("imap").innerHTML=FIELDS.map(([k,lab,re])=>{let sel=pickCol(imp.head,FIELDS.find(f=>f[0]===k),used);if(k==="t"&&sel<0&&(imp.head.length===1||imp.guess))sel=0;if(sel>=0)used.add(sel);return `<label>${lab}<select id="im_${k}">${opts(sel)}</select></label>`}).join("");
  const hasType=colOf("type")>=0,hasSt=colOf("st")>=0,hasRate=colOf("r")>=0||colOf("d")>=0;
  const wl=/watch ?list|wish ?list|to ?watch|to ?read|backlog|want/i.test(imp.name||"");
  $("itype").innerHTML=(hasType?'<option value="col">From file</option>':"")+OFFER.map(t=>`<option value="${t[0]}"${t[0]==="film"?" selected":""}>All ${esc(plural(t[1].toLowerCase().replace("tv ","TV ")))}</option>`).join("").replace("All others","All other");
  if(hasType)$("itype").value="col";
  $("ist").innerHTML=(hasSt?'<option value="col">From file</option>':"")+Object.entries(ST).map(([k,v])=>`<option value="${k}">${v}</option>`).join("");
  $("ist").value=hasSt?"col":wl||!hasRate?"want":"done";
  $("is1").classList.add("hide");$("is2").classList.remove("hide");drawImport();
}
let sheetList=null;
function useSheets(sheets,name){
  sheetList=sheets;
  const pickSheet=i=>{const t=tableFromRows(sheets[i].rows,name+(sheets.length>1?" · "+sheets[i].name:""));if(!t.rows.length)throw new Error("No rows found under the header.");imp=t;showMapping();
    $("isheetw").classList.toggle("hide",sheets.length<2);$("isheet").innerHTML=sheets.map((s,j)=>`<option value="${j}"${j===i?" selected":""}>${esc(s.name)}</option>`).join("")};
  pickSheet(0);
  $("isheet").onchange=()=>{try{pickSheet(+$("isheet").value)}catch(e){toast(e.message)}};
}
function readImport(text,name){
  sheetList=null;$("isheetw").classList.add("hide");
  $("ierr").classList.add("hide");
  try{
    const t=toTable(text,name);
    if(t.backup){restoreBackup(t.backup);return}
    if(!t.rows.length)throw new Error("No rows found under the header.");
    imp=t;showMapping();
  }catch(e){$("ierr").textContent=e.message||"Couldn't read that.";$("ierr").classList.remove("hide")}
}
async function restoreBackup(arr){
  const rows=[];
  for(const r of arr.slice(0,MAXROWS)){const id=/^[\w-]{8,64}$/.test(r.id||"")?r.id:newId();const x=clean(r);if(x.t)rows.push({id,...x})}
  try{await dbPutMany(rows)}catch(e){toast(saveErr(e),null,8000);return}
  for(const r of rows){const{id,...x}=r;items.set(id,x)}
  $("idlg").close();render();showBackup();toast("Restored "+rows.length+(rows.length===1?" entry":" entries")+" from backup");
}
/* ---- past imports: list them and delete everything one created ---- */
let importLog=[],groups=[],pendingDel=null;
function importGroups(){
  const tagged=new Map(),loose=[];
  for(const [id,x] of items){if(x.ib){if(!tagged.has(x.ib))tagged.set(x.ib,[]);tagged.get(x.ib).push(id)}else loose.push([id,x])}
  const out=[...tagged].map(([ib,ids])=>{const l=importLog.find(l=>l.id===ib);return {ib,ids,name:l?l.name:"",at:l?l.at:Math.max(...ids.map(id=>items.get(id).at))}});
  /* imports from before this was recorded: an import saves its entries within moments of each other,
     which nobody does by hand, so entries created less than 3 seconds apart are grouped */
  loose.sort((a,b)=>b[1].at-a[1].at);let cur=[];
  const flush=()=>{if(cur.length>=2)out.push({ids:cur.map(e=>e[0]),name:"",at:cur[0][1].at,guess:true});cur=[]};
  for(const e of loose){if(cur.length&&cur[cur.length-1][1].at-e[1].at>3000)flush();cur.push(e)}flush();
  return out.sort((a,b)=>b.at-a.at);
}
function drawImports(){
  groups=importGroups();
  $("imps").innerHTML=groups.length?groups.map((g,i)=>{
    const xs=g.ids.map(id=>items.get(id)).sort((a,b)=>b.at-a.at),edited=xs.filter(x=>x.up!==x.at).length;
    const when=new Date(g.at).toLocaleString([], {dateStyle:"medium",timeStyle:"short"});
    return `<div class="imp"><div><b>${esc(g.name||"Earlier import")}</b><small>${esc(when)} · ${g.ids.length} ${g.ids.length===1?"entry":"entries"}${edited?` · ${edited} edited since`:""}</small><small>${esc(xs.slice(0,3).map(x=>x.t).join(", "))}${xs.length>3?"…":""}</small></div><button class="btn del" type="button" data-g="${i}">Delete</button></div>`}).join("")
    :'<p class="src">No imported entries.</p>';
}
$("imps").onclick=e=>{
  const b=e.target.closest("button[data-g]");if(!b)return;const g=groups[+b.dataset.g];if(!g)return;
  const xs=g.ids.map(id=>items.get(id)),edited=xs.filter(x=>x.up!==x.at).length;
  pendingDel=g;
  $("ctext").textContent="Delete all "+g.ids.length+(g.ids.length===1?" entry":" entries")+" from "+(g.name?"“"+g.name+"”":"this import")+"?"+(edited?" This includes "+edited+" you've edited since.":"")+" Entries already in your log before this import are not touched. You can undo right after.";
  $("cgo").textContent="Delete "+g.ids.length+(g.ids.length===1?" entry":" entries");
  $("cdlg").showModal();
};
$("cx").onclick=()=>{pendingDel=null;$("cdlg").close()};
$("cgo").onclick=async()=>{
  const g=pendingDel;pendingDel=null;$("cdlg").close();if(!g)return;
  const gone=g.ids.map(id=>({id,...items.get(id)})),log=importLog.slice();
  try{await tx("items","readwrite",s=>{for(const r of gone)s.delete(r.id)})}catch(e){toast("Could not delete");return}
  for(const r of gone)items.delete(r.id);
  if(g.ib){importLog=importLog.filter(l=>l.id!==g.ib);metaSet("imports",importLog).catch(()=>{})}
  $("sdlg").close();render();showBackup();
  toast("Deleted "+gone.length+(gone.length===1?" entry":" entries"),async()=>{
    try{await dbPutMany(gone)}catch(e){toast("Could not restore");return}
    for(const r of gone){const{id,...x}=r;items.set(id,x)}importLog=log;metaSet("imports",importLog).catch(()=>{});render();showBackup();
  },12000);
};
$("set").onclick=()=>{showWpSettings();showGbSettings();showBackup();drawImports();showPosterStats();showDupCount();rfStat();$("sdlg").showModal()};
$("sx").onclick=()=>$("sdlg").close();
$("imp").onclick=()=>{$("sdlg").close();imp=null;$("iupd").checked=false;$("ipaste").value="";$("ierr").classList.add("hide");$("is2").classList.add("hide");$("is1").classList.remove("hide");$("idlg").showModal()};
$("ix").onclick=()=>$("idlg").close();
$("iback").onclick=()=>{$("is2").classList.add("hide");$("is1").classList.remove("hide")};
$("ifile").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f)return;
  if(f.size>10e6){$("ierr").textContent="That file is over 10 MB.";$("ierr").classList.remove("hide");return}
  const buf=await f.arrayBuffer(),head=new Uint8Array(buf.slice(0,8));
  if(head[0]===0x50&&head[1]===0x4b){ /* zip: .xlsx */
    $("ierr").classList.add("hide");
    try{const sheets=await readXlsx(buf);useSheets(sheets,f.name)}
    catch(err){$("ierr").textContent=err.message||"Couldn't read that spreadsheet.";$("ierr").classList.remove("hide")}
    return;
  }
  if(head[0]===0xd0&&head[1]===0xcf){$("ierr").textContent="That's an old-style .xls file. Save it as .xlsx or CSV and try again.";$("ierr").classList.remove("hide");return}
  if(/\.(numbers|ods)$/i.test(f.name)){$("ierr").textContent="Export it as .xlsx or CSV first.";$("ierr").classList.remove("hide");return}
  readImport(new TextDecoder().decode(buf),f.name);
};
$("inext").onclick=()=>readImport($("ipaste").value,"");
$("is2").addEventListener("change",e=>{if(e.target.dataset&&e.target.dataset.t){const set=imp&&imp.sofa?sofaExcl:excl;e.target.checked?set.delete(e.target.dataset.t):set.add(e.target.dataset.t);if(set===excl)metaSet("importExclude",[...excl]).catch(()=>{})}if(e.target.id&&e.target.id.startsWith("im_"))showTypeStatusOptions();drawImport()});
function showTypeStatusOptions(){
  const t=$("itype").value,s=$("ist").value,hasType=colOf("type")>=0,hasSt=colOf("st")>=0;
  const tOpts=(hasType?'<option value="col">From file</option>':"")+OFFER.map(x=>`<option value="${x[0]}">All ${esc(plural(x[1].toLowerCase().replace("tv ","TV ")))}</option>`).join("").replace("All others","All other");
  $("itype").innerHTML=tOpts;$("itype").value=[...$("itype").options].some(o=>o.value===t)?t:(hasType?"col":"film");
  $("ist").innerHTML=(hasSt?'<option value="col">From file</option>':"")+Object.entries(ST).map(([k,v])=>`<option value="${k}">${v}</option>`).join("");
  $("ist").value=[...$("ist").options].some(o=>o.value===s)?s:(hasSt?"col":"done");
}
$("igo").onclick=async()=>{
  const {add,upd,eps}=importPlan();if(!add.length&&!upd.size&&!eps.size)return;
  const ib=newId(),now=Date.now(),rows=add.map(x=>({id:newId(),...x,ib}));
  const ch=new Map();for(const [id,u] of upd)ch.set(id,{...items.get(id),s:u.s,up:now});
  for(const [id,nw] of eps){const c=ch.get(id)||{...items.get(id),up:now};c.w={...c.w,...nw};if(c.st==="want")c.st="doing";ch.set(id,c)}
  const before=[...ch.keys()].map(id=>({id,...items.get(id)}));
  const changed=[...ch].map(([id,x])=>({id,...x}));
  $("igo").disabled=true;
  try{await dbPutMany(rows.concat(changed))}catch(e){toast(saveErr(e),null,8000);$("igo").disabled=false;return}
  for(const r of rows.concat(changed)){const{id,...x}=r;items.set(id,x)}
  queueTv(rows.concat(changed).filter(r=>r.type==="show"&&!(r.tv&&r.tv.id)).map(r=>r.id));
  queuePosters(rows.filter(r=>r.type!=="show").map(r=>r.id));
  if(rows.length){importLog.unshift({id:ib,name:cut(imp.name||"Pasted list",120),at:now});importLog=importLog.slice(0,200);metaSet("imports",importLog).catch(()=>{})}
  $("idlg").close();render();showBackup();
  const msg=[];if(rows.length)msg.push("Imported "+rows.length+(rows.length===1?" entry":" entries"));if(upd.size)msg.push((msg.length?"updated ":"Updated ")+upd.size+(upd.size===1?" rating":" ratings"));if(eps.size)msg.push((msg.length?"added episodes to ":"Added episodes to ")+eps.size+(eps.size===1?" show":" shows"));
  toast(msg.join(", "),async()=>{
    for(const r of rows)items.delete(r.id);for(const r of before){const{id,...x}=r;items.set(id,x)}render();
    try{await tx("items","readwrite",s=>{for(const r of rows)s.delete(r.id);for(const r of before)s.put(r)})}catch(e){}
    showBackup();
  });
};

/* ---- a tap on a service opens a search for the title there (TMDB gives no direct links) ---- */
const SVC=[
  [/amazon channel/,q=>"https://www.primevideo.com/search?phrase="+q], /* channels play inside the Prime Video or Apple TV app */
  [/apple tv channel/,q=>"https://tv.apple.com/search?term="+q],
  [/netflix/,q=>"https://www.netflix.com/search?q="+q],
  [/disney/,q=>"https://www.disneyplus.com/search?q="+q],
  [/hulu/,q=>"https://www.hulu.com/search?q="+q],
  [/\bhbo\b|^max\b/,q=>"https://play.max.com/search?q="+q],
  [/amazon|prime video/,q=>"https://www.primevideo.com/search?phrase="+q],
  [/apple tv/,q=>"https://tv.apple.com/search?term="+q],
  [/peacock/,q=>"https://www.peacocktv.com/search?q="+q],
  [/paramount/,q=>"https://www.paramountplus.com/search/?q="+q],
  [/youtube/,q=>"https://www.youtube.com/results?search_query="+q],
  [/google play/,q=>"https://play.google.com/store/search?c=movies&q="+q],
  [/crunchyroll/,q=>"https://www.crunchyroll.com/search?q="+q],
  [/tubi/,q=>"https://tubitv.com/search/"+q]];
const svcUrl=(name,title)=>{const n=String(name).toLowerCase();for(const [re,f] of SVC)if(re.test(n))return f(encodeURIComponent(title));return ""};
/* on a phone, try the service's own app first; these app links aren't documented by the services,
   so if the app doesn't open within a moment (not installed, or link not understood) the website opens instead */
const APPS=[
  [/amazon channel|amazon|prime video/,q=>"aiv://aiv/search?phrase="+q],
  [/apple tv/,q=>"videos://"],
  [/netflix/,q=>"nflx://www.netflix.com/search?q="+q],
  [/disney/,q=>"disneyplus://"],
  [/hulu/,q=>"hulu://"],
  [/\bhbo\b|^max\b/,q=>"hbomax://"],
  [/peacock/,q=>"peacock://"],
  [/paramount/,q=>"pplus://"],
  [/youtube/,q=>"youtube://www.youtube.com/results?search_query="+q],
  [/crunchyroll/,q=>"crunchyroll://"]];
const onPhone=/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&/Macintosh/.test(navigator.userAgent));
const appUrl=(name,title)=>{if(!onPhone)return "";const n=String(name).toLowerCase();for(const [re,f] of APPS)if(re.test(n))return f(encodeURIComponent(title));return ""};
document.addEventListener("click",e=>{const a=e.target.closest&&e.target.closest("a[data-app]");if(!a||e.defaultPrevented)return;
  e.preventDefault();const web=a.href;let gone=false;
  const left=()=>{if(document.visibilityState==="hidden")gone=true};
  document.addEventListener("visibilitychange",left);addEventListener("pagehide",left);addEventListener("blur",left,{once:true});
  location.href=a.dataset.app;
  setTimeout(()=>{document.removeEventListener("visibilitychange",left);removeEventListener("pagehide",left);
    if(gone||document.visibilityState!=="visible")return;
    /* the Home Screen app shows outside sites in a sheet you close with Done; in Safari, keep SuperTrack open in its tab */
    if(matchMedia("(display-mode: standalone)").matches||navigator.standalone)location.href=web;else{const w=window.open(web,"_blank");if(w)w.opener=null;else location.href=web}},1400)});
const svcChip=(name,title,inner,fallback)=>{const u=svcUrl(name,title)||fallback||"",ap=svcUrl(name,title)&&appUrl(name,title);
  return u?`<a class="wpc" href="${esc(u)}"${ap?` data-app="${esc(ap)}"`:""} target="_blank" rel="noopener noreferrer" aria-label="${esc((svcUrl(name,title)?"Search "+name+" for ":"Where to watch ")+title)}">${inner}<span class="go" aria-hidden="true">↗</span></a>`:`<span class="wpc">${inner}</span>`};

/* ---- first released on: the streaming service or TV network TVmaze lists for the show ---- */
const ccName=c=>{try{return new Intl.DisplayNames([navigator.language||"en"],{type:"region"}).of(c)}catch(e){return c}};
function drawWp(x,tv){
  const el=$("ewp");if(!tv){el.innerHTML="";return}
  const rows=[];
  if(tv.v>=2){if(tv.web)rows.push(["Streaming on",tv.web,1]);if(tv.nw)rows.push(["TV network",tv.nw+(tv.nwc?" · "+ccName(tv.nwc):"")])}
  else if(tv.net)rows.push(["Released on",tv.net]);
  let site="";try{if(tv.site){const u=new URL(tv.site);if(/^https?:$/.test(u.protocol))site=u.href}}catch(e){}
  el.innerHTML='<h3>'+(wKey?'First released on':'Where to watch')+'</h3>'+(rows.length?rows.map(r=>`<div class="wpr"><small>${esc(r[0])}</small><div class="wpg">${r[2]?svcChip(r[1],x.t,esc(r[1])):`<span class="wpc">${esc(r[1])}</span>`}</div></div>`).join(""):'<p class="src">TVmaze doesn\'t list a network or streaming service for this show.</p>')
    +`<p class="src">From TVmaze: where the show was first released.${wKey?"":" It may also stream elsewhere in your country."}${tv.v<2?" Updating details…":""}${site?` · <a class="lnk" href="${esc(site)}" target="_blank" rel="noopener noreferrer">Official site</a>`:""}</p>`}

/* ---- where to watch: TMDB (data by JustWatch), only for shows you open ---- */
let wKey="",wCC="",wErr="";const wBusy=new Set();
const WCC=["US","CA","GB","IE","AU","NZ","DE","AT","CH","FR","BE","NL","LU","ES","PT","IT","SE","NO","DK","FI","IS","PL","CZ","HU","RO","GR","TR","IL","AE","SA","IN","JP","KR","TW","HK","SG","MY","PH","ID","TH","ZA","NG","BR","MX","AR","CL","CO","PE"];
const defCC=()=>{const m=(navigator.language||"").match(/-([a-z]{2})\b/i),c=m?m[1].toUpperCase():"US";return WCC.includes(c)?c:"US"};
const keyKind=k=>/^[a-f0-9]{32}$/i.test(k)?"v3":/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(k)?"v4":"";
async function tmdb(path,key=wKey){
  const v4=keyKind(key)==="v4";
  const u="https://api.themoviedb.org/3"+path+(v4?"":(path.includes("?")?"&":"?")+"api_key="+encodeURIComponent(key));
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);
  try{const r=await fetch(u,{headers:v4?{Authorization:"Bearer "+key,Accept:"application/json"}:{Accept:"application/json"},signal:ctl.signal,credentials:"omit",referrerPolicy:"no-referrer"});
    if(r.status===401)throw new Error("badkey");if(!r.ok)throw new Error("http");return await r.json()}
  finally{clearTimeout(tm)}}
const WPT={show:"tv",film:"movie"}; /* types that get where-to-watch, and TMDB's name for them */
async function tmdbId(x){
  if(x.wp&&x.wp.id)return x.wp.id;
  const k=WPT[x.type],im=x.im||(x.tv&&x.tv.imdb)||"";
  if(im){const j=await tmdb("/find/"+im+"?external_source=imdb_id");const r=j&&j[k+"_results"]&&j[k+"_results"][0];if(r&&r.id)return r.id}
  const yr=((x.tv&&x.tv.pr)||x.rd||"").slice(0,4),name=(x.tv&&x.tv.name)||x.t;
  const q="/search/"+k+"?query="+encodeURIComponent(name);
  let j=await tmdb(q+(yr?(k==="tv"?"&first_air_date_year=":"&year=")+yr:""));
  if(!(j&&j.results&&j.results.length)&&yr)j=await tmdb(q);
  const r=j&&j.results&&j.results[0];return r&&r.id?r.id:0}
const wpStale=x=>!x.wp||x.wp.c!==wCC||Date.now()-x.wp.at>3*864e5;
async function ensureWp(id,force){
  const x=items.get(id);if(!x||!WPT[x.type]||!wKey||wBusy.has(id))return;
  if(!force&&!wpStale(x))return;
  if(!navigator.onLine){wErr="offline";wpRedraw(id);return}
  wBusy.add(id);wErr="";wpRedraw(id);
  try{const tid=await tmdbId(force?{...x,wp:null}:x);let wp;
    if(!tid)wp={c:wCC,at:Date.now(),none:1};
    else{const j=await tmdb("/"+WPT[x.type]+"/"+tid+"/watch/providers"),res=(j&&j.results&&j.results[wCC])||{};
      const L=a=>(a||[]).slice().sort((p,q)=>(p.display_priority||0)-(q.display_priority||0)).map(p=>[p.provider_name,p.logo_path]);
      wp={id:tid,c:wCC,at:Date.now(),link:res.link||"",f:L(res.flatrate),fr:L((res.free||[]).concat(res.ads||[])),r:L(res.rent),b:L(res.buy)}}
    const cur=items.get(id);if(cur){const y=clean({...cur,wp});items.set(id,y);await put(id,y)}}
  catch(e){wErr=e.message==="badkey"?"badkey":navigator.onLine?"failed":"offline"}
  finally{wBusy.delete(id);wpRedraw(id)}}
function wpRedraw(id){if(/^(manga|book|game)$/.test((items.get(id)||{}).type))return;if(eid===id&&$("edlg").open)drawTm();if(edit===id&&$("dlg").open)drawTm(id,$("ftm"))}
function drawTm(id=eid,el=$("etm")){
  const x=items.get(id);if(!x||!WPT[x.type]){el.innerHTML="";return}
  const head='<h3>Where to watch</h3>';
  if(!wKey){el.innerHTML=head+'<p class="src">Add a free TMDB key in <button class="lnk" type="button" data-wp="set">Settings → Where to watch</button> to see where this streams.</p>';return}
  const wp=x.wp&&x.wp.c===wCC?x.wp:null,busy=wBusy.has(id);
  const err=wErr==="badkey"?'TMDB didn\'t accept your key. Check it in <button class="lnk" type="button" data-wp="set">Settings</button>.':wErr==="offline"?"You're offline.":wErr?"Couldn't reach TMDB.":"";
  if(!wp){el.innerHTML=head+`<p class="src">${busy?"Finding where to watch in "+esc(ccName(wCC))+"…":esc(err)+' <button class="lnk" type="button" data-wp="refresh">Look up</button>'}</p>`;return}
  if(wp.none){el.innerHTML=head+`<p class="src">TMDB didn't find this ${x.type==="film"?"movie":"show"}. ${err} <button class="lnk" type="button" data-wp="refresh">Try again</button></p>`;return}
  const chip=p=>svcChip(p[0],x.t,`${p[1]?`<img src="https://image.tmdb.org/t/p/w92${esc(p[1])}" alt="">`:""}${esc(p[0])}`,wp.link);
  const grp=(t,a)=>a.length?`<div class="wpr"><small>${t}</small><div class="wpg">${a.map(chip).join("")}</div></div>`:"";
  const any=wp.f.length+wp.fr.length+wp.r.length+wp.b.length;
  el.innerHTML=head+(any?grp("Stream",wp.f)+grp("Free",wp.fr)+grp("Rent",wp.r)+grp("Buy",wp.b):`<p class="src">Not streaming, rentable or for sale in ${esc(ccName(wCC))} right now.</p>`)
    +`<p class="src">${esc(ccName(wCC))} · from TMDB, data by JustWatch · updated ${esc(nice(new Date(wp.at).toISOString().slice(0,10)))}${busy?" · checking…":""} ${err?esc(err)+" ":""}<button class="lnk" type="button" data-wp="refresh">Refresh</button>${wp.link?` · <a class="lnk" href="${esc(wp.link)}" target="_blank" rel="noopener noreferrer">More on TMDB</a>`:""}</p>`}
for(const [box,dl,cur] of [["etm","edlg",()=>eid],["ftm","dlg",()=>edit]])$(box).addEventListener("click",e=>{const b=e.target.closest("[data-wp]");if(!b)return;
  if(b.dataset.wp==="ml"){ensureMl(cur(),true);return}
  if(b.dataset.wp==="bk"){ensureBk(cur(),true);return}
  if(b.dataset.wp==="gm"){ensureGm(cur(),true);return}
  if(b.dataset.wp==="refresh")ensureWp(cur(),true);
  else if(b.dataset.wp==="set"){$(dl).close();$("set").click();setTimeout(()=>$("wkey").focus(),100)}});
function showWpSettings(){$("wcc").innerHTML=WCC.map(c=>`<option value="${c}">${esc(ccName(c))}</option>`).join("");$("wcc").value=wCC;
  $("wkey").value=wKey;$("wclr").classList.toggle("hide",!wKey);$("wstat").textContent=wKey?"Key saved on this phone.":"No key yet."}
$("wsave").onclick=async()=>{const k=$("wkey").value.trim(),c=$("wcc").value;
  if(k&&!keyKind(k)){$("wstat").textContent="That doesn't look like a TMDB API key (32 letters and numbers) or read access token (a long code starting eyJ).";return}
  let note="";
  if(k&&k!==wKey&&navigator.onLine){$("wstat").textContent="Checking the key…";
    try{await tmdb("/configuration",k)}catch(e){if(e.message==="badkey"){$("wstat").textContent="TMDB didn't accept that key.";return}note=" Couldn't reach TMDB to check it."}}
  const changed=k!==wKey||c!==wCC;wKey=k;wCC=c;
  try{await metaSet("tmdbKey",wKey);await metaSet("tmdbCC",wCC)}catch(e){$("wstat").textContent="Could not save on this device";return}
  showWpSettings();$("wstat").textContent=(wKey?"Saved.":"Saved. Add a key to see where shows stream.")+note;if(changed)wErr=""};
function showGbSettings(){$("gkey").value=gKey;$("gclr").classList.toggle("hide",!gKey);$("gstat").textContent=gKey?"Key saved on this phone.":"No key: Google Books works until its shared daily limit runs out."}
$("gsave").onclick=async()=>{const k=$("gkey").value.trim();
  if(k&&!/^AIza[\w-]{35}$/.test(k)){$("gstat").textContent="That doesn't look like a Google API key (39 characters starting AIza).";return}
  let note="";
  if(k&&k!==gKey&&navigator.onLine){$("gstat").textContent="Checking the key…";
    try{const r=await fetch("https://www.googleapis.com/books/v1/volumes?maxResults=1&fields=totalItems&q=dune&key="+encodeURIComponent(k),{credentials:"omit",referrerPolicy:"no-referrer"});
      if(r.status===400||r.status===403){$("gstat").textContent="Google didn't accept that key. Check that the Books API is turned on for it and that it allows this website.";return}}catch(e){note=" Couldn't reach Google to check it."}}
  gKey=k;gNote="";try{await metaSet("gbKey",gKey)}catch(e){$("gstat").textContent="Could not save on this device";return}
  showGbSettings();$("gstat").textContent=(gKey?"Saved.":"Saved without a key.")+note};
$("gclr").onclick=async()=>{gKey="";try{await metaSet("gbKey","")}catch(e){}showGbSettings();$("gstat").textContent="Key removed from this phone."};
$("wclr").onclick=async()=>{wKey="";$("wkey").value="";try{await metaSet("tmdbKey","")}catch(e){}showWpSettings();$("wstat").textContent="Key removed from this phone."};

/* ---- where to read manga: official links AniList lists for the series ---- */
let mErr="";const mBusy=new Set();
const AQ="query($s:String){Media(search:$s,type:MANGA){id siteUrl title{romaji english native} externalLinks{site url type language isDisabled} bannerImage chapters volumes status}}";
async function anilist(title){
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);
  try{const r=await fetch("https://graphql.anilist.co",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({query:AQ,variables:{s:title}}),signal:ctl.signal,credentials:"omit",referrerPolicy:"no-referrer"});
    const j=await r.json().catch(()=>null);
    if(j&&j.errors&&j.errors.some(e=>e.status===404))return null;if(!r.ok)throw new Error(r.status===429?"busy":"http");return j&&j.data&&j.data.Media}
  finally{clearTimeout(tm)}}
const mlStale=x=>!x.ml||Date.now()-x.ml.at>7*864e5;
async function ensureMl(id,force){
  const x=items.get(id);if(!x||x.type!=="manga"||mBusy.has(id))return;
  if(!force&&!mlStale(x))return;
  if(!navigator.onLine){mErr="offline";if(edit===id&&$("dlg").open)drawMl(id);return}
  mBusy.add(id);mErr="";if(edit===id&&$("dlg").open)drawMl(id);
  try{const m=await anilist(x.t);let ml;
    if(!m)ml={at:Date.now(),none:1};
    else{const SOC=/twitter|^x$|facebook|instagram|youtube|tiktok|discord|reddit|bluesky|threads|weibo|pixiv/i;
      const l=(m.externalLinks||[]).filter(k=>k&&k.url&&!k.isDisabled&&k.type!=="SOCIAL"&&!SOC.test(k.site||"")).map(k=>[k.site,k.url,k.language||"",k.type==="STREAMING"?"R":"I"])
        .sort((a,b)=>(a[3]>b[3])-(a[3]<b[3])||(b[2]==="English")-(a[2]==="English"));
      ml={id:m.id,at:Date.now(),url:m.siteUrl||"",t:(m.title&&(m.title.english||m.title.romaji))||"",l,bn:BNHOST.test(m.bannerImage||"")?m.bannerImage:"",ch:+m.chapters||0,vo:+m.volumes||0,ast:String(m.status||"")}}
    const cur=items.get(id);if(cur){const y=clean({...cur,ml});items.set(id,y);await put(id,y);render();if(edit===id&&$("dlg").open)drawMc()}}
  catch(e){mErr=e.message==="busy"?"busy":navigator.onLine?"failed":"offline"}
  finally{mBusy.delete(id);if(edit===id&&$("dlg").open)drawMl(id);if(!bnBusy.has(id))ensureBn(id)}}
function drawMl(id){
  const x=items.get(id),el=$("ftm");if(!x||x.type!=="manga"){el.innerHTML="";return}
  const head='<h3>Where to read</h3>',ml=x.ml,busy=mBusy.has(id);
  const err=mErr==="offline"?"You're offline.":mErr==="busy"?"AniList is busy; try again in a minute.":mErr?"Couldn't reach AniList.":"";
  if(!ml){el.innerHTML=head+`<p class="src">${busy?"Finding where to read…":esc(err)+' <button class="lnk" type="button" data-wp="ml">Look up</button>'}</p>`;return}
  if(ml.none){el.innerHTML=head+`<p class="src">AniList didn't find this manga. ${esc(err)} <button class="lnk" type="button" data-wp="ml">Try again</button></p>`;return}
  const chip=k=>`<a class="wpc" href="${esc(k[1])}" target="_blank" rel="noopener noreferrer">${esc(k[0])}${k[2]&&k[2]!=="English"?` <small class="lang">${esc(k[2])}</small>`:""}<span class="go" aria-hidden="true">↗</span></a>`;
  const rd=ml.l.filter(k=>k[3]==="R"),inf=ml.l.filter(k=>k[3]==="I");
  const grp=(t,a)=>a.length?`<div class="wpr"><small>${t}</small><div class="wpg">${a.map(chip).join("")}</div></div>`:"";
  el.innerHTML=head+(rd.length||inf.length?grp("Read on",rd)+grp("Official sites",inf):'<p class="src">AniList doesn\'t list an official place to read this.</p>')
    +`<p class="src">From AniList${ml.t&&nameKey(ml.t)!==nameKey(x.t)?" (matched as “"+esc(ml.t)+"”)":""} · updated ${esc(nice(new Date(ml.at).toISOString().slice(0,10)))}${busy?" · checking…":""} ${err?esc(err)+" ":""}<button class="lnk" type="button" data-wp="ml">Refresh</button>${ml.url?` · <a class="lnk" href="${esc(ml.url)}" target="_blank" rel="noopener noreferrer">AniList page</a>`:""}</p>`}

/* ---- where to read books: Open Library for free reading or borrowing, plus store searches ---- */
let bErr="";const bBusy=new Set();
const BSTORE=[["Kindle",q=>"https://www.amazon.com/s?i=digital-text&k="+q],["Nook",q=>"https://www.barnesandnoble.com/s/"+q],["Apple Books",q=>"https://books.apple.com/us/search?term="+q],["Kobo",q=>"https://www.kobo.com/search?query="+q],
  ["Google Play Books",q=>"https://play.google.com/store/search?c=books&q="+q],["Libby / OverDrive (library)",q=>"https://www.overdrive.com/search?q="+q],["Audible",q=>"https://www.audible.com/search?keywords="+q]];
const bkStale=x=>!x.bk||Date.now()-x.bk.at>30*864e5;
async function ensureBk(id,force){
  const x=items.get(id);if(!x||x.type!=="book"||bBusy.has(id))return;
  if(!force&&!bkStale(x))return;
  if(!navigator.onLine){bErr="offline";if(edit===id&&$("dlg").open)drawBk(id);return}
  bBusy.add(id);bErr="";if(edit===id&&$("dlg").open)drawBk(id);
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);
  try{const u="https://openlibrary.org/search.json?limit=5&fields=key,title,author_name,ebook_access,ia,lending_edition_s&title="+encodeURIComponent(x.t)+(x.c?"&author="+encodeURIComponent(x.c):"");
    const r=await fetch(u,{signal:ctl.signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("http");const j=await r.json();
    const docs=(j&&j.docs)||[],want=nameKey(x.t);
    const d=docs.find(d=>nameKey(d.title)===want&&(d.ebook_access==="public"||d.ebook_access==="borrowable"))||docs.find(d=>nameKey(d.title)===want)||docs[0];
    const bk=d?{at:Date.now(),key:d.key,t:d.title||"",acc:d.ebook_access||"",ia:(d.ia||[])[0]||"",le:d.lending_edition_s||""}:{at:Date.now(),none:1};
    const cur=items.get(id);if(cur){const y=clean({...cur,bk});items.set(id,y);await put(id,y)}}
  catch(e){bErr=navigator.onLine?"failed":"offline"}
  finally{clearTimeout(tm);bBusy.delete(id);if(edit===id&&$("dlg").open)drawBk(id)}}
function drawBk(id){
  const x=items.get(id),el=$("ftm");if(!x||x.type!=="book"){el.innerHTML="";return}
  const bk=x.bk,busy=bBusy.has(id),q=encodeURIComponent((x.t+" "+(x.c||"")).trim());
  const a=(t,u,sub)=>`<a class="wpc" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}${sub?` <small class="lang">${esc(sub)}</small>`:""}<span class="go" aria-hidden="true">↗</span></a>`;
  const err=bErr==="offline"?"You're offline.":bErr?"Couldn't reach Open Library.":"";
  let free="";
  if(!bk)free=`<p class="src">${busy?"Checking Open Library for a free copy…":esc(err)+' <button class="lnk" type="button" data-wp="bk">Check Open Library</button>'}</p>`;
  else if(bk.none)free=`<p class="src">Open Library didn't find this book. ${esc(err)} <button class="lnk" type="button" data-wp="bk">Try again</button></p>`;
  else{const page="https://openlibrary.org"+bk.key;
    const links=bk.acc==="public"?a("Read free",bk.ia?"https://archive.org/details/"+bk.ia:page,"Internet Archive"):bk.acc==="borrowable"?a("Borrow free",bk.le?"https://openlibrary.org/books/"+bk.le:page,"Open Library account"):"";
    free=(links?`<div class="wpr"><small>Free online</small><div class="wpg">${links}</div></div>`:'<p class="src">Not free to read or borrow online through Open Library.</p>')
      +`<p class="src">From Open Library${bk.t&&nameKey(bk.t)!==nameKey(x.t)?" (matched as “"+esc(bk.t)+"”)":""} · checked ${esc(nice(new Date(bk.at).toISOString().slice(0,10)))}${busy?" · checking…":""} ${err?esc(err)+" ":""}<button class="lnk" type="button" data-wp="bk">Refresh</button> · <a class="lnk" href="${esc(page)}" target="_blank" rel="noopener noreferrer">Open Library page</a></p>`}
  el.innerHTML='<h3>Where to read</h3>'+free+`<div class="wpr"><small>Search stores and libraries</small><div class="wpg">${BSTORE.map(([n,f])=>a(n,f(q))).join("")}</div></div><p class="src">Store buttons open a search there; nothing is sent until you tap one.</p>`}

/* ---- where to play games: platforms and store pages from Wikidata, plus store searches ---- */
let gErr="";const gBusy=new Set();
/* store pages are found by the name of the Wikidata property that holds the store's id, and its own link pattern */
const GSTORE=[["Steam",/^steam application id$/i],["PlayStation Store",/playstation store/i],["Xbox / Microsoft Store",/microsoft store|xbox (games )?store/i],["Nintendo eShop",/nintendo eshop/i],
  ["GOG",/^gog(\.com)? (application|game) id$/i],["Epic Games Store",/epic games store/i],["App Store",/^app store app id$/i],["Google Play",/google play( store)? app id/i],["itch.io",/itch\.io/i]];
const GSEARCH={"Steam":q=>"https://store.steampowered.com/search/?term="+q,"PlayStation Store":q=>"https://store.playstation.com/en-us/search/"+q,"Xbox / Microsoft Store":q=>"https://www.xbox.com/en-US/search/results/games?q="+q,
  "Nintendo eShop":q=>"https://www.nintendo.com/us/search/?q="+q,"GOG":q=>"https://www.gog.com/en/games?query="+q,"Epic Games Store":q=>"https://store.epicgames.com/en-US/browse?q="+q,"Google Play":q=>"https://play.google.com/store/search?c=apps&q="+q};
async function wd(params){
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);
  try{const r=await fetch("https://www.wikidata.org/w/api.php?format=json&origin=*&"+params,{signal:ctl.signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("http");return await r.json()}
  finally{clearTimeout(tm)}}
const wdl=e=>(e&&e.labels&&e.labels.en&&e.labels.en.value)||"";
const gmStale=x=>!x.gm||Date.now()-x.gm.at>30*864e5;
async function ensureGm(id,force){
  const x=items.get(id);if(!x||x.type!=="game"||gBusy.has(id))return;
  if(!force&&!gmStale(x))return;
  if(!navigator.onLine){gErr="offline";if(edit===id&&$("dlg").open)drawGm(id);return}
  gBusy.add(id);gErr="";if(edit===id&&$("dlg").open)drawGm(id);
  try{let gm={at:Date.now(),none:1};
    const sr=await wd("action=wbsearchentities&type=item&language=en&uselang=en&limit=8&search="+encodeURIComponent(x.t));
    const isGame=r=>/video game|computer game|mobile game/i.test(r.description||"")&&!/series|franchise|character|genre|company|developer|engine|soundtrack|film|novel/i.test(r.description||"");
    const want=nameKey(x.t),hits=((sr&&sr.search)||[]).filter(isGame);
    const hit=hits.find(r=>nameKey(r.label)===want)||hits[0];
    if(hit){const ej=await wd("action=wbgetentities&props=labels|claims&languages=en&ids="+hit.id),e=ej&&ej.entities&&ej.entities[hit.id];
      const cl=(e&&e.claims)||{},val=c=>c&&c.mainsnak&&c.mainsnak.datavalue&&c.mainsnak.datavalue.value;
      const plats=(cl.P400||[]).map(val).filter(v=>v&&v.id).map(v=>v.id);
      const ext=Object.keys(cl).filter(k=>cl[k].some(c=>c.mainsnak&&c.mainsnak.datatype==="external-id")).slice(0,45);
      const ids=[...new Set(plats.concat(ext))].slice(0,50);
      const pj=ids.length?await wd("action=wbgetentities&props=labels|claims&languages=en&ids="+ids.join("|")):{entities:{}},pe=(pj&&pj.entities)||{};
      const st=[];
      for(const [name,re] of GSTORE){const pid=ext.find(k=>pe[k]&&re.test(wdl(pe[k])));if(!pid)continue;
        const fmt=val(((pe[pid].claims||{}).P1630||[])[0]),v=val(cl[pid][0]);
        if(typeof fmt==="string"&&typeof v==="string"&&/^https:\/\//.test(fmt))st.push([name,fmt.replace("$1",encodeURIComponent(v).replace(/%2F/g,"/"))])}
      gm={at:Date.now(),id:hit.id,t:wdl(e)||hit.label||"",pl:plats.map(k=>wdl(pe[k])).filter(Boolean),st}}
    const cur=items.get(id);if(cur){const y=clean({...cur,gm});items.set(id,y);await put(id,y)}}
  catch(e){gErr=navigator.onLine?"failed":"offline"}
  finally{gBusy.delete(id);if(edit===id&&$("dlg").open)drawGm(id);ensureBn(id)}}
function drawGm(id){
  const x=items.get(id),el=$("ftm");if(!x||x.type!=="game"){el.innerHTML="";return}
  const gm=x.gm,busy=gBusy.has(id),q=encodeURIComponent(x.t);
  const a=(t,u)=>`<a class="wpc" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}<span class="go" aria-hidden="true">↗</span></a>`;
  const grp=(t,h)=>h?`<div class="wpr"><small>${t}</small><div class="wpg">${h}</div></div>`:"";
  const err=gErr==="offline"?"You're offline.":gErr?"Couldn't reach Wikidata.":"";
  let top="";const have=new Set();
  if(!gm)top=`<p class="src">${busy?"Finding where to play…":esc(err)+' <button class="lnk" type="button" data-wp="gm">Look up</button>'}</p>`;
  else if(gm.none)top=`<p class="src">Wikidata didn't find this game. ${esc(err)} <button class="lnk" type="button" data-wp="gm">Try again</button></p>`;
  else{gm.st.forEach(s=>have.add(s[0]));
    top=grp("Platforms",gm.pl.map(p=>`<span class="wpc">${esc(p)}</span>`).join(""))+grp("Store pages",gm.st.map(s=>a(s[0],s[1])).join(""))
      +(gm.pl.length||gm.st.length?"":'<p class="src">Wikidata doesn\'t list platforms or stores for this game.</p>')
      +`<p class="src">From Wikidata${gm.t&&nameKey(gm.t)!==nameKey(x.t)?" (matched as “"+esc(gm.t)+"”)":""} · checked ${esc(nice(new Date(gm.at).toISOString().slice(0,10)))}${busy?" · checking…":""} ${err?esc(err)+" ":""}<button class="lnk" type="button" data-wp="gm">Refresh</button> · <a class="lnk" href="https://www.wikidata.org/wiki/${esc(gm.id)}" target="_blank" rel="noopener noreferrer">Wikidata page</a></p>`}
  const more=Object.entries(GSEARCH).filter(([n])=>!have.has(n)).map(([n,f])=>a(n,f(q))).join("");
  el.innerHTML='<h3>Where to play</h3>'+top+grp(have.size?"Search other stores":"Search stores",more)+'<p class="src">Search buttons open a search there; nothing is sent until you tap one.</p>'}

(async()=>{
  try{
    idb=await openDb();hookDb();
    wKey=String(await metaGet("tmdbKey").catch(()=>"")||"");wCC=String(await metaGet("tmdbCC").catch(()=>"")||"");if(!WCC.includes(wCC))wCC=defCC();
    gKey=String(await metaGet("gbKey").catch(()=>"")||"");if(!/^AIza[\w-]{35}$/.test(gKey))gKey="";
    const old=[];
    for(const r of await dbAll()){const{id,...x}=r;const c=clean(x);items.set(id,c);if(!("s" in r)||"r" in r||(c.s5&&!r.s5)||c.s!==r.s)old.push({id,...c})}
    if(old.length)dbPutMany(old).catch(()=>{}); /* save star ratings converted to 1–10 */
    ready=true;$("add").disabled=false;render();showBackup();setTimeout(checkNews,1200);setTimeout(queueMangaTotals,4000);
    finishCaughtUp();queueStale();document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"){if(!tvBusy)queueStale();if(!pBusy)queueAllPosters()}});window.addEventListener("online",()=>{if(!tvBusy)queueStale();if(!pBusy)queueAllPosters()});
    loadPosters().then(()=>{render();queueAllPosters()});
    metaGet("recs:show").then(v=>{if(v&&v.ver===2&&Array.isArray(v.l)&&+v.at>0)recs={at:+v.at,seeds:+v.seeds||0,used:(Array.isArray(v.used)?v.used:[]).slice(0,20).map(t=>String(t).slice(0,200)),l:v.l.filter(r=>r&&+r.id>0&&r.n).map(r=>({id:+r.id,n:String(r.n).slice(0,200),y:/^\d{4}(-\d{2}-\d{2})?$/.test(r.y||"")?r.y:"",p:/^\/[\w.-]{1,80}$/.test(r.p||"")?r.p:"",o:String(r.o||"").slice(0,400),v:+r.v||0,sc:+r.sc||0,why:(Array.isArray(r.why)?r.why:[]).slice(0,3).map(w=>[String(w[0]).slice(0,200),+w[1]||0])}))}}).catch(()=>{});
    metaGet("recHide").then(v=>{if(Array.isArray(v))recHide=new Set(v.map(Number).filter(n=>n>0))}).catch(()=>{});
    Promise.all([metaGet("newsOn"),metaGet("newsSince"),metaGet("newsSeen")].map(p=>p.catch(()=>null))).then(([on,si,se])=>{newsOn=on!==false;$("newson").checked=newsOn;
      const ok=o=>{const r={};if(o&&typeof o==="object")for(const [k,v] of Object.entries(o))if(isDay(v))r[k]=v;return r};newsSince=ok(si);newsSeen=ok(se);newsLoaded=true;
      if(newsOn){setTimeout(checkNews,1500);queueMr();queueRl()}});
    metaGet("dupIgnore").then(v=>{if(Array.isArray(v))dupIgnore=new Set(v.filter(x=>typeof x==="string"))}).catch(()=>{});
    metaGet("imports").then(v=>{if(Array.isArray(v))importLog=v.filter(l=>l&&typeof l.id==="string")}).catch(()=>{});
    Promise.all([metaGet("importExclude"),metaGet("importInclude")]).then(([ex,inc])=>{
      if(Array.isArray(ex))excl=new Set(ex);
      else if(Array.isArray(inc))excl=new Set(["film","show","book","game"].filter(t=>!inc.includes(t))); /* from the older saved choice */
    }).catch(()=>{});
  }catch(e){$("msg").textContent="This browser won't let the app store data (private browsing mode blocks it). Open it in a normal tab or from the home screen."}
  /* ask the browser not to clear the log when space runs low */
  try{if(navigator.storage&&navigator.storage.persist&&!(await navigator.storage.persisted()))await navigator.storage.persist()}catch(e){}
  if(!isApp&&isIOS&&!$("warn").dataset.moved){$("warn").textContent="You're in Safari, not the Home Screen app. On iPhone they keep separate entries: anything added here won't appear in the Home Screen app (and Safari may wipe it after a week). Open SuperTrack from your Home Screen instead. To move entries: Export backup here, then Import backup in the app.";$("warn").classList.remove("hide")}
})();
/* ---- updates: check whenever the app is opened or brought back, reload once a new version is ready ---- */
let updateReady=false;
function maybeReload(){if(updateReady&&!writing&&!$("dlg").open&&!$("idlg").open&&!$("sdlg").open&&!$("cdlg").open&&!$("edlg").open&&!$("rdlg").open&&!$("ddlg").open&&!tvBusy&&!pBusy){updateReady=false;location.reload()}}
/* the app's address changed: this copy runs from the phone's saved files */
const NEWURL="https://cwilcox13.github.io/SuperTrack/";
if(window.caches)caches.match("moved").then(r=>{if(!r)return;const w=$("warn");w.dataset.moved=1;
  w.textContent="SuperTrack has moved to "+NEWURL+" — this copy still works from your phone, but won't get updates. Open Settings → Export backup, then open the new address in Safari, add it to your Home Screen, and import the backup there.";
  w.classList.remove("hide")}).catch(()=>{});
if("serviceWorker" in navigator){
  let hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!hadController){hadController=true;return}updateReady=true;maybeReload()});
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(reg=>{
    const check=()=>reg.update().catch(()=>{});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")check()});
    addEventListener("pageshow",check);addEventListener("focus",check);
  }).catch(()=>{});
  $("dlg").addEventListener("close",()=>setTimeout(maybeReload,0));
  $("idlg").addEventListener("close",()=>setTimeout(maybeReload,0));
}
render();
}
