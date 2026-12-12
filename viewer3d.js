/* Aurevia 3D: procedural jewelry models (three.js), a 360° viewer and a live virtual try-on (MediaPipe hand tracking).
   Loaded as an ES module; exposes window.AV3D. Needs internet for three.js and MediaPipe (jsDelivr CDN). */
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export const METAL = {
  w: { color: 0xe9eaec, rough: 0.14 }, y: { color: 0xf2c46d, rough: 0.16 },
  r: { color: 0xeeaa90, rough: 0.16 }, p: { color: 0xd9dbdf, rough: 0.2 },
};
const TAU = Math.PI * 2;

/* ---------- diamond outlines (girdle, unit size, x = width, z = length) ---------- */
function resamplePoly(v, n) {
  const seg = v.map((p, i) => { const q = v[(i + 1) % v.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
  const L = seg.reduce((a, b) => a + b, 0), out = [];
  for (let k = 0; k < n; k++) {
    let d = (k / n) * L, i = 0;
    while (d > seg[i]) { d -= seg[i]; i++; }
    const p = v[i], q = v[(i + 1) % v.length], t = d / seg[i];
    out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
  }
  return out;
}
const cutRect = (w, h, c) => [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
export function outline(shape, n = 48) {
  const pts = [];
  const polar = f => { for (let i = 0; i < n; i++) { const t = (i / n) * TAU; pts.push(f(t)); } return pts; };
  switch (shape) {
    case "oval": return polar(t => [0.5 * Math.cos(t), 0.7 * Math.sin(t)]);
    case "cushion": return polar(t => { const p = 4, c = Math.cos(t), s = Math.sin(t);
      return [0.5 * Math.sign(c) * Math.abs(c) ** (2 / p), 0.53 * Math.sign(s) * Math.abs(s) ** (2 / p)]; });
    case "princess": return resamplePoly(cutRect(0.45, 0.45, 0.02), n);
    case "emerald": return resamplePoly(cutRect(0.42, 0.6, 0.12), n);
    case "asscher": return resamplePoly(cutRect(0.47, 0.47, 0.14), n);
    case "radiant": return resamplePoly(cutRect(0.44, 0.56, 0.1), n);
    case "pear": return polar(t => { const s = Math.sin(t), c = Math.cos(t);
      const r = s < 0 ? 0.5 : 0.5 * (1 - 0.55 * s ** 1.5); return [r * c, s < 0 ? 0.5 * s : 0.95 * s * (1 - 0.18 * s)]; });
    case "marquise": return polar(t => [0.42 * Math.cos(t) * Math.abs(Math.cos(t)), 0.8 * Math.sin(t)]);
    case "heart": return polar(t => { const x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      return [x / 34, -(y + 2) / 34]; });
    default: return polar(t => [0.5 * Math.cos(t), 0.5 * Math.sin(t)]);
  }
}

/* faceted gem: girdle outline -> crown (bezel ring + table) and pavilion (to culet). y up, girdle at y=0 */
export function gemGeometry(shape, size = 1) {
  const n = ["emerald", "asscher", "princess", "radiant"].includes(shape) ? 32 : 24, o = outline(shape, n).map(([x, z]) => [x * size, z * size]);
  const ring = (s, y, rot = 0) => o.map((p, i) => { const q = o[(i + 1) % n];
    const a = rot ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : p; return new THREE.Vector3(a[0] * s, y, a[1] * s); });
  const S = size, gU = ring(1, 0.02 * S), gD = ring(1, -0.02 * S), mid = ring(0.82, 0.1 * S, 1), table = ring(0.56, 0.17 * S),
    pav = ring(0.55, -0.24 * S, 1), culet = new THREE.Vector3(0, -0.44 * S, 0), top = new THREE.Vector3(0, 0.17 * S, 0);
  const pos = [], tri = (a, c, b) => pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n;
    tri(gU[i], gD[i], gD[j]); tri(gU[i], gD[j], gU[j]);              // girdle band
    tri(gU[i], gU[j], mid[i]); tri(mid[i], gU[j], table[j]); tri(mid[i], table[j], table[i]); // crown
    tri(table[i], table[j], top);                                     // table
    tri(gD[j], gD[i], pav[i]); tri(pav[i], culet, gD[j]);            // pavilion
    tri(gD[i], pav[(i - 1 + n) % n], pav[i]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  g.computeBoundingBox();
  const bounds=g.boundingBox, extent=bounds.getSize(new THREE.Vector3()),coords=[];
  for(let i=0;i<pos.length;i+=3)coords.push((pos[i+2]-bounds.min.z)/extent.z,(pos[i]-bounds.min.x)/extent.x);
  g.setAttribute("uv",new THREE.Float32BufferAttribute(coords,2));
  return g;
}

/* ---------- materials ---------- */
function metalMat(k) { const m = METAL[k] || METAL.w; return new THREE.MeshPhysicalMaterial({ color: m.color, metalness: 1, roughness: m.rough, clearcoat: 0.3, envMapIntensity: 1.25 }); }
const facetTextures = ["brilliant","stepfacets"].map(name=>new THREE.TextureLoader().load(new URL("./images/"+name+".webp",import.meta.url).href));
function gemMat(step=false) {
  // Facet contrast from separate reflected and refracted studio directions.
  return new THREE.ShaderMaterial({
    uniforms:{facetMap:{value:facetTextures[Number(step)]}},
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 N,V,P; varying vec2 facets;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        facets=uv; P=position; V=-p.xyz; N=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 N,V,P; varying vec2 facets;
      uniform sampler2D facetMap; float studio(vec3 d){
        float az=atan(d.y,d.x);
        float windows=sin(az*5.+d.z*3.)+.54*cos(az*11.-d.z*9.);
        return .022+1.35*smoothstep(-.31,.12,windows)+5.*smoothstep(.81,.93,windows);
      }
      void main(){
        vec3 v=isOrthographic?vec3(0.,0.,1.):normalize(V);
        vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
        vec3 r=reflect(-v,n),t=refract(-v,n,1./2.417);
        float f=.172+.828*pow(1.-clamp(dot(n,v),0.,1.),5.);
        float phi=atan(P.y,P.x);
        float stepAngle=6.2831853/16.;
        float a=floor(phi/stepAngle+.5)*stepAngle;
        vec3 facet=normalize(vec3(cos(a),sin(a),-.92));
        vec3 bounce=reflect(t,facet);
        vec3 rays=vec3(studio(bounce+.012),studio(bounce),studio(bounce-.012));
        vec3 c=mix(rays,vec3(studio(r)),f)*vec3(.92,.97,1.05);
        vec3 stone=texture2D(facetMap,facets.yx+.019*r.xy).rgb;
        vec3 base=pow(stone,vec3(2.5));
        c=base*(.64+.30*studio(r))+.075*c+.012;
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}
const smallGemMat=gemMat;
const catalog=new Map();
async function loadModel(id){
  if(!catalog.has(id)){
    const response=await fetch(new URL('./models/'+encodeURIComponent(id)+'.json',import.meta.url));
    if(!response.ok) throw Error('Could not load this design. Please retry.');
    catalog.set(id,await response.json());
  }
}
function assemble(root,spec,mats,data){
  const meshes=data.meshes.map(([positions,indices])=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setIndex(indices);g.computeVertexNormals();return g;
  });
  const group=new THREE.Group();
  const ring=['ring','band'].includes(spec.type);
  if(ring) group.rotation.x=-Math.PI/2;
  root.add(group);root.userData.R=8.4;
  const factor=Math.cbrt((spec.ct||1)/(spec.baseCt||1));
  for(const [index,kind,pos,rotation] of data.instances){
    if(kind==='claw' && !meshes[index].userData.smooth){
      const original=meshes[index];original.deleteAttribute('normal');
      const smooth=mergeVertices(original,.0005);
      smooth.computeVertexNormals();smooth.userData.smooth=true;meshes[index]=smooth;
    }
    if(kind==='stone' && meshes[index].index){
      meshes[index]=meshes[index].toNonIndexed();meshes[index].computeVertexNormals();
      const g=meshes[index];g.computeBoundingBox();
      const box=g.boundingBox, size=box.getSize(new THREE.Vector3()), attr=g.attributes.position;
      const uv=[];
      for(let i=0;i<attr.count;i++)uv.push((attr.getX(i)-box.min.x)/size.x,(attr.getY(i)-box.min.y)/size.y);
      g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
    }
    const obj=new THREE.Mesh(meshes[index],kind==='stone'?mats.gem:mats.metal);
    obj.position.fromArray(pos);
    obj.rotation.set(...rotation.map(x=>x*Math.PI/180));
    if(kind==='shank')obj.scale.z=(spec.width||1.8)/1.8;
    if(spec.type==='ring' && pos[0]===0 && pos[1]===0 && pos[2]>10 && (kind==='stone'||kind==='claw')){
      obj.scale.setScalar(factor);
      obj.position.z=9.55+(pos[2]-9.55)*factor;
    }
    group.add(obj);
  }
  return root;
}

function capsuleBetween(a, b, r, mat) {
  const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); return m;
}
function setGem(shape, d, mats, prongCount = 4) {
  const g = new THREE.Group(), gem = new THREE.Mesh(gemGeometry(shape, d), mats.gem); g.add(gem);
  const o = outline(shape, 360), pick = a => { let best = o[0], bd = 9; for (const p of o) { const da = Math.abs(((Math.atan2(p[1], p[0]) - a + 9 * Math.PI) % TAU) - Math.PI); if (da < bd) { bd = da; best = p; } } return best; };
  const angles = prongCount === 6 ? [0, 1, 2, 3, 4, 5].map(i => i * TAU / 6 + Math.PI / 6) :
    ["pear", "heart"].includes(shape) ? [-Math.PI / 2, Math.PI / 5, Math.PI * 4 / 5, Math.PI / 2] :
    shape === "marquise" ? [Math.PI / 2, -Math.PI / 2, 0.35, Math.PI - 0.35] : [1, 3, 5, 7].map(i => i * Math.PI / 4);
  const pr = 0.032 * d + 0.14;
  angles.forEach(a => { const p = pick(a), top = new THREE.Vector3(p[0] * d * 0.98, 0.07 * d, p[1] * d * 0.98), base = new THREE.Vector3(p[0] * d * 0.35, -0.55 * d, p[1] * d * 0.35);
    g.add(capsuleBetween(base, top, pr, mats.metal)); });
  const basket = new THREE.Mesh(new THREE.TorusGeometry(d * 0.3, pr * 0.8, 8, 40), mats.metal); basket.rotation.x = Math.PI / 2; basket.position.y = -0.3 * d; g.add(basket);
  return g;
}

/* ---------- jewelry builders (mm units) ---------- */
// spec: {type:'ring'|'band'|'stud'|'drop'|'pendant'|'tennis', shape, ct, style:'solitaire'|'halo'|'three'|'pave', prongs, width}
export function buildPiece(spec, metalKey = "w") {
  const mats = { metal: metalMat(metalKey), gem: gemMat(spec.shape==="emerald"||spec.shape==="asscher"), small: smallGemMat() };
  const root = new THREE.Group(); root.userData.mats = mats;
  if (catalog.has(spec.sku)) return assemble(root,spec,mats,catalog.get(spec.sku));
  const d = 6.4 * Math.cbrt(spec.ct || 1); // girdle diameter of a round of this carat
  const type = spec.type || "ring";
  if (type === "ring" || type === "band") {
    const R = 8.4, w = spec.width || 1.9, t = 1.55, prof = [];
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * TAU; prof.push(new THREE.Vector2(R + t / 2 + (t / 2) * Math.cos(a) * (Math.cos(a) > 0 ? 1 : 0.7), (w / 2) * Math.sin(a))); }
    const band = new THREE.Mesh(new THREE.LatheGeometry(prof, 140), mats.metal); band.rotation.z = Math.PI / 2; root.add(band); // axis = X
    const top = R + t;
    const pave = (from, to, n, s = 1.15) => { const sg = gemGeometry("round", s); for (let i = 0; i < n; i++) { const a = from + (to - from) * (i + 0.5) / n;
      const m = new THREE.Mesh(sg, mats.small); m.position.set(0, Math.cos(a) * (top - 0.05), Math.sin(a) * (top - 0.05)); m.rotation.x = a; root.add(m); } };
    if (type === "band") { pave(0, TAU, 44, 1.5); root.userData.R = R; return root; }
    const style = spec.style || "solitaire", h = top + 0.55 * d + 0.4;
    const head = setGem(spec.shape || "round", d, mats, spec.prongs || 4); head.position.y = h; root.add(head);
    if (style === "pave" || style === "halo") pave(-1.25, 1.25, 26);
    if (style === "halo") { const n = 26, o = outline(spec.shape || "round", n); o.forEach(p => { const m = new THREE.Mesh(gemGeometry("round", 0.9), mats.small);
      m.position.set(p[0] * d * 0.9, h - 0.22 * d, p[1] * d * 0.9); head.parent.add(m); }); }
    if (style === "three") { [-1, 1].forEach(sd => { const sgm = setGem(spec.side || "round", d * 0.6, mats, 4); const a = sd * 0.42;
      sgm.position.set(0, Math.cos(a) * (top + 0.3 * d), Math.sin(a) * (top + 0.3 * d)); sgm.rotation.x = a; root.add(sgm); }); }
    if (spec.rope) { const tw = new THREE.Mesh(new THREE.TorusGeometry(top - 0.15, 0.32, 8, 160), mats.metal); tw.rotation.y = Math.PI / 2; root.add(tw); }
    root.userData.R = R; return root;
  }
  if (type === "stud" || type === "drop") {
    [-1, 1].forEach(sd => { const g = setGem(spec.shape || "round", d * 0.8, mats, 4); g.rotation.x = Math.PI / 2; g.position.x = sd * d * 0.9; root.add(g);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 6, 12), mats.metal); post.rotation.x = Math.PI / 2; post.position.set(sd * d * 0.9, 0, -3.5); root.add(post);
      if (type === "drop") { const loop = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.3, 8, 24), mats.metal); loop.position.set(sd * d * 0.9, d * 0.75, 0); root.add(loop); } });
    return root;
  }
  if (type === "pendant") {
    const g = setGem(spec.shape || "round", d, mats, 4); g.rotation.x = Math.PI / 2; root.add(g);
    const bail = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.35, 8, 30), mats.metal); bail.position.y = d * 0.8; bail.rotation.y = Math.PI / 2; root.add(bail);
    const pts = []; for (let i = 0; i <= 80; i++) { const a = -Math.PI * 0.9 + (i / 80) * Math.PI * 1.8; pts.push(new THREE.Vector3(Math.sin(a) * 20, d * 0.8 + 20 - Math.cos(a) * 20 + 0.2, -Math.abs(Math.sin(a)) * 3)); }
    root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.25, 6), mats.metal)); return root;
  }
  if (type === "tennis") { const n = spec.n || 38, Rr = spec.radius || 26, s = spec.stone || 3.2, sg = gemGeometry("round", s);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU, cup = new THREE.Group();
      const gm = new THREE.Mesh(sg, mats.gem); cup.add(gm);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.55, s * 0.3, s * 0.55, 12, 1, true), mats.metal); c.position.y = -s * 0.25; cup.add(c);
      cup.position.set(Math.cos(a) * Rr, 0, Math.sin(a) * Rr); cup.rotation.y = -a; root.add(cup); }
    root.rotation.x = 0.5; return root; }
  return root;
}
export function setMetal(root, k) { const m = METAL[k] || METAL.w, mat = root.userData.mats.metal; mat.color.setHex(m.color); mat.roughness = m.rough; }

function envFor(renderer) { const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromScene(new RoomEnvironment(), 0.03).texture; pm.dispose(); return env; }
function fit(obj, camera, controls, pad = 1.35, type = "ring") {
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  obj.position.sub(c); const r = size.length() / 2 * pad / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 0.8; const ring = type === "ring" || type === "band", el = type === "tennis" ? 0.9 : ring ? 0.88 : 0.28, yaw = ring ? 0.48 : Math.PI / 2 - 0.25;
  camera.position.set(Math.cos(yaw) * Math.cos(el), Math.sin(el), Math.sin(yaw) * Math.cos(el)).multiplyScalar(r); camera.near = r / 50; camera.far = r * 20; camera.updateProjectionMatrix();
  if (controls) { controls.target.set(0, 0, 0); controls.minDistance = r * 0.8; controls.maxDistance = r * 4; controls.update(); }
}

/* ---------- 360° viewer ---------- */
export function mountViewer(el, spec, metal = "w") {
  const W = () => el.clientWidth, H = () => el.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5,devicePixelRatio))); renderer.setSize(W(), H()); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.environment = envFor(renderer);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(5, 10, 7); scene.add(key); [[-6, 8, 4], [4, 6, -6], [0, 12, 0]].forEach(p => { const l = new THREE.PointLight(0xffffff, 120); l.position.set(...p); scene.add(l); });
  const camera = new THREE.PerspectiveCamera(32, W() / H(), 0.1, 1000);
  const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.autoRotate = true; controls.autoRotateSpeed = 1.15; if (window.AV3D_NOSPIN) controls.autoRotate = false; controls.enablePan = false;
  let piece; const set = (s, m) => { if (piece) scene.remove(piece); piece = buildPiece(s, m);  scene.add(piece); fit(piece, camera, controls, 1.35, s.type); };
  set(spec, metal);
  renderer.domElement.addEventListener("pointerdown", () => controls.autoRotate = false);
  const ro = new ResizeObserver(() => { renderer.setSize(W(), H()); camera.aspect = W() / H(); camera.updateProjectionMatrix(); }); ro.observe(el);
  let alive = true; (function loop() { if (!alive) return; controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop); })();
  return { setMetal: k => setMetal(piece, k), rebuild: (s, m) => set(s, m), spin: on => controls.autoRotate = on,
    destroy() { alive = false; ro.disconnect(); renderer.dispose(); el.innerHTML = ""; } };
}

/* ---------- virtual try-on ---------- */
let landmarkerP = null, videoLandmarker = null;
async function getLandmarker(mode) {
  if (!landmarkerP) landmarkerP = (async () => {
    const v = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs");
    const fs = await v.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
    const mk = (runningMode, delegate) => v.HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task", delegate }, runningMode, numHands: 1, minHandDetectionConfidence: 0.4 });
    let img; try { img = await mk("IMAGE", "GPU"); } catch { img = await mk("IMAGE", "CPU"); }
    return { v, mk, img };
  })();
  const L = await landmarkerP;
  if (mode === "VIDEO") { if (!videoLandmarker) { try { videoLandmarker = await L.mk("VIDEO", "GPU"); } catch { videoLandmarker = await L.mk("VIDEO", "CPU"); } } return videoLandmarker; }
  return L.img;
}

/* stage: element that holds the media (img or video, object-fit: contain handled here) and receives an overlay canvas */
export function mountTryOn(stage, spec, metal = "w", ui = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, Math.max(1.5,devicePixelRatio))); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  const cv = renderer.domElement; cv.className = "to-canvas"; stage.appendChild(cv);
  const scene = new THREE.Scene(); scene.environment = envFor(renderer);
  const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(0, 4, 10); scene.add(dl);
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000);
  let piece, holder = new THREE.Group(), tilt = new THREE.Group(); scene.add(holder); holder.add(tilt); holder.visible = false;
  const occ = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 60, 32), new THREE.MeshBasicMaterial({ colorWrite: false }));
  occ.rotation.z = Math.PI / 2; occ.renderOrder = -1;
  const build = (s, m) => { if (piece) tilt.remove(piece); piece = buildPiece({ ...s, type: s.type === "band" ? "band" : "ring" }, m); piece.rotation.x = Math.PI / 2;  tilt.add(piece);
    occ.scale.set(piece.userData.R * 0.97, 1, piece.userData.R * 0.97); piece.add(occ); };
  build(spec, metal);
  let media = null, mirror = false, running = false, raf = 0, stream = null, manual = null, sm = null;
  const box = () => { // displayed media rect inside stage (object-fit: contain)
    const sw = stage.clientWidth, sh = stage.clientHeight, mw = media.videoWidth || media.naturalWidth, mh = media.videoHeight || media.naturalHeight;
    const s = Math.min(sw / mw, sh / mh); return { x: (sw - mw * s) / 2, y: (sh - mh * s) / 2, w: mw * s, h: mh * s }; };
  const resize = () => { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h); cam.left = 0; cam.right = w; cam.top = 0; cam.bottom = -h; cam.updateProjectionMatrix(); };
  resize(); const ro = new ResizeObserver(() => {
    const oldWidth=cam.right, oldHeight=-cam.bottom;
    resize();
    if (!manual || !media || !oldWidth || !oldHeight) return;
    const b=box(), ratio=1/Math.min(oldWidth/b.w,oldHeight/b.h);
    manual.x=stage.clientWidth/2+(manual.x-oldWidth/2)*ratio;
    manual.y=stage.clientHeight/2+(manual.y-oldHeight/2)*ratio;
    manual.r*=ratio;
    place(manual); render();
  }); ro.observe(stage);
  let scale = 1, turn = 0, generation = 0, previousTime = 0;
  const front = new THREE.Vector3(0,0,1);
  function place(t) {
    holder.visible = true;
    holder.position.set(t.x,-t.y,0);
    holder.scale.setScalar(t.r * scale / piece.userData.R);
    holder.quaternion.copy(t.q);
    tilt.rotation.set(0,0,0);
    holder.rotateOnWorldAxis(front,turn);
    piece.rotation.x = Math.PI / 2;
  }
  function fromLandmarks(res) {
    const lm = res.landmarks?.[0];
    if (!lm) return null;
    const b = box();
    const point = i => new THREE.Vector3(
      b.x + (mirror ? 1-lm[i].x : lm[i].x)*b.w,
      -b.y-lm[i].y*b.h, -lm[i].z*b.w);
    const a = point(13), joint = point(14), along = joint.clone().sub(a);
    const length = along.length();
    if (length < 5 || Math.hypot(along.x,along.y) < length*.35) return null;
    const center = a.clone().lerp(joint,.36);
    const axis = along.normalize();
    const across = point(17).sub(point(5)).normalize();
    const normal = axis.clone().cross(across);
    if (normal.length() < .35) return null;
    normal.normalize();
    // The detector sees the raw frame. Only the displayed selfie is reflected.
    const label = (res.handednesses || res.handedness)?.[0]?.[0];
    if (label && label.score > .7) {
      if ((label.categoryName === "Right") !== mirror) normal.negate();
    } else if (normal.z < 0) normal.negate();
    const side = normal.clone().cross(axis).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(axis,side,normal));
    // Project adjacent knuckle spacing across the finger, limiting the
    // influence of spread fingers and foreshortening with bone length.
    const gap = Math.abs(point(9).sub(point(17)).dot(side))*.5;
    const r = THREE.MathUtils.clamp(.39*gap + .055*length,.17*length,.27*length);
    return {x:center.x,y:-center.y,r,q};
  }
  function smooth(t) {
    const now = performance.now(), dt = now-previousTime;
    previousTime = now;
    const distance = sm ? Math.hypot(t.x-sm.x,t.y-sm.y) : Infinity;
    if (!sm || dt>250 || distance>5*t.r) return sm=t;
    const motion = Math.min(1,distance/Math.max(t.r,1));
    const gain = ms => 1-Math.exp(-dt/ms);
    const k = gain(85-70*motion);
    sm.x += (t.x-sm.x)*k;
    sm.y += (t.y-sm.y)*k;
    sm.r += (t.r-sm.r)*gain(115-65*motion);
    sm.q.slerp(t.q,gain(80-50*motion));
    return sm;
  }
  const render = () => renderer.render(scene, cam);
  function status(s) { ui.onStatus && ui.onStatus(s); }

  async function photo(src) {
    stop(); const ticket=generation; manual = null; sm = null; mirror = false; holder.visible = false; render();
    const img = new Image(); img.crossOrigin = "anonymous"; img.className = "to-media"; img.src = src; await img.decode(); if(ticket!==generation)return;
    stage.querySelector(".to-media")?.remove(); stage.insertBefore(img, cv); media = img; resize(); status("finding your hand…");
    let t;
    try {
      const lmk = await getLandmarker("IMAGE");
      if(ticket!==generation)return;
      t = fromLandmarks(lmk.detect(img));
    } catch { if(ticket!==generation)return; }
    if (t) { manual=t; place(t); status("ok"); } else { const b = box(); manual = { x: b.x + b.w / 2, y: b.y + b.h * 0.45, q: new THREE.Quaternion().setFromAxisAngle(front,Math.PI/2), r: b.w * 0.05, flip: false }; place(manual); status("manual"); }
    render(); return !!t;
  }
  async function camera(facing = "user") {
    stop(); const ticket=generation; manual = null; sm = null; status("starting camera…");
    const nextStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    if(ticket!==generation){nextStream.getTracks().forEach(track=>track.stop());return false;}
    stream=nextStream;
    try {
    const v = document.createElement("video"); v.className = "to-media"; v.playsInline = true; v.muted = true; v.srcObject = stream; await v.play(); if(ticket!==generation)return false;
    mirror = (stream.getVideoTracks()[0].getSettings().facingMode || facing) === "user"; v.style.transform = mirror ? "scaleX(-1)" : "";
    stage.querySelector(".to-media")?.remove(); stage.insertBefore(v, cv); media = v; resize(); holder.visible = false;
    const lmk = await getLandmarker("VIDEO"); if(ticket!==generation)return false; running = true; status("show the back of your hand");
    let last = -1, miss = 0;
    const loop = () => { if (!running) return; if (v.currentTime !== last) { last = v.currentTime; const res = lmk.detectForVideo(v, performance.now()); const t = fromLandmarks(res);
        if (t) { miss = 0; place(smooth(t)); status("ok"); } else if (++miss > 2) { holder.visible = false; sm = null; status("show the back of your hand"); } }
      render(); raf = requestAnimationFrame(loop); };
    loop(); return true;
    } catch(error){if(ticket!==generation)return false; stop(); throw error;}
  }
  function stop() { generation++; running = false; cancelAnimationFrame(raf); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
  // manual adjust (when detection fails on a photo): drag to move, slider for size/rotation
  let drag = null;
  cv.addEventListener("pointerdown", e => { if (!manual) return; const r = cv.getBoundingClientRect(); drag = { dx: e.clientX - r.left - manual.x, dy: e.clientY - r.top - manual.y }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!manual || !drag) return; const r = cv.getBoundingClientRect(); manual.x = e.clientX - r.left - drag.dx; manual.y = e.clientY - r.top - drag.dy; place(manual); render(); });
  cv.addEventListener("pointerup", () => drag = null);
  return {
    photo, camera, stop,
    setMetal: k => { setMetal(piece, k); render(); },
    rebuild: (s, m) => { const vis = holder.visible; build(s, m); holder.visible = vis; if (manual) place(manual); else if (sm) place(sm); render(); },
    adjust: (size, rotation) => {
      scale=size; turn=rotation;
      if (manual || sm) { place(manual || sm); render(); }
    },
    snapshot() { const out = document.createElement("canvas"); out.width = cv.width; out.height = cv.height; const g = out.getContext("2d"), b = box(), pr = cv.width / stage.clientWidth;
      g.fillStyle = "#eef1f5"; g.fillRect(0, 0, out.width, out.height);
      g.save(); if (mirror) { g.translate(out.width, 0); g.scale(-1, 1); g.drawImage(media, (stage.clientWidth - b.x - b.w) * pr, b.y * pr, b.w * pr, b.h * pr); } else g.drawImage(media, b.x * pr, b.y * pr, b.w * pr, b.h * pr);
      g.restore(); render(); g.drawImage(cv, 0, 0); return out.toDataURL("image/jpeg", 0.92); },
    destroy() { stop(); ro.disconnect(); renderer.dispose(); stage.innerHTML = ""; },
  };
}

window.AV3D = { loadModel, mountViewer, mountTryOn, buildPiece };
window.dispatchEvent(new Event("av3d-ready"));
