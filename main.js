import * as THREE from 'three';

/* ═══════════════════════════════════════════════════════════
   에셋 경로: assets 폴더에 같은 이름으로 파일을 넣으면 자동 교체
   (없는 파일은 임시 그래픽으로 표시됩니다)
   ═══════════════════════════════════════════════════════════ */
const ASSETS = {
  logo: 'assets/logo.png',            // 원본 로고 → 흰색으로 바꿔 상단에 사용
  logoStone: 'assets/logo-stone.png', // 돌 질감 로고 (흰 배경) → 상단 로고
  youtube: '',                      // 유튜브 영상 ID. 예) https://youtu.be/AbCdEf → 'AbCdEf'
  song: 'assets/music/out-of-orbit.mp3', // CD를 누르면 재생되는 노래
  soundcloud: 'https://soundcloud.com/seorealofficial/out-of-orbit', // (참고용, 화면에는 표시 안 함)
  mvThumb: 'assets/mv/thumb.mp4',     // 메인 MV 스크린 루프 영상 (블랙홀)
  cd: 'assets/music/cd-a.jpg',          // 디스코그래피 회전 CD 앞면 (실버)
  cdBack: 'assets/music/cd-b.jpg',      // 누르면 뒤집혀 나오는 뒷면 (블랙)
  video: {
    warp: 'assets/video/warp.mp4',      // 탑승 후 비행 (블랙홀 통과)
    moon: 'assets/video/moon.mp4', stick: 'assets/video/lightstick.mp4',
    cd: 'assets/video/cd.mp4', poster: 'assets/video/motion-poster.mp4',
    teaser: 'assets/video/teaser.mp4', logoDraw: 'assets/video/logo-draw.mp4'
  },
  mv: [1, 2, 3, 4].map(n => `assets/mv/scene${n}.jpg`),
  gallery: Array.from({ length: 20 }, (_, i) => `assets/gallery/${String(i + 1).padStart(2, '0')}.jpg?v=1796621137`),
  goods: {
    album: 'assets/goods/album.jpg', moon: 'assets/goods/moon-case.jpg', archive: 'assets/goods/story-archive.jpg',
    card: 'assets/goods/signed-card.jpg', slogan: 'assets/goods/slogan.jpg', ticket: 'assets/goods/ticket.jpg',
    photocard: 'assets/goods/photocard.jpg', kit: 'assets/goods/kit.jpg', player: 'assets/goods/cd-player.jpg'
  },
  posters: ['assets/tour/poster-light.jpg', 'assets/tour/poster-dark.jpg']
};

const $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const backOut = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });

/* ───── 렌더러 / 씬 ───── */
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setClearColor(0x000000, 1);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 800);
let baseZ = 6.4, lookY = 0;

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const narrow = w < 900;
  baseZ = narrow ? (w < h ? 9.2 : 7.4) : 6.4;
  lookY = narrow ? -0.45 : 0;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
camera.position.set(0, 0, baseZ);

scene.add(new THREE.HemisphereLight(0x9a9cc8, 0x050507, 0.45));
const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(-2.5, 4.5, 7); scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(4, -1, 5); scene.add(fill);
const rim = new THREE.DirectionalLight(0xBFBFE9, 1.6); rim.position.set(5, 1.5, -5); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0xBFBFE9, .6); rim2.position.set(-5, -2, -3); scene.add(rim2);

/* ───── 노이즈 ───── */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const P = new Uint8Array(512);
{ const r = rng(11); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const h3 = (x, y, z) => P[P[P[x & 255] + (y & 255)] + (z & 255)] / 255;
function vnoise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), fx = x - X, fy = y - Y, fz = z - Z;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  return lerp(lerp(lerp(h3(X, Y, Z), h3(X + 1, Y, Z), u), lerp(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v),
    lerp(lerp(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), lerp(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w);
}
function fbm(x, y, z, oct = 5) { let s = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { s += a * (vnoise(x * f + 17, y * f + 31, z * f + 7) * 2 - 1); f *= 2.03; a *= .5; } return s; }

/* ───── 달 표면 텍스처 (캔버스) ───── */
function surfaceCanvas(w, h, seed, base, spread) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 45; i++) {
    const l = Math.floor(r() * spread), s = r() * 2.2 + .4;
    g.fillStyle = `rgba(${l},${l},${l + 5},${.2 + r() * .35})`; g.fillRect(r() * w, r() * h, s, s);
  }
  for (let i = 0; i < 320; i++) {
    const x = r() * w, y = r() * h, rad = r() * r() * w / 70 + 2;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(0,0,0,.38)'); gr.addColorStop(.7, 'rgba(0,0,0,.12)');
    gr.addColorStop(.86, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
  }
  return c;
}

/* 돌 질감 로고(흰 배경) → 투명 배경으로 바꿔 상단에 사용 */
function keyWhite(img, w = 1000) {
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * img.height / img.width);
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const m = Math.min(p[i], p[i + 1], p[i + 2]); p[i + 3] = Math.round(p[i + 3] * clamp((250 - m) / 24)); }
  g.putImageData(d, 0, 0); return c.toDataURL('image/png');
}

/* 원본 로고(흰 배경 위 검은 글자) → 투명 배경 위 흰 글자 */
function whiteLogo(img, w = 1400) {
  const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * img.height / img.width);
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { const l = (p[i] + p[i + 1] + p[i + 2]) / 3; p[i + 3] = Math.round(p[i + 3] * clamp((235 - l) / 200)); p[i] = p[i + 1] = p[i + 2] = 255; }
  g.putImageData(d, 0, 0); return c.toDataURL('image/png');
}
/* ───── SEOREAL 운석: 레퍼런스 렌더(96프레임 360° 턴테이블)를 그대로 사용 ─────
   assets/rock/sheet.jpg = 630×380 프레임 96장 (12열 × 8행). 드래그/자동회전 각도 → 프레임 */
const ROCK = { src: 'assets/rock/sheet.jpg', maskSrc: 'assets/rock/mask.png', n: 96, cols: 12, fw: 630, fh: 380, w: 5 };
const rockG = new THREE.Group(); rockG.visible = false; scene.add(rockG);
let rockSheet = null, rockMaskSheet = null, rockPlane = null, rockMat = null;
const rockSlot = [null, null]; // [ {f, ctx, tex}, ... ] 지금 프레임 / 다음 프레임 (알파 마스크까지 구워 둠)
let ang = 0; // 회전 각도 (rad). 0 = 로고 정면

async function buildRock() {
  const [sheet, stoneImg, maskSheet] = await Promise.all([loadImg(ROCK.src), loadImg(ASSETS.logoStone), loadImg(ROCK.maskSrc)]);
  const logoImg = await loadImg(ASSETS.logo);
  if (logoImg) { const l = $('#logo'); l.innerHTML = ''; const im = new Image(); im.alt = 'SEOREAL'; im.src = whiteLogo(logoImg); l.append(im); }
  if (!sheet || !maskSheet) return;
  rockSheet = sheet; rockMaskSheet = maskSheet;
  for (let i = 0; i < 2; i++) {
    const mk = () => { const c = document.createElement('canvas'); c.width = ROCK.fw; c.height = ROCK.fh;
      const tex = new THREE.CanvasTexture(c); tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.colorSpace = THREE.NoColorSpace; return [c.getContext('2d'), tex]; };
    const [ctx, tex] = mk(), [mctx, mtex] = mk();
    rockSlot[i] = { f: -1, ctx, tex, mctx, mtex };
  }
  const mat = rockMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: rockSlot[0].tex }, alpha: { value: rockSlot[0].mtex } }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D map, alpha; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(map, vUv).rgb, texture2D(alpha, vUv).r); }' // 알파 = 미리 만든 윤곽 마스크(assets/rock/mask.png)
  });
  rockPlane = new THREE.Mesh(new THREE.PlaneGeometry(ROCK.w, ROCK.w * ROCK.fh / ROCK.fw), mat);
  rockPlane.renderOrder = 10; // 별·은하수보다 항상 나중에(위에) 그려서 별이 돌 위로 비치지 않게
  rockG.add(rockPlane);
  drawRock();
}
const blit = (g, img, f) => { g.clearRect(0, 0, ROCK.fw, ROCK.fh); g.drawImage(img, (f % ROCK.cols) * ROCK.fw, Math.floor(f / ROCK.cols) * ROCK.fh, ROCK.fw, ROCK.fh, 0, 0, ROCK.fw, ROCK.fh); };
/* 프레임 굽기: 색은 sheet.jpg, 투명도는 mask.png (그림자까지 돌 전체를 덮도록 미리 만든 안정적인 윤곽 → 껌뻑임 없음) */
function bake(slot, f) {
  if (slot.f === f) return; slot.f = f;
  blit(slot.ctx, rockSheet, f); blit(slot.mctx, rockMaskSheet, f);
  slot.tex.needsUpdate = true; slot.mtex.needsUpdate = true;
}
// 원본 영상처럼 프레임을 정확히 한 장씩 보여줌. 다음 프레임은 미리 구워 둠
function drawRock() {
  if (!rockSheet) return;
  const n = ROCK.n, f = Math.round(((ang / (Math.PI * 2) * n) % n + n) % n) % n;
  if (rockSlot[0].f === f) return;
  if (rockSlot[1].f === f) { const t = rockSlot[0]; rockSlot[0] = rockSlot[1]; rockSlot[1] = t; } else bake(rockSlot[0], f);
  rockMat.uniforms.map.value = rockSlot[0].tex; rockMat.uniforms.alpha.value = rockSlot[0].mtex;
  bake(rockSlot[1], (f + 1) % n);
}

/* ───── 실제 우주: 은하수 + 별 ───── */
const space = new THREE.Group(); scene.add(space);
const GN = new THREE.Vector3(.35, 1, -.42).normalize(); // 은하면 기울기
const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 64, 32), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { N: { value: GN }, C: { value: new THREE.Vector3(-.55, -.2, -1).normalize() } },
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `
    uniform vec3 N, C; varying vec3 vD;
    float h(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                 mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
    float fbm(vec3 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++){ s += a * n(p); p *= 2.03; a *= .5; } return s; }
    void main(){
      vec3 d = normalize(vD);
      float b = dot(d, N), wb = b + (fbm(d * 3.) - .5) * .14;
      float band = exp(-wb * wb / .016), wide = exp(-b * b / .1);
      float core = pow(max(dot(d, C), 0.), 5.);
      float cloud = fbm(d * 6. + 3.), fine = fbm(d * 24.);
      float dust = smoothstep(.48, .74, fbm(d * 9. + 11.)) * exp(-wb * wb / .0035);
      float lum = band * (.3 + .9 * cloud) * (.55 + .7 * fine) * (.3 + 1.6 * core) + wide * .05 * cloud;
      lum *= 1. - .85 * dust;
      vec3 col = mix(vec3(.74, .75, .78), vec3(1., .96, .92), clamp(core * 1.8, 0., 1.)) * lum * .2;
      col += vec3(.8, .8, 1.) * pow(fine, 5.) * band * .07;
      col += vec3(.6, .6, .62) * .014 * smoothstep(.55, .9, fbm(d * 2.4 + 7.));
      gl_FragColor = vec4(col, 1.);
    }`
}));
/* 은하수 셰이더는 무거워서(픽셀마다 노이즈 30번) 매 프레임 그리면 버벅임 → 시작할 때 큐브맵에 한 번만 구워서 재사용 */
{
  const sz = Math.min(1536, renderer.capabilities.maxCubemapSize || 1536);
  const rt = new THREE.WebGLCubeRenderTarget(sz, { generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  const bakeScene = new THREE.Scene(); bakeScene.add(sky);
  new THREE.CubeCamera(1, 1000, rt).update(renderer, bakeScene);
  sky.geometry.dispose(); sky.material.dispose(); bakeScene.remove(sky);
  sky.material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { env: { value: rt.texture } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform samplerCube env; varying vec3 vD; void main(){ gl_FragColor = vec4(textureCube(env, normalize(vD)).rgb, 1.); }'
  });
  sky.geometry = new THREE.SphereGeometry(500, 32, 16);
}
sky.renderOrder = -2; space.add(sky);

// 별: 대부분 희미하고 소수만 밝게, 색온도 다양하게, 절반은 은하수 쪽에 몰림
const starMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { time: { value: 0 }, pr: { value: renderer.getPixelRatio() } },
  vertexShader: `attribute float size, phase; varying vec3 vC; uniform float time, pr;
    void main(){ vC = color; float tw = 1. + .22 * sin(time * (1.3 + phase * .4) + phase * 9.);
      gl_PointSize = size * pr * tw; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: `varying vec3 vC;
    void main(){ vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q);
      float a = exp(-r * 16.) + exp(-r * 4.) * .3; if (a < .004) discard; gl_FragColor = vec4(vC, a); }`,
  vertexColors: true
});
function makeStars(n, seed) {
  const r = rng(seed), p = new Float32Array(n * 3), c = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n), v = new THREE.Vector3();
  const temps = [[.86, .9, 1], [.93, .95, 1], [1, 1, 1], [1, .98, .95], [1, .95, .9], [1, .92, .86]];
  for (let i = 0; i < n; i++) {
    do v.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < .01);
    v.normalize(); if (i % 2 === 0) v.addScaledVector(GN, -v.dot(GN) * (1 - Math.pow(r(), 3))).normalize();
    v.multiplyScalar(420); p.set([v.x, v.y, v.z], i * 3);
    const m = Math.pow(r(), 10); sz[i] = 1.3 + m * 8;
    const t = temps[Math.min(5, Math.floor(Math.pow(r(), .85) * 6))], k = .3 + .6 * Math.pow(r(), 2.4) + m;
    c.set([t[0] * k, t[1] * k, t[2] * k], i * 3); ph[i] = r() * 6.28;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.setAttribute('size', new THREE.BufferAttribute(sz, 1)); g.setAttribute('phase', new THREE.BufferAttribute(ph, 1));
  return new THREE.Points(g, starMat);
}
space.add(makeStars(9000, 77));

/* ───── 워프 (빛줄기 + 크레이터 링 터널) ───── */
const warp = new THREE.Group(); scene.add(warp);
const WN = 1500, DEPTH = 320, streak = [], wpos = new Float32Array(WN * 6);
{ const r = rng(21); for (let i = 0; i < WN; i++) { const a = r() * Math.PI * 2, rad = 1.2 + Math.pow(r(), .7) * 16; streak.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad, z: -r() * DEPTH }); } }
const wgeo = new THREE.BufferGeometry(); wgeo.setAttribute('position', new THREE.BufferAttribute(wpos, 3));
const wmat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
warp.add(new THREE.LineSegments(wgeo, wmat));
const rings = [], ringMat = new THREE.LineBasicMaterial({ color: 0xBFBFE9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
for (let i = 0; i < 16; i++) {
  const pts = [], r = rng(40 + i);
  for (let k = 0; k <= 120; k++) { const a = k / 120 * Math.PI * 2, rr = 4.2 + (vnoise(Math.cos(a) * 2 + i, Math.sin(a) * 2, i) - .5) * 1.4; pts.push(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, 0)); }
  const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), ringMat);
  ring.position.z = -i * 20 - 10; ring.rotation.z = r() * 6; rings.push(ring); warp.add(ring);
}
function updateWarp(dt, speed, camZ = camera.position.z) {
  const len = .15 + speed * .045;
  for (let i = 0; i < WN; i++) {
    const s = streak[i]; s.z += speed * dt;
    if (s.z > camZ + 1) s.z -= DEPTH;
    wpos.set([s.x, s.y, s.z, s.x, s.y, s.z - len], i * 6);
  }
  wgeo.attributes.position.needsUpdate = true;
  for (const g of rings) { g.position.z += speed * dt * .9; g.rotation.z += dt * .3; if (g.position.z > camZ + 1) g.position.z -= 320; }
}

/* ───── 사운드 (Web Audio로 직접 합성) ───── */
let actx = null, master = null, ambient = null, soundOn = true, noiseBuf = null;
function audio() {
  if (actx) return actx;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain(); master.gain.value = soundOn ? .9 : 0; master.connect(actx.destination);
    noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
    const d = noiseBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  } catch (e) { actx = null; }
  return actx;
}
function env(g, t0, pts) { g.gain.setValueAtTime(.0001, t0); for (const [t, v] of pts) g.gain.exponentialRampToValueAtTime(Math.max(v, .0001), t0 + t); }
function playWarp() {
  if (!audio()) return; const t0 = actx.currentTime + .02, A = T.arrive;
  const n = actx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(110, t0);
  lp.frequency.exponentialRampToValueAtTime(2200, t0 + A - .7); lp.frequency.exponentialRampToValueAtTime(160, t0 + A + .5);
  const g = actx.createGain(); env(g, t0, [[1, .7], [A - .7, 1.1], [A + .6, .0001]]);
  n.connect(lp).connect(g).connect(master); n.start(t0); n.stop(t0 + A + .8);
  const sub = actx.createOscillator(); sub.frequency.setValueAtTime(36, t0); sub.frequency.exponentialRampToValueAtTime(72, t0 + A - .5);
  const sg = actx.createGain(); env(sg, t0, [[.8, .55], [A - .5, .7], [A + .5, .0001]]);
  sub.connect(sg).connect(master); sub.start(t0); sub.stop(t0 + A + .7);
  const rise = actx.createOscillator(); rise.type = 'sawtooth'; rise.frequency.setValueAtTime(90, t0 + .8); rise.frequency.exponentialRampToValueAtTime(1100, t0 + A - .6);
  const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.setValueAtTime(300, t0); bp.frequency.exponentialRampToValueAtTime(2600, t0 + A - .6);
  const rg = actx.createGain(); env(rg, t0, [[.8, .0001], [A - .8, .09], [A - .4, .0001]]);
  rise.connect(bp).connect(rg).connect(master); rise.start(t0); rise.stop(t0 + A - .2);
}
function playImpact() {
  if (!actx) return; const t0 = actx.currentTime;
  const o = actx.createOscillator(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(28, t0 + .9);
  const g = actx.createGain(); env(g, t0, [[.01, 1.2], [1.2, .0001]]); o.connect(g).connect(master); o.start(t0); o.stop(t0 + 1.3);
  const n = actx.createBufferSource(); n.buffer = noiseBuf; const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
  const ng = actx.createGain(); env(ng, t0, [[.01, .5], [.7, .0001]]); n.connect(hp).connect(ng).connect(master); n.start(t0); n.stop(t0 + .8);
}
const AMB = .3; // 배경음 크기
function startAmbient() { // 노트북 스피커에서도 들리도록: 낮은 드론 + 중음역 패드 + 우주 바람
  if (!audio() || ambient) return; const t0 = actx.currentTime;
  ambient = actx.createGain(); ambient.gain.setValueAtTime(.0001, t0); ambient.gain.exponentialRampToValueAtTime(AMB, t0 + 4); ambient.connect(master);
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.connect(ambient);
  for (const [f, v] of [[55, .5], [55.35, .5], [82.4, .28], [164.8, .08]]) { const o = actx.createOscillator(); o.frequency.value = f; const g = actx.createGain(); g.gain.value = v; o.connect(g).connect(lp); o.start(); }
  const n = actx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const ng = actx.createGain(); ng.gain.value = .25; n.connect(ng).connect(lp); n.start();
  const lfo = actx.createOscillator(); lfo.frequency.value = .07; const lg = actx.createGain(); lg.gain.value = 260; lfo.connect(lg).connect(lp.frequency); lfo.start();
  // 패드: 부드러운 화음이 천천히 숨 쉬듯 (A · E · A · C#)
  const pad = actx.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = 1400; pad.Q.value = .4;
  const pg = actx.createGain(); pg.gain.value = .9; pad.connect(pg).connect(ambient);
  const breath = actx.createOscillator(); breath.frequency.value = .05; const bg = actx.createGain(); bg.gain.value = .35; breath.connect(bg).connect(pg.gain); breath.start();
  for (const [f, v] of [[220, .32], [220.7, .32], [329.6, .2], [440, .12], [554.4, .06]]) { const o = actx.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const g = actx.createGain(); g.gain.value = v; o.connect(g).connect(pad); o.start(); }
  // 우주 바람: 대역을 천천히 오르내리는 노이즈
  const wind = actx.createBufferSource(); wind.buffer = noiseBuf; wind.loop = true; wind.playbackRate.value = 1.7;
  const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = .8;
  const wg = actx.createGain(); wg.gain.value = 2; wind.connect(bp).connect(wg).connect(ambient); wind.start();
  const sweep = actx.createOscillator(); sweep.frequency.value = .04; const sg = actx.createGain(); sg.gain.value = 500; sweep.connect(sg).connect(bp.frequency); sweep.start();
}
$('#snd').addEventListener('click', () => {
  soundOn = !soundOn;
  if (soundOn) { audio(); startAmbient(); actx && actx.resume(); }
  if (master) master.gain.setTargetAtTime(soundOn ? .9 : 0, actx.currentTime, .15);
  $('#snd').textContent = soundOn ? 'SOUND ON' : 'SOUND OFF'; $('#snd').setAttribute('aria-pressed', soundOn);
});

/* ───── 상태 / 타임라인 ───── */
let state = 'intro', tMain = 0, shake = 0, leaving = false;
const rockReady = buildRock();
/* ───── 인트로: 고요한 우주를 떠돌다 → 먼 은하로 끌려가 → 소용돌이 중심으로 빨려 들어감 → 메인 ───── */
scene.add(camera); camera.add(warp); warp.visible = true; wmat.opacity = 0; wmat.color.set(0x8c8c8c);
const intro = new THREE.Group(); scene.add(intro);
const GAL = new THREE.Vector3(0, -6, -260), GR = 64; // 은하 위치 · 반지름
// 은하: 입자 나선. 셰이더에서 입자가 중심으로 흘러들고(빨려 듦) 안쪽일수록 빨리 돎
const galMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uFlow: { value: 0 }, uSpin: { value: 0 }, uOp: { value: 0 }, uPr: { value: renderer.getPixelRatio() } },
  vertexShader: `attribute float r0, th, hh, b; uniform float uFlow, uSpin, uOp, uPr; varying float vA;
    void main(){
      float r = mod(r0 - uFlow * (1.4 + 9. / (r0 * .12 + 1.)), ${GR}.) + .6;
      float a = th + 2.6 * log(r) + uSpin * 7. / (r * .09 + 1.);
      vec3 q = vec3(cos(a) * r, hh * (.25 + 2.2 / (r * .25 + 1.)), sin(a) * r);
      vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv;
      gl_PointSize = uPr * clamp(260. / -mv.z, .7, 2.4);
      vA = uOp * b * (.55 + 1.1 * exp(-r / 9.)) * smoothstep(${GR}., ${GR - 14}., r) * smoothstep(.6, 3., r);
    }`,
  fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - .5; float d = dot(c, c); if (d > .25) discard; gl_FragColor = vec4(vec3(1.), min(vA, 1.) * (1. - d * 3.)); }`
});
{
  const N = innerWidth < 760 ? 45000 : 90000, r = rng(808), A = new Float32Array(N), T = new Float32Array(N), H = new Float32Array(N), B = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const arm = i % 2, inArm = r() < .72;
    A[i] = Math.pow(r(), inArm ? .9 : .6) * GR;
    T[i] = arm * Math.PI + (inArm ? (r() - .5) * (r() - .5) * 2.2 : r() * 6.28);
    H[i] = (r() + r() + r() - 1.5) * 1.6;
    B[i] = (inArm ? .35 + .65 * r() : .15 + .35 * r()) * (r() < .015 ? 3 : 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  g.setAttribute('r0', new THREE.BufferAttribute(A, 1)); g.setAttribute('th', new THREE.BufferAttribute(T, 1));
  g.setAttribute('hh', new THREE.BufferAttribute(H, 1)); g.setAttribute('b', new THREE.BufferAttribute(B, 1));
  const gal = new THREE.Points(g, galMat); gal.frustumCulled = false;
  const tilt = new THREE.Group(); tilt.position.copy(GAL); tilt.rotation.set(.42, 0, -.32); tilt.add(gal); intro.add(tilt);
}
// 가까운 우주 먼지: 지나칠 때 시차가 생겨 '이동하고 있다'는 느낌
{
  const N = 7000, r = rng(55), p = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) p.set([(r() - .5) * 160, (r() - .5) * 110, 30 - r() * 330], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  intro.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xb4b4b4, size: 1.3, sizeAttenuation: false, transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })));
}
let tw = 0, hitDone = false;
const ID = 6.6, OUTT = 5.7; // 전체 길이 · 암전 시작
const CAM0 = new THREE.Vector3(0, 0, 20), CAM1 = new THREE.Vector3(2, 9, GAL.z + 16), LOOK0 = GAL.clone(), LOOK1 = GAL.clone().add(new THREE.Vector3(0, -2, -8));
const flowAt = t => .15 * t + .9 * Math.pow(clamp((t - 1.2) / 4.5), 3) * 4.5; // 빨려 드는 양(누적)
const FREEZE = +new URLSearchParams(location.search).get('t') || 0; // 작업용: ?t=3 이면 3초 지점에서 정지
function introFrame(raw, dt, t) {
  tw = FREEZE || tw + Math.min(raw, .25);
  const s = clamp(tw / OUTT), u = Math.pow(s, 2.7); // 처음엔 거의 떠 있다가 점점 가속
  const pos = CAM0.clone().lerp(CAM1, u), look = LOOK0.clone().lerp(LOOK1, u);
  const sh = reduce ? 0 : .01 + .12 * Math.pow(s, 4);
  pos.x += Math.sin(t * .5) * .5 * (1 - s) + (Math.random() - .5) * sh; pos.y += Math.cos(t * .4) * .35 * (1 - s) + (Math.random() - .5) * sh;
  const v = 2.7 * Math.pow(s, 1.7) * CAM0.distanceTo(CAM1) / OUTT; // 대략의 속도
  camera.position.copy(pos); camera.lookAt(look); camera.rotateZ(Math.sin(t * .2) * .03 + s * s * .35); // 빨려 들수록 화면이 돌아감
  space.position.copy(camera.position);
  galMat.uniforms.uOp.value = clamp(tw / 1.4); galMat.uniforms.uFlow.value = flowAt(tw); galMat.uniforms.uSpin.value = .1 * tw + 1.4 * Math.pow(s, 3);
  updateWarp(dt, Math.min(240, v * 1.2), 0); wmat.opacity = .28 * clamp((v - 25) / 90);
  if (s > .6 && Math.random() < .12) buzz(10 + s * 30);
  return 46 + 30 * Math.pow(s, 3); // 화각: 빨려 들수록 넓어짐
}
requestAnimationFrame(() => $('#veil').classList.add('lift'));
setTimeout(() => $('#inLine').classList.add('on'), reduce ? 0 : 700);
setTimeout(() => $('#inLine').classList.remove('on'), reduce ? 0 : 3200);
async function leaveIntro(fast) {
  if (leaving) return; leaving = true;
  const v = $('#veil'); v.classList.remove('lift'); v.classList.add('down');
  await new Promise(r => setTimeout(r, fast ? 0 : 900)); await rockReady;
  $('#intro').classList.add('out'); enterMain(false);
  v.classList.remove('down'); v.classList.add('lift');
}
$('#skip').addEventListener('click', () => leaveIntro());
// 주소 뒤에 ?skip 을 붙이면 인트로 없이 바로 메인 (작업용)
if (new URLSearchParams(location.search).has('skip')) leaveIntro(true);

function enterMain(withFx) {
  state = 'main'; tMain = 0;
  warp.visible = false; intro.visible = false; rockG.visible = true; space.position.set(0, 0, 0);
  document.body.classList.remove('warping'); document.body.classList.add('main');
  if (withFx) startAmbient(); else soundOn = false, $('#snd').textContent = 'SOUND OFF', $('#snd').setAttribute('aria-pressed', 'false');
  const ui = $('#ui'); ui.hidden = false; requestAnimationFrame(() => ui.classList.add('on'));
  vel.x = .05;
  if (location.hash) route();
}

/* ───── 드래그 회전 ───── */
const vel = { x: 0, y: 0 }; let drag = null;
canvas.addEventListener('pointerdown', e => {
  if (state !== 'main') return;
  drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); document.body.classList.add('grabbing');
});
canvas.addEventListener('pointermove', e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY };
  vel.x = -dx * .006; ang += vel.x;
  $('#hintTxt').textContent = 'SIGNAL CAPTURED';
});
const endDrag = () => { drag = null; document.body.classList.remove('grabbing'); };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
const SPIN = Math.PI * 2 / 4; // 자동 회전 = 원본 돌.mp4 속도 그대로 (24fps × 96프레임 = 4초에 한 바퀴)

/* 마우스 시차 */
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });
const objs = [...document.querySelectorAll('.obj')];

/* ───── 루프 ───── */
const clock = new THREE.Clock();
function frame() {
  if (galleryOn) { clock.getDelta(); requestAnimationFrame(frame); return; } // 갤러리 열려 있으면 메인 장면 쉬기
  const raw = clock.getDelta(), dt = Math.min(raw, .05), t = clock.elapsedTime;
  mouse.sx = lerp(mouse.sx, mouse.x, .06); mouse.sy = lerp(mouse.sy, mouse.y, .06);
  let fovT = 40;

  let camDone = false;
  if (state === 'intro') { fovT = introFrame(raw, dt, t); camDone = true; if (tw >= OUTT && !FREEZE) leaveIntro(); }
  else if (state === 'main') {
    tMain += dt; shake *= .9;
    const s = reduce ? 1 : .6 + .4 * (1 - Math.pow(1 - clamp(tMain / 2.4), 4)); rockG.scale.setScalar(Math.max(.001, s));
    if (!drag) { vel.x *= .95; ang += vel.x + (reduce ? 0 : SPIN * dt); }
    drawRock();
    rockG.position.y = reduce ? 0 : Math.sin(t * .7) * .05;
  }

  space.rotation.y += dt * .004; starMat.uniforms.time.value = t;
  camera.fov = lerp(camera.fov, fovT, state === 'intro' ? .3 : .06); camera.updateProjectionMatrix();
  const px = state === 'main' ? mouse.sx * .35 : 0, py = state === 'main' ? -mouse.sy * .22 : 0;
  if (!camDone) { camera.position.set(px + (Math.random() - .5) * shake, py + (Math.random() - .5) * shake, baseZ); camera.lookAt(0, lookY, 0); }
  if (rockPlane) rockPlane.quaternion.copy(camera.quaternion); // 항상 카메라를 향하게
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ───── 달의 위상 (Sequence) ───── */
function phase(p) {
  const a = p * Math.PI * 2, rx = (9 * Math.abs(Math.cos(a))).toFixed(2), wax = p < .5;
  const s1 = wax ? 1 : 0, s2 = wax ? (p < .25 ? 0 : 1) : (p < .75 ? 0 : 1);
  return `<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="none" stroke="#AAABAF" stroke-width=".8"/><path d="M10 1A9 9 0 0 ${s1} 10 19A${rx} 9 0 0 ${s2} 10 1Z" fill="#BFBFE9"/></svg>`;
}

/* ───── 패널 콘텐츠 ───── */
const media = (src, glyph = 'bh', alt = '') => `<div class="media"><svg><use href="#${glyph}"/></svg><img src="${src}" alt="${alt}" data-m></div>`;
const bi = (en, kr) => `<div class="bi"><div class="en">${en}</div><div>${kr}</div></div>`;
// [이름, 파일 이름, 번호, 포지션, 생일] (멤버 프로필 카드 기준)
const MEMBERS = [['DIAN', 'dian', '01', 'Leader', '2008.07.29'], ['SEI', 'sei', '02', 'Center', '2009.05.05'], ['YEON', 'yeon', '03', 'Rapper', '2008.06.24'], ['KIEL', 'kiel', '04', 'Dancer', '2009.09.09']];
const vid = (src, cls = '') => `<video class="${cls}" src="${src}" autoplay muted loop playsinline preload="metadata"></video>`;
const SCENES = [
  ['어느 날, 네 소녀는 꿈속에서 미지의 신호를 받는다. 암석으로 둘러싸인 초현실적인 공간은 신호가 전달되는 미지의 장소이자 현실과 구분되는 꿈속 세계를 암시한다.', 'Four girls receive a mysterious signal in their dreams. The rocky landscape symbolizes an unknown space where the signal is received.'],
  ['저택은 운명의 진실을 독점하는 기득권층을 상징하며, 소녀들은 저택 내부를 탐색하며 그들이 숨겨온 비밀을 발견한다.', 'The mansion symbolizes the ruling elite, whose hidden secrets the girls uncover as they explore its interior.'],
  ['액자는 기득권층이 감춰온 비밀을 드러내는 매개체다. 액자 속 디안과 연은 동일 인물처럼 묘사되며, 두 사람이 운명의 진실을 알고 있는 선택받은 존재임을 암시한다.', 'The framed portraits reveal a hidden truth, depicting DIAN and YEON as the same person and hinting at their identities as chosen beings.'],
  ['마지막 장면의 달은 신호를 보내는 미지의 공간을 나타내며, 꿈속에서 받은 신호의 발신자가 결국 또 다른 세계의 자신이었음을 암시한다.', 'The moon represents the origin of the signal, revealing that it came from another version of themselves.']
];
/* 가사 싱크 [시작 초, 가사] — 실제 음원에서 음성 인식으로 뽑은 타이밍. 미세 조정은 ?sync 로 열고 줄 시작마다 Enter → 콘솔 */
const LYRICS = [
  [0.6, "In my dreams, a cryptic scene"],
  [3.2, "Silent signs are calling me"],
  [5.6, "누가 남긴 prophecy?"],
  [10.1, "멈춰버린 시간의 order"],
  [12.4, "Decode the hidden frequency"],
  [14.9, "A voice from another reality"],
  [19.4, "I saw it in my dream"],
  [21.0, "깨어나도 생생해, 누가 보낸 신호인지"],
  [24.4, "하나둘씩 겹쳐지는 SIGN"],
  [27.2, "어긋난 줄 알았던 시간"],
  [32.4, "Round and round, we go"],
  [34.7, "네가 그린 궤도 위로"],
  [37.4, "Round and round, no more"],
  [39.6, "I see what you hide"],
  [42.2, "Out of orbit, break the code, distort it"],
  [44.4, "Out of orbit, watch the collapse, contort it"],
  [46.8, "Bend it, bend it, out of line"],
  [49.1, "Bend it, bend it, re-de-fine"],
  [51.6, "Who said? It's written in the sky"],
  [54.6, "Who said? I gotta live that life"],
  [56.8, "Look at me, look at me now"],
  [58.6, "Watch me turn the whole thing round"],
  [61.7, "Break the pattern, make it happen"],
  [64.0, "Mirror, mirror, who's that girl?"],
  [65.3, "같은 얼굴, different world"],
  [66.6, "지워버린 memory"],
  [67.7, "누가 정한 history?"],
  [68.9, "Flip-flop, 뒤집힌 night"],
  [70.7, "검게 물든 satellite"],
  [71.9, "They say, don't look behind"],
  [72.9, "Too late, I read the signs"],
  [73.8, "누군가 봐 시간이 가"],
  [75.2, "숨겨놓은 secret code"],
  [76.6, "이미 풀렸어, let it go"],
  [78.1, "하나둘씩 닫혀가는 door"],
  [80.0, "우릴 향해 조여오는 code"],
  [82.4, "If the truth is a beautiful lie"],
  [85.4, "Round and round, we go"],
  [87.5, "네가 그린 궤도 위로"],
  [90.2, "Round and round, no more"],
  [92.4, "I see what you hide"],
  [95.0, "Out of orbit, break the code, distort it"],
  [97.2, "Out of orbit, watch the collapse, contort it"],
  [99.8, "Bend it, bend it, out of line"],
  [102.2, "Bend it, bend it, re-de-fine"],
  [106.2, "과거도 미래도 한 페이지 위에 놓여"],
  [113.6, "누군가 읽고 있다면 누가 쓰고 있는 걸까?"],
  [121.0, "Who made the rules?"],
  [124.3, "If every ending's written down"],
  [126.0, "I'll turn the whole thing upside down"],
  [128.5, "Spin it, spin it, lose the line"],
  [131.0, "Cut it, cut it, out of time"],
  [133.2, "Too late, you can't stop me"],
  [135.7, "Too late, you can't copy"],
  [138.4, "Round it up, break it down"],
  [140.3, "Who's the one in control now?"],
  [143.0, "Out, out, out of orbit"],
  [145.4, "Round and round, no more"],
  [147.7, "정해진 궤도 둘을 no more"],
  [150.2, "Round and round, we rise"],
  [152.6, "Now there's nothing you can hide"],
  [155.0, "Out of orbit, break the code, distort it"],
  [157.2, "Out of orbit, watch the collapse, contort it"],
  [159.5, "Bend it, bend it, out of line"],
  [162.2, "Bend it, bend it, re-de-fine"],
  [164.8, "Who said? It's written in the sky"],
  [167.4, "Who said? I gotta live that life"],
  [169.5, "Out of orbit, out of orbit"],
  [171.8, "Out of orbit, out of orbit"],
  [174.2, "Circle, circle, spin it back"],
  [176.3, "Signal, signal, call us back"],
  [178.4, "No more rules, no control"],
  [180.8, "Can you hear us now?"],
  [183.8, "Out, out, out of orbit"],
  [186.3, "Round and round, no more"],
  [188.2, "정해진 궤도 둘을 no more"],
  [191.0, "Round and round, we rise"],
  [193.4, "Now there's nothing you can hide"],
  [195.8, "Out of orbit, break the code, distort it"],
  [197.9, "Circle, circle, break away"],
  [199.4, "No turning back"],
  [200.6, "끝이라고 쓰인 곳에 새로운 시작을 그려가"],
  [210.2, "Out of orbit, out of orbit"],
  [212.7, "Out of orbit, out of orbit"],
  [214.4, "Circle, circle, let it go"],
  [216.6, "이제 우리 가장 알게"],
  [219.7, "Out of orbit, out of orbit"],
];
/* 트랙: 음원(src)이 있는 곡만 누를 수 있음. 가사는 [시작 초, 가사] — 비어 있으면 'LYRICS COMING SOON' */
const PREMONITION_LYRICS = [ // 음성 인식으로 맞춘 타이밍
  [3.1, "Something moves beneath the ground"],
  [6.8, "Familiar in an unfamiliar sound"],
  [11.2, "눈을 감아도 선명해"],
  [14.4, "아직 오지 않은 장면에"],
  [16.9, "Every shadow, every sign"],
  [18.9, "Draws me to another time"],
  [21.2, "어디선가 밀려와"],
  [24.5, "이미 시작된 것 같아"],
  [26.8, "Closer, closer"],
  [29.4, "I can feel the motion"],
  [31.9, "Deeper, deeper"],
  [34.2, "Into the unknown"],
  [36.4, "I feel it coming"],
  [39.2, "Coming over me"],
  [41.3, "Before the moment"],
  [43.4, "Before reality"],
  [45.6, "One breath in"],
  [47.6, "I know it before it begins"],
  [50.0, "Premonition"],
  [51.1, "This is where it all begins"],
  [75.2, "Under the same sky"],
  [78.8, "Caught in the same time"],
  [80.8, "Following the same light"],
  [83.6, "Everything aligns"],
  [85.4, "같은 꿈에 닿은 밤"],
  [87.4, "아직 오지 않은 내일"],
  [90.5, "I feel it coming"],
  [92.0, "Coming over me"],
  [95.1, "Beyond the silence"],
  [97.3, "Beyond reality"],
  [99.4, "One breath in"],
  [101.5, "I know it before it begins"],
  [103.9, "Premonition"],
  [104.9, "This is where it all begins"],
];
const QUESTION_BOX_LYRICS = [
  [8.7, "Mm, signal on"],
  [12.5, "Ask me anything"],
  [14.9, "차갑게 빛나"],
  [16.6, "Every answer's sealed in chrome"],
  [18.7, "Keep it locked, ooh"],
  [20.6, "열지 않아도 난 알아"],
  [23.9, "유리 속에 잠긴 밤"],
  [25.5, "은빛으로 번진 signal"],
  [28.2, "누가 묻든 상관없어"],
  [30.7, "답은 코드처럼 잠겨 있어"],
  [33.2, "Slow motion, 깜빡이는 화면"],
  [35.4, "반사된 얼굴은 낯설지 않아"],
  [37.8, "흐르는 데이터 위로"],
  [40.0, "나는 조용히 떠올라"],
  [42.4, "식어 버린 공기 속"],
  [44.2, "숨소리마저 metallic"],
  [45.9, "열지 마, 아직은"],
  [48.1, "Just let it hum"],
  [52.2, "Ask me anything"],
  [53.9, "차갑게 빛나"],
  [56.6, "Every answer's sealed in chrome"],
  [58.7, "Keep it locked, ooh"],
  [60.6, "열지 않아도 난 알아"],
  [63.0, "물음표는 noise처럼"],
  [65.4, "내 주위를 맴돌다 사라져"],
  [69.0, "접속은 끊기지 않아"],
  [71.1, "내 쪽에서 먼저 닫을 뿐"],
  [73.2, "Left, right 스캔하는 빛"],
  [75.5, "눈 감아도 다 보여"],
  [78.0, "I don't need your answers now"],
  [80.4, "나는 이미 다른 레벨"],
  [82.4, "식어 버린 공기 속"],
  [84.2, "숨소리마저 metallic"],
  [85.9, "열지 마, 아직은"],
  [88.1, "Just let it hum"],
  [92.2, "Ask me anything"],
  [93.8, "차갑게 빛나"],
  [96.5, "Every answer's sealed in chrome"],
  [98.7, "Keep it locked, ooh"],
  [100.7, "열지 않아도 난 알아"],
  [101.9, "차가운 끝에"],
  [104.5, "손을 대 봐"],
  [105.5, "녹지 않는"],
  [106.6, "은빛 상자"],
  [109.9, "Not tonight"],
  [113.6, "문은 내가 정해"],
  [122.4, "Ask me anything"],
  [124.6, "차갑게 빛나"],
  [126.6, "Every answer's sealed in chrome"],
  [128.7, "열지 않아도 난 알아"],
  [136.2, "Question box, ooh"],
  [146.1, "Question box"],
];
/* Rationalization 가사 싱크 — 음성 인식 타이밍 */
const RATIONALIZATION_LYRICS = [
  [15.7, "You found me in a dream"],
  [19.9, "달빛이 그린 원 속에"],
  [23.4, "Same face, different sky"],
  [25.8, "I knew you all my life"],
  [28.2, "They wrote my every line"],
  [30.6, "정해진 끝, 정해진 길"],
  [32.7, "But you showed me the other side"],
  [36.3, "And now it's mine"],
  [38.6, "Before the morning comes"],
  [41.9, "Before the moon is gone"],
  [46.4, "Hold on, hold on"],
  [60.7, "Last light, last light"],
  [62.6, "꿈이 끝나기 전에"],
  [64.0, "Last light, last light"],
  [65.3, "Remember me tonight"],
  [66.8, "Last light, last light"],
  [68.2, "Out of orbit, out of time"],
  [72.4, "Last light, last light"],
  [76.6, "Goodbye, other side"],
  [82.3, "Moon gray, silver haze, 끝난 궤도 위에"],
  [85.4, "원본도 복제도 아냐, I'm the one who decides"],
  [88.3, "정해진 결말 위로 다시 써 내린 line"],
  [91.0, "My voice rewrites the future, 이게 나의 sign"],
  [93.7, "If I dream again"],
  [96.0, "너를 먼저 부를게"],
  [98.8, "If I dream again"],
  [104.9, "Last light, last light"],
  [107.3, "꿈이 끝나기 전에"],
  [108.6, "Last light, last light"],
  [110.0, "Remember me tonight"],
  [111.5, "Last light, last light"],
  [112.9, "Out of orbit, out of time"],
  [117.0, "Last light, last light"],
  [121.3, "Goodbye, other side"],
  [135.5, "Last light, last light"],
  [140.3, "Last light..."],
  [146.8, "잘 자, 또 다른 나"],
];
const TRACKS = [
  { name: 'Premonition', src: 'assets/music/premonition.mp3', lyrics: PREMONITION_LYRICS, start: 3.1, end: 140.3 },
  { name: 'Question box', src: 'assets/music/question-box.mp3', lyrics: QUESTION_BOX_LYRICS, start: 3.2 },
  { name: 'Out of orbit', src: 'assets/music/out-of-orbit.mp3', lyrics: LYRICS, title: true },
  { name: 'Rationalization', src: 'assets/music/rationalization.mp3', lyrics: RATIONALIZATION_LYRICS, start: 2.4 }
];

/* 미공개 페이지: 메뉴에서 누르면 '준비 중' 화면 (원래 내용은 PANELS_LATER에 보관 → 공개할 때 PANELS로 옮기면 됨) */
/* ───── 스토리: 레퍼런스처럼 [번호] 라벨 · 내용 · [메타] 3열의 촘촘한 정보 레이아웃 ───── */
const MV_URL = 'https://www.youtube.com/watch?v=Jy6bISvOD18';
const MV_STILLS = Array.from({ length: 12 }, (_, i) => `assets/story/mv-${String(i + 1).padStart(2, '0')}.jpg`);
const sc = t => `<span data-sc>${t}</span>`; // 해독되듯 글자가 바뀌며 나타나는 텍스트
const sxRow = (no, label, items, cls = '') => `<div class="sx-row sg-c ${cls}"><p class="sx-l">${sc(`[ ${no} ] ${label}`)}</p><ul class="sx-v">${items.map(([v, m, attr = '']) => `<li ${attr}><span class="sx-i">${v}</span><span class="sx-m">${m ? `[ ${m} ]` : ''}</span></li>`).join('')}</ul></div>`;
const storyPage = () => `
<div class="sg" id="pTitle" aria-label="SEOREAL STORY">
  <section class="sx-hero">
    <div class="sx-top">
      <div class="sx-intro">
        <p class="sx-w">${sc('[ © ] 2026 SEOREAL')}</p>
        <p class="sx-d">A four-member AI idol project<br>from a parallel universe.</p>
        <p class="sx-w sx-gap">${sc('[ 01 ] Watch')}</p>
        <p class="sx-d"><a href="${MV_URL}" target="_blank" rel="noopener">Out of Orbit ↗</a></p>
        <p class="sx-w">${sc('[ 02 ] Listen')}</p>
        <p class="sx-d"><a href="#music">Premonition, Question box,<br>Out of Orbit, Rationalization</a></p>
      </div>
      <figure class="sx-pic" aria-hidden="true"><img class="sx-moon" src="assets/story/phase-0.png" alt="">
        ${MEMBERS.map(([, k]) => `<img class="sx-face" data-k="${k}" src="assets/members/${k}-face.jpg" alt="" loading="lazy">`).join('')}
        <figcaption>${sc('[ Phase 01 / 07 ]')}</figcaption></figure>
    </div>
    <div class="sx-rows">
      ${sxRow('03', 'Members', MEMBERS.map(([n, k, no, role, bd]) => [`${sc(n)}`, `${role} / ${bd}`, `data-face="${k}"`]))}
      ${sxRow('04', 'Contents', [['<a href="#sx-about">About the project</a>', '00'], ['<a href="#sx-name">Brand name</a>', '01'], ['<a href="#sx-mv">Music video</a>', '02']])}
      ${sxRow('05', 'Credits', [['Dakyung Kim &amp; Heeyeon Kim', 'Design'], ['Prof. Daeki Shim', 'Advisor'], ['Sejong SclassX · ScX', '2026 Graphic Design: AI Lab']])}
    </div>
  </section>

  <section class="sx-sec" id="sx-about">
    <div class="sx-row sg-c"><p class="sx-l">${sc('[ 00 ] About the project')}</p>
      <div class="sx-body"><figure class="sx-twins"><img src="assets/story/twins.png" alt="서로 마주 보는 빛나는 두 소녀의 옆모습" loading="lazy" data-lb></figure></div></div>
    <div class="sx-row sg-c"><p class="sx-l sx-sub">The Project</p>
      <div class="sx-body sx-bi"><p class="kr">SEOREAL(시어리얼)은 독자적인 세계관을 기반으로 한 4인조 AI 아이돌 프로젝트입니다. 평행우주 속 또 다른 자아라는 설정을 바탕으로 두 디자이너의 실제 얼굴을 AI로 재현하여, 원본과 복제의 경계, 인간의 대체 가능성, 인간다움의 본질에 대한 질문을 던집니다. 비주얼 아이덴티티부터 음악, 뮤직비디오, 앨범 및 굿즈까지 하나의 서사로 연결된 브랜드를 구축했습니다.</p>
      <p>SEOREAL is a four-member AI idol project built around an original fictional universe. Inspired by parallel selves, we recreated two designers’ faces using AI to explore the boundary between original and replica, human replaceability, and the essence of humanity. Visual identity, music, music videos, albums, and merchandise are united by a single narrative.</p></div></div>
    <div class="sx-row sg-c"><p class="sx-l sx-sub">The World</p>
      <div class="sx-body sx-bi"><p class="kr">모든 인간의 운명이 이미 정해진 세계, 네 소녀는 꿈속 지령에 이끌려 달빛이 만들어 낸 암호를 해독하고 평행우주 속 또 다른 자신과 마주합니다. 감춰진 미래의 진실을 세상에 알리기 위해, 정해진 운명과 자유의지 사이에서 자신만의 선택을 내립니다.</p>
      <p>In a world where every fate is already decided, four girls follow commands from their dreams, decode a cipher made by moonlight, and encounter their alternate selves. Seeking to reveal the hidden future, they face a choice between fate and free will.</p></div></div>
  </section>

  <section class="sx-sec" id="sx-name">
    <div class="sx-row sg-c"><p class="sx-l">${sc('[ 01 ] Brand name')}</p>
      <div class="sx-body"><figure class="sx-logo">${vid('assets/story/logo-play.mp4')}</figure></div></div>
    <div class="sx-row sg-c"><p class="sx-l sx-sub">See · Oracle · Real</p>
      <ul class="sx-v sx-name">${[['SEE', '보다'], ['ORACLE', '신탁'], ['REAL', '진실']].map(([e, k]) => `<li><span class="sx-i"><b>${sc(e)}</b></span><span class="sx-m">[ ${k} ]</span></li>`).join('')}</ul></div>
    <div class="sx-row sg-c"><p class="sx-l sx-sub">Meaning</p>
      <div class="sx-body sx-bi"><p class="kr">SEOREAL은 SEE(보다), ORACLE(신탁), REAL(진실)을 결합한 합성어로 신탁을 통해 진실을 본다는 의미를 담고 있습니다. 꿈 속 지령과 크롭서클로 전해진 계시를 따라 감춰진 미래의 진실을 마주하는 네 소녀의 서사를 상징합니다. 발음은 Surreal(초현실적인)과 비슷하게 하여, 평행우주라는 세계관 속에서 또 다른 자신과 숨겨진 진실을 마주한다는 초현실적인 세계관을 표현합니다.</p>
      <p>SEOREAL blends SEE, ORACLE, and REAL: seeing the truth through an oracle. It stands for four girls who follow signs from their dreams and crop circles to uncover the hidden truth about the future. Pronounced like [surreal], the name evokes a parallel-universe world where they meet their other selves and face a truth.</p></div></div>
  </section>

  <section class="sx-sec" id="sx-mv">
    <div class="sx-row sg-c"><p class="sx-l">${sc('[ 02 ] Music video')}</p><p class="sx-body sx-d">Out of Orbit — 12 frames in orbit.</p></div>
    <div class="sx-oval sg-c">
      ${MV_STILLS.map((s, i) => `<figure class="sx-st"><img src="${s}" alt="뮤직비디오 Out of Orbit 스틸컷 ${i + 1}" loading="lazy" data-lb></figure>`).join('')}
      <a class="sx-mvl" href="${MV_URL}" target="_blank" rel="noopener"><b>Out of Orbit</b><span>[ Watch on YouTube ↗ ]</span></a>
    </div>
  </section>
</div>`;
const SCR_CH = 'SEORALCIPHMN0123456789◐◑○●/';
function scramble(el, delay = 0) { // 암호를 해독하듯 글자가 무작위로 돌다가 제자리를 찾음
  const t = el.dataset.t ?? (el.dataset.t = el.textContent);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  clearInterval(el._sc); let f = -Math.round(delay / 30);
  el._sc = setInterval(() => {
    f++; const k = Math.max(0, f) / 1.6;
    el.textContent = [...t].map((c, i) => c === ' ' || i < k ? c : SCR_CH[Math.random() * SCR_CH.length | 0]).join('');
    if (k >= t.length) { clearInterval(el._sc); el.textContent = t; }
  }, 30);
}
function initStory() {
  const root = pBody.querySelector('.sg'); if (!root) return;
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); e.target.querySelectorAll('[data-sc]').forEach((s, i) => scramble(s, i * 90)); io.unobserve(e.target); } }), { root: panel, rootMargin: '0px 0px -6% 0px' });
  root.querySelectorAll('.sg-c').forEach(c => io.observe(c));
  root.querySelectorAll('.sx-hero [data-sc]').forEach((s, i) => scramble(s, 200 + i * 70));
  root.querySelectorAll('.sx-row li').forEach(li => li.addEventListener('mouseenter', () => li.querySelectorAll('[data-sc]').forEach(s => scramble(s))));
  root.querySelectorAll('a[href^="#sx-"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const t = root.querySelector(a.getAttribute('href')); panel.scrollTo({ top: panel.scrollTop + t.getBoundingClientRect().top - 40, behavior: 'smooth' }); }));
  // 오른쪽 위 사진 칸: 달이 위상을 바꾸며 공전 · 멤버 이름에 올리면 증명사진
  const pic = root.querySelector('.sx-pic'), moon = pic.querySelector('.sx-moon'), cap = pic.querySelector('figcaption [data-sc]');
  const ph = [0, 1, 2, 3, 4, 5, 6]; ph.forEach(p => { new Image().src = `assets/story/phase-${p}.png`; });
  let pi = 0, face = null;
  const tick = setInterval(() => {
    if (!root.isConnected) return clearInterval(tick);
    if (face) return; pi = (pi + 1) % 7; moon.src = `assets/story/phase-${pi}.png`;
    cap.dataset.t = cap.textContent = `[ Phase ${String(pi + 1).padStart(2, '0')} / 07 ]`;
  }, 900);
  root.querySelectorAll('[data-face]').forEach(li => {
    li.addEventListener('mouseenter', () => { face = li.dataset.face; pic.classList.add('on'); pic.querySelectorAll('.sx-face').forEach(f => f.classList.toggle('on', f.dataset.k === face)); const n = li.querySelector('[data-sc]').dataset.t ?? li.querySelector('.sx-i').textContent; cap.dataset.t = `[ ${n} / ID ]`; scramble(cap); });
    li.addEventListener('mouseleave', () => { face = null; pic.classList.remove('on'); });
  });
  // MV 스틸컷이 타원 궤도를 따라 천천히 공전 (마우스를 올리면 멈춤)
  const oval = root.querySelector('.sx-oval'), sts = [...oval.querySelectorAll('.sx-st')];
  let a0 = 0, hold = false, last = performance.now();
  oval.addEventListener('mouseenter', () => hold = true); oval.addEventListener('mouseleave', () => hold = false);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = () => sts.forEach((s, i) => {
    const a = a0 + i / sts.length * Math.PI * 2, d = (Math.sin(a) + 1) / 2;
    s.style.left = 50 + 41 * Math.cos(a) + '%'; s.style.top = 50 + 36 * Math.sin(a) + '%';
    s.style.scale = .62 + .38 * d; s.style.opacity = .35 + .65 * d; s.style.zIndex = Math.round(d * 100);
  });
  const spin = t => {
    if (!root.isConnected) return;
    if (!hold && !still) a0 += (t - last) * 0.00006; last = t; place(); requestAnimationFrame(spin);
  };
  place(); requestAnimationFrame(spin);
  const ims = [...root.querySelectorAll('img[data-lb]')], list = ims.map(i => new URL(i.getAttribute('src'), location.href).href);
  ims.forEach((im, i) => im.addEventListener('click', () => { galList = list; lightbox(i, im); }));
  requestAnimationFrame(() => root.classList.add('ready'));
}
/* ───── 굿즈: 이미지 한 줄 → 누르면 그 사진이 오른쪽 절반으로 날아가며 커지고, 큰 제목이 잘린 채로 올라옴 ───── */
const GOODS = [
  { no: '01', name: 'CD Player Package', cat: 'Album', cover: 1, media: ['album-close.webp', 'album-motion.mp4', 'album-top.webp'],
    meta: [['Contents', 'Box · Cards · CD player'], ['Finish', 'Moon texture, silver']],
    kr: '달 표면을 그대로 떠낸 실버 박스에 담긴 앨범. 뚜껑을 열면 카드와 같은 크레이터 질감을 입은 CD 플레이어가 궤도처럼 층층이 드러납니다.',
    en: 'An album housed in a silver box cast from the surface of the moon. Lift the lid and the layers open like an orbit: cards, and a CD player wearing the same crater texture.' },
  { no: '02', name: 'CD Case', cat: 'Album', thumb: 'cd-slide-in.webp', media: ['album-case.mp4', 'cd-thin.webp', 'cd-case.webp', 'cd-disc.webp'],
    meta: [['Contents', 'Slip case · Clear case · CD'], ['Tracks', 'Premonition · Question box · Out of Orbit · Rationalization']],
    kr: '달 표면의 크레이터를 그대로 담은 슬림 케이스. 케이스를 밀어내면 투명 케이스 속 CD가 드러나며, 디스크에는 네 곡의 트랙리스트가 궤도의 선과 함께 새겨져 있습니다.',
    en: 'A slim slip case carved with the craters of the moon. Slide it open to reveal the CD in a clear case, its disc printed with the four-track list traced by orbital lines.' },
  { no: '03', name: 'Official Light Stick', cat: 'Light stick', cover: 1, media: ['stick-set.webp', 'stick-glow.mp4'],
    meta: [['Contents', 'Light stick · Case · Strap · Pouch'], ['Finish', 'Brushed silver']],
    kr: '달의 곡선을 따라 만든 실버 응원봉. 크레이터 사이로 새어 나오는 달빛처럼 빛나는 창과 SEOREAL 심볼이 새겨진 버튼, 달 표면 케이스와 스트랩, 파우치로 구성됩니다.',
    en: 'A slim silver light stick drawn from the curves of the moon. Its window glows like moonlight through a crater, and the button carries the SEOREAL symbol. Comes with a moon-textured case, strap, and pouch.' },
  { no: '04', name: 'Photobook', cat: 'Book', cover: 1, media: ['book-front.webp', 'book-in-1.webp', 'book-in-2.webp', 'book-in-3.webp', 'book-in-4.webp', 'book-in-5.webp', 'book-in-6.webp', 'book-back.webp', 'book-open.webp'],
    meta: [['Contents', 'Photobook · Mini book'], ['Finish', 'Embossed silver hardcover']],
    kr: '궤도의 선이 엠보싱된 실버 하드커버 포토북과 미니북. 네 멤버의 컨셉 포토가 펼침면으로 이어집니다.',
    en: 'An embossed silver hardcover traced with orbital lines, paired with a mini book. Inside, the concept photos of the four members unfold as spreads.' },
  { no: '05', name: 'Slogan', cat: 'Fan goods', media: ['slogan.webp', 'slogan-mock.webp'],
    meta: [['Colors', 'Silver · Black']],
    kr: 'SEOREAL 로고타입과 멤버 이름(SEI · DIAN · YEON · KIEL)을 담은 슬로건으로, 실버와 블랙 두 가지 색상으로 구성됩니다.',
    en: 'A slogan in two tones, silver and black, printed with the SEOREAL logotype and the members’ names: SEI, DIAN, YEON, KIEL.' },
  { no: '06', name: 'Ticket & Wristband', cat: 'Asia tour', media: ['ticket.webp', 'band.webp'],
    meta: [['Tour', 'Asia Tour : The Premiere'], ['Seats', 'VIP · Standard']],
    kr: 'ASIA TOUR : THE PREMIERE 공연 티켓과 입장 팔찌. 티켓 앞면은 로고타입이 새겨진 달 표면 실버, 뒷면에는 셋리스트가 인쇄되어 있으며, 팔찌는 VIP 좌석은 블랙, 스탠다드 좌석은 실버로 구분됩니다.',
    en: 'The ticket and entry wristbands for ASIA TOUR : THE PREMIERE. The ticket has a moon-surface silver front with the logotype and the setlist on its black back; the wristbands come in black for VIP seats and silver for standard seats.' },
  { no: '07', name: 'Autograph Card', cat: 'Photo card', media: ['autograph.webp', 'autograph-yeon.webp', 'autograph-sei.webp', 'autograph-dian.webp', 'autograph-kiel.webp'],
    meta: [['Set', 'Portrait card · Signature card']],
    kr: '멤버별 사인 카드. 멤버 사진 카드와 친필 사인 카드가 한 세트로 구성됩니다.',
    en: 'A signed card for each member: a portrait card paired with a handwritten signature card.' }
];
const gSrc = f => `assets/goods/${f}`;
// 파일별 원본 크기: 사진이 로드되기 전에도 비율대로 자리를 잡게 (새 파일을 넣으면 여기에도 추가)
const GD_DIM = {"album-close.webp":[1360,768],"album-top.webp":[1400,1000],"autograph-dian.webp":[1670,1252],"autograph-kiel.webp":[1708,1243],"autograph-sei.webp":[1698,1243],"autograph-yeon.webp":[1689,1252],"autograph.webp":[2200,1050],"band.webp":[1142,348],"book-back.webp":[1200,1500],"book-front.webp":[1200,1500],"book-in-1.webp":[1800,1274],"book-in-2.webp":[1800,1274],"book-in-3.webp":[1800,1274],"book-in-4.webp":[1800,1274],"book-in-5.webp":[1800,1274],"book-in-6.webp":[1800,1274],"book-open.webp":[2200,1333],"slogan-mock.webp":[1536,2200],"slogan.webp":[1816,626],"stick-set.webp":[1400,1000],"ticket.webp":[608,440],"cd-slide-in.webp":[1448,1086],"cd-thin.webp":[1254,1254],"cd-case.webp":[1254,1254],"cd-disc.webp":[1428,2000],"album-case.mp4":[1280,824],"album-motion.mp4":[1280,720],"stick-glow.mp4":[2560,1440]};
const GD_BIG = ['album-motion.mp4', 'album-case.mp4', 'stick-glow.mp4']; // 칸 폭에 꽉 차게 크게 보여줄 파일
const gWH = f => GD_DIM[f] ? ` width="${GD_DIM[f][0]}" height="${GD_DIM[f][1]}"` : '';
const gMedia = (f, alt) => f.endsWith('.mp4') ? `<video src="${gSrc(f)}"${gWH(f)} autoplay muted loop playsinline preload="metadata"></video>` : `<img src="${gSrc(f)}"${gWH(f)} alt="${alt}" loading="lazy" data-lb>`;
const goodsPage = () => `
<div class="gd" id="pTitle" aria-label="SEOREAL GOODS">
  <section class="gd-list">
    <div class="gd-top">
      <div><p class="sx-w">${sc('[ © ] 2026 SEOREAL')}</p><p class="sx-d">Official goods.<br>Seven pieces from the orbit.</p></div>
    </div>
    <ul class="gd-row">${GOODS.map((g, i) => `
      <li class="gd-it" style="--i:${i}"><button type="button" data-i="${i}" aria-label="${g.name} 자세히 보기">
        <span class="gd-cap"><span>${sc(`[ ${g.no} ] ${g.cat}`)}</span><b>${g.name}</b></span>
        <span class="gd-th"><img src="${gSrc(g.thumb || g.media[0])}" alt=""></span>
      </button></li>`).join('')}</ul>
    <div class="gd-foot"><p class="sx-d">${sc('[ Select an item · Scroll → ]')}</p><p class="sx-d">[ ${String(GOODS.length).padStart(2, '0')} items ]</p></div>
  </section>
  <section class="gd-dt" hidden aria-live="polite"></section>
</div>`;
const gNo = n => String(n).padStart(2, '0');
const goodsInfo = g => `
      <p class="gd-cat"><span class="gd-mask"><span>[ ${g.no} ] ${g.cat}</span></span></p>
      <h2 class="gd-title"><span class="gd-mask"><span>${g.name}</span></span></h2>
      <dl class="gd-meta">${g.meta.map(([k, v]) => `<div class="gd-mask"><span><dt>[ ${k} ]</dt><dd>${v}</dd></span></div>`).join('')}</dl>
      <div class="gd-txt"><p class="kr"><span class="gd-mask"><span>${g.kr}</span></span></p><p><span class="gd-mask"><span>${g.en}</span></span></p></div>`;
// 상세: 굿즈 7개가 끊기지 않고 이어지는 한 줄 스크롤. 왼쪽 글자는 굿즈가 바뀔 때마다 같은 모션으로 다시 올라옴
const goodsDetail = () => `
  <div class="gd-l">
    <nav class="gd-nav"><button type="button" class="gd-back">[ ← Index ]</button><span class="gd-count">01 / ${gNo(GOODS.length)}</span><button type="button" class="gd-next">[ Next → ]</button></nav>
    <div class="gd-info"></div>
  </div>
  <div class="gd-r">${GOODS.map((g, i) => `<section class="gd-sec" data-i="${i}">
    <div class="gd-info gd-minfo">${goodsInfo(g)}</div>
    ${g.media.map((f, j) => f.grid // { grid: [...], layout } 이면 크기가 다른 칸을 맞물린 그리드 (칸 배치는 style.css의 .l-이름)
      ? `<div class="gd-m gd-grid l-${f.layout}">${f.grid.map((x, k) => `<figure class="gd-c">${gMedia(x, `${g.name} ${j + 1}-${k + 1}`)}</figure>`).join('')}</div>`
      : Array.isArray(f) // 배열이면 한 줄에 나란히 (상세컷 배치)
      ? `<div class="gd-m gd-mrow">${f.map((x, k) => `<figure class="gd-c">${gMedia(x, `${g.name} ${j + 1}-${k + 1}`)}</figure>`).join('')}</div>`
      : `<figure class="gd-m${GD_BIG.includes(f) ? ' big' : ''}">${gMedia(f, `${g.name} ${j + 1}`)}</figure>`).join('')}</section>`).join('')}
    <p class="gd-end">[ End of goods ]</p></div>`;
let goodsBack = null; // 상세 화면이 열려 있으면 Esc가 목록으로 돌아가게
function initGoods() {
  const root = pBody.querySelector('.gd'); if (!root) return;
  const dt = root.querySelector('.gd-dt'), btns = [...root.querySelectorAll('.gd-it button')];
  const EASE = 'cubic-bezier(.7,0,.2,1)', reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = -1, busy = false, swapT = 0, secs = [], info = null, count = null, mio = null;
  root.querySelectorAll('.gd-list [data-sc]').forEach((s, i) => scramble(s, 150 + i * 60));
  btns.forEach(b => b.addEventListener('mouseenter', () => b.querySelectorAll('[data-sc]').forEach(s => scramble(s))));
  const flyClone = (img, from, to) => { // 사진 한 장이 from → to 위치로 날아감
    const c = img.cloneNode(); c.className = 'gd-fly'; c.removeAttribute('loading');
    Object.assign(c.style, { left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' });
    document.body.appendChild(c);
    const a = c.animate([{ left: from.left + 'px', top: from.top + 'px', width: from.width + 'px', height: from.height + 'px' },
      { left: to.left + 'px', top: to.top + 'px', width: to.width + 'px', height: to.height + 'px' }], { duration: reduce ? 1 : 950, easing: EASE, fill: 'forwards' });
    return a.finished.then(() => c);
  };
  const reveal = el => { el.classList.remove('show'); void el.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show'))); };
  const setInfo = (i, first) => { // 왼쪽 글자: 위로 빠졌다가 새 굿즈 글자가 아래에서 올라옴 (매번 같은 모션)
    if (i === cur && !first) return; cur = i; count.textContent = `${gNo(i + 1)} / ${gNo(GOODS.length)}`;
    clearTimeout(swapT);
    const put = () => { info.classList.remove('hide'); info.innerHTML = goodsInfo(GOODS[i]); reveal(info); };
    if (first || !info.innerHTML) { put(); return; }
    info.classList.add('hide'); info.classList.remove('show'); swapT = setTimeout(put, reduce ? 1 : 420);
  };
  const secTop = i => { const m = secs[i].querySelector('.gd-m'); return Math.max(0, m.getBoundingClientRect().top - dt.getBoundingClientRect().top + dt.scrollTop - Math.max(0, (innerHeight - m.offsetHeight) / 2)); }; // 굿즈 첫 사진이 화면 가운데 오게
  const activeSec = () => { let k = 0; const mid = innerHeight * .55; secs.forEach((s, j) => { if (s.getBoundingClientRect().top <= mid) k = j; }); return k; };
  const build = () => {
    dt.innerHTML = goodsDetail(); secs = [...dt.querySelectorAll('.gd-sec')]; info = dt.querySelector('.gd-l .gd-info'); count = dt.querySelector('.gd-count');
    dt.querySelector('.gd-back').addEventListener('click', back);
    dt.querySelector('.gd-next').addEventListener('click', () => dt.scrollTo({ top: secTop((cur + 1) % secs.length), behavior: reduce ? 'auto' : 'smooth' }));
    dt.addEventListener('scroll', () => { if (!busy) setInfo(activeSec()); }, { passive: true });
    const ims = [...dt.querySelectorAll('img[data-lb]')], urls = ims.map(im => new URL(im.getAttribute('src'), location.href).href);
    ims.forEach((im, j) => im.addEventListener('click', () => { galList = urls; lightbox(j, im); }));
    // 모바일: 굿즈마다 붙은 설명도 화면에 들어올 때 같은 모션
    mio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) reveal(e.target); }), { root: dt, threshold: .25 });
    dt.querySelectorAll('.gd-minfo').forEach(m => mio.observe(m));
  };
  const show = i => {
    if (busy) return; busy = true;
    const th = btns[i].querySelector('.gd-th img'), from = th.getBoundingClientRect();
    if (!secs.length) build();
    dt.hidden = false; dt.classList.remove('in', 'out'); dt.scrollTop = secTop(i);
    const first = secs[i].querySelector('.gd-m'), to = first.querySelector('img,video').getBoundingClientRect();
    root.classList.add('open'); btns.forEach((b, j) => b.closest('li').classList.toggle('pick', j === i));
    first.classList.add('wait'); info.innerHTML = ''; cur = -1;
    flyClone(th, from, to).then(c => {
      first.classList.remove('wait'); requestAnimationFrame(() => c.remove());
      dt.classList.add('in'); setInfo(i, true); busy = false; goodsBack = back;
    });
  };
  const back = () => {
    if (busy || cur < 0) return; busy = true; goodsBack = null; clearTimeout(swapT);
    const k = activeSec(), first = secs[k].querySelector('.gd-m'), img = first.querySelector('img,video');
    btns.forEach((b, j) => b.closest('li').classList.toggle('pick', j === k));
    const th = btns[k].querySelector('.gd-th img'), fr = img.getBoundingClientRect();
    const visible = fr.bottom > 60 && fr.top < innerHeight - 60 && img.tagName === 'IMG';
    dt.classList.remove('in'); dt.classList.add('out'); info.classList.remove('show');
    root.classList.remove('open');
    const done = () => { dt.hidden = true; dt.classList.remove('out'); first.classList.remove('wait'); btns[k].closest('li').classList.remove('pick'); btns[k].focus({ preventScroll: true }); cur = -1; busy = false; };
    if (!visible) { setTimeout(done, reduce ? 1 : 500); return; }
    first.classList.add('wait');
    flyClone(img, fr, th.getBoundingClientRect()).then(c => { done(); requestAnimationFrame(() => c.remove()); });
  };
  btns.forEach(b => b.addEventListener('click', () => show(+b.dataset.i)));
  // 세로 휠을 가로 스크롤로 (이미지 줄이 화면보다 길 때)
  const row = root.querySelector('.gd-row');
  row.addEventListener('wheel', e => { if (row.scrollWidth > row.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  requestAnimationFrame(() => root.classList.add('ready'));
}
const soonPage = (title, ko) => `
    <div class="soon-pg">
      <p class="p-k">COMING IN THE NEXT ORBIT</p><h2 class="p-t" id="pTitle">${title}</h2>
      <p class="soon-ko">${ko}</p>
    </div>`;
const PANELS_LATER = {};
const PANELS = {
  story: () => storyPage(),
  goods: () => goodsPage(),
  storyFull: () => `
    <p class="p-k">WORLD</p><h2 class="p-t" id="pTitle">SEE · ORACLE · REAL</h2>
    <div class="video hero">${vid(ASSETS.video.moon)}</div>
    ${bi(`<p>SEOREAL is a four-member AI idol project built around an original fictional universe. Inspired by parallel selves, we recreated two designers' faces using AI to explore the boundary between original and replica, human replaceability, and the essence of humanity.</p><p>In a world where every fate is already decided, four girls follow the signs of the moon, decode the cipher, and encounter their alternate selves. Seeking to reveal the hidden future, they face a choice between fate and free will.</p>`,
    `<p>SEOREAL(시어리얼)은 독자적인 세계관을 기반으로 한 4인조 AI 아이돌 프로젝트입니다. 평행우주 속 또 다른 자아라는 설정을 바탕으로 두 디자이너의 실제 얼굴을 AI로 재현하여, 원본과 복제의 경계, 인간의 대체 가능성, 인간다움의 본질에 대한 질문을 던집니다.</p><p>모든 인간의 운명이 이미 정해진 세계, 네 소녀는 꿈속 지령에 이끌려 달빛이 만들어 낸 암호를 해독하고 평행우주 속 또 다른 자신과 마주합니다. 감춰진 미래의 진실을 세상에 알리기 위해, 정해진 운명과 자유의지 사이에서 자신만의 선택을 내립니다.</p>`)}
    <h3 class="p-h">BRAND NAME</h3>
    ${bi(`<p>SEOREAL blends SEE, ORACLE, and REAL: seeing the truth through an oracle. Pronounced like [surreal], the name evokes a parallel-universe world where they meet their other selves and face a truth.</p>`,
    `<p>SEOREAL은 SEE(보다), ORACLE(신탁), REAL(진실)을 결합한 합성어로, 신탁을 통해 진실을 본다는 의미를 담고 있습니다. 발음은 Surreal(초현실적인)과 비슷하게 하여, 평행우주라는 세계관 속에서 또 다른 자신과 숨겨진 진실을 마주한다는 초현실적인 세계관을 표현합니다.</p>`)}
    <h3 class="p-h">BRAND CONCEPT</h3>
    <div class="princ">
      <div><b>Symmetry</b><small>대칭이 만드는 형태</small><p>크롭서클의 대칭에서 착안해 네 개의 심볼을 멤버별로 제작했습니다. 각 심볼은 같은 운명을 공유하는 멤버 한 명을 상징합니다.</p></div>
      <div><b>Sequence</b><small>반복 속의 변화</small><p>달의 공전 주기를 따라 원을 연속적으로 배열했습니다. 반복되는 흐름은 달이 궤도를 한 바퀴 돌아 출발점으로 되돌아오는 움직임을 담고 있습니다.</p></div>
      <div><b>Materiality</b><small>달 표면과 실버</small><p>달 표면의 미세한 요철과 차가운 실버 톤을 우리 브랜드의 핵심 질감으로 선정했습니다.</p></div>
    </div>
    <h3 class="p-h">DESIGN SYSTEM</h3>
    <div class="video hero">${vid(ASSETS.video.logoDraw)}</div>
    <h4 class="p-s">Lunar Texture And Form</h4>
    ${bi(`<p>The moon's surface, a major presence in this project, is used as a texture to unify the overall mood. The logo's curves are drawn from the round hollows of lunar craters.</p>`,
    `<p>프로젝트에서 큰 비중을 차지하는 달의 표면을 질감으로 활용해 브랜드 아이덴티티를 유지했습니다. 로고의 곡선 역시 달의 둥글게 파인 크레이터에서 착안했으며 이를 통해 비주얼 커뮤니케이션을 강화하고자 했습니다.</p>`)}
    <img class="wide-img" src="assets/story/logo-moon.jpg" alt="달 표면에 음각된 SEOREAL 로고" loading="lazy">
    <h4 class="p-s">Black Hole Motif</h4>
    ${bi(`<p>The representative graphic system is a simplified black hole: a central circle crossed by a horizontal line. Like a black hole that draws in everything, it represents a gate to the parallel universe and the gaze that confronts the hidden truth.</p>`,
    `<p>대표되는 그래픽은 블랙홀의 형태에서 영감을 받아, 중심의 원과 이를 가로지르는 수평선으로 구성됐습니다. 모든 것을 빨아들이는 블랙홀처럼, 평행우주로 통하는 또 다른 세계의 입구이자 감춰진 진실을 마주하는 시선(SEE)을 상징합니다.</p>`)}
    <div class="video hero">${vid(ASSETS.mvThumb)}</div>
    <h3 class="p-h">VISUAL SYSTEM</h3>
    <h4 class="p-s">Typeface</h4>
    ${bi(`<p>Our primary typeface is OH 313, complemented by DIN Condensed VF as the sub typeface. The primary typeface features geometric elements, while the sub typeface supports its elaborate design through condensed letterforms and a refined geometric structure.</p>`,
    `<p>브랜드의 메인 서체는 OH 313, 서브 서체는 Din Condensed VF 입니다. 메인 서체는 기하학적 요소로 구성되어 크롭서클을 연상시키며, 서브 서체는 세로로 긴 형태의 기하학적인 구도를 연출하여 화려한 메인 서체를 서포트합니다.</p>`)}
    <h4 class="p-s">Color</h4>
    ${bi(`<p>The SEOREAL color system is drawn from the hazy tones of a fog covered forest. MOON GRAY captures a faint trace of clarity, MOON DARK GRAY adds quiet depth, and MYSTERIOUS LIGHT leaves space for the hidden truth to surface.</p>`,
    `<p>SEOREAL의 컬러 시스템은 안개 낀 숲에서 파생된 색을 담아냅니다. MOON GRAY은 희미한 맑음을, MOON DARK GRAY는 고요한 깊이를 MYSTERIOUS LIGHT는 감춰진 진실이 드러나는 여백을 상징합니다.</p>`)}
    <div class="rule"></div>
    <div class="credit-end">DESIGNED BY<b>Dakyung Kim &amp; Heeyeon Kim</b>ADVISOR: PROF. DAEKI SHIM<br>[ 2026 GRAPHIC DESIGN: AI LAB ]<br>3rd Year, 2nd Semester BFA in Design Innovation<br>College of AI Convergence, Department of Creative Software<br><br>This project was created using Generative AI technologies for the production and development of image, video, and sound content.</div>`,

  members: () => `
    <div class="p-c"><p class="p-k">FOUR GIRLS, ONE FATE</p><h2 class="p-t" id="pTitle">MEMBERS</h2></div>
    <video class="mem-poster" src="${ASSETS.video.poster}" autoplay muted loop playsinline preload="metadata" aria-label="SEOREAL 모션 포스터"></video>
    <div class="members">${MEMBERS.map(([n, id, no, role, bd]) => `<div class="mcw"><button class="mc" type="button" aria-pressed="false" aria-label="${n}, ${role} of the group, ${bd} — 눌러서 프로필 카드 보기">
      <span class="mc-in"><img class="mc-f" src="assets/members/${id}-face.jpg" alt="" loading="lazy"><img class="mc-b" src="assets/members/${id}-card.jpg" alt="" loading="lazy"></span></button>
      <p class="mc-cap" aria-hidden="true"><span>${no}</span><b>${n}</b><span>${role} of the group</span><span>${bd}</span></p></div>`).join('')}</div>`,

  music: () => `
    <div class="disc">
      <p class="p-k">THE 1ST MINI ALBUM · 2026.07.30</p><h2 class="p-t" id="pTitle">OUT OF ORBIT</h2>
      <button class="cdf" type="button" aria-pressed="false" aria-label="CD 재생">
        <span class="cdf-in"><span class="cdf-face"><img src="${ASSETS.cd}" alt="Out Of Orbit CD 앞면"></span><span class="cdf-face cdf-back"><img src="${ASSETS.cdBack}" alt="Out Of Orbit CD 뒷면"></span></span>
        <small class="cdf-hint">CLICK TO PLAY</small>
      </button>
      <ol class="tracks">${TRACKS.map((t, i) => `<li${t.src ? ' tabindex="0" role="button"' : ' class="off" aria-disabled="true"'}><i>0${i + 1}</i>${t.name}</li>`).join('')}</ol>
      <div class="seek"><span class="seek-t seek-now">0:00</span><div class="seek-tr" role="slider" tabindex="0" aria-label="재생 위치" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i class="seek-fill"></i><b class="seek-knob"></b></div><span class="seek-t seek-end">0:00</span></div>
      <section class="lyr" aria-label="가사">
        <div class="lyr-vp"><ol class="lyr-list"></ol></div>
        <img class="lyr-hz" src="assets/music/horizon.jpg" alt="" aria-hidden="true">
      </section>
    </div>`,

  gallery: () => {
    const sw = t => `<span class="ln_"><span class="ln">${t}</span></span>`;
    return `<div class="gv" id="gv">
      <div class="gv-top">
        <h2 class="gv-k" id="pTitle"><b>GALLERY</b></h2>
        <nav class="gv-tabs" aria-label="갤러리 섹션">${Object.entries(GAL_SECTIONS).map(([k, v]) => `<button type="button" data-s="${k}">${v.label}</button>`).join('')}</nav>
        <nav class="gv-filter" aria-label="멤버 필터">${['ALL', 'DIAN', 'SEI', 'YEON', 'KIEL'].map(m => `<button type="button" data-m="${m.toLowerCase()}">${m}</button>`).join('')}</nav>
      </div>
      <button type="button" class="gv-gridbtn" id="gvGridBtn">GRID</button>
      <ul class="gv-list" id="gvList"></ul>
      <div class="gv-cat" id="gvCat">${sw('')}</div>
      <i class="hm hm-l" aria-hidden="true"></i><i class="hm hm-r" aria-hidden="true"></i>
      <div class="gv-col" id="gvCol"></div>
      <div class="gv-svc" id="gvSvc">${sw('')}</div>
      <div class="gv-no" id="gvNo">${sw('')}</div>
      <div class="gv-ttl" id="gvTtl">${sw('')}</div>
      <div class="gv-rp" id="gvRp"></div>
      <p class="gv-hint">SCROLL</p>
      <div class="gv-grid" id="gvGrid" hidden></div>
    </div>`;
  },

  goodsFull: () => `
    <p class="p-k">OFFICIAL GOODS</p><h2 class="p-t" id="pTitle">LIGHT STICK</h2>
    <div class="stick-hero"><div class="video">${vid(ASSETS.video.stick)}</div>
      ${bi(`<p>The SEOREAL light stick has a matte metal body with a texture inspired by the moon's surface. Curved frames at the top draw on the crop circles. Their circular forms echo a recurring motif in SEOREAL's visual identity.</p><p>A soft glow shines through the frames like a signal in the dark. It recalls the mysterious signals that bring the four members in SEOREAL's story.</p>`,
      `<p>응원봉은 달 표면의 질감을 담은 무광 금속 바디로 이루어져 있습니다. 상단의 곡선 프레임은 크롭서클의 기하학적 패턴에서 영감을 받아 제작했습니다.</p><p>프레임 사이로 새어 나오는 은은한 빛은 어둠 속 신호처럼 보입니다. 이 빛은 우리의 세계관에서 네 멤버를 한데 모으는 신호를 떠올리게 합니다.</p>`)}</div>
    <h3 class="p-h">ALBUM &amp; MERCH</h3>
    <div class="goods">${[['album', 'Photobook ver.', '실버 엠보싱 하드커버 포토북'], ['moon', 'Moon Case ver.', '달 표면 질감의 CD 케이스'], ['archive', 'Story Archive', '세계관 스토리 아카이브북'], ['player', 'CD Player Package', '문 텍스처 CD 플레이어 패키지'], ['kit', 'Light Stick Kit', '케이스 · 응원봉 · 스트랩 · 파우치'], ['photocard', 'Photo Card', '달 표면 프레임 멤버 포토카드'], ['card', 'Signed Card', '팬사인회 멤버 사인 카드'], ['slogan', 'Slogan', '공식 슬로건'], ['ticket', 'Ticket & Wristband', '투어 티켓과 입장 팔찌']]
      .map(([k, t, d]) => `<div class="good">${media(ASSETS.goods[k])}<b>${t}</b><p>${d}</p></div>`).join('')}</div>`,

  booth: () => `
    <div class="p-c"><p class="p-k">TWO FRAMES, ONE ORBIT</p><h2 class="p-t" id="pTitle">PHOTO BOOTH</h2></div>
    <div class="pb">
      <div class="pb-stage">
        <div class="pb-cam"><video playsinline muted aria-hidden="true"></video><canvas class="pb-view" aria-label="카메라 미리보기"></canvas><span class="pb-count" aria-live="assertive"></span><span class="pb-flash"></span>
          <p class="pb-msg">카메라를 켜는 중… 브라우저가 권한을 물으면 ‘허용’을 눌러 주세요.</p></div>
        <div class="pb-out"><img alt="촬영한 2컷 사진"></div>
      </div>
      <div class="pb-modes" role="group" aria-label="필터 (좌우로 넘기기)"><button type="button">← B&amp;W</button><button type="button" class="on">DIGITAL</button><button type="button">FISHEYE →</button></div>
      <div class="pb-bar"><span class="pb-dots" aria-hidden="true"><i></i><i></i></span>
        <button class="pb-btn pb-shoot" type="button">START · 2 SHOTS</button>
        <button class="pb-btn pb-save" type="button">SAVE</button><button class="pb-btn ghost pb-again" type="button">RETAKE</button></div>
      <p class="pb-note">사진은 이 기기 안에서만 만들어지고 어디에도 전송되지 않아요.</p>
    </div>`
};

// 미공개 원본은 주소(#storyFull 등)로도 못 열게 따로 보관
for (const k of ['story', 'goods']) { PANELS_LATER[k] = PANELS[k + 'Full']; delete PANELS[k + 'Full']; }
/* ───── 패널 열기 / 닫기 (주소 #해시로 공유 가능) ───── */
const panel = $('#panel'), pBody = $('#pBody');
function route() {
  const k = location.hash.slice(1);
  if (state !== 'main') return;
  if (PANELS[k]) open(k); else close(false);
}
function open(k) {
  stopBooth();
  pBody.innerHTML = PANELS[k](); panel.classList.toggle('full', k === 'gallery'); panel.classList.toggle('wide', k === 'story' || k === 'goods'); goodsBack = null;
  panel.hidden = false; panel.scrollTop = 0; $('#pClose').focus();
  pBody.querySelectorAll('img[data-m]').forEach(im => {
    const miss = () => im.classList.add('missing');
    im.addEventListener('error', miss); if (im.complete && !im.naturalWidth) miss();
  });
  if (k === 'gallery') initGallery();
  if (k === 'story') initStory();
  if (k === 'goods') initGoods();
  if (k === 'music') initCD();
  if (k === 'booth') initBooth();
  pBody.querySelectorAll('.mc').forEach(c => c.addEventListener('click', () => { const on = !c.classList.contains('open'); c.classList.toggle('open', on); c.setAttribute('aria-pressed', on); }));
}
function close(push = true) {
  stopBooth();
  panel.hidden = true; pBody.innerHTML = ''; panel.classList.remove('full', 'wide'); goodsBack = null; document.querySelectorAll('.gd-fly').forEach(c => c.remove());
  if (push && location.hash) history.pushState('', '', location.pathname);
}
/* ───── 포토부스: 노트북 카메라 → 옛날 디카 느낌 2컷
   필터: 기본 = 2000년대 디지털카메라(저화질·누런 색감·날아간 하이라이트·노이즈)
         왼쪽으로 넘기면 흑백, 오른쪽으로 넘기면 어안렌즈 (트랙패드 두 손가락 / 터치 스와이프 / 드래그 / ← →)
   숨겨진 기능: 브이(✌️)나 따봉(👍)을 하면 프레임 하단에 달 타일 영상(배경 투명)이 떠오름 (MediaPipe 손 인식, 기기 안에서만 처리) ───── */
let boothStream = null, boothBusy = false, boothRAF = 0, boothOff = null;
function stopBooth() {
  if (boothStream) { boothStream.getTracks().forEach(t => t.stop()); boothStream = null; }
  cancelAnimationFrame(boothRAF); boothBusy = false;
  if (boothOff) { boothOff(); boothOff = null; }
}
const PB_FORCE_ORBIT = new URLSearchParams(location.search).has('orbit');
const PB_MODES = ['bw', 'digi', 'fish'], PB_SW = 320, PB_SH = 240, PB_DW = 960, PB_DH = 720;
let gestureRec = null, gestureLoading = null;
function loadGesture() { // 숨겨진 기능용 손 제스처 인식기 (실패하면 조용히 생략)
  if (gestureLoading) return gestureLoading;
  return gestureLoading = (async () => {
    try {
      const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const { FilesetResolver, GestureRecognizer } = await import(/* @vite-ignore */ V);
      const files = await FilesetResolver.forVisionTasks(V + '/wasm');
      gestureRec = await GestureRecognizer.createFromOptions(files, {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task', delegate: 'GPU' },
        runningMode: 'VIDEO', numHands: 1
      });
    } catch (e) { gestureRec = null; }
    return gestureRec;
  })();
}
// 디카 톤 커브: 어두운 곳은 눌리고 밝은 곳은 하얗게 날아가게
const PB_LUT = new Uint8ClampedArray(256), PB_LUTBW = new Uint8ClampedArray(256);
for (let i = 0; i < 256; i++) {
  const v = Math.pow(i / 255, .88) * 1.12, c = .5 + (v - .5) * 1.18;
  PB_LUT[i] = 255 * Math.min(1, Math.max(0, c));
  PB_LUTBW[i] = 255 * Math.min(1, Math.max(0, .5 + (Math.pow(i / 255, .95) * 1.1 - .5) * 1.45));
}
// 어안렌즈 좌표표: 가운데를 볼록하게, 바깥 모서리는 검게
const PB_FISH = (() => {
  const m = new Int32Array(PB_SW * PB_SH), a = 1.05, R = PB_SH * .495, cx = PB_SW / 2, cy = PB_SH / 2;
  for (let y = 0; y < PB_SH; y++) for (let x = 0; x < PB_SW; x++) {
    const dx = (x - cx) / R, dy = (y - cy) / R, r = Math.hypot(dx, dy);
    if (r > 1.0) { m[y * PB_SW + x] = -1; continue; }
    const s = r < 1e-4 ? 1 : Math.tan(r * a) / Math.tan(a) / r * .95, sx = Math.round(cx + dx * s * R), sy = Math.round(cy + dy * s * R);
    m[y * PB_SW + x] = sx < 0 || sy < 0 || sx >= PB_SW || sy >= PB_SH ? -1 : sy * PB_SW + sx;
  }
  return m;
})();
function pbProcess(src, dst, mode) {
  const N = PB_SW * PB_SH, Y = pbProcess.Y || (pbProcess.Y = new Float32Array(N)), U = pbProcess.U || (pbProcess.U = new Float32Array(N)), V = pbProcess.V || (pbProcess.V = new Float32Array(N));
  const fish = mode === 'fish', bw = mode === 'bw', cx = PB_SW / 2, cy = PB_SH / 2;
  for (let i = 0; i < N; i++) {
    const s = fish ? PB_FISH[i] : i;
    if (s < 0) { Y[i] = -1; continue; }
    let r = src[s * 4], g = src[s * 4 + 1], b = src[s * 4 + 2];
    const n = (Math.random() - .5) * 16;
    if (bw) { Y[i] = PB_LUTBW[Math.max(0, Math.min(255, (.3 * r + .59 * g + .11 * b) | 0))] + n; continue; }
    r = PB_LUT[r] * 1.04 + 5; g = PB_LUT[g] * 1.01 + 3; b = PB_LUT[b] * .9 + 2; // 살짝 누런 색감
    const l = .3 * r + .59 * g + .11 * b;
    if (l < 90) g += (90 - l) * .07; // 그림자는 살짝 초록
    Y[i] = l + n; U[i] = (b - l) * 1.05; V[i] = (r - l) * 1.12;
  }
  if (!bw) { // 색 번짐: 색 정보만 가로로 흐리게 (옛날 CCD·압축 느낌)
    for (let y = 0; y < PB_SH; y++) {
      const o = y * PB_SW; let su = 0, sv = 0;
      const tu = pbProcess.tu || (pbProcess.tu = new Float32Array(PB_SW)), tv = pbProcess.tv || (pbProcess.tv = new Float32Array(PB_SW));
      for (let x = 0; x < PB_SW; x++) { tu[x] = U[o + x]; tv[x] = V[o + x]; }
      for (let x = 0; x < PB_SW; x++) {
        su = 0; sv = 0; let c = 0;
        for (let k = -3; k <= 3; k++) { const xx = x + k; if (xx < 0 || xx >= PB_SW) continue; su += tu[xx]; sv += tv[xx]; c++; }
        U[o + x] = su / c; V[o + x] = sv / c;
      }
    }
  }
  for (let i = 0, j = 0; i < N; i++, j += 4) {
    const y = Y[i];
    if (y < 0) { dst[j] = dst[j + 1] = dst[j + 2] = 0; dst[j + 3] = 255; continue; }
    const px = i % PB_SW, py = (i / PB_SW) | 0, vg = 1 - .28 * (((px - cx) / cx) ** 2 + ((py - cy) / cy) ** 2) * .5; // 주변부 어둡게
    if (bw) { dst[j] = dst[j + 1] = dst[j + 2] = y * vg; }
    else { dst[j] = (y + V[i]) * vg; dst[j + 2] = (y + U[i]) * vg; dst[j + 1] = (y - .51 * V[i] - .19 * U[i]) * vg; }
    dst[j + 3] = 255;
  }
}
// 숨겨진 그래픽: 달 타일 영상(assets/booth/moons.mp4)을 프레임 하단에 얹음. 영상의 검정 배경은 매 프레임 투명하게 뺌
const PB_MOON_W = 960, PB_MOON_H = 316;
function moonOverlay() {
  const v = document.createElement('video'); v.src = 'assets/booth/moons.mp4'; v.muted = true; v.playsInline = true; v.preload = 'auto';
  const c = document.createElement('canvas'); c.width = PB_MOON_W; c.height = PB_MOON_H;
  const g = c.getContext('2d', { willReadFrequently: true });
  return {
    play() { if (v.paused || v.ended) { v.currentTime = 0; v.play().catch(() => { }); return true; } return false; },
    draw(dst) {
      if (v.paused || v.ended || v.readyState < 2) return;
      g.clearRect(0, 0, PB_MOON_W, PB_MOON_H); g.drawImage(v, 0, 0, PB_MOON_W, PB_MOON_H);
      const im = g.getImageData(0, 0, PB_MOON_W, PB_MOON_H), d = im.data;
      for (let j = 0; j < d.length; j += 4) {
        const m = Math.max(d[j], d[j + 1], d[j + 2]), a = Math.min(1, Math.max(0, (m - 16) / 40)); // 어두운 배경 → 투명
        if (a > 0 && a < 1) { d[j] = Math.min(255, d[j] / a); d[j + 1] = Math.min(255, d[j + 1] / a); d[j + 2] = Math.min(255, d[j + 2] / a); } // 가장자리 검은 테 방지
        d[j + 3] = a * 255;
      }
      g.putImageData(im, 0, 0);
      dst.drawImage(c, (PB_DW - PB_MOON_W) / 2, PB_DH - PB_MOON_H - 6);
    }
  };
}
async function initBooth() {
  const root = pBody.querySelector('.pb'); if (!root) return;
  const video = root.querySelector('.pb-cam video'), view = root.querySelector('.pb-view'), cd = root.querySelector('.pb-count'), flash = root.querySelector('.pb-flash');
  const msg = root.querySelector('.pb-msg'), shot = root.querySelector('.pb-shoot'), again = root.querySelector('.pb-again'), save = root.querySelector('.pb-save');
  const dots = [...root.querySelectorAll('.pb-dots i')], out = root.querySelector('.pb-out img'), modeBtns = [...root.querySelectorAll('.pb-modes button')];
  const say = t => { msg.textContent = t; msg.hidden = !t; };
  if (!navigator.mediaDevices?.getUserMedia) { say('이 브라우저에서는 카메라를 쓸 수 없어요. (https 주소나 localhost에서 열어 주세요)'); shot.disabled = true; return; }
  try {
    boothStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 }, facingMode: 'user' }, audio: false });
  } catch (e) {
    say(e.name === 'NotAllowedError' ? '카메라 권한이 꺼져 있어요. 주소창 왼쪽 자물쇠 아이콘에서 카메라를 허용한 뒤 다시 열어 주세요.' : '카메라를 찾지 못했어요. 다른 앱이 카메라를 쓰고 있지 않은지 확인해 주세요.');
    shot.disabled = true; return;
  }
  if (!root.isConnected) { stopBooth(); return; }
  video.srcObject = boothStream; await video.play().catch(() => { });
  root.classList.add('live'); say('');
  loadGesture();

  /* 필터 전환 */
  let mode = 1, glitch = 0;
  const setMode = m => {
    m = Math.max(0, Math.min(2, m)); if (m === mode) return; mode = m; glitch = 1;
    modeBtns.forEach((b, i) => b.classList.toggle('on', i === mode)); buzz(8);
  };
  modeBtns.forEach((b, i) => b.addEventListener('click', () => setMode(i)));
  let acc = 0, lock = 0;
  const cam = root.querySelector('.pb-cam');
  // 트랙패드: 손가락을 왼쪽으로 쓸면(자연스러운 스크롤 기준 deltaX > 0) 흑백, 오른쪽이면 어안렌즈
  cam.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault(); // 브라우저 뒤로 가기 제스처 막기
    const now = performance.now(); if (now < lock) return;
    acc += e.deltaX; if (Math.abs(acc) > 70) { setMode(mode + (acc > 0 ? -1 : 1)); acc = 0; lock = now + 450; }
  }, { passive: false });
  let sx = null;
  cam.addEventListener('pointerdown', e => { sx = e.clientX; });
  const onUp = e => { if (sx === null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) setMode(mode + (dx < 0 ? -1 : 1)); };
  const onKey = e => { if (e.key === 'ArrowLeft') setMode(mode - 1); if (e.key === 'ArrowRight') setMode(mode + 1); };
  addEventListener('pointerup', onUp); addEventListener('keydown', onKey);
  boothOff = () => { removeEventListener('pointerup', onUp); removeEventListener('keydown', onKey); };

  /* 실시간 처리 루프 */
  const small = document.createElement('canvas'); small.width = PB_SW; small.height = PB_SH;
  const sg = small.getContext('2d', { willReadFrequently: true });
  view.width = PB_DW; view.height = PB_DH; const vg = view.getContext('2d');
  const moons = moonOverlay(); let lastG = 0;
  const loop = now => {
    if (!root.isConnected || !boothStream) return;
    const vw = video.videoWidth, vh = video.videoHeight;
    if (vw) {
      const cw = Math.min(vw, vh * 4 / 3), ch = cw * 3 / 4, ox = (vw - cw) / 2, oy = (vh - ch) / 2;
      sg.save(); sg.translate(PB_SW, 0); sg.scale(-1, 1); sg.drawImage(video, ox, oy, cw, ch, 0, 0, PB_SW, PB_SH); sg.restore(); // 거울 모드
      const img = sg.getImageData(0, 0, PB_SW, PB_SH), o = sg.createImageData(PB_SW, PB_SH);
      pbProcess(img.data, o.data, PB_MODES[mode]); sg.putImageData(o, 0, 0);
      vg.imageSmoothingEnabled = true; vg.imageSmoothingQuality = 'low'; vg.drawImage(small, 0, 0, PB_DW, PB_DH); // 저화질을 그대로 키움
      if (glitch > 0) { // 필터 바뀔 때 짧은 지지직
        for (let k = 0; k < 6; k++) { const y = Math.random() * PB_DH, h = 4 + Math.random() * 30; vg.drawImage(view, 0, y, PB_DW, h, (Math.random() - .5) * 60 * glitch, y, PB_DW, h); }
        glitch = Math.max(0, glitch - .12);
      }
      // 숨겨진 기능: 제스처 인식 (0.1초마다)
      if (gestureRec && now - lastG > 100) {
        lastG = now;
        try {
          const r = gestureRec.recognizeForVideo(video, now), c = r.gestures?.[0]?.[0];
          if (c && (c.categoryName === 'Victory' || c.categoryName === 'Thumb_Up') && c.score > .6) {
            if (moons.play()) buzz(20); // 재생 중이 아니면 처음부터 다시
          }
        } catch (e) { }
      }
      if (PB_FORCE_ORBIT) moons.play(); // 작업 확인용: ?orbit
      moons.draw(vg);
    }
    boothRAF = requestAnimationFrame(loop);
  };
  boothRAF = requestAnimationFrame(loop);

  /* 촬영: 2컷 → 세로 스트립 */
  const logo = await loadImg(ASSETS.logo), logoW = logo ? await loadImg(whiteLogo(logo, 900)) : null;
  const shots = [];
  const grab = () => { const c = document.createElement('canvas'); c.width = PB_DW; c.height = PB_DH; c.getContext('2d').drawImage(view, 0, 0); return c; };
  const strip = () => {
    const pad = 56, gap = 32, sw = 720, sh = 540, foot = 230;
    const c = document.createElement('canvas'); c.width = sw + pad * 2; c.height = pad + (sh + gap) * shots.length - gap + foot;
    const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    shots.forEach((s, i) => { const y = pad + i * (sh + gap); g.drawImage(s, pad, y, sw, sh); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 2; g.strokeRect(pad + 1, y + 1, sw - 2, sh - 2); });
    const fy = pad + (sh + gap) * shots.length - gap;
    if (logoW) { const lw = sw * .5, lh = lw * logoW.height / logoW.width; g.drawImage(logoW, (c.width - lw) / 2, fy + 50, lw, lh); }
    const d = new Date(), date = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    g.fillStyle = '#9a9aa0'; g.textAlign = 'center'; g.font = '300 26px "DIN Condensed VF","DIN Condensed","Barlow Condensed",sans-serif';
    g.fillText(`OUT OF ORBIT  ·  ${date}`, c.width / 2, c.height - 48);
    return c.toDataURL('image/png');
  };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  shot.addEventListener('click', async () => {
    if (boothBusy || !boothStream) return; boothBusy = true; shots.length = 0;
    root.classList.remove('done'); root.classList.add('shooting'); dots.forEach(d => d.classList.remove('on'));
    for (let i = 0; i < 2; i++) {
      for (let n = 3; n > 0; n--) { if (!root.isConnected) return; cd.textContent = n; cd.classList.remove('tick'); void cd.offsetWidth; cd.classList.add('tick'); await wait(800); }
      cd.textContent = ''; shots.push(grab()); dots[i].classList.add('on'); buzz(15);
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      await wait(900);
    }
    out.src = strip(); root.classList.remove('shooting'); root.classList.add('done'); boothBusy = false;
  });
  again.addEventListener('click', () => { root.classList.remove('done'); dots.forEach(d => d.classList.remove('on')); });
  save.addEventListener('click', () => { const a = document.createElement('a'); a.href = out.src; a.download = `SEOREAL-photobooth-${Date.now()}.png`; a.click(); });
}
/* ───── CD ↔ 노래 연동: 트랙을 고르면 노래와 가사가 함께 바뀜. CD를 누르면 재생/정지 ───── */
let song = null, curTrack = 2;
const songBlobs = {}; // 서버가 Range 요청을 지원 안 해도 가사 클릭 이동이 되도록 파일을 통째로 받아 둠
function duck(on) { if (ambient && actx) ambient.gain.setTargetAtTime(on ? .0001 : AMB, actx.currentTime, .4); } // 노래 나올 땐 배경음 줄이기
function trackSrc(i) {
  const src = TRACKS[i].src;
  if (!songBlobs[src]) songBlobs[src] = fetch(src).then(r => r.ok ? r.blob() : null).then(b => b && URL.createObjectURL(b)).catch(() => null);
  return songBlobs[src];
}
function initCD() {
  const cdf = pBody.querySelector('.cdf'); if (!cdf) return;
  const imgs = cdf.querySelectorAll('.cdf-face img'), hint = cdf.querySelector('.cdf-hint');
  const tli = [...pBody.querySelectorAll('.tracks li')], lvp = pBody.querySelector('.lyr-vp'), llist = pBody.querySelector('.lyr-list');
  let lis = [], lcur = -2, lyr = [];
  if (!song) { song = new Audio(TRACKS[curTrack].src); song.preload = 'auto'; }
  const useBlob = i => trackSrc(i).then(url => { // 받은 파일로 바꿔 끼움 (재생 위치·상태 유지)
    if (!url || i !== curTrack || song.src === url) return;
    const tm = song.currentTime, on = !song.paused; song.src = url; song.currentTime = tm; if (on) song.play().catch(() => { });
  });
  useBlob(curTrack); TRACKS.forEach((t, j) => t.src && trackSrc(j)); // 다른 트랙도 미리 받아 둠

  const renderLyrics = () => { // 현재 트랙 가사 다시 그리기
    lyr = TRACKS[curTrack].lyrics || [];
    llist.innerHTML = lyr.length ? lyr.map(([t, l]) => `<li data-t="${t}">${l}</li>`).join('') : '<li class="lyr-none">LYRICS COMING SOON</li>';
    lis = [...llist.querySelectorAll('li[data-t]')]; lcur = -2;
    llist.style.transition = 'none'; lyrShow(-1); void llist.offsetWidth; llist.style.transition = '';
    lis.forEach(li => li.addEventListener('click', () => { song.currentTime = +li.dataset.t; if (song.paused) song.play().catch(() => { }); }));
  };
  const lyrAt = tm => { let k = -1; for (let j = 0; j < lyr.length && lyr[j][0] <= tm; j++) k = j; return k; };
  const lyrShow = k => {
    if (k === lcur) return; lcur = k;
    lis.forEach((li, j) => { li.classList.toggle('on', j === k); li.classList.toggle('past', j < k); });
    const li = lis[Math.max(k, 0)] || llist.firstElementChild; if (!li) return;
    llist.style.transform = `translateY(${lvp.clientHeight / 2 - li.offsetTop - li.offsetHeight / 2}px)`;
  };
  const markTrack = () => tli.forEach((li, i) => { li.classList.toggle('on', i === curTrack); li.setAttribute('aria-current', i === curTrack ? 'true' : 'false'); });
  const pick = i => {
    if (!TRACKS[i].src) return; // 음원이 아직 없는 트랙
    if (i === curTrack) { if (song.paused) song.play().catch(() => { }); return; }
    curTrack = i; markTrack(); buzz(15);
    song.pause(); renderLyrics();
    trackSrc(i).then(url => { // 미리 받아 둔 파일로 바로 재생, 곡 앞의 무음(start초)은 건너뜀
      if (i !== curTrack) return;
      song.src = url || TRACKS[i].src;
      const go = () => { song.currentTime = TRACKS[i].start || 0; song.play().catch(() => { }); };
      if (song.readyState >= 1) go(); else song.addEventListener('loadedmetadata', go, { once: true });
    });
    lvp.parentNode.setAttribute('aria-label', `${TRACKS[i].name} 가사`);
  };
  tli.forEach((li, i) => {
    li.addEventListener('click', () => pick(i));
    li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); } });
  });
  markTrack(); renderLyrics();

  /* 재생바: 곡 앞 무음(start)~끝(end) 구간을 0~100%로. 누르거나 끌어서 이동, ←→ 5초 */
  const sk = pBody.querySelector('.seek-tr'), skFill = sk.querySelector('.seek-fill'), skKnob = sk.querySelector('.seek-knob');
  const skNow = pBody.querySelector('.seek-now'), skEnd = pBody.querySelector('.seek-end');
  const span = () => { const t = TRACKS[curTrack], a = t.start || 0, b = t.end || song.duration; return [a, isFinite(b) && b > a ? b : 0]; };
  const fmt = x => { x = Math.max(0, Math.floor(x)); return `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`; };
  let skDrag = -1;
  const skFrac = e => { const r = sk.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
  const skSeek = f => { const [a, b] = span(); if (!b) return; song.currentTime = a + f * (b - a); };
  const skDraw = () => {
    const [a, b] = span(); const f = skDrag >= 0 ? skDrag : b ? Math.min(1, Math.max(0, (song.currentTime - a) / (b - a))) : 0;
    skFill.style.transform = `scaleX(${f})`; skKnob.style.left = f * 100 + '%';
    skNow.textContent = fmt(f * (b - a)); skEnd.textContent = b ? fmt(b - a) : '0:00'; sk.setAttribute('aria-valuenow', Math.round(f * 100));
  };
  sk.addEventListener('pointerdown', e => { sk.setPointerCapture(e.pointerId); skDrag = skFrac(e); sk.classList.add('drag'); });
  sk.addEventListener('pointermove', e => { if (skDrag >= 0) skDrag = skFrac(e); });
  const skUp = () => { if (skDrag < 0) return; skSeek(skDrag); skDrag = -1; sk.classList.remove('drag'); if (song.paused) song.play().catch(() => { }); };
  sk.addEventListener('pointerup', skUp); sk.addEventListener('pointercancel', skUp);
  sk.addEventListener('keydown', e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return; e.preventDefault(); song.currentTime = Math.max(0, song.currentTime + (e.key === 'ArrowLeft' ? -5 : 5)); });

  let rot = 0, spd = 0, last = performance.now();
  const set = on => {
    cdf.classList.toggle('flipped', on); cdf.classList.toggle('playing', on);
    cdf.setAttribute('aria-pressed', on); hint.textContent = on ? 'NOW PLAYING · CLICK TO PAUSE' : 'CLICK TO PLAY'; duck(on);
  };
  const onPlay = () => set(true), onStop = () => set(false);
  const onEnd = () => { let j = curTrack; do j = (j + 1) % TRACKS.length; while (!TRACKS[j].src); pick(j); }; // 곡이 끝나면 다음 트랙 (음원 있는 곡만, 마지막이면 처음으로)
  song.addEventListener('play', onPlay); song.addEventListener('pause', onStop); song.addEventListener('ended', onStop); song.addEventListener('ended', onEnd);
  const loop = now => {
    if (!cdf.isConnected) { // 패널 닫히면 노래도 정지
      song.pause(); song.removeEventListener('play', onPlay); song.removeEventListener('pause', onStop); song.removeEventListener('ended', onStop); song.removeEventListener('ended', onEnd); duck(false); return;
    }
    const dt = Math.min((now - last) / 1000, .05); last = now;
    spd = lerp(spd, song.paused ? 0 : 200, song.paused ? .025 : .03); // 200°/s ≈ 33rpm, 멈출 땐 관성으로 천천히
    rot = (rot + spd * dt) % 360; imgs.forEach(i => { i.style.rotate = rot + 'deg'; });
    lyrShow(lyrAt(song.currentTime)); skDraw();
    const end = TRACKS[curTrack].end; if (end && !song.paused && song.currentTime >= end) { song.pause(); onEnd(); } // 곡 끝의 잡음 구간은 재생 안 함
    requestAnimationFrame(loop);
  };
  if (new URLSearchParams(location.search).has('sync')) { // 싱크 맞추기: 재생 중 Enter를 칠 때마다 다음 줄 시작 시간 기록, 콘솔에 배열 출력
    let n = 0; const stamps = [];
    addEventListener('keydown', e => {
      if (e.key !== 'Enter' || song.paused || n >= lyr.length) return; e.preventDefault();
      lyr[n][0] = +song.currentTime.toFixed(1); lis[n].dataset.t = lyr[n][0];
      stamps.push(`  [${lyr[n][0]}, ${JSON.stringify(lyr[n][1])}],`); n++; console.log(stamps.join('\n'));
    });
  }
  requestAnimationFrame(loop);
  set(!song.paused);
  cdf.addEventListener('click', () => { buzz(20); if (song.paused) song.play().catch(() => { }); else song.pause(); });
}
/* ───── 갤러리: 사진 비율 그대로, 줄마다 높이를 맞춘 깔끔한 정렬 ───── */
let galleryOn = false, galList = [], galIdx = 0;
const GAL_INFO = [ // [분류, 제목, 정보, 페이지] — 포토북 펼침면 순서 그대로 (빈칸은 비워 둠)
  ['The First Mini Album', 'Out of Orbit', 'Ai Virtual Idol Project', '002-003'],
  ['Introduce our member', 'Dian', 'Leader of the group', '004-005'],
  ['Introduce our member', 'Sei', 'Center of the group', '006-007'],
  ['Introduce our member', 'Yeon', 'Rapper of the group', '008-009'],
  ['Introduce our member', 'Kiel', 'Dancer of the group', '010-011'],
  ['Concept photo A', 'Yeon', '', '012-013'],
  ['Concept', 'Identity', 'We were born under the same sky, yet destined to live different realities.', '014-015'],
  ['Concept photo B', 'Yeon', '', '016-017'],
  ['Concept photo C', 'Yeon', 'What was written as fate may be nothing more than a carefully constructed illusion.', ''],
  ['Concept photo A', 'Dian', '', '018-019'],
  ['Concept photo B', 'Dian', '', '020-021'],
  ['Concept photo C', 'Dian', 'When the illusion collapses, only the unwritten truth remains.', ''],
  ['Concept photo A', 'Sei', 'Perhaps they were always meant to break the cycle.', ''],
  ['Concept photo B', 'Sei', '', '026-027'],
  ['Concept photo C', 'Sei', '', '028-029'],
  ['Concept photo A', 'Kiel', 'In a world where every voice is expected to follow a predetermined rhythm, she creates a frequency of her own.', ''],
  ['Concept photo B', 'Kiel', '', '032-033'],
  ['Concept photo C', 'Kiel', '', '034-035'],
  ['Lyric', 'Out of Orbit', '', '036-037'],
  ['', 'Credit', '', ''],
];
/* 컨셉 포토: [멤버, 시리즈, 컷 이름, 파일] — 1 Close-up(빡샷) · 2 On the Light(조명판 위) */
const CONCEPT = [
  ['dian', 1, 'Color', 'dian-1'],
  ['dian', 2, 'Low Angle', 'l-dian-1'], ['dian', 2, 'Crossed Legs', 'l-dian-2'], ['dian', 2, 'Seated', 'l-dian-3'], ['dian', 2, 'Close-up', 'l-dian-4'],
  ['sei', 1, 'Color', 'sei-1'],
  ['sei', 2, 'Mid-high Shot', 'l-sei-1'], ['sei', 2, 'Close-up', 'l-sei-2'], ['sei', 2, 'Mid Shot', 'l-sei-3'], ['sei', 2, 'Hand on the Floor', 'l-sei-4'],
  ['yeon', 1, 'Color', 'yeon-1'],
  ['yeon', 2, 'Full Body', 'l-yeon-1'], ['yeon', 2, 'Close-up', 'l-yeon-2'], ['yeon', 2, 'Cracked Floor', 'l-yeon-3'], ['yeon', 2, 'Seated II', 'l-yeon-5'],
  ['kiel', 1, 'Color', 'kiel-1'],
  ['kiel', 2, 'Wind', 'l-kiel-1'], ['kiel', 2, 'Lying II', 'l-kiel-2'], ['kiel', 2, 'Lying', 'l-kiel-3'], ['kiel', 2, 'Close-up', 'l-kiel-4'],
  // 3 Profile — 멤버 지정 전이라 ALL에서만 보임 (멤버 키를 넣으면 필터에도 나옴)
  ['', 3, 'Profile 01', 'p-1'], ['', 3, 'Profile 02', 'p-2'], ['', 3, 'Profile 03', 'p-3'], ['', 3, 'Profile 04', 'p-4'],
];
const SERIES = { 1: 'Concept photo 1 · Close-up', 2: 'Concept photo 2 · On the Light', 3: 'Concept photo 3 · Profile' };
const cap = w => w[0].toUpperCase() + w.slice(1);
// 섹션 공통 형식: { src, title, cat, info, no, m }
const GAL_COVERS = ['assets/concept/cover-front.jpg', 'assets/concept/cover-back.jpg'];
const GAL_SECTIONS = {
  photobook: { label: 'PHOTOBOOK', items: GAL_INFO.map(([cat, title, info, no], i) => ({ src: ASSETS.gallery[i], title, cat, info, no, m: '' })) },
  concept: { label: 'CONCEPT PHOTO', filter: true, split: true, items: CONCEPT.map(([m, sr, cut, f]) => ({ src: `assets/concept/${f}.jpg`, title: m ? `${cap(m)} · ${cut}` : cut, cat: SERIES[sr], info: '', no: '', m })) },
};

/* 갤러리: 왼쪽 제목 목록 · 가운데 세로로 흐르는 사진 · 초승달 프레임 · 양옆 정보 (섹션 탭 · 멤버 필터 · 그리드) */
function initGallery() {
  const gv = $('#gv'), col = $('#gvCol'), list = $('#gvList'), grid = $('#gvGrid'), rp = $('#gvRp');
  let split = false, figs = [], io = null;
  let items = [], its = [], lis = [], asp = [], n = 0, pos = 0, target = 0, cur = -1, snapT = 0, sec = 'photobook', mem = 'all';
  const swap = (el, txt) => {
    const ln = el.querySelector('.ln'); if (ln.dataset.t === txt) return; ln.dataset.t = txt;
    ln.style.transition = 'transform .35s cubic-bezier(.7,0,.3,1)'; ln.style.transform = 'translateY(-105%)';
    clearTimeout(ln._t); ln._t = setTimeout(() => {
      ln.textContent = txt; ln.style.transition = 'none'; ln.style.transform = 'translateY(105%)'; ln.offsetWidth;
      ln.style.transition = 'transform .7s cubic-bezier(.19,1,.22,1)'; ln.style.transform = 'none';
    }, 300);
  };
  const build = () => {
    const S = GAL_SECTIONS[sec];
    items = S.items.filter(it => mem === 'all' || !S.filter || it.m === mem);
    const gItems = items; // 그리드는 표지 없이
    if (sec === 'photobook') items = [{ src: GAL_COVERS[0], title: 'Front Cover', cat: 'The First Mini Album', info: 'Out of Orbit', no: '', m: '', cover: 1 }, ...items, { src: GAL_COVERS[1], title: 'Back Cover', cat: 'The First Mini Album', info: 'Out of Orbit', no: '', m: '', cover: 1 }];
    n = items.length;
    items.forEach((it, i) => { if (!it.no && S.filter) it._no = String(i + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0'); else it._no = it.no; });
    galList = items.map(it => new URL(it.src, location.href).href);
    list.innerHTML = items.map((it, i) => `<li><button type="button" data-i="${i}">${it.title}</button></li>`).join('');
    col.innerHTML = items.map((it, i) => `<button type="button" class="gv-it" data-i="${i}" aria-label="${it.title} 크게 보기"><img src="${it.src}" alt=""></button>`).join('');
    grid.innerHTML = `<div class="gv-mas">${gItems.map((it, i) => `<button type="button" data-i="${i}"><img src="${it.src}" alt="" loading="lazy"><span>${it.title}</span></button>`).join('')}</div>`;
    // 분할 레이아웃(컨셉 포토): 왼쪽 정보 고정 · 오른쪽 큰 사진이 세로로 스크롤
    split = !!S.split; gv.classList.toggle('split', split);
    rp.innerHTML = split ? items.map((it, i) => `<figure class="gv-fig${i % 2 ? ' r' : ''}" data-i="${i}"><span class="gv-fno">${String(i + 1).padStart(2, '0')}</span><img src="${it.src}" alt="${it.title}" loading="${i < 3 ? 'eager' : 'lazy'}"></figure>`).join('') : '';
    figs = [...rp.children]; rp.scrollTop = 0;
    const itemList = galList, gridList = gItems.map(it => new URL(it.src, location.href).href);
    if (io) io.disconnect();
    io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) e.target.classList.add('vis'); }), { root: rp, rootMargin: '0px 0px -8% 0px' });
    figs.forEach((f, i) => { io.observe(f); f.addEventListener('click', () => { galList = itemList; lightbox(i, f.querySelector('img')); }); });
    its = [...col.children]; lis = [...list.children]; asp = its.map(() => 1.4);
    its.forEach((b, i) => {
      const im = b.querySelector('img'), set = () => { asp[i] = im.naturalWidth / im.naturalHeight || 1.4; };
      if (im.complete && im.naturalWidth) set(); else im.addEventListener('load', set);
      b.addEventListener('click', () => { target = i; galList = itemList; lightbox(i, b); });
    });
    lis.forEach((li, i) => li.firstElementChild.addEventListener('click', () => { target = i; }));
    grid.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { galList = gridList; lightbox(+b.dataset.i, b.querySelector('img')); }));
    pos = target = 0; cur = -1;
    gv.querySelectorAll('.gv-tabs button').forEach(b => b.classList.toggle('on', b.dataset.s === sec));
    gv.querySelectorAll('.gv-filter button').forEach(b => b.classList.toggle('on', b.dataset.m === mem));
    gv.classList.toggle('has-filter', !!S.filter);
  };
  const showGrid = on => { grid.hidden = !on; gv.classList.toggle('grid-on', on); $('#gvGridBtn').textContent = on ? 'LIST' : 'GRID'; };
  gv.querySelectorAll('.gv-tabs button').forEach(b => b.addEventListener('click', () => { if (sec === b.dataset.s) return; sec = b.dataset.s; mem = 'all'; showGrid(false); build(); }));
  gv.querySelectorAll('.gv-filter button').forEach(b => b.addEventListener('click', () => { if (mem === b.dataset.m) return; mem = b.dataset.m; build(); }));
  $('#gvGridBtn').addEventListener('click', () => showGrid(grid.hidden));

  const setCur = i => {
    if (i === cur || !items[i]) return; cur = i;
    lis.forEach((li, j) => li.classList.toggle('on', j === i));
    swap($('#gvTtl'), items[i].title); swap($('#gvCat'), items[i].cat); swap($('#gvSvc'), items[i].info); swap($('#gvNo'), items[i]._no);
  };
  const clampT = v => Math.max(0, Math.min(n - 1, v));
  const snap = () => { clearTimeout(snapT); snapT = setTimeout(() => { target = Math.round(target); }, 140); };
  const rpCur = () => { const m = innerHeight / 2; let b = 0, bd = 1e9; figs.forEach((f, i) => { const r = f.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - m); if (d < bd) { bd = d; b = i; } }); setCur(b); };
  rp.addEventListener('scroll', rpCur, { passive: true });
  gv.addEventListener('wheel', e => { if (!grid.hidden) return; if (split) { if (!rp.contains(e.target)) { e.preventDefault(); rp.scrollTop += e.deltaY; } return; } e.preventDefault(); target = clampT(target + (e.deltaY + e.deltaX) * .0035); snap(); }, { passive: false });
  let ty = null;
  gv.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
  gv.addEventListener('touchmove', e => { if (ty == null || !grid.hidden || split) return; const y = e.touches[0].clientY; target = clampT(target + (ty - y) * .008); ty = y; snap(); }, { passive: true });
  gv.addEventListener('touchend', () => { ty = null; if (!split) target = Math.round(target); });
  const onKey = e => { if (panel.hidden || !$('#gv')) return removeEventListener('keydown', onKey); if (!$('#lightbox').hidden || !grid.hidden) return;
    if (split && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { const f = figs[Math.max(0, Math.min(n - 1, cur + (e.key === 'ArrowDown' ? 1 : -1)))]; f && f.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); e.preventDefault(); return; }
    if (e.key === 'ArrowDown') { target = clampT(Math.round(target) + 1); e.preventDefault(); } else if (e.key === 'ArrowUp') { target = clampT(Math.round(target) - 1); e.preventDefault(); } };
  addEventListener('keydown', onKey);

  build();
  (function tick() {
    if (panel.hidden || !gv.isConnected) return;
    if (split) { if (cur < 0) setCur(0); return requestAnimationFrame(tick); }
    pos += (target - pos) * (reduce ? 1 : .12);
    const vh = innerHeight, H = Math.min(vh * .34, innerWidth * .19), gap = H * .06;
    gv.style.setProperty('--H', H + 'px');
    const ys = [], yy = [];
    for (let i = 0; i < n; i++) ys.push((1 - .42 * Math.min(1, Math.abs(i - pos))) * (items[i].cover ? .72 : 1)); // 표지는 펼침면보다 작게 (간격은 같게)
    for (let i = 0; i < n; i++) yy.push(i ? yy[i - 1] + (H * ys[i - 1] + H * ys[i]) / 2 + gap : 0);
    const f = Math.max(0, Math.min(n - 1, Math.floor(pos))), c = n ? yy[f] + ((yy[Math.min(f + 1, n - 1)] - yy[f]) * (pos - f)) : 0;
    for (let i = 0; i < n; i++) {
      const d = Math.abs(i - pos), s = ys[i], h = H * s, w = Math.min(h * asp[i], H * 1.42 * s), y = yy[i] - c;
      const st = its[i].style;
      if (Math.abs(y) > vh) { st.visibility = 'hidden'; continue; }
      st.visibility = ''; st.width = w + 'px'; st.height = h + 'px';
      st.transform = `translate(-50%,-50%) translateY(${y}px)`;
      st.filter = `grayscale(${Math.min(1, d)}) brightness(${1 - .45 * Math.min(1, d)})`;
    }
    list.style.transform = `translateY(${-pos * 22 - 11}px)`;
    setCur(Math.round(pos));
    requestAnimationFrame(tick);
  })();
  requestAnimationFrame(() => gv.classList.add('in'));
}
/* 라이트박스: 사진들이 세로로 이어진 화면 — 위아래 스크롤로 자연스럽게 넘김
   확대: 사진 클릭 · +/- 키 (핀치 확대 없음) (확대 중엔 스크롤이 사진 안 이동으로 바뀜) */
const LB = { s: 1, x: 0, y: 0 }, LBT = { s: 1, x: 0, y: 0 };
const lbEl = $('#lightbox'), lbSc = lbEl.querySelector('.lb-sc'), LB_MAX = 6;
let lbImg = null, lbRaf = 0, lbBuilt = '';
function lbDraw() {
  if (lbImg) lbImg.style.transform = `translate(${LB.x}px,${LB.y}px) scale(${LB.s})`;
  lbEl.classList.toggle('zoomed', LBT.s > 1.01);
}
function lbTick() {
  const k = .25;
  LB.s += (LBT.s - LB.s) * k; LB.x += (LBT.x - LB.x) * k; LB.y += (LBT.y - LB.y) * k;
  if (Math.abs(LBT.s - LB.s) < .001 && Math.abs(LBT.x - LB.x) < .2 && Math.abs(LBT.y - LB.y) < .2) { Object.assign(LB, LBT); lbDraw(); lbRaf = 0; return; }
  lbDraw(); lbRaf = requestAnimationFrame(lbTick);
}
const lbGo = () => { if (!lbRaf) lbRaf = requestAnimationFrame(lbTick); };
const lbFigs = () => [...lbSc.children];
const lbNear = () => { // 화면 가운데에 있는 사진 번호
  const c = lbSc.scrollTop + lbSc.clientHeight / 2; let best = 0, bd = 1e9;
  lbFigs().forEach((f, i) => { const d = Math.abs(f.offsetTop + f.offsetHeight / 2 - c); if (d < bd) { bd = d; best = i; } });
  return best;
};
function lbPick(img) { // 확대할 사진 정하기 (다른 사진이면 이전 사진은 원래대로)
  if (img === lbImg) return;
  if (lbImg) lbImg.style.transform = '';
  lbImg = img; Object.assign(LB, { s: 1, x: 0, y: 0 }); Object.assign(LBT, LB);
}
function lbClamp() {
  const w = lbImg.offsetWidth * LBT.s, h = lbImg.offsetHeight * LBT.s;
  const mx = Math.max(0, (w - innerWidth) / 2 + 60), my = Math.max(0, (h - innerHeight) / 2 + 60);
  LBT.x = Math.min(mx, Math.max(-mx, LBT.x)); LBT.y = Math.min(my, Math.max(-my, LBT.y));
}
function lbZoom(s2, px, py) { // (px,py) 지점을 기준으로 확대
  if (!lbImg) lbPick(lbFigs()[lbNear()].firstElementChild);
  const r = lbImg.parentNode.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (px == null) { px = cx; py = cy; }
  s2 = Math.min(LB_MAX, Math.max(1, s2));
  const k = 1 - s2 / LBT.s;
  LBT.x += (px - cx - LBT.x) * k; LBT.y += (py - cy - LBT.y) * k; LBT.s = s2;
  if (s2 === 1) { LBT.x = 0; LBT.y = 0; }
  lbClamp(); lbGo();
}
function lbUnzoom() { if (lbImg) { lbImg.style.transform = ''; lbImg = null; } Object.assign(LB, { s: 1, x: 0, y: 0 }); Object.assign(LBT, LB); lbEl.classList.remove('zoomed'); }
let lbFrom = null, lbT = 0;
const LB_EASE = 'cubic-bezier(.2,.8,.2,1)';
function lbFly(img, from, back) { // 누른 사진 자리 ↔ 크게 보기 자리 사이를 부드럽게 이동·확대
  const a = from.getBoundingClientRect(), b = img.getBoundingClientRect();
  if (!a.width || !b.width) return false;
  const d = `${a.left + a.width / 2 - (b.left + b.width / 2)}px ${a.top + a.height / 2 - (b.top + b.height / 2)}px`, k = String(a.width / b.width);
  img.style.transition = 'none';
  if (back) { img.style.translate = '0px 0px'; img.style.scale = '1'; } else { img.style.translate = d; img.style.scale = k; }
  void img.offsetWidth;
  img.style.transition = `translate .5s ${LB_EASE},scale .5s ${LB_EASE}`;
  if (back) { img.style.translate = d; img.style.scale = k; } else { img.style.translate = '0px 0px'; img.style.scale = '1'; }
  return true;
}
function lightbox(i, from) {
  if (!galList.length) return;
  clearTimeout(lbT);
  const key = galList.join('|');
  if (lbBuilt !== key) { lbBuilt = key; lbSc.innerHTML = galList.map(u => `<figure class="lb-f"><img src="${u}" alt="" loading="lazy" draggable="false"></figure>`).join(''); }
  lbUnzoom(); lbEl.classList.remove('closing'); lbEl.classList.add('opening'); lbEl.hidden = false;
  galIdx = (i + galList.length) % galList.length;
  const f = lbFigs()[galIdx], img = f.firstElementChild; img.loading = 'eager';
  lbFigs().forEach(x => x.classList.toggle('src', x === f));
  lbSc.scrollTop = f.offsetTop + f.offsetHeight / 2 - lbSc.clientHeight / 2;
  lbFrom = from || null;
  const go = () => { if (lbFrom) lbFly(img, lbFrom); };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
  requestAnimationFrame(() => requestAnimationFrame(() => lbEl.classList.remove('opening'))); // 반투명 배경이 서서히 깔림
}
function lbClose() { // 닫기: 보던 사진이 처음 누른 사진이면 그 자리로 돌아가며 작아지고, 배경은 서서히 걷힘
  if (lbEl.hidden || lbEl.classList.contains('closing')) return;
  lbUnzoom();
  const f = lbFigs()[lbNear()], img = f && f.firstElementChild;
  const fly = lbFrom && f && f.classList.contains('src') && lbFrom.isConnected && lbFly(img, lbFrom, true);
  if (!fly) lbFigs().forEach(x => x.classList.remove('src'));
  lbEl.classList.add('closing');
  lbT = setTimeout(() => {
    lbEl.hidden = true; lbEl.classList.remove('closing');
    lbFigs().forEach(x => { const im = x.firstElementChild; im.style.transition = 'none'; im.style.translate = ''; im.style.scale = ''; });
  }, 480);
}
const lbJump = d => { lbUnzoom(); const f = lbFigs()[Math.min(lbFigs().length - 1, Math.max(0, lbNear() + d))]; lbSc.scrollTo({ top: f.offsetTop + f.offsetHeight / 2 - lbSc.clientHeight / 2, behavior: 'smooth' }); };
addEventListener('keydown', e => {
  if (lbEl.hidden) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); lbJump(1); }
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); lbJump(-1); }
  else if (e.key === '+' || e.key === '=') lbZoom(LBT.s * 1.6);
  else if (e.key === '-' || e.key === '_') lbZoom(LBT.s / 1.6);
  else if (e.key === '0') lbZoom(1);
});
lbEl.addEventListener('wheel', e => {
  if (e.ctrlKey) { e.preventDefault(); return; } // 핀치 확대는 안 씀 (브라우저 확대도 막음)
  if (LBT.s > 1.01) { e.preventDefault(); LBT.x -= e.deltaX; LBT.y -= e.deltaY; lbClamp(); LB.x = LBT.x; LB.y = LBT.y; lbDraw(); } // 확대 중 스크롤 = 사진 안 이동
  // 확대 안 했으면 그냥 기본 스크롤
}, { passive: false });
lbEl.addEventListener('gesturestart', e => e.preventDefault()); lbEl.addEventListener('gesturechange', e => e.preventDefault()); // 사파리 핀치 막기
const lbPts = new Map(); let lbMoved = 0, lbPinch = null, lbDown = null;
lbEl.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button) return;
  lbPts.set(e.pointerId, { x: e.clientX, y: e.clientY }); lbMoved = 0; lbDown = e.target;
  if (LBT.s > 1.01 || lbPts.size === 2) lbEl.setPointerCapture(e.pointerId);
});
lbEl.addEventListener('pointermove', e => {
  const p = lbPts.get(e.pointerId); if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; lbMoved += Math.abs(dx) + Math.abs(dy);
  if (lbPts.size === 1 && LBT.s > 1.01) { LBT.x += dx; LBT.y += dy; lbClamp(); LB.x = LBT.x; LB.y = LBT.y; lbDraw(); lbEl.classList.add('drag'); }
});
const lbUp = e => {
  if (!lbPts.delete(e.pointerId)) return;
  if (lbPts.size < 2) lbPinch = null;
  lbEl.classList.remove('drag');
  if (lbPts.size || lbMoved > 6 || e.type === 'pointercancel') return;
  const img = lbDown && lbDown.tagName === 'IMG' && lbDown.closest('.lb-f') ? lbDown : null;
  if (lbDown && lbDown.closest('.lb-x')) lbClose();
  else if (img) { if (img !== lbImg) lbPick(img); lbZoom(LBT.s >= LB_MAX - .01 ? 1 : LBT.s * 2, e.clientX, e.clientY); } // 사진 클릭 = 더 크게
  else if (LBT.s > 1.01) lbZoom(1); // 확대 중 빈 곳 클릭 = 원래 크기
  else lbClose(); // 빈 곳 클릭 = 닫기
};
lbEl.addEventListener('pointerup', lbUp); lbEl.addEventListener('pointercancel', lbUp);
addEventListener('hashchange', route);
$('#pClose').addEventListener('click', () => close());
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (!lbEl.hidden) lbClose(); else if (goodsBack) goodsBack(); else if (!panel.hidden) close();
});
/* ───── 메뉴: 글자만, 호버한 메뉴 앞에 블랙홀 심볼 ───── */
const fil = (sx, sy) => `<path d="M225 662Q262 662 273 620L300 700Z" transform="translate(${sx < 0 ? 1400 : 0} ${sy < 0 ? 1400 : 0}) scale(${sx} ${sy})"/>`;
const BH_SYMBOL = `<svg viewBox="130 250 1140 900" aria-hidden="true"><g fill="currentColor">
  <circle cx="700" cy="700" r="395" fill="none" stroke="currentColor" stroke-width="78"/>
  <rect x="135" y="662" width="470" height="76"/><rect x="795" y="662" width="470" height="76"/>
  ${fil(1, 1)}${fil(-1, 1)}${fil(1, -1)}${fil(-1, -1)}
  <path fill-rule="evenodd" d="M592 700a108 108 0 1 0 216 0a108 108 0 1 0-216 0ZM665 700a35 35 0 1 0 70 0a35 35 0 1 0-70 0Z"/></g></svg>`;
document.querySelectorAll('#objs .obj .ico').forEach(el => { el.innerHTML = BH_SYMBOL; });

objs.forEach(o => o.addEventListener('click', () => { location.hash = o.dataset.open; }));

/* MV 썸네일 */

