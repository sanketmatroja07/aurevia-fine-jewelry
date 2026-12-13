/* Aurevia storefront: products, bag, wishlist, quick view, ring builder, forms. No dependencies. */
const IMG = n => `images/${n}.webp`;
const P = [
 {id:"p1",cat:"engagement",shape:"emerald",name:"Emerald Cut Engagement Ring with Tapered Baguettes",price:1290,was:2150,tag:"Featured",ct:"2.0 ct",m3d:{type:"ring",shape:"emerald",ct:2,style:"three",side:"emerald"}},
 {id:"p2",cat:"engagement",shape:"cushion",name:"Cushion Cut Solitaire with Twisted Rope Band",price:1020,was:1700,ct:"1.5 ct",m3d:{type:"ring",shape:"cushion",ct:1.5,rope:1}},
 {id:"p3",cat:"engagement",shape:"pear",name:"Pear Cut Hidden Halo Engagement Ring with Pavé Band",price:1350,was:2250,tag:"New",ct:"1.75 ct",m3d:{type:"ring",shape:"pear",ct:1.75,style:"halo"}},
 {id:"p4",cat:"engagement",shape:"marquise",name:"Marquise Engagement Ring with Milgrain Filigree Band",price:990,was:1650,ct:"1.5 ct",m3d:{type:"ring",shape:"marquise",ct:1.5}},
 {id:"p5",cat:"engagement",shape:"round",name:"Round Brilliant Six-Prong Cathedral Solitaire",price:1140,was:1900,ct:"2.0 ct",m3d:{type:"ring",shape:"round",ct:2,prongs:6}},
 {id:"p6",cat:"earrings",shape:"round",name:"Round Lab Diamond Martini Stud Earrings",price:420,was:700,ct:"1.0 ctw",m3d:{type:"stud",shape:"round",ct:.5}},
 {id:"p7",cat:"necklace",shape:"round",name:"Round Lab Diamond Tennis Necklace, Prong Set",price:3240,was:5400,tag:"Gift pick",ct:"10 ctw",m3d:{type:"tennis",radius:55,n:84,stone:2.6}},
 {id:"p8",cat:"bracelet",shape:"round",name:"Round Lab Diamond Classic Tennis Bracelet",price:1380,was:2300,ct:"4 ctw",m3d:{type:"tennis",radius:30,n:44,stone:3.2}},
 {id:"cat_band",cat:"band",shape:"round",name:"Slim Diamond Eternity Wedding Band",price:690,was:1150,ct:"1.0 ctw",m3d:{type:"band"}},
 {id:"cat_ear",cat:"earrings",shape:"pear",name:"Pear Drop Lab Diamond Earrings",price:780,was:1300,ct:"1.2 ctw",m3d:{type:"drop",shape:"pear",ct:.6}},
 {id:"cat_neck",cat:"necklace",shape:"round",name:"Floating Solitaire Diamond Pendant",price:510,was:850,ct:"0.75 ct",m3d:{type:"pendant",shape:"round",ct:.75}},
 {id:"cat_brace",cat:"bracelet",shape:"round",name:"Petite Diamond Line Bracelet",price:870,was:1450,ct:"2 ctw",m3d:{type:"tennis",radius:30,n:60,stone:2.2}},
];
const SHAPES=["round","oval","cushion","princess","emerald","pear","marquise","radiant","asscher","heart"];
const METALS={w:"White Gold",y:"Yellow Gold",r:"Rose Gold"};
const CATN={all:"All pieces",engagement:"Engagement rings",band:"Wedding bands",earrings:"Earrings",necklace:"Necklaces",bracelet:"Bracelets"};
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>"$"+n.toLocaleString("en-US",{minimumFractionDigits:0,maximumFractionDigits:2});
const cap=s=>s[0].toUpperCase()+s.slice(1);
const store={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let cart=store.get("av_cart",[]), wish=store.get("av_wish",[]);
let view={cat:"loved",shape:null};
let sortMode="featured";
let styleFilter=null;

/* ---------- grid ---------- */
function card(p){
 return `<article class="card reveal" data-product="${p.id}">
  <div class="pic" style="--img:url('${IMG(p.id)}')"><img class="${p.id==="p1"?"":"tone-correct"}" src="${IMG(p.id)}" alt="${p.name}" loading="lazy">${p.tag?`<span class="tag">${p.tag}</span>`:""}
   <button class="heart ${wish.includes(p.id)?"on":""}" data-wish="${p.id}" aria-label="Save to wishlist"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg></button>
   <button class="quick" data-add="${p.id}">View details</button></div>
  <h3><a href="#p/${p.id}">${p.name}</a></h3><p class="metal">White Gold · ${p.ct}</p>
  <div class="dots"><i class="dot w"></i><i class="dot y"></i><i class="dot r"></i></div>
  <p class="price">${money(p.price)}</p></article>`;
}
function renderGrid(){
 let list, title, kick;
 if(view.shape){list=P.filter(p=>p.cat==="engagement"&&p.shape===view.shape);title=`${cap(view.shape)} engagement rings`;kick="Shop by shape";}
 else if(view.cat==="loved"){list=P.slice(0,8);title="Our most loved pieces";kick="Most loved";}
 else {list=view.cat==="all"?P:P.filter(p=>p.cat===view.cat);title=CATN[view.cat];kick=view.cat==="all"?"Collection":"Shop";}
 if(styleFilter){const key=styleFilter.toLowerCase();list=list.filter(p=>{const n=p.name.toLowerCase(),m=p.m3d||{};if(key==="solitaire")return n.includes("solitaire")||(p.cat==="engagement"&&!m.style&&!m.rope);if(key==="hidden halo"||key==="halo")return m.style==="halo";if(key==="three stone")return m.style==="three";if(key==="pavé"||key==="pave")return n.includes("pavé")||n.includes("pave")||m.style==="pave";if(key.includes("twisted"))return !!m.rope||n.includes("twisted");if(key==="vintage")return n.includes("filigree")||n.includes("milgrain");if(key==="eternity")return n.includes("eternity");if(key==="drops")return n.includes("drop");if(key==="studs")return n.includes("stud");if(key.includes("pendant"))return n.includes("pendant");if(key.includes("tennis"))return n.includes("tennis");return n.includes(key);});title=styleFilter+" designs";kick="Shop by style";}
 if(sortMode==="low")list=[...list].sort((a,b)=>a.price-b.price);
 if(sortMode==="high")list=[...list].sort((a,b)=>b.price-a.price);
 if(sortMode==="name")list=[...list].sort((a,b)=>a.name.localeCompare(b.name));
 if(sortMode==="new")list=[...list].sort((a,b)=>P.indexOf(b)-P.indexOf(a));
 $("#shopTitle").textContent=title;$("#shopKicker").textContent=kick;
 $$("#filters button").forEach(b=>b.classList.toggle("on",!view.shape&&(b.dataset.f===view.cat||(view.cat==="loved"&&b.dataset.f==="all"))));
 $$("#shapeRow button").forEach(b=>b.classList.toggle("on",b.dataset.shape===view.shape));
 $("#resultCount").textContent=`${list.length} ${list.length===1?"piece":"pieces"}`;
 $("#grid").innerHTML=list.length?list.map(card).join(""):
  styleFilter?`<div class="empty">There are no ${styleFilter.toLowerCase()} pieces in this preview yet.<br><br><button class="btn dark" data-open="builder">Design your ring</button> <button class="btn line" data-cat="engagement">Explore all engagement rings</button></div>`:`<div class="empty">Explore the ${view.shape} cut in the ring designer.<br><br><button class="btn dark" data-open="builder" data-shape="${view.shape}">Design ${/^[aeiou]/.test(view.shape)?"an":"a"} ${view.shape} ring</button></div>`;
 observe();
}
$("#shapeRow").innerHTML=SHAPES.map(s=>`<button data-shape="${s}"><img src="${IMG("sh_"+s)}" alt="" loading="lazy">${cap(s)}</button>`).join("");
$(".mc-price").textContent=money(P[0].price);

/* ---------- bag + wishlist ---------- */
function save(){store.set("av_cart",cart);store.set("av_wish",wish);}
function counts(){$("#cartCount").textContent=cart.reduce((a,i)=>a+i.q,0);$("#wishCount").textContent=wish.length;}
function addToCart(item){
 const key=JSON.stringify([item.id,item.metal,item.size,item.custom||""]);
 const ex=cart.find(i=>i.key===key); ex?ex.q++:cart.push({...item,key,q:1});
 save();counts();renderCart();toast("Added to your bag");
}
function renderCart(){
 const sub=cart.reduce((a,i)=>a+i.price*i.q,0);
 if(!cart.length){$("#cartBody").innerHTML=`<p style="color:var(--mute)">Your bag is empty.</p><a href="#shop" class="btn dark full" style="margin-top:20px" data-cat="all" data-close>Explore all pieces</a>`;$("#cartFoot").innerHTML="";return;}
 $("#cartBody").innerHTML=cart.map((i,n)=>`<div class="line-item"><img src="${IMG(i.img||i.id)}" alt="">
  <div><h4>${i.name}</h4><small>${METALS[i.metal]||i.metal}${i.size?` · Size ${i.size}`:""}${i.custom?` · ${escapeText(i.custom)}`:""}</small>
  <div class="qty"><button data-q="${n}" data-d="-1">−</button><span>${i.q}</span><button data-q="${n}" data-d="1">+</button></div><button class="rm" data-rm="${n}">Remove</button></div>
  <b>${money(i.price*i.q)}</b></div>`).join("");
 $("#cartFoot").innerHTML=`<div class="sum tot"><span>Estimated total</span><span>${money(sub)}</span></div><button class="btn dark full" data-open="download">Download selections</button><p class="cap">Saved on this device. Online orders are closed.</p>`;
}
function renderWish(){
 $("#wishBody").innerHTML=wish.length?wish.map(id=>{const p=P.find(x=>x.id===id);return `<div class="line-item"><img src="${IMG(p.id)}" alt=""><div><h4>${p.name}</h4><small>${money(p.price)}</small><button class="rm" data-product="${p.id}">View</button></div><button class="rm" data-wish="${p.id}">Remove</button></div>`}).join(""):`<p style="color:var(--mute)">Tap the heart on any piece to save it here.</p>`;
}
function toggleWish(id){wish=wish.includes(id)?wish.filter(x=>x!==id):[...wish,id];save();counts();renderWish();$$(`.heart[data-wish="${id}"]`).forEach(h=>h.classList.toggle("on",wish.includes(id)));toast(wish.includes(id)?"Saved to wishlist":"Removed from wishlist");}

/* ---------- overlays ---------- */
function openPanel(id){closeAll();$("#"+id).classList.add("on");$("#scrim").classList.add("on");document.body.style.overflow="hidden";}
function openModal(html){closeAll();$("#modalBox").innerHTML=`<button class="x" data-close aria-label="Close">×</button>`+html;$("#modal").classList.add("on");$("#scrim").classList.add("on");document.body.style.overflow="hidden";}
function closeAll(){if(typeof closePdpExtras==="function")closePdpExtras();$$(".drawer.on,.modal.on,.search.on,.scrim.on").forEach(e=>e.classList.remove("on"));document.body.style.overflow="";}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove("on"),2400);}

/* ring builder */
const SET=[["Solitaire","Clean, classic, all eyes on the stone",0,"step1"],["Hidden halo","A secret ring of pavé under the diamond",180,"p3"],["Three stone","Past, present and future",320,"p1"],["Pavé","Diamonds set along the band",240,"p5"]];
const CT=[[1,"1.0 ct",620],[1.5,"1.5 ct",890],[2,"2.0 ct",1180],[3,"3.0 ct",1940]];
let b={step:0,set:0,shape:"round",ct:1,metal:"w"};
function builder(shape){if(shape)b.shape=shape;b.step=shape?1:0;openModal(`<div class="builder" id="bld"></div>`);drawB();}
function bPrice(){return 540+SET[b.set][2]+CT[b.ct][2]+(b.metal==="w"?0:0);}
function drawB(){
 const names=["Setting","Diamond","Complete"],phase=b.step===0?0:b.step<3?1:2;
 let body="";
 if(b.step===0)body=`<div class="b-grid">${SET.map((s,i)=>`<button data-bs="${i}" class="${b.set===i?"on":""}"><img src="${IMG(s[3])}" alt=""><b>${s[0]}</b><small>${s[1]}</small></button>`).join("")}</div>`;
 if(b.step===1)body=`<div class="b-grid" style="grid-template-columns:repeat(5,1fr)">${SHAPES.map(s=>`<button data-bsh="${s}" class="${b.shape===s?"on":""}"><img src="${IMG("sh_"+s)}" alt=""><b>${cap(s)}</b></button>`).join("")}</div>`;
 if(b.step===2)body=`<p style="margin-bottom:10px;color:var(--ink2)">Center stone weight</p><div class="b-grid">${CT.map((c,i)=>`<button data-bc="${i}" class="${b.ct===i?"on":""}"><b>${c[1]}</b><small>+${money(c[2])}</small></button>`).join("")}</div>
  <p style="margin:22px 0 10px;color:var(--ink2)">Metal (14K solid gold)</p><div class="chips">${Object.entries(METALS).map(([k,v])=>`<button data-bm="${k}" class="${b.metal===k?"on":""}"><i class="dot ${k}"></i>${v}</button>`).join("")}</div>`;
 if(b.step===3)body=`<div class="pdp" style="grid-template-columns:200px 1fr;gap:24px;align-items:center"><img src="${IMG("sh_"+b.shape)}" style="min-height:0;border-radius:12px;aspect-ratio:1"><div><h3 style="font-size:22px">${SET[b.set][0]} ${cap(b.shape)} Engagement Ring</h3><p style="color:var(--ink2);margin-top:8px">${CT[b.ct][1]} ${b.shape} lab-grown diamond<br>${METALS[b.metal]}, 14K</p></div></div>`;
 $("#bld").innerHTML=`<p class="kicker">Design your ring</p><h2>${["Choose a setting","Choose a diamond shape","Choose carat and metal","Your ring"][b.step]}</h2>
  <div class="b-steps">${names.map((n,i)=>`<span class="${i===phase?"on":i<phase?"done":""}">${String(i+1).padStart(2,"0")} · ${n}</span>`).join("")}</div>${body}
  <div class="b-nav"><div class="b-sum">Estimated price <b>${money(bPrice())}</b></div><div class="btns" style="margin:0">${b.step?`<button class="btn line" data-bstep="-1">Back</button>`:""}${b.step<3?`<button class="btn dark" data-bstep="1">Continue</button>`:`<button class="btn dark" id="bAdd">Add to bag</button>`}</div></div>`;
}

const INFO={
story:["Made to mean more","Aurevia explores the way a diamond cut, a slender band and a change of metal can make a piece feel personal. Our collection pairs clean silhouettes with details drawn from vintage settings."],
privacy:["Privacy","Your bag, wishlist, recent pieces and sizing calibration stay in browser storage. Clear site data to remove them. Camera and hand photos are processed on your device. GitHub Pages hosts the site. Google Fonts, Google and jsDelivr receive network requests for fonts, graphics and hand tracking."],
terms:["Collection preview","Prices are estimates in US dollars. Images are illustrations and 3D models approximate each design. Try-on cannot determine physical fit. No orders or payments are accepted."],
guide:["Virtual try-on","Open a ring and select Try it on your hand. Use a sample, a photo or your camera. Show the back of your hand with fingers slightly apart in even light. Adjust the preview as needed. Use the ring sizer separately to estimate size."],
shipping:["Shipping information","Shipping details are not yet connected to a fulfillment service. This Aurevia collection preview does not accept or ship orders."],
returns:["Returns and exchanges","Aurevia's return policy is being prepared. This collection preview does not accept purchases or returns."]
};
function escapeText(value){const el=document.createElement("span");el.textContent=String(value);return el.innerHTML;}
function downloadSelections(){
 const rows=cart.map(i=>[i.name,METALS[i.metal]||i.metal,i.size?"US "+i.size:"",i.custom,"Qty "+i.q,money(i.price*i.q),i.id==="custom"?"":location.href.split("#")[0]+"#p/"+i.id].filter(Boolean).join(" · "));
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([["Aurevia Fine Jewelry","Selection notes · USD estimates only",...rows,"Estimated total "+money(cart.reduce((v,i)=>v+i.price*i.q,0))].join(String.fromCharCode(10))],{type:"text/plain"}));a.download="Aurevia-selections.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
/* ---------- events ---------- */
document.addEventListener("click",e=>{
 const t=e.target.closest("button,a"); if(!t){const c=e.target.closest(".card");if(c)openProduct(c.dataset.product);return;}
 const d=t.dataset;
 if(d.wish){e.stopPropagation();toggleWish(d.wish);return;}
 if(d.add){openProduct(d.add);return;}
 if(d.q){const i=cart[+d.q];i.q+=+d.d;if(i.q<1)cart.splice(+d.q,1);save();counts();renderCart();return;}
 if(d.rm){cart.splice(+d.rm,1);save();counts();renderCart();return;}
 if(d.close!==undefined&&!d.cat){closeAll();return;}
 if(d.cat){styleFilter=null;view={cat:d.cat,shape:null};closeAll();renderGrid();return;}
 if(d.f){styleFilter=null;view={cat:d.f,shape:null};renderGrid();return;}
 if(d.style){styleFilter=d.style;const s=d.style.toLowerCase();view={cat:s==="eternity"||s==="twisted"||s==="stackable"?"band":s==="studs"||s==="drops"?"earrings":s.includes("pendant")||s.includes("necklace")?"necklace":s.includes("bracelet")?"bracelet":"engagement",shape:null};closeAll();renderGrid();$("#shop").scrollIntoView();return;}
 if(d.metal){styleFilter=null;view={cat:"all",shape:null};closeAll();toast(`${d.metal} can be selected on each product page.`);renderGrid();$("#shop").scrollIntoView();return;}
 if(d.shape&&!d.open){styleFilter=null;view={cat:"engagement",shape:d.shape};closeAll();renderGrid();$("#shop").scrollIntoView();return;}
 if(d.info==="sizing"){e.preventDefault();ringSizer();return;}
 if(d.info){e.preventDefault();const [h,p]=INFO[d.info];openModal(`<div class="txt"><h2>${h}</h2><p>${p}</p></div>`);return;}
 if(d.bs){b.set=+d.bs;drawB();return;} if(d.bsh){b.shape=d.bsh;drawB();return;} if(d.bc){b.ct=+d.bc;drawB();return;} if(d.bm){b.metal=d.bm;drawB();return;}
 if(d.bstep){b.step+=+d.bstep;drawB();return;}
 if(t.id==="bAdd"){addToCart({id:"custom",img:"sh_"+b.shape,name:`${SET[b.set][0]} ${cap(b.shape)} Engagement Ring`,price:bPrice(),metal:b.metal,size:"",custom:CT[b.ct][1]});closeAll();openPanel("cart");return;}
 if(d.open){e.preventDefault();const o=d.open;
  if(o==="cart"){renderCart();openPanel("cart");}
  else if(o==="wish"){renderWish();openPanel("wish");}
  else if(o==="menu")openPanel("menu");
  else if(o==="search"){closeAll();$("#search").classList.add("on");$("#scrim").classList.add("on");setTimeout(()=>$("#q").focus(),200);doSearch("");}
  else if(o==="builder")builder(d.shape);
  else if(o==="sizer")ringSizer();
  else if(o==="story"||o==="download"){if(o==="download")downloadSelections();else openModal(`<div class="txt"><h2>${INFO.story[0]}</h2><p>${INFO.story[1]}</p></div>`);}
  return;}
 if(t.matches('a[href^="#p/"]')){e.preventDefault();openProduct(t.hash.slice(3));return;} if(d.product){openProduct(d.product);return;}
 const c=e.target.closest(".card,.mini-card");if(c&&c.dataset.product)openProduct(c.dataset.product);
});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAll();});
$("#scrim").onclick=closeAll;$("#modal").addEventListener("click",e=>{if(e.target.id==="modal")closeAll();});
function doSearch(q){q=q.trim().toLowerCase();const r=P.filter(p=>!q||(p.name+" "+p.cat+" "+p.shape).toLowerCase().includes(q)).slice(0,8);
 $("#searchRes").innerHTML=r.length?r.map(p=>`<button data-product="${p.id}"><img src="${IMG(p.id)}" alt=""><span>${p.name}<br><b>${money(p.price)}</b></span></button>`).join(""):`<p style="color:var(--mute)">No results for "${escapeText(q)}".</p>`;}
$("#q").addEventListener("input",e=>doSearch(e.target.value));

/* reveal on scroll */
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add("in");io.unobserve(x.target);}}),{threshold:.12});
function observe(){$$(".reveal:not(.in)").forEach(el=>io.observe(el));}
$$(".cats a,.steps article,.trust>div,.shape-row button,.visit-card").forEach(el=>el.classList.add("reveal"));
renderGrid();counts();renderCart();renderWish();

$("#shopSort").addEventListener("change",e=>{sortMode=e.target.value;renderGrid();});
$("#newsletter").addEventListener("submit",e=>{e.preventDefault();openModal(`<div class="txt"><h2>Thanks for your interest.</h2><p>Aurevia's newsletter signup is a preview right now and is not connected to an email service yet.</p></div>`);e.target.reset();});
