/* ============================================================
   Three.js background — interactive particle field.
   A tilted grid of points ripples with time and reacts to the
   mouse like a soft cloth. Colors blend Figma-blue → purple.
   ============================================================ */

(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof THREE === "undefined") return;

  const canvas = document.getElementById("gl");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 2.2, 7);
  camera.lookAt(0, 0, 0);

  // --- particle grid ---
  const COLS = 160;
  const ROWS = 90;
  const W = 22;
  const H = 13;
  const count = COLS * ROWS;

  const positions = new Float32Array(count * 3);
  let i = 0;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      positions[i * 3] = (x / (COLS - 1) - 0.5) * W;
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = (y / (ROWS - 1) - 0.5) * H;
      i++;
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const uniforms = {
    uTime: { value: 0 },
    uMouse: { value: new THREE.Vector2(99, 99) }, // off-grid until mouse moves
    uColorA: { value: new THREE.Color("#0d99ff") },
    uColorB: { value: new THREE.Color("#7b61ff") },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime;
      uniform vec2 uMouse;
      uniform float uPixelRatio;
      varying float vElev;
      varying float vDist;

      void main() {
        vec3 p = position;

        // layered travelling waves
        float wave =
          sin(p.x * 0.55 + uTime * 0.7) * 0.35 +
          sin(p.z * 0.85 + uTime * 0.55) * 0.25 +
          sin((p.x + p.z) * 0.32 + uTime * 0.9) * 0.2;

        // mouse ripple — push points up around the pointer
        float d = distance(p.xz, uMouse);
        float ripple = exp(-d * d * 0.35) * 1.4;
        ripple *= 1.0 + 0.3 * sin(d * 4.0 - uTime * 3.0);

        p.y += wave + ripple;
        vElev = (wave + ripple) * 0.5 + 0.5;
        vDist = ripple;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (1.6 + vDist * 2.2) * uPixelRatio * (6.0 / -mv.z);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying float vElev;
      varying float vDist;

      void main() {
        // round soft points
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        float alpha = smoothstep(0.5, 0.1, r);

        vec3 color = mix(uColorA, uColorB, clamp(vElev, 0.0, 1.0));
        // brighten near the mouse ripple
        color += vDist * 0.35;

        gl_FragColor = vec4(color, alpha * (0.16 + vDist * 0.5));
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.position.y = -2.2;
  scene.add(points);

  // --- mouse → grid coords ---
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 2.2);
  const hit = new THREE.Vector3();
  const targetMouse = new THREE.Vector2(99, 99);

  window.addEventListener("pointermove", (e) => {
    ndc.x = (e.clientX / window.innerWidth) * 2 - 1;
    ndc.y = -(e.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(plane, hit)) {
      targetMouse.set(hit.x, hit.z);
    }
  });

  // gentle camera parallax with scroll
  let scrollY = 0;
  window.addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
  });

  const clock = new THREE.Clock();
  let visible = true;
  document.addEventListener("visibilitychange", () => {
    visible = document.visibilityState === "visible";
  });

  (function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;

    uniforms.uTime.value = clock.getElapsedTime();
    // ease mouse target for a fluid feel
    uniforms.uMouse.value.lerp(targetMouse, 0.08);

    // parallax: drift the field down as the page scrolls
    const t = Math.min(scrollY / window.innerHeight, 2.5);
    points.position.y = -2.2 - t * 0.8;
    points.rotation.z = Math.sin(uniforms.uTime.value * 0.05) * 0.03;

    renderer.render(scene, camera);
  })();
})();
