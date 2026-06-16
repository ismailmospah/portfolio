/* ============================================================
   Three.js — "pencil sketch" wireframe shapes.
   Two breathing wireframe solids drawn in faint pencil gray,
   floating behind the hero like 3D doodles in the margin.
   They follow the mouse slightly and fade out as you scroll.
   ============================================================ */

(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (typeof THREE === "undefined") return;

  const canvas = document.getElementById("gl");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 50);
  camera.position.z = 9;

  const INK = new THREE.Color("#9a9183"); // pencil gray
  const RED = new THREE.Color("#e8442e");

  function makeSketch(geo, color, opacity) {
    const wire = new THREE.LineSegments(
      new THREE.WireframeGeometry(geo),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity })
    );
    // keep the base positions so we can wobble around them
    wire.userData.base = wire.geometry.attributes.position.array.slice();
    return wire;
  }

  const blob = makeSketch(new THREE.IcosahedronGeometry(2.6, 1), INK, 0.4);
  blob.position.set(3.6, 0.6, -2);
  scene.add(blob);

  const gem = makeSketch(new THREE.OctahedronGeometry(1.1, 0), RED, 0.35);
  gem.position.set(-4.2, -1.6, -1);
  scene.add(gem);

  // wobble vertices like a hand redrawing the same line
  function wobble(mesh, t, amp, speed) {
    const pos = mesh.geometry.attributes.position;
    const base = mesh.userData.base;
    for (let i = 0; i < pos.count; i++) {
      const ix = i * 3;
      pos.array[ix] = base[ix] + Math.sin(t * speed + ix) * amp;
      pos.array[ix + 1] = base[ix + 1] + Math.cos(t * speed * 0.9 + ix * 1.3) * amp;
      pos.array[ix + 2] = base[ix + 2] + Math.sin(t * speed * 1.1 + ix * 0.7) * amp;
    }
    pos.needsUpdate = true;
  }

  const mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  let scrollY = 0;
  window.addEventListener("scroll", () => { scrollY = window.scrollY; }, { passive: true });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  const clock = new THREE.Clock();
  let visible = true;
  document.addEventListener("visibilitychange", () => {
    visible = document.visibilityState === "visible";
  });

  (function tick() {
    requestAnimationFrame(tick);
    if (!visible) return;

    const t = clock.getElapsedTime();

    blob.rotation.y = t * 0.12 + mouse.x * 0.25;
    blob.rotation.x = t * 0.08 + mouse.y * 0.2;
    wobble(blob, t, 0.05, 1.4);

    gem.rotation.y = -t * 0.25 + mouse.x * 0.35;
    gem.rotation.z = t * 0.1;
    gem.position.y = -1.6 + Math.sin(t * 0.8) * 0.25;
    wobble(gem, t, 0.03, 2.2);

    // fade the sketches out as the hero scrolls away
    const fade = Math.max(0, 1 - scrollY / (window.innerHeight * 0.85));
    blob.material.opacity = 0.4 * fade;
    gem.material.opacity = 0.35 * fade;
    canvas.style.display = fade <= 0.01 ? "none" : "block";

    renderer.render(scene, camera);
  })();
})();
