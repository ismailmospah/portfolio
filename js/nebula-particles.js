/* ============================================================
   NEBULA — GPU particle field
   Particles sample the text "ISMAIL / MOSPAH", repel from the
   cursor, then morph into a spinning galaxy as you scroll.
   Exposes window.__nebula for the main script (preloader/scroll).
   ============================================================ */

(function () {
  const api = { ready: false, onReady: null, progress: 0 };
  window.__nebula = api;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canvas = document.getElementById("field");
  if (!canvas || typeof THREE === "undefined") { api.fail = true; return; }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) { api.fail = true; return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  // orthographic so sampled text maps cleanly to a plane
  let aspect = window.innerWidth / window.innerHeight;
  const camera = new THREE.OrthographicCamera(-aspect, aspect, 1, -1, 0.1, 10);
  camera.position.z = 2;

  /* ---------- sample the name into points ---------- */
  function sampleText() {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    const W = (c.width = 1000);
    const H = (c.height = 520);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const mobile = window.innerWidth < 760;
    const fs = mobile ? 200 : 250;
    ctx.font = `700 ${fs}px "Clash Display", "Arial Black", sans-serif`;
    ctx.fillText("ISMAIL", W / 2, H * 0.3);
    ctx.fillText("MOSPAH", W / 2, H * 0.72);

    const data = ctx.getImageData(0, 0, W, H).data;
    const pts = [];
    const step = mobile ? 5 : 4; // density
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        if (data[(y * W + x) * 4 + 3] > 128) {
          // map to world: keep aspect, fit within camera frustum
          const nx = (x / W - 0.5) * 2 * aspect * 0.92;
          const ny = -(y / H - 0.5) * 2 * 0.82;
          pts.push(nx, ny);
        }
      }
    }
    return pts;
  }

  const textPts = sampleText();
  const COUNT = textPts.length / 2;
  api.count = COUNT;

  const aText = new Float32Array(COUNT * 3);
  const aGalaxy = new Float32Array(COUNT * 3);
  const aRand = new Float32Array(COUNT * 3);

  for (let i = 0; i < COUNT; i++) {
    aText[i * 3] = textPts[i * 2];
    aText[i * 3 + 1] = textPts[i * 2 + 1];
    aText[i * 3 + 2] = 0;

    // spiral-galaxy target
    const arm = i % 3;
    const t = Math.pow(Math.random(), 0.6);
    const radius = t * 1.45 * aspect;
    const angle = t * 6.0 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.5;
    const spread = (1 - t) * 0.18 + 0.02;
    aGalaxy[i * 3] = Math.cos(angle) * radius + (Math.random() - 0.5) * spread * aspect;
    aGalaxy[i * 3 + 1] = Math.sin(angle) * radius * 0.62 + (Math.random() - 0.5) * spread;
    aGalaxy[i * 3 + 2] = 0;

    aRand[i * 3] = Math.random();
    aRand[i * 3 + 1] = Math.random();
    aRand[i * 3 + 2] = Math.random();
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(aText.slice(), 3));
  geo.setAttribute("aText", new THREE.BufferAttribute(aText, 3));
  geo.setAttribute("aGalaxy", new THREE.BufferAttribute(aGalaxy, 3));
  geo.setAttribute("aRand", new THREE.BufferAttribute(aRand, 3));

  const uniforms = {
    uTime: { value: 0 },
    uProgress: { value: 0 },       // 0 = text, 1 = galaxy
    uMouse: { value: new THREE.Vector2(999, 999) },
    uMouseForce: { value: 0 },
    uReveal: { value: 0 },         // 0..1 intro assembly
    uPixel: { value: Math.min(window.devicePixelRatio, 2) },
    uColorA: { value: new THREE.Color("#22d3ee") }, // cyan
    uColorB: { value: new THREE.Color("#a855f7") }, // violet
    uColorC: { value: new THREE.Color("#f472b6") }, // pink
    uAspect: { value: aspect },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aText;
      attribute vec3 aGalaxy;
      attribute vec3 aRand;
      uniform float uTime, uProgress, uMouseForce, uReveal, uPixel, uAspect;
      uniform vec2 uMouse;
      varying float vMix;
      varying vec3 vRand;
      varying float vGlow;

      // smooth ease
      float ease(float t){ return t*t*(3.0-2.0*t); }

      void main(){
        vRand = aRand;
        float prog = ease(clamp(uProgress, 0.0, 1.0));
        vMix = prog;

        // spin the galaxy target around center over time
        float ga = uTime * 0.12;
        mat2 rot = mat2(cos(ga), -sin(ga), sin(ga), cos(ga));
        vec3 gal = aGalaxy;
        gal.xy = rot * gal.xy;

        // assemble from a scattered cloud during intro reveal
        vec3 scattered = aText + vec3((aRand.x-0.5), (aRand.y-0.5), 0.0) * 3.0 * (1.0 - uReveal);

        vec3 pos = mix(scattered, gal, prog);

        // organic drift
        float n = sin(uTime*0.6 + aRand.x*30.0) * 0.012 + cos(uTime*0.5 + aRand.y*24.0) * 0.012;
        pos.xy += n * (0.4 + prog);

        // cursor repulsion (strong in text mode, fades into galaxy)
        float force = uMouseForce * (1.0 - prog*0.85);
        vec2 d = pos.xy - uMouse;
        float dist = length(d);
        float infl = smoothstep(0.45, 0.0, dist) * force;
        pos.xy += normalize(d + 0.0001) * infl * 0.45;
        vGlow = infl;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);

        float twinkle = 0.6 + 0.4 * sin(uTime*2.0 + aRand.z*40.0);
        float size = mix(2.0, 2.6, aRand.z) * uPixel * twinkle;
        size += vGlow * 6.0;            // particles flare near the cursor
        size *= (0.5 + uReveal*0.5);
        gl_PointSize = size;
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform vec3 uColorA, uColorB, uColorC;
      varying float vMix;
      varying vec3 vRand;
      varying float vGlow;

      void main(){
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        float alpha = smoothstep(0.5, 0.05, r);

        // color by particle id + state
        vec3 col = mix(uColorA, uColorB, vRand.x);
        col = mix(col, uColorC, vMix * vRand.y);
        col += vGlow * 0.8;            // white-hot near cursor

        gl_FragColor = vec4(col, alpha * (0.55 + vGlow));
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  scene.add(points);

  /* ---------- interaction ---------- */
  const targetMouse = new THREE.Vector2(999, 999);
  let mouseForceTarget = 0;

  function toWorld(cx, cy) {
    const x = (cx / window.innerWidth - 0.5) * 2 * aspect;
    const y = -(cy / window.innerHeight - 0.5) * 2;
    return [x, y];
  }
  window.addEventListener("pointermove", (e) => {
    const [x, y] = toWorld(e.clientX, e.clientY);
    targetMouse.set(x, y);
    mouseForceTarget = 1;
  });
  window.addEventListener("pointerout", () => { mouseForceTarget = 0; });

  // scroll → galaxy morph over the first viewport
  function onScroll() {
    const p = Math.min(window.scrollY / (window.innerHeight * 0.9), 1);
    api.progress = p;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  window.addEventListener("resize", () => {
    aspect = window.innerWidth / window.innerHeight;
    camera.left = -aspect; camera.right = aspect;
    camera.updateProjectionMatrix();
    uniforms.uAspect.value = aspect;
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* ---------- intro reveal (driven by main script via api) ---------- */
  api.reveal = (v) => { uniforms.uReveal.value = v; };

  /* ---------- loop ---------- */
  const clock = new THREE.Clock();
  let visible = true;
  document.addEventListener("visibilitychange", () => (visible = document.visibilityState === "visible"));

  let curProg = 0;
  (function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    uniforms.uTime.value = clock.getElapsedTime();

    // ease scroll progress + mouse
    curProg += (api.progress - curProg) * 0.06;
    uniforms.uProgress.value = curProg;
    uniforms.uMouse.value.lerp(targetMouse, 0.12);
    uniforms.uMouseForce.value += (mouseForceTarget - uniforms.uMouseForce.value) * 0.08;

    // subtle whole-field parallax toward the cursor
    points.rotation.z = Math.sin(clock.getElapsedTime() * 0.05) * 0.02;

    renderer.render(scene, camera);
  })();

  api.ready = true;
  document.body.classList.add("webgl-on");
  if (typeof api.onReady === "function") api.onReady();
})();
