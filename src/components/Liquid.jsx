import { useEffect, useRef, useState } from "react";

// The hero object: a few blobs of black liquid that drift, merge and pull
// apart, lit like a glossy product shot. It is ray-marched in a fragment
// shader (no 3D library, no video file) and leans toward the pointer.
// If WebGL is unavailable, the CSS blob underneath shows instead.

const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;

// Smooth union: two shapes melt into each other instead of intersecting.
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float scene(vec3 p) {
  float t = uTime * 0.45;
  float d = length(p - vec3(0.0, -0.05 + 0.05 * sin(t * 0.7), 0.0)) - 0.6;
  d = smin(d, length(p - vec3(0.56 * sin(t * 0.9), 0.4 * cos(t * 0.7), 0.25 * sin(t * 0.5))) - 0.33, 0.36);
  d = smin(d, length(p - vec3(-0.5 * cos(t * 0.6), -0.46 * sin(t * 0.8), 0.2 * cos(t * 0.9))) - 0.3, 0.36);
  d = smin(d, length(p - vec3(0.16 * sin(t * 1.1), 0.72 + 0.12 * sin(t * 0.6), 0.05)) - 0.22, 0.42);
  // One small drop follows the pointer.
  d = smin(d, length(p - vec3(uMouse * vec2(0.8, 0.7), 0.25)) - 0.17, 0.4);
  return d;
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0025, 0.0);
  return normalize(vec3(
    scene(p + e.xyy) - scene(p - e.xyy),
    scene(p + e.yxy) - scene(p - e.yxy),
    scene(p + e.yyx) - scene(p - e.yyx)
  ));
}

// The room the liquid reflects: black, with two soft lights and a faint horizon.
float room(vec3 d) {
  float light = 0.0;
  // Key light, upper left.
  light += smoothstep(0.9, 0.992, dot(d, normalize(vec3(-0.55, 0.75, 0.45)))) * 1.6;
  // A long thin softbox above, which gives the stretched highlight of a product shot.
  light += smoothstep(0.05, 0.0, abs(d.y - 0.5)) * smoothstep(0.85, 0.15, abs(d.x + 0.1)) * 0.9;
  // Small kicker on the right.
  light += smoothstep(0.965, 0.998, dot(d, normalize(vec3(0.85, 0.25, 0.45)))) * 1.2;
  // Dim sky and a faint horizon line.
  light += smoothstep(0.2, 1.0, d.y) * 0.05;
  light += pow(max(0.0, 1.0 - abs(d.y + 0.25)), 14.0) * 0.1;
  return light;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / min(uRes.x, uRes.y);
  vec3 origin = vec3(0.0, 0.0, 3.3);
  vec3 ray = normalize(vec3(uv, -1.3));

  float travelled = 0.0;
  float nearest = 10.0;
  bool hit = false;
  for (int i = 0; i < 60; i++) {
    float d = scene(origin + ray * travelled);
    nearest = min(nearest, d);
    if (d < 0.0015) { hit = true; break; }
    travelled += d;
    if (travelled > 7.0) break;
  }

  vec3 colour = vec3(0.0);
  if (hit) {
    vec3 p = origin + ray * travelled;
    vec3 n = normalAt(p);
    float fresnel = pow(1.0 - max(dot(n, -ray), 0.0), 3.0);
    float shine = room(reflect(ray, n));
    colour = vec3(0.012) + vec3(shine) * (0.55 + 0.45 * fresnel) + vec3(fresnel * 0.26);
  } else {
    // A faint halo just outside the surface, which also softens the edge.
    colour = vec3(0.05) * exp(-nearest * 16.0);
  }
  gl_FragColor = vec4(colour, 1.0);
}
`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}

export default function Liquid({ className = "" }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return undefined;

    let program;
    try {
      program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    } catch {
      return undefined; // Leave the CSS blob in place.
    }

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    // One triangle that covers the whole canvas.
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uMouse = gl.getUniformLocation(program, "uMouse");

    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = { x: 0.55, y: 0.35 };
    const mouse = { x: 0.55, y: 0.35 };
    let raf = 0;
    let visible = false;
    let last = performance.now();
    let time = 2.4;

    const draw = () => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const frame = (now) => {
      time += Math.min(0.05, (now - last) / 1000);
      last = now;
      mouse.x += (target.x - mouse.x) * 0.05;
      mouse.y += (target.y - mouse.y) * 0.05;
      draw();
      raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      // Capped pixel ratio: the shape is soft, so extra pixels only cost frame time.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(2, Math.round(rect.width * dpr));
      canvas.height = Math.max(2, Math.round(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      draw();
    };

    const onMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      target.x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
      target.y = Math.max(-1, Math.min(1, -(((event.clientY - rect.top) / rect.height) * 2 - 1)));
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
    if (!still) window.addEventListener("pointermove", onMove, { passive: true });

    resize();
    setReady(true);

    return () => {
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <div className={`relative ${className}`}>
      {/* Fallback shape, hidden once the shader is running */}
      <div className={`absolute inset-[14%] flex items-center justify-center transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}>
        <div className="blob w-full" />
      </div>
      <canvas
        ref={ref}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
