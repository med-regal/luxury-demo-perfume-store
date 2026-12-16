// Lazy chunk. Lathe-built glass flacon, no model download.
import { DoubleSide, WebGLRenderer, Scene, PerspectiveCamera, LatheGeometry, Vector2, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Group, PMREMGenerator, Color, CircleGeometry, MeshBasicMaterial, BoxGeometry } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function createBottle(canvas, liquid = '#b4651f') {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new Scene();
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.03).texture;
  const cam = new PerspectiveCamera(30, 1, 0.1, 40); cam.position.set(0, 0.5, 13);
  const g = new Group(); scene.add(g);
  const P = (a) => a.map(([x, y]) => new Vector2(x, y));
  const glass = new MeshPhysicalMaterial({ color: '#f4efe8', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, side: DoubleSide, depthWrite: false, clearcoat: 1, envMapIntensity: 0.9 });
  const body = new Mesh(new LatheGeometry(P([[0, -1.6], [1.15, -1.6], [1.25, -1.5], [1.25, 0.9], [1.1, 1.1], [0.45, 1.3], [0.4, 1.7], [0, 1.7]]), 48), glass);
  const liqMat = new MeshPhysicalMaterial({ color: liquid, roughness: 0.15, clearcoat: 1, side: DoubleSide, emissive: liquid, emissiveIntensity: 0.12 });
  const liq = new Mesh(new LatheGeometry(P([[0, -1.45], [1.05, -1.45], [1.14, -1.35], [1.14, 0.7], [1.0, 0.9], [0.4, 1.05], [0, 1.05]]), 48), liqMat);
  const gold = new MeshStandardMaterial({ color: '#c9a45a', metalness: 1, roughness: 0.22 });
  const cap = new Mesh(new LatheGeometry(P([[0, 1.65], [0.62, 1.65], [0.62, 2.55], [0.52, 2.65], [0, 2.65]]), 40), gold);
  const collar = new Mesh(new LatheGeometry(P([[0.38, 1.6], [0.46, 1.6], [0.46, 1.75], [0.38, 1.75]]), 24), gold);
  const label = new Mesh(new BoxGeometry(1.1, 1.2, 0.02), new MeshStandardMaterial({ color: "#cdb78f", roughness: 0.8 })); label.position.set(0, -0.2, 1.255);
  g.add(liq, body, cap, collar, label); g.position.y = -0.5;
  const sh = new Mesh(new CircleGeometry(2, 36), new MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.5 })); sh.rotation.x = -Math.PI / 2; sh.position.y = -2.1; scene.add(sh);

  let run = false, raf = 0, drag = false, lx = 0, vel = 0.006;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', () => { drag = false; });
  canvas.addEventListener('pointermove', (e) => { if (drag) { vel = (e.clientX - lx) * 0.012; g.rotation.y += vel; lx = e.clientX; } });
  const resize = () => { const r = canvas.parentElement.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(canvas.parentElement); resize();
  const frame = () => { if (!run) return; if (!drag) { vel += (0.006 - vel) * 0.04; g.rotation.y += vel; } renderer.render(scene, cam); raf = requestAnimationFrame(frame); };
  return { start() { if (!run) { run = true; frame(); } }, stop() { run = false; cancelAnimationFrame(raf); }, setLiquid(c) { liqMat.color.set(new Color(c)); liqMat.emissive.set(new Color(c)); } };
}
