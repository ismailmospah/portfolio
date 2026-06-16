/* ============================================================
   MospahOS wallpaper — animated aurora gradient (Three.js).
   Fullscreen shader quad blending warm/cool blobs with FBM
   noise so the desktop background slowly breathes.
   Fails silently → CSS .wallpaper__fallback covers it.
   ============================================================ */

(function () {
  if (typeof THREE === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.getElementById("wallpaper");
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (e) {
    return; // no WebGL → CSS fallback shows
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
    uMouse: { value: new THREE.Vector2(0.5, 0.5) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
    `,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uRes;
      uniform vec2 uMouse;

      // hash / value-noise / fbm
      vec2 hash(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453)*2.0-1.0; }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f*f*(3.0-2.0*f);
        return mix(mix(dot(hash(i+vec2(0,0)),f-vec2(0,0)), dot(hash(i+vec2(1,0)),f-vec2(1,0)), u.x),
                   mix(dot(hash(i+vec2(0,1)),f-vec2(0,1)), dot(hash(i+vec2(1,1)),f-vec2(1,1)), u.x), u.y);
      }
      float fbm(vec2 p){
        float v=0.0, a=0.5;
        for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.0; a*=0.5; }
        return v;
      }

      void main(){
        vec2 uv = vUv;
        float asp = uRes.x/uRes.y;
        vec2 p = vec2(uv.x*asp, uv.y);
        float t = uTime*0.04;

        // warped domain for flowing aurora
        float n = fbm(p*1.6 + vec2(t, -t*0.7) + fbm(p*2.0 - t)*0.6);
        float m = fbm(p*1.2 - vec2(t*0.6, t) + uMouse*0.3);

        vec3 peach  = vec3(1.00, 0.82, 0.62);
        vec3 lilac  = vec3(0.72, 0.63, 1.00);
        vec3 pink   = vec3(1.00, 0.74, 0.82);
        vec3 cream  = vec3(0.99, 0.95, 0.90);

        vec3 col = mix(cream, lilac, smoothstep(0.1, 0.8, n));
        col = mix(col, peach, smoothstep(0.2, 0.9, m));
        col = mix(col, pink, smoothstep(0.55, 1.0, n*m + 0.3));

        // soft vignette
        float vig = smoothstep(1.25, 0.2, length(uv-0.5));
        col *= 0.82 + 0.18*vig;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  window.addEventListener("pointermove", (e) => {
    uniforms.uMouse.value.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight);
  });

  window.addEventListener("resize", () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.uRes.value.set(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();
  let visible = true;
  document.addEventListener("visibilitychange", () => (visible = document.visibilityState === "visible"));

  (function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;
    uniforms.uTime.value = clock.getElapsedTime();
    renderer.render(scene, camera);
  })();
})();
