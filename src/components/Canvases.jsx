import { useEffect, useRef } from "react";

// The wireframe sphere that turns beside the liquid in the hero, drawn on a canvas.

// Shared plumbing: keep the canvas sharp at its on-screen size, animate only
// while it is visible, and draw a single still frame for reduced motion.
function runCanvas(canvas, draw) {
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let width = 0;
  let height = 0;
  let raf = 0;
  let visible = false;
  let last = performance.now();
  let time = 0;

  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    draw(ctx, width, height, time, dt);
    raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, width, height, time, 0);
  };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const viewObserver = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible && !still) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  });
  viewObserver.observe(canvas);
  resize();

  return () => {
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    viewObserver.disconnect();
  };
}

// ------------------------------------------------------------ wire sphere

function buildSphere(count) {
  // Points spread evenly over a sphere, each joined to its three nearest neighbours.
  const golden = Math.PI * (3 - Math.sqrt(5));
  const points = Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    return [Math.cos(golden * i) * r, y, Math.sin(golden * i) * r];
  });
  const seen = new Set();
  const edges = [];
  points.forEach((p, i) => {
    points
      .map((q, j) => [j, (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2])
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 3)
      .forEach(([j]) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!seen.has(key)) {
          seen.add(key);
          edges.push([i, j]);
        }
      });
  });
  return { points, edges };
}

export function WireSphere({ className = "" }) {
  const ref = useRef(null);

  useEffect(() => {
    const { points, edges } = buildSphere(170);
    const projected = points.map(() => [0, 0, 0]);

    return runCanvas(ref.current, (ctx, w, h, t) => {
      ctx.clearRect(0, 0, w, h);
      const radius = Math.min(w, h) * 0.44;
      const ay = t * 0.22 + 0.6;
      const ax = t * 0.13 + 0.4;
      const [cy, sy, cx, sx] = [Math.cos(ay), Math.sin(ay), Math.cos(ax), Math.sin(ax)];

      points.forEach(([x, y, z], i) => {
        const x1 = x * cy + z * sy;
        const z1 = -x * sy + z * cy;
        const y1 = y * cx - z1 * sx;
        const z2 = y * sx + z1 * cx;
        projected[i][0] = w / 2 + x1 * radius;
        projected[i][1] = h / 2 + y1 * radius;
        projected[i][2] = z2;
      });

      ctx.lineWidth = 1;
      edges.forEach(([a, b]) => {
        const depth = (projected[a][2] + projected[b][2]) / 2;
        ctx.strokeStyle = `rgba(255,255,255,${0.08 + ((depth + 1) / 2) * 0.5})`;
        ctx.beginPath();
        ctx.moveTo(projected[a][0], projected[a][1]);
        ctx.lineTo(projected[b][0], projected[b][1]);
        ctx.stroke();
      });
    });
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}
