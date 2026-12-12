/* Aurevia: full product page (gallery + hover zoom, 360° 3D view, virtual try-on), ring sizer, engraving preview,
   appointment calendar, chat assistant, shop sorting, shareable product links (#p/<id>). Uses app.js globals. */
const METALS4={w:["White Gold","14K"],y:["Yellow Gold","14K"],r:["Rose Gold","14K"],p:["Platinum","950"]};
const WIDTHS=[[1.8,0],[2.0,60],[2.2,120]];
const SIZES=[];for(let s=3;s<=13;s+=.25)SIZES.push(String(+s.toFixed(2)));
const isRing=p=>["engagement","band"].includes(p.cat);
const av3d=()=>window.AV3D?Promise.resolve(window.AV3D):new Promise((res,rej)=>{addEventListener("av3d-ready",()=>res(window.AV3D),{once:true});setTimeout(()=>rej(new Error("3D could not load. Check your internet connection.")),20000);});
let S=null,viewer=null,tryon=null,recent=store.get("av_recent",[]);

function sku(p){return "AV—"+(21000+P.indexOf(p)*37+(p.id.length*3));}
function priceOf(){const p=S.p;let v=p.price;if(S.metal==="p")v=Math.round(v*1.18);v+=WIDTHS[S.w][1]*(isRing(p)&&p.cat!=="band"?1:0);v+=S.ctUp*420;return v*S.qty;}
function ctLabel(){const p=S.p;if(!S.ctUp)return p.ct;const n=parseFloat(p.ct)+S.ctUp*.5;return n.toFixed(2).replace(/0$/,"")+" ct";}
function spec3d(){const p=S.p,m=p.m3d||{type:"ring",shape:p.shape,ct:1};return {...m,sku:p.id,baseCt:m.ct,ct:(m.ct||1)+(m.type==="ring"?S.ctUp*.5:0),width:WIDTHS[S.w][0]};}

function openProduct(id,noHash){
 const p=P.find(x=>x.id===id);if(!p)return;teardown();closeAll();
 S={p,metal:"w",w:0,ctUp:0,size:"",qty:1,engr:"",tab:"photo"};
 recent=[id,...recent.filter(x=>x!==id)].slice(0,8);store.set("av_recent",recent);
 if(!noHash)history.replaceState(null,"","#p/"+id);
 const el=$("#pdpPage");el.innerHTML=pdpHTML();el.classList.add("on");el.scrollTop=0;document.body.style.overflow="hidden";
 bindPdp();showTab("photo");
}
function pdpHTML(){
 const p=S.p,ring=isRing(p),eng=p.cat==="engagement",has3d=!!p.m3d;
 const thumbs=[["photo",IMG(p.id),"Front"],["angle",IMG(p.id+"-angle"),"Angled"],...(p.id==="p1"?[["top",IMG("p1-top"),"Top"],["detail",IMG("p1-top-angle"),"Detail"]]:[]),...(has3d?[["3d","","360° view"]]:[]),...(ring?[["try","" ,"Try on"]]:[])];
 const like=P.filter(x=>x.id!==p.id&&(x.cat===p.cat||x.shape===p.shape)).slice(0,4);
 return `<div class="pp-bar"><button class="pp-back" data-pp="close">← Back to shop</button><span>${CATN[p.cat]}</span><button class="x" data-pp="close" aria-label="Close">×</button></div>
 <div class="pp-crumb"><a data-pp="close">Home</a> / <a data-pp="cat">${CATN[p.cat]}</a> / <span>${p.name.slice(0,48)}${p.name.length>48?"…":""}</span></div>
 <div class="pp">
  <div class="pp-media">
   <div class="pp-stage" id="ppStage"></div>
   <div class="pp-thumbs">${thumbs.map(t=>`<button data-tab="${t[0]}" class="${t[0]}">${t[1]?`<img src="${t[1]}" alt="">`:`<i>${t[0]==="3d"?"360°":`<svg viewBox="0 0 24 24"><path d="M7 11V6a1.5 1.5 0 0 1 3 0v4M10 10V4.5a1.5 1.5 0 0 1 3 0V10M13 10V5.5a1.5 1.5 0 0 1 3 0V12M16 9a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-2.5-4.5a1.5 1.5 0 0 1 2.5-1.6L7 14"/></svg>`}</i>`}<span>${t[2]}</span></button>`).join("")}</div>
   <div class="pp-feature">${has3d?`<button class="btn line" data-tab="3d"><b>360°</b>&nbsp; Spin in 3D</button>`:""}${ring?`<button class="btn dark" data-tab="try">Try it on your hand</button>`:""}</div>
  </div>
  <div class="pp-info">
   <p class="pp-sku">${sku(p)} · ${CATN[p.cat]} · Lab-grown</p>
   <h1 class="pp-title">${p.name}</h1>
   <div class="pp-price"><b id="ppPrice"></b><em id="ppMetalName"></em></div>
   <p class="ship">Estimated price in USD · Collection preview</p>
   <div class="opt"><label>Metal — <span id="ppMetalLbl"></span></label><div class="swatches">${Object.entries(METALS4).map(([k,v])=>`<button data-metal="${k}" class="${k}"><i></i><span>${k==="p"?"Plat.":v[0].split(" ")[0]}</span></button>`).join("")}</div></div>
   ${eng?`<div class="opt"><label>Center diamond — <span id="ppCt"></span> · ${cap(p.shape)}</label><div class="tiles3">${[0,1,2].map(i=>`<button data-ct="${i}"><b>${(parseFloat(p.ct)+i*.5).toFixed(2).replace(/0$/,"")} ct</b><small>${i?"+"+money(i*420):"Included"}</small></button>`).join("")}</div></div>`:""}
   ${ring&&p.cat!=="band"?`<div class="opt"><label>Band width (mm)</label><div class="tiles3">${WIDTHS.map((w,i)=>`<button data-w="${i}"><b>${w[0].toFixed(1)}</b><small>${w[1]?"+"+money(w[1]):"Included"}</small></button>`).join("")}</div></div>`:""}
   ${ring?`<div class="opt row2"><label for="ppSize">Ring size</label><select class="sel" id="ppSize"><option value="">Select a size</option>${SIZES.map(s=>`<option value="${s}">US ${s}</option>`).join("")}</select><button class="ul small" data-open="sizer">Don't know my size</button></div>
   <p class="hint">Use the ring sizer for an estimate. Try-on shows appearance only.</p>
   <div class="opt"><label for="ppEngr">Engraving <span class="mute">Optional</span><span class="cnt" id="ppCnt">0 / 15</span></label><input class="sel" id="ppEngr" maxlength="15" placeholder="e.g. Forever · 12.24.26"><div class="engr" id="ppEngrPrev"><span></span></div><p class="hint">Engraved on the inside of the band · up to 15 characters.</p></div>`:""}
   <div class="opt"><label>Quantity</label><div class="qty big"><button data-qty="-1">−</button><span id="ppQty">1</span><button data-qty="1">+</button></div></div>
   <button class="btn dark full" id="ppAdd"></button>
   <button class="btn line full" data-wish="${p.id}" id="ppWish">${wish.includes(p.id)?"Saved to wishlist ♥":"Save to wishlist"}</button>
   <p class="ship">Save your selections in the bag to download a copy. Ordering is currently closed.</p>
   <details class="acc" open><summary>Description</summary><p>${describe(p)}</p></details>
   <details class="acc"><summary>Design details</summary><p>${sku(p)} · ${cap(p.shape)} cut · ${p.ct} base design</p></details>
  </div>
 </div>
 ${like.length?`<section class="wrap pp-like"><h2>You may also like</h2><div class="grid">${like.map(card).join("")}</div></section>`:""}
 <div class="pp-sticky"><span>${p.name}</span><b id="ppStickyPrice"></b><button class="btn dark" data-pp="add">Add to bag</button></div>`;
}
function describe(p){return p.name+" · "+p.ct+". Compare metal colors in the 360° view. Images and models are illustrative.";}

function refresh(){
 const p=S.p,v=priceOf(),was=Math.round(v/0.6);
 $("#ppPrice").textContent=money(v);
 $("#ppMetalLbl").textContent=METALS4[S.metal][0];$("#ppMetalName").textContent=METALS4[S.metal][0];
 $("#ppStickyPrice").textContent=money(v);$("#ppAdd").textContent="Add to bag — "+money(v);$("#ppQty").textContent=S.qty;
 if($("#ppCt"))$("#ppCt").textContent=ctLabel();
 $$("#pdpPage [data-metal]").forEach(b=>b.classList.toggle("on",b.dataset.metal===S.metal));
 $$("#pdpPage [data-w]").forEach(b=>b.classList.toggle("on",+b.dataset.w===S.w));
 $$("#pdpPage [data-ct]").forEach(b=>b.classList.toggle("on",+b.dataset.ct===S.ctUp));
 const e=$("#ppEngrPrev");if(e){e.className="engr "+S.metal;e.firstChild.textContent=S.engr||"Your words here";}
}
function bindPdp(){
 const el=$("#pdpPage");
 el.onclick=e=>{const t=e.target.closest("button,a");if(!t)return;const d=t.dataset;
  if(d.pp==="close"){closeProduct();return;}
  if(d.pp==="cat"){const cat=S?.p.cat;closeProduct();view={cat:cat||"all",shape:null};renderGrid();$("#shop").scrollIntoView();return;}
  if(d.pp==="add"){$("#ppAdd").click();return;}
  if(d.tab){showTab(d.tab);if(d.tab!=="photo"&&d.tab!=="shape")$("#ppStage").scrollIntoView({behavior:"smooth",block:"center"});return;}
  if(d.metal){S.metal=d.metal;refresh();viewer?.setMetal(S.metal);tryon?.setMetal(S.metal);return;}
  if(d.w!==undefined){S.w=+d.w;refresh();viewer?.rebuild(spec3d(),S.metal);tryon?.rebuild(spec3d(),S.metal);return;}
  if(d.ct!==undefined){S.ctUp=+d.ct;refresh();viewer?.rebuild(spec3d(),S.metal);tryon?.rebuild(spec3d(),S.metal);return;}
  if(d.qty){S.qty=Math.max(1,S.qty+ +d.qty);refresh();return;}
  if(t.id==="ppAdd"){const p=S.p;if(isRing(p)&&!$("#ppSize").value){$("#ppSize").focus();$("#ppSize").classList.add("need");toast("Pick a ring size first (or use the ring sizer)");return;}
   for(let i=0;i<S.qty;i++)addToCart({id:p.id,name:p.name,price:priceOf()/S.qty,metal:S.metal==="p"?"Platinum":S.metal,size:isRing(p)?$("#ppSize").value:"",custom:[p.cat==="engagement"?WIDTHS[S.w][0]+" mm":"",S.ctUp?ctLabel():"",S.engr?`Engraved "${S.engr}"`:""].filter(Boolean).join(" · ")});
   closeProduct();openPanel("cart");return;}
  if(t.id==="ppWish"){setTimeout(()=>t.textContent=wish.includes(S.p.id)?"Saved to wishlist ♥":"Save to wishlist",0);}
 };
 const sz=$("#ppSize");if(sz)sz.onchange=()=>{S.size=sz.value;sz.classList.remove("need");};
 const en=$("#ppEngr");if(en)en.oninput=()=>{S.engr=en.value;$("#ppCnt").textContent=en.value.length+" / 15";refresh();};
 refresh();
}
function teardown(){viewer?.destroy();viewer=null;tryon?.destroy();tryon=null;}
function closePdpExtras(){if($("#bld")){bView?.destroy();bView=null;}}
function closeProduct(){teardown();$("#pdpPage").classList.remove("on");document.body.style.overflow="";S=null;if(location.hash.startsWith("#p/"))history.replaceState(null,"",location.pathname+location.search);}

/* ---------- gallery tabs ---------- */
function showTab(tab){
 teardown();S.tab=tab;const st=$("#ppStage"),p=S.p;
 $$(".pp-thumbs button").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab));
 if(["photo","angle","top","detail"].includes(tab)){const src=IMG(p.id+({photo:"",angle:"-angle",top:"-top",detail:"-top-angle"})[tab]);
  st.innerHTML=`<div class="zoom" style="--img:url('${src}')"><img src="${src}" alt="${p.name}"><span class="lens"></span></div><p class="cap">Illustrative view · Tap or hover to zoom</p>`;
  const z=st.querySelector(".zoom");z.onmousemove=e=>{const r=z.getBoundingClientRect();z.style.setProperty("--x",((e.clientX-r.left)/r.width*100)+"%");z.style.setProperty("--y",((e.clientY-r.top)/r.height*100)+"%");};
  z.onclick=e=>{z.onmousemove(e);z.classList.toggle("tap")};return;}
 if(tab==="3d"){st.innerHTML=`<div class="v3d" id="v3d"><div class="loading"><i></i>Loading 3D view…</div></div><p class="cap">Concept preview · Drag to turn · Scroll or pinch to zoom</p>`;
  const target=$("#v3d");av3d().then(async A=>{if(!target.isConnected)return;await A.loadModel(S.p.id);if(!target.isConnected)return;$("#v3d").innerHTML="";viewer=A.mountViewer($("#v3d"),spec3d(),S.metal);}).catch(e=>target.innerHTML=`<div class="loading">${e.message}</div>`);return;}
 if(tab==="try"){
  st.innerHTML=`<div class="tryon"><div class="to-stage" id="toStage"></div><div class="to-status" id="toStatus">Loading try-on…</div>
   </div><details class="to-manual" id="toManual"><summary>Adjust ring size and angle</summary><label>Size <input type="range" id="toScale" min=".5" max="2.5" step=".01" value="1"></label><label>Turn <input type="range" id="toRot" min="-1.6" max="1.6" step=".01" value="0"></label><small>Drag the ring on a photo to reposition it. Preview only — actual fit may vary.</small></details>
   <div class="to-bar"><span class="to-lbl">Model hands</span>${["light","medium","deep"].map(k=>`<button class="to-hand" data-hand="${k}"><img src="${IMG("hand_"+k)}" alt="${k} skin tone"></button>`).join("")}
   <button class="btn dark sm" id="toCam">Use my camera</button><label class="btn line sm">Upload a photo<input type="file" accept="image/*" id="toFile" hidden></label><button class="btn line sm" id="toSnap">Save picture</button></div>
   <p class="cap">Live try-on runs in your browser. Your camera and photos never leave your device.</p>`;
  const status=s=>{const m={ok:"",manual:"Drag the ring onto your finger",["finding your hand…"]:"Finding your hand…",["starting camera…"]:"Starting camera…",["show the back of your hand"]:"Show the back of your hand to the camera, fingers up"};const el=$("#toStatus");if(!el)return;el.textContent=m[s]??s;el.hidden=!el.textContent;if(s==="manual")$("#toManual").open=true;};
  const target=$("#toStage");av3d().then(async A=>{if(!target.isConnected)return;await A.loadModel(S.p.id);if(!target.isConnected)return;tryon=A.mountTryOn($("#toStage"),spec3d(),S.metal,{onStatus:status});pickHand("light");}).catch(e=>status(e.message));
  const pickHand=k=>{$$(".to-hand").forEach(b=>b.classList.toggle("on",b.dataset.hand===k));tryon&&tryon.photo(IMG("hand_"+k)).catch(e=>status("Try-on could not start: "+e.message));};
  st.querySelectorAll(".to-hand").forEach(b=>b.onclick=()=>pickHand(b.dataset.hand));
  let facing="user";
  $("#toCam").onclick=async()=>{if(!tryon)return;$$(".to-hand").forEach(b=>b.classList.remove("on"));
   try{if(!await tryon.camera(facing))return;$("#toCam").textContent="Flip camera";facing=facing==="user"?"environment":"user";}catch(e){status(window.self!==window.top&&e.name==="NotAllowedError"?"Live camera is off on this preview link. Upload a photo or use a model hand.":e.name==="NotAllowedError"?"Camera blocked. Allow camera access in your browser, or upload a photo instead.":"No camera found. Upload a photo of your hand instead.");}};
  $("#toFile").onchange=e=>{const f=e.target.files[0];if(!f||!tryon)return;$$(".to-hand").forEach(b=>b.classList.remove("on"));const url=URL.createObjectURL(f);tryon.photo(url).catch(()=>status("Choose another hand photo")).finally(()=>URL.revokeObjectURL(url));};
  $("#toScale").oninput=$("#toRot").oninput=()=>tryon?.adjust(+$("#toScale").value,+$("#toRot").value);
  $("#toSnap").onclick=()=>{if(!tryon)return;const a=document.createElement("a");a.href=tryon.snapshot();a.download="aurevia-try-on.jpg";a.click();toast("Picture saved");};
 }
}

/* ---------- ring sizer ---------- */
function ringSizer(){
 const cal=store.get("av_pxmm",null);
 openModal(`<div class="sizer"><h2>Find your ring size</h2><p class="sub">Two quick ways. Results in US sizes.</p>
 <div class="sz-tabs"><button class="on" data-szt="a">Measure a ring you own</button><button data-szt="b">Size chart</button></div>
 <div id="szA"><ol class="sz-steps"><li><b>Calibrate your screen.</b> Hold any bank card flat against the screen and drag until the box matches its width.</li></ol>
  <div class="card-cal" id="cardBox"><span>Bank card</span></div><input type="range" id="calR" min="150" max="700" value="${cal?Math.round(cal*85.6):320}">
  <ol class="sz-steps" start="2"><li><b>Place a ring that fits</b> on the circle and drag until the circle matches the inside edge of the ring.</li></ol>
  <div class="ring-cal"><i id="ringC"></i></div><input type="range" id="ringR" min="13" max="24" step=".05" value="16.5">
  <div class="sz-out">Your size: <b id="szOut"></b><small id="szMm"></small></div>
  <button class="btn dark" id="szUse">Use this size</button></div>
 <div id="szB" hidden><table class="spec"><tr><th>US size</th><th>Inside diameter</th><th>Circumference</th></tr>${[4,4.5,5,5.5,6,6.5,7,7.5,8,8.5,9,9.5,10].map(s=>{const d=11.63+.8128*s;return `<tr><td>${s}</td><td>${d.toFixed(1)} mm</td><td>${(d*Math.PI).toFixed(1)} mm</td></tr>`}).join("")}</table>
 <p class="hint">String method: wrap a strip of paper around the base of your finger, mark where it overlaps, measure the length in mm and match it to Circumference.</p></div></div>`);
 const upd=()=>{const pxmm=+$("#calR").value/85.6;store.set("av_pxmm",pxmm);$("#cardBox").style.width=$("#calR").value+"px";$("#cardBox").style.height=(+$("#calR").value*53.98/85.6)+"px";
  const d=+$("#ringR").value;$("#ringC").style.width=$("#ringC").style.height=(d*pxmm)+"px";const us=Math.max(3,Math.min(13,Math.round((d-11.63)/.8128*4)/4));$("#szOut").textContent="US "+us;$("#szMm").textContent=` · ${d.toFixed(1)} mm inside diameter`;return us;};
 $("#calR").oninput=$("#ringR").oninput=upd;upd();
 $$("[data-szt]").forEach(b=>b.onclick=()=>{$$("[data-szt]").forEach(x=>x.classList.toggle("on",x===b));$("#szA").hidden=b.dataset.szt!=="a";$("#szB").hidden=b.dataset.szt!=="b";});
 $("#szUse").onclick=()=>{const us=String(upd());closeAll();const sel=$("#ppSize");if(sel&&$("#pdpPage").classList.contains("on")){sel.value=us;S.size=us;sel.classList.remove("need");document.body.style.overflow="hidden";}toast("Ring size US "+us+" saved");};
}
/* modal on top of the product page: keep page open */
const _openModal=openModal;openModal=function(h){const keep=$("#pdpPage").classList.contains("on");_openModal(h);if(keep){$("#pdpPage").classList.add("on");}};
closeAll=(function(orig){return function(){const keep=$("#pdpPage").classList.contains("on")&&$("#modal").classList.contains("on");orig();if(keep){$("#pdpPage").classList.add("on");document.body.style.overflow="hidden";}};})(closeAll);


/* ---------- shop sorting ---------- */
(function(){const head=$("#shop .sec-head");const s=document.createElement("select");s.className="sel sort";s.id="sort";s.setAttribute("aria-label","Sort");
 s.innerHTML=`<option value="">Featured</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option><option value="new">Newest</option>`;head.appendChild(s);
 const orig=renderGrid;renderGrid=function(){orig();const v=s.value;if(!v)return;const g=$("#grid"),cards=[...g.children].filter(c=>c.dataset.product);
  const pr=c=>P.find(p=>p.id===c.dataset.product).price;cards.sort((a,b)=>v==="lo"?pr(a)-pr(b):v==="hi"?pr(b)-pr(a):P.findIndex(p=>p.id===b.dataset.product)-P.findIndex(p=>p.id===a.dataset.product)).forEach(c=>g.appendChild(c));};
 s.onchange=renderGrid;})();

/* ---------- builder: live 3D preview ---------- */
var bView=null;const SETSTYLE=["solitaire","halo","three","pave"];
const _drawB=drawB;drawB=function(){_drawB();const box=$("#bld");if(!box)return;let pv=$("#b3d");
 if(!pv){pv=document.createElement("div");pv.id="b3d";pv.className="b3d";box.insertBefore(pv,box.querySelector(".b-steps").nextSibling);
  av3d().then(A=>{if(!pv.isConnected)return;bView?.destroy();bView=A.mountViewer(pv,bSpec(),b.metal);}).catch(()=>pv.remove());}
 else{box.insertBefore(pv,box.querySelector(".b-steps").nextSibling);bView?.rebuild(bSpec(),b.metal);}};
const bSpec=()=>({type:"ring",shape:b.shape,ct:CT[b.ct][0],style:SETSTYLE[b.set]});
const _builder=builder;builder=function(s){bView?.destroy();bView=null;_builder(s);};

/* ---------- product links + boot ---------- */
function route(){const m=location.hash.match(/^#p\/([\w]+)/);if(m)openProduct(m[1],true);else if(S)closeProduct();}
addEventListener("hashchange",route);route();
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#pdpPage").classList.contains("on")&&!$("#modal").classList.contains("on"))closeProduct();});
