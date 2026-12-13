"use strict";
{
const VERSION="7";
const TYPES=[["film","Film","FLM"],["show","TV show","TV"],["book","Book","BK"],["game","Game","GM"],["pod","Podcast","POD"],["other","Other","…"],["music","Album","ALB",1]];
/* entries with a retired type (4th field) still show, but the type is no longer offered */
const OFFER=TYPES.filter(t=>!t[3]);
const typeOpts=cur=>TYPES.filter(t=>!t[3]||t[0]===cur).map(t=>`<option value="${t[0]}">${t[1]}</option>`).join("");
const ST={want:"Want to",doing:"In progress",done:"Finished",drop:"Dropped"};
const $=s=>document.getElementById(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const newId=()=>crypto.randomUUID?crypto.randomUUID():[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,"0")).join("");
const clean=o=>({
  t:String(o.t||"").trim().slice(0,200),
  type:TYPES.some(x=>x[0]===o.type)?o.type:"other",
  st:ST[o.st]?o.st:"want",
  r:Math.max(0,Math.min(5,Math.round((+o.r||0)*2)/2)),
  c:String(o.c||"").slice(0,120),
  d:/^\d{4}-\d{2}-\d{2}$/.test(o.d||"")?o.d:"",
  n:String(o.n||"").slice(0,4000),
  at:+o.at||Date.now(),
  up:+o.up||Date.now()
});

/* ---- on-device storage (IndexedDB) ---- */
let idb=null;
const openDb=()=>new Promise((res,rej)=>{
  const r=indexedDB.open("media-log",1);
  r.onupgradeneeded=()=>{r.result.createObjectStore("items",{keyPath:"id"});r.result.createObjectStore("meta")};
  r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
});
let writing=0;
const tx=(store,mode,fn)=>new Promise((res,rej)=>{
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
let items=new Map(),ftype="",edit=null,rating=0,undo=null,ready=false;

$("types").innerHTML=[["","All"]].concat(OFFER).map(t=>`<button class="chip" type="button" data-t="${t[0]}" aria-pressed="${t[0]===""}">${t[1]}</button>`).join("");
$("fy").innerHTML=typeOpts("");
$("rate").innerHTML=[1,2,3,4,5].map(i=>`<button type="button" data-i="${i}" aria-label="${i} star${i>1?"s":""}">★</button>`).join("")+'<output id="ro"></output>';

const stars=r=>r?"★".repeat(Math.floor(r))+(r%1?"½":""):"";
function drawRate(){
  for(const b of $("rate").querySelectorAll("button")){const i=+b.dataset.i;b.className=rating>=i?"on":rating>=i-.5?"half":""}
  $("ro").textContent=rating?rating+" / 5":"Not rated";
}
$("rate").onclick=e=>{const b=e.target.closest("button");if(!b)return;const i=+b.dataset.i;rating=rating===i?i-.5:rating===i-.5?0:i;drawRate()};

function render(){
  const q=$("q").value.trim().toLowerCase(),fs=$("fs").value,so=$("so").value;
  const a=[...items.entries()].filter(([,x])=>(!ftype||x.type===ftype)&&(!fs||x.st===fs)&&(!q||(x.t+" "+x.c+" "+x.n).toLowerCase().includes(q)));
  const cmp={upd:(a,b)=>b[1].up-a[1].up,rate:(a,b)=>b[1].r-a[1].r||b[1].up-a[1].up,date:(a,b)=>(b[1].d||"").localeCompare(a[1].d||""),az:(a,b)=>a[1].t.localeCompare(b[1].t)}[so];
  a.sort(cmp);
  $("list").innerHTML=a.slice(0,400).map(([id,x])=>{const T=TYPES.find(t=>t[0]===x.type);return `<div class="item" data-id="${esc(id)}" tabindex="0" role="button">
    <div class="tag" aria-hidden="true">${T[2]}</div><h2>${esc(x.t)}</h2>
    <div class="meta">${esc(T[1])} · ${ST[x.st]}${x.c?" · "+esc(x.c):""}${x.d&&x.st==="done"?" · "+esc(x.d):""} ${x.r?`<span class="stars" aria-label="${x.r} stars">${stars(x.r)}</span>`:""}</div>
    ${x.n?`<div class="note">${esc(x.n)}</div>`:""}</div>`}).join("");
  const all=[...items.values()],rated=all.filter(x=>x.r),yr=String(new Date().getFullYear());
  $("stats").innerHTML=[[all.length,"Entries"],[all.filter(x=>x.st==="done"&&x.d.startsWith(yr)).length,"Finished in "+yr],[rated.length?(rated.reduce((s,x)=>s+x.r,0)/rated.length).toFixed(1):"–","Average rating"],[all.filter(x=>x.st==="want").length,"On the list"]].map(s=>`<div><b>${s[0]}</b><span>${s[1]}</span></div>`).join("");
  if(ready){$("msg").textContent=items.size?"Nothing matches.":"Nothing logged yet. Tap + Add to log your first film, book or show.";$("msg").classList.toggle("hide",!!a.length)}
}
$("q").oninput=render;$("fs").onchange=render;$("so").onchange=render;
$("types").onclick=e=>{const b=e.target.closest(".chip");if(!b)return;ftype=b.dataset.t;for(const c of $("types").children)c.setAttribute("aria-pressed",c===b);render()};

function openForm(id){
  edit=id;const x=id?items.get(id):clean({type:"other",st:"done",d:today()});
  $("dt").textContent=id?"Edit entry":"Add entry";typeSetByHand=false;
  $("ft").value=x.t;$("fy").innerHTML=typeOpts(x.type);$("fy").value=x.type;$("fst").value=x.st;$("fc").value=x.c;$("fd").value=x.d;$("fn").value=x.n;rating=x.r;drawRate();
  $("fdel").classList.toggle("hide",!id);$("dlg").showModal();
}
$("add").onclick=()=>openForm(null);
$("list").onclick=e=>{const it=e.target.closest(".item");if(it)openForm(it.dataset.id)};
$("list").onkeydown=e=>{if(e.key==="Enter"||e.key===" "){const it=e.target.closest(".item");if(it){e.preventDefault();openForm(it.dataset.id)}}};
$("fx").onclick=()=>$("dlg").close();
$("fst").onchange=()=>{const done=$("fst").value==="done";if(done&&!$("fd").value)$("fd").value=today();if(!done&&$("fd").value===today())$("fd").value=""};

window.addEventListener("error",e=>toast("Error: "+(e.message||"unknown")));
window.addEventListener("unhandledrejection",e=>toast("Error: "+((e.reason&&e.reason.message)||e.reason||"unknown")));
function toast(m,fn){$("tm").textContent=m;undo=fn;$("tu").classList.toggle("hide",!fn);$("toast").style.display="flex";clearTimeout(toast.t);toast.t=setTimeout(()=>{$("toast").style.display="none"},5000)}
$("tu").onclick=()=>{if(undo)undo();undo=null;$("toast").style.display="none"};

async function put(id,x){try{await dbPut(id,x)}catch(e){toast("Could not save on this device")}}
$("f").onsubmit=async e=>{
  e.preventDefault();
  const old=edit?items.get(edit):null;
  const x=clean({t:$("ft").value,type:$("fy").value,st:$("fst").value,r:rating,c:$("fc").value,d:$("fd").value,n:$("fn").value,at:old?old.at:Date.now(),up:Date.now()});
  if(!x.t)return;
  const id=edit||newId();
  $("dlg").close();items.set(id,x);render();await put(id,x);showBackup();
};
$("fdel").onclick=async()=>{
  const id=edit,x=items.get(id);$("dlg").close();items.delete(id);render();
  try{await dbDel(id)}catch(e){toast("Could not delete");return}
  showBackup();
  toast("Deleted “"+x.t.slice(0,30)+"”",()=>{items.set(id,x);render();put(id,x)});
};

/* ---- title suggestions ----
   Only the text typed in the Title box is sent, to Wikipedia (films, TV, books, games)
   or Apple's podcast directory. Saved entries never leave the device. */
/* A description qualifies only when its main noun is the media type: "2018 video game developed by…"
   passes; "Playthrough of a video game…" (speedrunning) or "Video game genre" do not. */
const KIND={
  film:{k:"film",ok:h=>/\b(film|movie|documentary)$/i.test(h)},
  show:{k:"television series",ok:h=>/\b(sitcom|miniseries|docuseries|soap opera|talk show|game show|reality show|telenovela)$/i.test(h)||(/\b(television|tv|web|streaming|anime|animated|cartoon)\b/i.test(h)&&/\b(series|show|programme|program|serial)$/i.test(h))},
  book:{k:"novel",ok:h=>/\b(novel|novella|book|memoir|manga|comic|comic book|graphic novel|biography|autobiography|novel series|book series|manga series|(short story|poetry|essay) collection)$/i.test(h)},
  game:{k:"video game",ok:h=>/\b(game|visual novel)$/i.test(h)},
  pod:{k:"podcast",ok:h=>/\bpodcast( series)?$/i.test(h)},
  music:{k:"album",ok:h=>/\balbum$/i.test(h)}
};
const NOT=/\b(director|actor|actress|producer|critic|writer|novelist|author|poet|illustrator|publisher|studio|company|developer|designer|host|presenter|comedian|journalist|character|festival|award|ceremony|website|magazine|newspaper|network|channel|composer|musician|singer|rapper|band|song|single|soundtrack|engine|console|genre|list|disambiguation|episode|season|location|city|town|surname|given name|mechanic|mechanics|concept|term|technique|practice|activity|community|culture|industry|tournament|competition|league|team|type|form|style|electronic)\b/i;
/* the part of a description that says what the thing is: before "by", "of", "in", "that"… and without (dates) */
const headOf=d=>d.replace(/\([^)]*\)/g," ").split(/\b(by|developed|published|directed|created|written|produced|hosted|designed|edited|illustrated|translated|narrated|released|from|based|starring|of|in|on|for|that|which|where|about|with|played|used|featuring|set)\b|[,;:–—]/i)[0].replace(/\s+/g," ").trim();
const cache=new Map();let typeSetByHand=false;
$("fy").addEventListener("change",()=>{typeSetByHand=true});
let sugCtl=null,sugTimer=0,sugList=[],sugIdx=-1;
const cut=(v,n)=>String(v||"").slice(0,n);
/* which offered type a Wikipedia description belongs to, or null */
const classify=d=>{const h=headOf(d);if(!h||NOT.test(h)||/\b(bible|quran|torah|scripture)\b/i.test(d))return null;
  /* games first so "visual novel" is a game, not a book */
  return ["game","film","show","pod","book"].find(t=>OFFER.some(o=>o[0]===t)&&KIND[t].ok(h))||null};
const label=type=>(TYPES.find(t=>t[0]===type)||["","",""])[1];
function fromWiki(pages){
  const out=[];
  for(const pg of pages){
    const d=cut(pg.description,200);if(!d)continue;
    const type=classify(d);if(!type)continue;
    const by=(d.match(/\bby\s+(.+)$/i)||[])[1]||"";
    out.push({t:cut(pg.title,200).replace(/\s*\([^)]*\)\s*$/,""),c:cut(by,120),type,m:label(type)+" · "+d});
  }
  return out;
}
async function wiki(q,signal){
  const base="https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&prop=description&redirects=1&";
  const get=async u=>{const r=await fetch(base+u,{signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw new Error("lookup failed");const j=await r.json();return ((j.query&&j.query.pages)||[]).sort((a,b)=>(a.index||0)-(b.index||0))};
  let res=fromWiki(await get("generator=prefixsearch&gpslimit=50&gpssearch="+encodeURIComponent(q)));
  if(res.length<4)res=res.concat(fromWiki(await get("generator=search&gsrlimit=30&gsrsearch="+encodeURIComponent(q))));
  return res;
}
async function podcasts(q,signal){
  const r=await fetch("https://itunes.apple.com/search?media=podcast&entity=podcast&limit=10&term="+encodeURIComponent(q),{signal,credentials:"omit",referrerPolicy:"no-referrer"});
  if(!r.ok)throw new Error("lookup failed");const j=await r.json();const ql=q.toLowerCase();
  return (j.results||[]).filter(x=>String(x.collectionName||"").toLowerCase().includes(ql)).slice(0,3)
    .map(x=>({t:cut(x.collectionName,200),c:cut(x.artistName,120),type:"pod",m:["Podcast",x.artistName,x.primaryGenreName].filter(Boolean).map(v=>cut(v,80)).join(" · ")}));
}
/* search every category at once; titles starting with what you typed come first */
async function search(q,signal){
  const [w,p]=await Promise.allSettled([wiki(q,signal),podcasts(q,signal)]);
  if(w.status==="rejected"&&p.status==="rejected")throw w.reason;
  const ql=q.toLowerCase(),src=[];
  const wl=w.status==="fulfilled"?w.value.slice(0,7):[];if(wl.length)src.push("Wikipedia");
  const pl=p.status==="fulfilled"?p.value:[];if(pl.length)src.push("Apple Podcasts");
  const all=wl.concat(pl).map((x,i)=>({x,i,s:x.t.toLowerCase().startsWith(ql)?0:1}));
  all.sort((a,b)=>a.s-b.s||a.i-b.i);
  return {src:src.join(" and "),list:all.map(a=>a.x)};
}
function hideSug(){$("sug").classList.add("hide");$("sugsrc").classList.add("hide");$("ft").setAttribute("aria-expanded","false");sugList=[];sugIdx=-1}
function drawSug(online,src){
  const q=$("ft").value.trim().toLowerCase();
  const mine=q.length<2?[]:[...items.entries()].filter(([id,x])=>id!==edit&&x.t.toLowerCase().includes(q)).slice(0,3).map(([id,x])=>({id,t:x.t,m:"Already in your log · "+TYPES.find(t=>t[0]===x.type)[1]+" · tap to open"}));
  const seen=new Set(mine.map(x=>x.t.toLowerCase()));
  const web=(online||[]).filter(x=>{if(!x.t||seen.has(x.t.toLowerCase()))return false;const k=x.t.toLowerCase()+"|"+x.m;if(seen.has(k))return false;seen.add(k);return true}).slice(0,6);
  const exact=web.find(x=>x.t.toLowerCase()===q);
  if(exact&&!edit&&!typeSetByHand&&[...$("fy").options].some(o=>o.value===exact.type))$("fy").value=exact.type;
  sugList=mine.concat(web);sugIdx=-1;
  if(!sugList.length){hideSug();return}
  $("sug").innerHTML=sugList.map((x,i)=>`<li role="option" id="sug${i}" data-i="${i}" aria-selected="false"${x.id?' class="mine"':""}><b>${esc(x.t)}</b>${x.m?`<small>${esc(x.m)}</small>`:""}</li>`).join("");
  $("sug").classList.remove("hide");$("ft").setAttribute("aria-expanded","true");
  $("sugsrc").textContent=web.length&&src?"Suggestions from "+src:"";$("sugsrc").classList.toggle("hide",!(web.length&&src));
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
      cache.set(key,c);if(ctl===sugCtl&&$("dlg").open&&$("ft").value.trim()===q)drawSug(c.list,c.src);
    }catch(e){/* offline or blocked: keep any matches from your own log */}
  },300);
}
function pick(i){
  const x=sugList[i];if(!x)return;
  if(x.id){$("dlg").close();openForm(x.id);return}
  $("ft").value=x.t;if(x.type&&[...$("fy").options].some(o=>o.value===x.type))$("fy").value=x.type;if(x.c&&!$("fc").value.trim())$("fc").value=x.c;
  hideSug();$("ft").focus();
}
$("ft").addEventListener("input",lookup);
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
async function showBackup(){const t=await metaGet("lastBackup").catch(()=>null);const n=await tx("items","readonly",s=>s.count()).catch(()=>"?");$("bk").textContent=(t?"Last backup: "+new Date(t).toLocaleDateString():"No backup yet.")+" · "+n+" entries saved on this device · "+(isApp?"Home Screen app":"browser")+" · v"+VERSION}
$("exp").onclick=async()=>{
  const data=JSON.stringify({app:"media-log",v:1,exported:new Date().toISOString(),items:[...items.entries()].map(([id,x])=>({id,...x}))},null,1);
  const name="media-log-"+today()+".json";
  const file=new File([data],name,{type:"application/json"});
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name})}
    else{const u=URL.createObjectURL(file),a=document.createElement("a");a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
    await metaSet("lastBackup",Date.now());showBackup();
  }catch(e){if(e&&e.name!=="AbortError")toast("Export failed")}
};
$("imp").onchange=async e=>{
  const f=e.target.files[0];e.target.value="";if(!f||!idb)return;
  if(f.size>5e6){toast("File too large");return}
  try{
    const j=JSON.parse(await f.text());const arr=Array.isArray(j.items)?j.items:[];const rows=[];
    for(const r of arr.slice(0,5000)){const id=/^[\w-]{8,64}$/.test(r.id||"")?r.id:newId();const x=clean(r);if(x.t)rows.push({id,...x})}
    await dbPutMany(rows);for(const r of rows){const{id,...x}=r;items.set(id,x)}
    render();toast("Imported "+rows.length+" entries");
  }catch(err){toast("That file isn't a valid backup")}
};

(async()=>{
  try{
    idb=await openDb();
    for(const r of await dbAll()){const{id,...x}=r;items.set(id,clean(x))}
    ready=true;$("add").disabled=false;render();showBackup();
  }catch(e){$("msg").textContent="This browser won't let the app store data (private browsing mode blocks it). Open it in a normal tab or from the home screen."}
  /* ask the browser not to clear the log when space runs low */
  try{if(navigator.storage&&navigator.storage.persist&&!(await navigator.storage.persisted()))await navigator.storage.persist()}catch(e){}
  if(!isApp&&isIOS){$("warn").textContent="You're in Safari, not the Home Screen app. On iPhone they keep separate entries: anything added here won't appear in the Home Screen app (and Safari may wipe it after a week). Open Media log from your Home Screen instead. To move entries: Export backup here, then Import backup in the app.";$("warn").classList.remove("hide")}
})();
/* ---- updates: check whenever the app is opened or brought back, reload once a new version is ready ---- */
let updateReady=false;
function maybeReload(){if(updateReady&&!writing&&!$("dlg").open){updateReady=false;location.reload()}}
if("serviceWorker" in navigator){
  let hadController=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(!hadController){hadController=true;return}updateReady=true;maybeReload()});
  navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(reg=>{
    const check=()=>reg.update().catch(()=>{});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")check()});
    addEventListener("pageshow",check);addEventListener("focus",check);
  }).catch(()=>{});
  $("dlg").addEventListener("close",()=>setTimeout(maybeReload,0));
}
render();
}
