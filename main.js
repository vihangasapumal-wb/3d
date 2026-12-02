import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

/* =====================================================================
   DATA
   ===================================================================== */
const SUN = {
  id: 'sun', name: 'The Sun', au: '0 AU', kicker: 'Our star', tag: 'The engine of everything',
  desc: 'A G-type star that holds 99.86% of the solar system’s mass. Every second it fuses about 600 million tonnes of hydrogen into helium, and that energy takes roughly eight minutes to reach us.',
  stats: [['Diameter', '1.39 M km'], ['Surface', '5,500 °C'], ['Core', '≈ 15 M °C'], ['Age', '4.6 billion yrs']],
  radius: 12, view: 3.8, elev: 0.22
};

const PLANETS = [
  { id: 'mercury', name: 'Mercury', au: '0.39 AU', tag: 'Swift and scorched',
    desc: 'The smallest planet and the closest to the Sun. With almost no atmosphere to hold heat, its surface swings from about 430 °C by day to −180 °C at night.',
    stats: [['Diameter', '4,879 km'], ['From Sun', '57.9 M km'], ['Year', '88 days'], ['Moons', '0']],
    radius: 0.8, orbit: 30, tilt: 0.03, spin: 0.15, tex: 'mercury' },
  { id: 'venus', name: 'Venus', au: '0.72 AU', tag: 'The veiled furnace',
    desc: 'Wrapped in thick carbon-dioxide clouds, Venus is the hottest planet, about 465 °C at the surface. It spins backwards, so the Sun rises in the west.',
    stats: [['Diameter', '12,104 km'], ['From Sun', '108.2 M km'], ['Year', '225 days'], ['Moons', '0']],
    radius: 1.6, orbit: 43, tilt: 3.09, spin: -0.05, tex: 'venus', atmo: [0xffc880, 1.1, 3.2] },
  { id: 'earth', name: 'Earth', au: '1 AU', tag: 'The pale blue dot',
    desc: 'The only world we know to host life. Liquid water covers about 71% of the surface, and one large Moon helps keep the planet’s tilt stable.',
    stats: [['Diameter', '12,742 km'], ['From Sun', '149.6 M km'], ['Year', '365.25 days'], ['Moons', '1']],
    radius: 1.7, orbit: 58, tilt: 0.41, spin: 0.45, tex: 'earth', atmo: [0x4f9bff, 1.1, 3.0], clouds: true, moon: true },
  { id: 'mars', name: 'Mars', au: '1.52 AU', tag: 'The rust-red desert',
    desc: 'A cold desert world of iron-oxide dust. It is home to Olympus Mons, the tallest volcano in the solar system, and Valles Marineris, a canyon system thousands of kilometres long.',
    stats: [['Diameter', '6,779 km'], ['From Sun', '227.9 M km'], ['Year', '687 days'], ['Moons', '2']],
    radius: 1.1, orbit: 76, tilt: 0.44, spin: 0.43, tex: 'mars', atmo: [0xff9a6a, 1.07, 4.0] },
  { id: 'jupiter', name: 'Jupiter', au: '5.2 AU', tag: 'King of the planets',
    desc: 'A gas giant more massive than all the other planets combined. The Great Red Spot is a storm wider than Earth that has been observed for well over a century.',
    stats: [['Diameter', '139,820 km'], ['From Sun', '778.5 M km'], ['Year', '11.9 years'], ['Moons', '90+']],
    radius: 5, orbit: 145, tilt: 0.05, spin: 0.9, tex: 'jupiter', view: 4.8 },
  { id: 'saturn', name: 'Saturn', au: '9.5 AU', tag: 'Lord of the rings',
    desc: 'Famous for its rings of ice and rock. Saturn is so light for its size that it is less dense than water, so in a big enough bath it would float.',
    stats: [['Diameter', '116,460 km'], ['From Sun', '1.43 B km'], ['Year', '29.4 years'], ['Moons', '140+']],
    radius: 4.2, orbit: 195, tilt: 0.47, spin: 0.85, tex: 'saturn', ring: true, view: 8.4, elev: 0.5 },
  { id: 'uranus', name: 'Uranus', au: '19.2 AU', tag: 'The sideways giant',
    desc: 'An ice giant that rolls around the Sun tipped on its side, with an axial tilt of about 98°. Methane in its atmosphere gives it a pale cyan colour.',
    stats: [['Diameter', '50,724 km'], ['From Sun', '2.87 B km'], ['Year', '84 years'], ['Moons', '28']],
    radius: 2.6, orbit: 240, tilt: 1.71, spin: -0.6, tex: 'uranus', atmo: [0x9fe6ee, 1.06, 4.0] },
  { id: 'neptune', name: 'Neptune', au: '30.1 AU', tag: 'The distant storm',
    desc: 'The farthest planet: dark, cold and whipped by supersonic winds that top 2,000 km/h. It was found through mathematics before anyone saw it in a telescope.',
    stats: [['Diameter', '49,244 km'], ['From Sun', '4.50 B km'], ['Year', '165 years'], ['Moons', '16']],
    radius: 2.5, orbit: 282, tilt: 0.49, spin: 0.65, tex: 'neptune', atmo: [0x4f7bff, 1.07, 3.4] }
];

/* stage list: intro → sun → 8 planets → outro */
const stages = [
  { type: 'intro', label: 'Start', name: 'Overview', au: '' },
  { type: 'body', data: SUN, label: 'Sun' },
  ...PLANETS.map(p => ({ type: 'body', data: p, label: p.name })),
  { type: 'outro', label: 'End', name: 'Overview', au: '' }
];
const N = stages.length;
stages.forEach((s, k) => { s.side = k % 2 === 0 ? 1 : -1; }); // +1: body on the right, card on the left

/* =====================================================================
   RENDERER / SCENE
   ===================================================================== */
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(48, 1, 1.5, 6000);

let W = window.innerWidth, H = window.innerHeight, narrow = W < 800, baseFov = 48, maxScroll = 1;

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.45, 0.6, 1.0);
composer.addPass(bloom);
composer.addPass(new OutputPass());

scene.add(new THREE.AmbientLight(0x4466aa, 0.6));
const sunLight = new THREE.PointLight(0xfff1dc, 4, 0, 0);
scene.add(sunLight);

/* =====================================================================
   PROCEDURAL TEXTURE HELPERS
   ===================================================================== */
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = x => Math.min(1, Math.max(0, x));
const smoothstep = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function ramp(stops, t) {
  t = clamp01(t);
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
      return mix3(c0, c1, (t - t0) / (t1 - t0 || 1));
    }
  }
  return stops[stops.length - 1][1];
}
function mulberry(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* value-noise fbm that wraps horizontally, so the sphere has no seam.
   fbm(u, v, octaves, base): u wraps over [0,1); base*2^(octaves-1) must be <= 64 */
function makeFbm(seed) {
  const rnd = mulberry(seed), S = 64, g = new Float32Array(S * S);
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const sm = t => t * t * (3 - 2 * t);
  function n(x, y, px) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
    const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px;
    const y0 = ((yi % S) + S) % S, y1 = (y0 + 1) % S;
    const a = g[y0 * S + x0], b = g[y0 * S + x1], c = g[y1 * S + x0], d = g[y1 * S + x1];
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  }
  return (u, v, oct = 5, base = 4) => {
    let amp = 0.5, sum = 0, norm = 0;
    for (let o = 0; o < oct; o++) {
      const px = base * (1 << o);
      sum += amp * n(u * px, v * px * 0.5, px);
      norm += amp; amp *= 0.5;
    }
    return sum / norm;
  };
}
function makeTexture(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  let k = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = fn((x + 0.5) / w, (y + 0.5) / h);
      d[k++] = px[0]; d[k++] = px[1]; d[k++] = px[2]; d[k++] = px[3] === undefined ? 255 : px[3];
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

const TEXTURES = {
  mercury() {
    const f = makeFbm(11), f2 = makeFbm(12);
    return makeTexture(512, 256, (u, v) => {
      const n = f(u, v, 6, 4), c = f2(u, v, 3, 16);
      const crater = smoothstep(0.6, 0.75, c) * 0.35;
      const col = ramp([[0, [62, 58, 55]], [0.5, [138, 131, 123]], [1, [205, 198, 190]]], n);
      return col.map(x => x * (1 - crater));
    });
  },
  venus() {
    const f = makeFbm(31);
    return makeTexture(512, 256, (u, v) => {
      const w = f(u, v, 4, 3);
      const n = f(u + w * 0.35, v + w * 0.25, 5, 4);
      return ramp([[0, [168, 118, 58]], [0.5, [224, 182, 112]], [1, [247, 228, 178]]], (n - 0.2) * 1.6);
    });
  },
  earth() {
    const f = makeFbm(21);
    return makeTexture(1024, 512, (u, v) => {
      const lat = Math.abs(v - 0.5) * 2;
      const h = f(u, v, 6, 3);
      let col;
      if (h < 0.5) {
        col = mix3([6, 24, 66], [26, 98, 168], smoothstep(0.25, 0.5, h));
        col = mix3(col, [70, 165, 175], smoothstep(0.46, 0.5, h) * 0.8);
      } else {
        const e = smoothstep(0.5, 0.74, h);
        const dry = smoothstep(0.35, 0.0, lat) * 0.45;
        col = ramp([[0, [44, 112, 52]], [0.45, [104, 128, 58]], [0.75, [128, 104, 72]], [1, [225, 225, 220]]], e * 0.85 + dry * 0.3);
        if (dry > 0.2) col = mix3(col, [176, 146, 92], dry * smoothstep(0.5, 0.65, f(u, v, 3, 6)));
      }
      const ice = smoothstep(0.86, 0.94, lat + (f(u, v, 4, 8) - 0.5) * 0.12);
      return mix3(col, [240, 246, 252], ice);
    });
  },
  clouds() {
    const f = makeFbm(22);
    return makeTexture(1024, 512, (u, v) => {
      const w = f(u, v, 3, 3);
      const n = f(u + w * 0.2, v, 6, 4);
      const a = smoothstep(0.52, 0.8, n) * 235;
      return [255, 255, 255, a];
    });
  },
  mars() {
    const f = makeFbm(41), f2 = makeFbm(42);
    return makeTexture(512, 256, (u, v) => {
      const lat = Math.abs(v - 0.5) * 2;
      const n = f(u, v, 6, 4);
      let col = ramp([[0, [88, 38, 24]], [0.5, [172, 86, 46]], [1, [214, 142, 92]]], n);
      col = mix3(col, [62, 32, 26], smoothstep(0.55, 0.72, f2(u, v, 3, 3)) * 0.55);
      return mix3(col, [245, 245, 248], smoothstep(0.9, 0.96, lat));
    });
  },
  jupiter() {
    const f = makeFbm(51), f2 = makeFbm(52);
    return makeTexture(1024, 512, (u, v) => {
      const w = f(u, v, 5, 6);
      const band = Math.sin((v + (w - 0.5) * 0.07) * Math.PI * 19) * 0.5 + 0.5;
      const n = f2(u, v, 5, 8);
      let c = ramp([[0, [116, 76, 52]], [0.3, [188, 138, 98]], [0.62, [232, 212, 182]], [1, [248, 238, 218]]], band * 0.75 + n * 0.4 - 0.12);
      const d = Math.hypot((u - 0.32) / 0.075, (v - 0.64) / 0.04);
      if (d < 1.25) c = mix3(c, [186, 66, 42], smoothstep(1.25, 0.45, d) * 0.92);
      return c;
    });
  },
  saturn() {
    const f = makeFbm(61);
    return makeTexture(512, 256, (u, v) => {
      const w = f(u, v, 4, 4);
      const band = Math.sin((v + (w - 0.5) * 0.04) * Math.PI * 24) * 0.5 + 0.5;
      return ramp([[0, [158, 132, 90]], [0.5, [215, 190, 140]], [1, [242, 226, 184]]], band * 0.6 + f(u, v, 4, 8) * 0.4);
    });
  },
  uranus() {
    const f = makeFbm(71);
    return makeTexture(512, 256, (u, v) => {
      const band = Math.sin(v * Math.PI * 12) * 0.5 + 0.5;
      return ramp([[0, [118, 192, 204]], [1, [188, 236, 242]]], band * 0.35 + f(u, v, 3, 4) * 0.4);
    });
  },
  neptune() {
    const f = makeFbm(81), f2 = makeFbm(82);
    return makeTexture(512, 256, (u, v) => {
      const band = Math.sin(v * Math.PI * 14 + f(u, v, 3, 4) * 3) * 0.5 + 0.5;
      let c = ramp([[0, [16, 34, 132]], [1, [66, 108, 224]]], band * 0.5 + f(u, v, 4, 6) * 0.5);
      c = mix3(c, [236, 242, 255], smoothstep(0.72, 0.88, f2(u, v, 5, 8)) * 0.4);
      const d = Math.hypot((u - 0.6) / 0.07, (v - 0.45) / 0.045);
      if (d < 1.2) c = mix3(c, [8, 16, 70], smoothstep(1.2, 0.5, d) * 0.85);
      return c;
    });
  },
  moon() {
    const f = makeFbm(91), f2 = makeFbm(92);
    return makeTexture(256, 128, (u, v) => {
      const n = f(u, v, 5, 4), c = smoothstep(0.62, 0.74, f2(u, v, 3, 12)) * 0.3;
      return mix3([70, 70, 72], [190, 188, 184], n).map(x => x * (1 - c));
    });
  },
  saturnRing() {
    const f = makeFbm(99);
    return makeTexture(1024, 4, (u) => {
      let d;
      if (u < 0.12) d = 0.12;
      else if (u < 0.52) d = 0.85;
      else if (u < 0.58) d = 0.04;
      else if (u < 0.9) d = 0.6;
      else if (u < 0.915) d = 0.04;
      else d = 0.28;
      const n = f(u, 0.5, 4, 16);
      d *= 0.55 + 0.9 * n;
      d *= smoothstep(0, 0.02, u) * smoothstep(1, 0.97, u);
      const col = mix3([186, 164, 128], [232, 214, 178], n);
      return [col[0], col[1], col[2], clamp01(d) * 255];
    });
  }
};

function radialGlowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,214,140,.65)');
  g.addColorStop(0.45, 'rgba(255,120,40,.16)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* =====================================================================
   SHADERS
   ===================================================================== */
const GLSL_NOISE = /* glsl */`
float hash(vec3 p){p=fract(p*0.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){
  vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.02+7.1;a*=.5;}return s;}
`;

const sunMaterial = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 } },
  vertexShader: /* glsl */`
    varying vec3 vPos; varying vec3 vN; varying vec3 vV;
    void main(){
      vPos = position; vN = normalize(normalMatrix * normal);
      vec4 mv = modelViewMatrix * vec4(position,1.); vV = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: /* glsl */`
    uniform float uTime; varying vec3 vPos; varying vec3 vN; varying vec3 vV;
    ${GLSL_NOISE}
    void main(){
      vec3 p = normalize(vPos) * 2.6;
      float n  = fbm(p + vec3(uTime*.05, 0., uTime*.03));
      float n2 = fbm(p*2.2 + n*1.5 - uTime*.04);
      float spots = smoothstep(.62,.78,fbm(p*1.3+4.));
      vec3 deep = vec3(.95,.22,.02), mid = vec3(1.,.55,.08), hot = vec3(1.,.9,.5);
      vec3 col = mix(deep, mid, smoothstep(.25,.65,n2));
      col = mix(col, hot, smoothstep(.55,.9,n*n2*2.));
      col *= 1. - spots*.55;
      float f = clamp(dot(normalize(vN), normalize(vV)), 0., 1.);
      col *= .5 + .8*pow(f,.55);
      gl_FragColor = vec4(col*1.7, 1.);
    }`
});

function atmosphereMaterial(hex, power) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(hex) }, uPower: { value: power } },
    vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uPower; varying vec3 vN;
      void main(){ float i = pow(max(0., .72 - dot(vN, vec3(0.,0.,1.))), uPower); i = min(i, 1.); gl_FragColor = vec4(uColor * i * 1.2, i); }`,
    side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false
  });
}

const nebulaMaterial = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: false,
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: /* glsl */`
    varying vec3 vDir; ${GLSL_NOISE}
    void main(){
      vec3 d = normalize(vDir);
      float band = exp(-pow(d.y*2.6 + d.x*.5, 2.));
      float n = fbm(d*2.4), n2 = fbm(d*5. + n*2.);
      vec3 col = mix(vec3(.10,.03,.20), vec3(.03,.18,.38), n2);
      col += vec3(.5,.25,.1) * smoothstep(.6,.9,n) * .25;
      float a = band * (.15 + n*.9) * .9;
      gl_FragColor = vec4(col * a * 1.6, 1.);
    }`
});

const starMaterial = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uWarp: { value: 0 } },
  vertexShader: /* glsl */`
    attribute float aSize; attribute float aPhase; attribute vec3 aColor;
    uniform float uTime, uPR, uWarp; varying vec3 vC; varying float vT;
    void main(){
      vC = aColor; vT = .85 + .15*sin(uTime*.25*(1.+aPhase) + aPhase*40.);
      gl_PointSize = min(aSize * uPR * (1. + uWarp*.4), 9.);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
    }`,
  fragmentShader: /* glsl */`
    varying vec3 vC; varying float vT;
    void main(){
      float d = length(gl_PointCoord-.5);
      if (d > .5) discard;
      float a = 1. - smoothstep(0., .5, d); a *= a;
      gl_FragColor = vec4(min(vC*vT, vec3(.85)), a);
    }`,
  transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending
});

/* =====================================================================
   BACKGROUND: nebula + stars (both follow the camera)
   ===================================================================== */
const nebula = new THREE.Mesh(new THREE.SphereGeometry(3500, 48, 32), nebulaMaterial);
nebula.renderOrder = -10; nebula.frustumCulled = false;
scene.add(nebula);

const stars = (() => {
  const COUNT = 7000, pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3);
  const size = new Float32Array(COUNT), phase = new Float32Array(COUNT);
  const palette = [[0.7, 0.8, 1], [1, 1, 1], [1, 0.92, 0.8], [1, 0.8, 0.6], [0.8, 0.88, 1]];
  const v = new THREE.Vector3();
  for (let i = 0; i < COUNT; i++) {
    v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    if (v.lengthSq() > 1 || v.lengthSq() < 0.01) { i--; continue; }
    if (Math.random() < 0.5) v.y *= 0.2; // crowd stars toward a galactic band
    v.normalize().multiplyScalar(2200 + Math.random() * 1000);
    pos.set([v.x, v.y, v.z], i * 3);
    const c = palette[(Math.random() * palette.length) | 0], b = 0.5 + Math.random() * 0.5;
    col.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    size[i] = Math.random() < 0.03 ? 3 + Math.random() * 2.5 : 1 + Math.random() * 1.6;
    phase[i] = Math.random();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  const p = new THREE.Points(g, starMaterial);
  p.frustumCulled = false; p.renderOrder = -5;
  return p;
})();
scene.add(stars);

/* =====================================================================
   SUN
   ===================================================================== */
const sunGroup = new THREE.Group();
scene.add(sunGroup);
const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(SUN.radius, 96, 64), sunMaterial);
sunGroup.add(sunMesh);
{
  const glowTex = radialGlowTexture();
  const mk = (scale, opacity, color) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
    s.scale.set(scale, scale, 1); return s;
  };
  sunGroup.add(mk(78, 0.9, 0xffb060), mk(190, 0.32, 0xff7a30));
}

/* =====================================================================
   PLANETS, ORBITS, BELT
   ===================================================================== */
const orbiters = [];
const sceneWorld = new THREE.Group();
scene.add(sceneWorld);

function addOrbitLine(radius) {
  const pts = new Float32Array(257 * 3);
  for (let i = 0; i <= 256; i++) {
    const a = (i / 256) * Math.PI * 2;
    pts.set([Math.cos(a) * radius, 0, Math.sin(a) * radius], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x7fa6d8, transparent: true, opacity: 0.16 }));
  sceneWorld.add(l);
}

function buildPlanet(d, index, tex, extra) {
  const pivot = new THREE.Group();
  const tilt = new THREE.Group(); tilt.rotation.z = d.tilt; pivot.add(tilt);
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(d.radius, 96, 64),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 })
  );
  tilt.add(mesh);
  const o = { pivot, mesh, orbit: d.orbit, a0: 0.5 + index * 0.75, spin: d.spin, speed: 0.15 * Math.pow(30 / d.orbit, 1.5) };

  if (d.atmo) {
    const a = new THREE.Mesh(new THREE.SphereGeometry(d.radius * d.atmo[1], 64, 48), atmosphereMaterial(d.atmo[0], d.atmo[2]));
    pivot.add(a);
  }
  if (d.clouds) {
    o.clouds = new THREE.Mesh(
      new THREE.SphereGeometry(d.radius * 1.014, 96, 64),
      new THREE.MeshStandardMaterial({ map: extra.clouds, transparent: true, roughness: 1, depthWrite: false })
    );
    tilt.add(o.clouds);
  }
  if (d.moon) {
    const moonPivot = new THREE.Group(); moonPivot.rotation.z = 0.09; pivot.add(moonPivot);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 32), new THREE.MeshStandardMaterial({ map: extra.moon, roughness: 1 }));
    moon.position.set(5.4, 0, 0); moonPivot.add(moon);
    o.moonPivot = moonPivot;
  }
  if (d.ring) {
    const inner = d.radius * 1.35, outer = d.radius * 2.45;
    const geo = new THREE.RingGeometry(inner, outer, 160, 1);
    const pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5);
    }
    const ring = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
      map: extra.ring, transparent: true, side: THREE.DoubleSide, roughness: 1, depthWrite: false
    }));
    ring.rotation.x = -Math.PI / 2;
    tilt.add(ring);
  }
  sceneWorld.add(pivot);
  addOrbitLine(d.orbit);
  orbiters.push(o);
  return o;
}

function buildAsteroidBelt() {
  const COUNT = 2600;
  const mesh = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.28, 0),
    new THREE.MeshStandardMaterial({ color: 0x8c837a, roughness: 1, flatShading: true }),
    COUNT
  );
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < COUNT; i++) {
    const a = Math.random() * Math.PI * 2, r = 96 + Math.random() * 28 + (Math.random() - 0.5) * 6;
    p.set(Math.cos(a) * r, (Math.random() - 0.5) * 5, Math.sin(a) * r);
    e.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); q.setFromEuler(e);
    const k = 0.4 + Math.pow(Math.random(), 3) * 2.2; s.set(k, k * (0.6 + Math.random() * 0.6), k);
    m.compose(p, q, s); mesh.setMatrixAt(i, m);
  }
  const g = new THREE.Group(); g.add(mesh); sceneWorld.add(g);
  return g;
}
let belt = null;

/* =====================================================================
   DOM: cards, dots
   ===================================================================== */
const story = document.getElementById('story');
const dotsEl = document.getElementById('dots');
const cards = [];

function cardHTML(s, k) {
  if (s.type === 'intro') return `
    <div class="kicker">A journey in scroll</div>
    <h1>The Solar <em>System</em></h1>
    <p class="desc">Fly from the Sun to the edge of the planets. Scroll down to begin the voyage.</p>`;
  if (s.type === 'outro') return `
    <div class="kicker">Journey complete</div>
    <h2>Beyond Neptune</h2>
    <p class="desc">Eight planets, one star, and a vast dark beyond: the Kuiper Belt, the Oort Cloud and the interstellar space that follows. Light from the Sun takes more than four hours to get this far.</p>
    <button class="btn" id="restart">Fly back to the Sun</button>`;
  const d = s.data;
  const kicker = d.id === 'sun' ? d.kicker : `Planet ${PLANETS.indexOf(d) + 1} of 8`;
  return `
    <div class="kicker">${String(k).padStart(2, '0')} — ${kicker}</div>
    <h2>${d.name}</h2>
    <div class="tag">${d.tag}</div>
    <p class="desc">${d.desc}</p>
    <dl class="stats">${d.stats.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
}

stages.forEach((s, k) => {
  const el = document.createElement('section');
  el.className = 'card ' + (s.type === 'body' ? (s.side === 1 ? 'left' : 'right') : 'center');
  el.innerHTML = cardHTML(s, k - 1);
  story.appendChild(el);
  cards.push(el);

  const b = document.createElement('button');
  b.dataset.label = s.label; b.setAttribute('aria-label', 'Go to ' + s.label);
  b.addEventListener('click', () => scrollToStage(k));
  dotsEl.appendChild(b);
});
const dotEls = [...dotsEl.children];
document.getElementById('restart')?.addEventListener('click', () => scrollToStage(0));

function scrollToStage(k) {
  window.scrollTo({ top: (k / (N - 1)) * maxScroll, behavior: 'smooth' });
}
window.addEventListener('keydown', e => {
  const cur = Math.round(curP * (N - 1));
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); scrollToStage(Math.min(N - 1, cur + 1)); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); scrollToStage(Math.max(0, cur - 1)); }
});

/* =====================================================================
   CAMERA RIG
   ===================================================================== */
const UP = new THREE.Vector3(0, 1, 0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function stageView(i) {
  const s = stages[i];
  if (s.type === 'intro') return { pos: V(0, 230, 560), look: V(0, 0, 0) };
  if (s.type === 'outro') return { pos: V(0, 740, 300), look: V(0, 0, 0) };

  const d = s.data;
  const target = s.pivot ? s.pivot.position.clone() : V(0, 0, 0);
  const dist = d.radius * (d.view || 4.6);
  const radial = target.lengthSq() > 1e-3 ? target.clone().setY(0).normalize() : V(0, 0, 1);
  const dir = radial.clone().negate().applyAxisAngle(UP, 0.9).multiplyScalar(dist);
  dir.y += dist * (d.elev ?? 0.28);
  const pos = target.clone().add(dir);

  const fwd = target.clone().sub(pos).normalize();
  const right = fwd.clone().cross(UP).normalize();
  const look = target.clone();
  if (narrow) {
    const upv = right.clone().cross(fwd).normalize();
    look.addScaledVector(upv, -dist * 0.26); // body sits in the upper half
  } else {
    look.addScaledVector(right, -s.side * dist * 0.34); // body sits beside the card
  }
  return { pos, look, dist };
}

/* =====================================================================
   RESIZE
   ===================================================================== */
function resize() {
  W = window.innerWidth; H = window.innerHeight; narrow = W < 800;
  baseFov = narrow ? 62 : 48;
  renderer.setSize(W, H, false);
  composer.setSize(W, H);
  camera.aspect = W / H; camera.fov = baseFov; camera.updateProjectionMatrix();
  maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
}
window.addEventListener('resize', resize);

/* =====================================================================
   INPUT
   ===================================================================== */
let curP = 0, targetP = 0, mx = 0, my = 0, tmx = 0, tmy = 0;
window.addEventListener('scroll', () => { targetP = clamp01(window.scrollY / maxScroll); }, { passive: true });
window.addEventListener('pointermove', e => { tmx = (e.clientX / W - 0.5) * 2; tmy = (e.clientY / H - 0.5) * 2; }, { passive: true });

/* =====================================================================
   MAIN LOOP
   ===================================================================== */
const hudName = document.getElementById('rName'), hudSub = document.getElementById('rSub');
const progressEl = document.getElementById('progress'), hint = document.getElementById('hint');
let lastIdx = -1, time = 0, lastT = performance.now();
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now; time += dt;

  /* orbital motion */
  for (const o of orbiters) {
    const a = o.a0 + time * o.speed;
    o.pivot.position.set(Math.cos(a) * o.orbit, 0, Math.sin(a) * o.orbit);
    o.mesh.rotation.y += o.spin * dt;
    if (o.clouds) o.clouds.rotation.y += o.spin * 1.25 * dt;
    if (o.moonPivot) o.moonPivot.rotation.y += dt * 0.4;
  }
  if (belt) belt.rotation.y += dt * 0.012;
  sunMesh.rotation.y += dt * 0.02;
  sunMaterial.uniforms.uTime.value = time;
  starMaterial.uniforms.uTime.value = time;

  /* smooth scroll + mouse */
  curP += (targetP - curP) * (1 - Math.exp(-dt * 4.2));
  mx += (tmx - mx) * (1 - Math.exp(-dt * 3)); my += (tmy - my) * (1 - Math.exp(-dt * 3));

  const p = curP * (N - 1);
  const i = Math.min(Math.floor(p), N - 2), t = p - i;
  const e0 = clamp01((t - 0.18) / 0.64), e = e0 * e0 * e0 * (e0 * (e0 * 6 - 15) + 10); // dwell, then smootherstep
  const A = stageView(i), B = stageView(i + 1);
  const pos = A.pos.clone().lerp(B.pos, e);
  const look = A.look.clone().lerp(B.look, e);
  const travel = Math.sin(Math.PI * e);
  pos.y += travel * A.pos.distanceTo(B.pos) * 0.12;

  camera.position.copy(pos);
  camera.lookAt(look);
  const k = pos.distanceTo(look) * (narrow ? 0.0 : 0.025);
  camera.translateX(mx * k); camera.translateY(-my * k);
  camera.lookAt(look);

  const fov = baseFov + (reduce ? 0 : 26 * travel * travel);
  if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  bloom.strength = 0.45 + 0.3 * travel;
  starMaterial.uniforms.uWarp.value = travel;

  nebula.position.copy(camera.position);
  stars.position.copy(camera.position);

  /* HUD + cards */
  for (let c = 0; c < N; c++) {
    const d = Math.abs(p - c), op = 1 - smoothstep(0.2, 0.45, d);
    const el = cards[c];
    el.style.opacity = op.toFixed(3);
    el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
    el.style.setProperty('--dy', ((c - p) * 55).toFixed(1) + 'px');
    el.classList.toggle('active', op > 0.6);
  }
  progressEl.style.width = (curP * 100).toFixed(2) + '%';
  const idx = Math.round(p);
  if (idx !== lastIdx) {
    lastIdx = idx;
    const s = stages[idx];
    hudName.textContent = s.type === 'body' ? s.data.name : s.name;
    hudSub.textContent = s.type === 'body' ? s.data.au : '';
    dotEls.forEach((d, n) => d.classList.toggle('on', n === idx));
  }
  hint.classList.toggle('hide', window.scrollY > 40);

  composer.render();
}

/* =====================================================================
   INIT (textures are generated up front so scrolling stays smooth)
   ===================================================================== */
async function init() {
  const bar = document.getElementById('loadbar');
  const tick = async pct => { bar.style.width = pct + '%'; await new Promise(r => setTimeout(r, 20)); };

  resize();
  await tick(5);

  const extra = {};
  const jobs = ['clouds', 'moon', 'saturnRing'];
  for (const j of jobs) extra[j] = TEXTURES[j]();
  await tick(15);

  for (let i = 0; i < PLANETS.length; i++) {
    const d = PLANETS[i];
    const o = buildPlanet(d, i, TEXTURES[d.tex](), extra);
    stages.find(s => s.data === d).pivot = o.pivot;
    await tick(15 + ((i + 1) / PLANETS.length) * 80);
  }
  belt = buildAsteroidBelt();
  addOrbitLine(110);

  const spacer = document.getElementById('spacer');
  spacer.style.height = ((N - 1) * 118 + 100) + 'vh';
  maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
  targetP = curP = clamp01(window.scrollY / maxScroll);

  await tick(100);
  document.getElementById('loader').classList.add('done');
  requestAnimationFrame(frame);
}

init().catch(err => {
  console.error(err);
  document.querySelector('#loader p').textContent = 'WebGL failed to start. Try a different browser.';
});
