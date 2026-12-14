import { useEffect, useRef } from "react";
import { useReducedMotion } from "framer-motion";

// The hero's backdrop: one small figure going through my working day, on a
// loop. Wake up, ride the motorbike in, understand the requirements, Claude
// Code, requirements met (lean back, shades on), football in the evening,
// sleep, repeat. The sun lights the sky as it goes: amber at
// dawn, pale at midday, red at dusk, then the moon.
//
// How it works: the figure is a single rig (head, torso, two arms, two legs).
// Each part of the day is a function that says where the head, shoulders, hips,
// hands and feet are; elbows and knees are worked out from those. Moving from
// one part of the day to the next blends the two poses, so the same figure
// carries through. Furniture slides in from the right and leaves to the left.
// The ground is at y = 226 and the frame shows x from 130 to 460. The ground
// line and the street run on past both edges.

const G = 226; // ground line
const ARM = 15; // length of each arm segment
const LEG = 19; // length of each leg segment
const TAU = Math.PI * 2;
const BLEND = 0.7; // seconds spent easing from one pose into the next

const SCENES = [
  { id: "wake", label: "Wake up", dur: 3.2 },
  { id: "ride", label: "Bike to work", dur: 4.2 },
  { id: "research", label: "Understand the requirements", dur: 3.4 },
  { id: "claude", label: "Claude Code", dur: 5 },
  { id: "done", label: "Requirements met", dur: 3.6 },
  { id: "football", label: "Football", dur: 4.6 },
  { id: "sleep", label: "Sleep, repeat", dur: 3.2 },
];
const STARTS = SCENES.map((_, i) => SCENES.slice(0, i).reduce((n, s) => n + s.dur, 0));
const LOOP = SCENES.reduce((n, s) => n + s.dur, 0);
const DAY = STARTS[6]; // the sun is up until the sleep scene

// Which scenes (by index) each piece of furniture is on screen for.
const PROPS = { bed: [6, 0], bike: [1], street: [1], desk: [2, 3, 4], pitch: [5] };

// "on" while it is in use, "post" for a while after (it has left to the left),
// "pre" before its next turn (waiting, unseen, on the right).
function propState(on, i) {
  if (on.includes(i)) return "on";
  const since = (i - on[on.length - 1] + SCENES.length) % SCENES.length;
  return since <= 3 ? "post" : "pre";
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (v) => v * v * (3 - 2 * v);
const span = (p, a, b) => clamp01((p - a) / (b - a)); // how far p is through [a, b]
const mix = (a, b, t) => a + (b - a) * t;
const mixPt = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

// The colour of the light: warm when the sun is low, pale when it is high.
const DAWN = [255, 178, 112];
const NOON = [255, 247, 232];
const DUSK = [255, 86, 58];
const rgb = (a, b, t) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(" ")})`;
const SUNRISE_X = 140;
const SUNSET_X = 452;

// A scatter of stars, the same every time.
const STARS = Array.from({ length: 26 }, (_, i) => {
  const a = Math.sin(i * 127.1 + 3.7) * 43758.5453;
  const b = Math.sin(i * 269.5 + 1.3) * 12345.6789;
  return [Math.round(-260 + (a - Math.floor(a)) * 1000), Math.round(28 + (b - Math.floor(b)) * 128), i % 3 === 0 ? 1.1 : 0.7];
});

function blend(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    head: mixPt(a.head, b.head, t),
    sh: mixPt(a.sh, b.sh, t),
    hip: mixPt(a.hip, b.hip, t),
    hands: [mixPt(a.hands[0], b.hands[0], t), mixPt(a.hands[1], b.hands[1], t)],
    feet: [mixPt(a.feet[0], b.feet[0], t), mixPt(a.feet[1], b.feet[1], t)],
    knee: mix(a.knee, b.knee, t),
    elbow: mix(a.elbow, b.elbow, t),
  };
}

// A two-part limb from a to b: returns the three points to draw, with the
// middle joint pushed out to one side (`bend` is +1 or -1) so both parts keep
// their length.
function limb(a, b, len, bend) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dist = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(dist, len * 2 - 0.01);
  const ux = dx / dist;
  const uy = dy / dist;
  const h = Math.sqrt(len * len - (d / 2) ** 2) * bend;
  const pts = [a, [a[0] + (ux * d) / 2 + uy * h, a[1] + (uy * d) / 2 - ux * h], [a[0] + ux * d, a[1] + uy * d]];
  return pts.map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(" ");
}

// ---------------------------------------------------------------- the poses
// Each takes p (0 to 1 through the scene) and s (seconds into it).

function lying(s) {
  const breath = Math.sin(s * 1.8) * 0.7;
  return {
    head: [197, 190],
    sh: [208, 193.5 - breath * 0.4],
    hip: [238, 195.5],
    hands: [
      [235, 196.5],
      [237, 194 - breath],
    ],
    feet: [
      [274, 196.5],
      [276, 194.5],
    ],
    knee: 1,
    elbow: 1,
  };
}

// Lie still while the alarm rings, sit up, stretch, lower the arms.
function wake(p, s) {
  const flat = lying(s);
  const up = ease(span(p, 0.34, 0.6));
  const reach = ease(span(p, 0.58, 0.74)) * (1 - ease(span(p, 0.86, 1)));
  const hip = flat.hip;
  const a = (mix(184, 264, up) * Math.PI) / 180;
  const sh = [hip[0] + 30 * Math.cos(a), hip[1] + 30 * Math.sin(a)];
  const head = [sh[0] + 12 * Math.cos(a - 0.1 * up), sh[1] + 12 * Math.sin(a - 0.1 * up)];
  const lap = [
    [246, 193.5],
    [250, 192.5],
  ];
  const high = [
    [sh[0] - 16, sh[1] - 24],
    [sh[0] + 16, sh[1] - 24],
  ];
  return {
    head,
    sh,
    hip,
    hands: [0, 1].map((i) => mixPt(mixPt(flat.hands[i], lap[i], up), high[i], reach)),
    feet: flat.feet,
    knee: 1,
    elbow: 1,
  };
}

// On the motorbike: sat upright, both feet on the pegs, both hands on the bars.
const RIDE_HEAD = [243, 142.5];

function ride() {
  return {
    head: RIDE_HEAD,
    sh: [239, 153.5],
    hip: [226, 181],
    hands: [
      [262, 169],
      [262, 169],
    ],
    feet: [
      [239, 207],
      [239, 207],
    ],
    knee: 1,
    elbow: -1,
  };
}

const SEAT = {
  hip: [208, 196],
  sh: [214, 166.6],
  head: [218.5, 155.5],
  feet: [
    [226, G],
    [232, G],
  ],
  knee: 1,
  elbow: -1,
};
const tap = (s, phase) => -Math.abs(Math.sin(s * 15 + phase)) * 1.8;

// One hand on the keys, one moving the mouse, eyes on the screen.
function research(p, s) {
  return {
    ...SEAT,
    head: [218.5 + Math.sin(s * 0.9) * 0.8, 155.5],
    hands: [
      [239, 181.5],
      [253 + Math.sin(s * 1.6) * 2.2, 181.5 + Math.cos(s * 2.1) * 0.5],
    ],
  };
}

// Type what's wanted into Claude Code, then sit back with a hand on the chin
// while it writes the code.
function claude(p, s) {
  const back = ease(span(p, 0.2, 0.32));
  const typing = 1 - back;
  return {
    ...SEAT,
    sh: mixPt(SEAT.sh, [210, 166.3], back),
    head: mixPt(SEAT.head, [213.5, 154.5], back),
    hands: [
      mixPt([238.5, 181.5 + tap(s, 0) * typing], [234, 183], back),
      mixPt([245, 181.5 + tap(s, 1.4) * typing], [221.5, 163.5], back),
    ],
  };
}

// Requirements met: lean back in the chair, hands behind the head, feet up on
// the desk, rocking a little.
const CHILL_HEAD = [192.5, 157];

function done(p, s) {
  const rock = Math.sin(s * 1.9) * 0.6;
  return {
    hip: SEAT.hip,
    sh: [196 - rock * 0.4, 168.5 + rock * 0.3],
    head: [CHILL_HEAD[0] - rock * 0.6, CHILL_HEAD[1] + rock * 0.3],
    hands: [
      [186.5, 159.5],
      [188.5, 157],
    ],
    feet: [
      [233, 183.5],
      [236.5, 181.5],
    ],
    knee: 1,
    elbow: -1,
  };
}

// Walking or running on the spot at x, `phase` being where in the stride.
function stride(x, phase) {
  const c = Math.cos(phase);
  const sn = Math.sin(phase);
  const dip = Math.abs(sn) * 1.2;
  return {
    head: [x + 5, 147 - dip],
    sh: [x + 3, 158.5 - dip],
    hip: [x, 188 - dip],
    hands: [
      [x + 3 + 9 * c, 183],
      [x + 3 - 9 * c, 183],
    ],
    feet: [
      [x - 10 * c, G - Math.max(0, sn) * 6],
      [x + 10 * c, G - Math.max(0, -sn) * 6],
    ],
    knee: 1,
    elbow: -1,
  };
}

const KICK_AT = 0.435; // the moment the foot meets the ball
const GOAL_AT = 0.6; // the moment the ball is in the net

// Run up, plant, swing, then arms up and a couple of hops.
function football(p) {
  const run = span(p, 0, 0.3);
  const running = stride(mix(198, 232, ease(run)), run * TAU * 1.5);

  const swing = span(p, 0.3, 0.47);
  const foot =
    swing < 0.45
      ? mixPt([226, G], [215, 210], ease(swing / 0.45))
      : mixPt([215, 210], [257, 207], ease((swing - 0.45) / 0.55));
  const kicking = {
    head: [233.5, 146.5],
    sh: [233, 158.5],
    hip: [235, 188],
    hands: [
      [246, 174],
      [222, 176],
    ],
    feet: [[237, G], foot],
    knee: 1,
    elbow: -1,
  };

  const hop = Math.abs(Math.sin((p - GOAL_AT) * TAU * 3.2)) * 5 * (1 - span(p, 0.84, 1));
  const cheering = {
    head: [236, 146.5 - hop],
    sh: [236, 158.5 - hop],
    hip: [236, 188 - hop],
    hands: [
      [219, 134.5 - hop],
      [253, 134.5 - hop],
    ],
    feet: [
      [231, G - hop],
      [241, G - hop],
    ],
    knee: 1,
    elbow: 1,
  };

  const toKick = ease(span(p, 0.27, 0.33));
  const toCheer = ease(span(p, 0.5, 0.62));
  return blend(blend(running, kicking, toKick), cheering, toCheer);
}

const BALL_REST = [253, G - 5.5];

function ballAt(p) {
  if (p < KICK_AT) return BALL_REST;
  if (p < GOAL_AT) {
    const f = span(p, KICK_AT, GOAL_AT);
    return [mix(BALL_REST[0], 424, f), mix(BALL_REST[1], 206, f) - Math.sin(Math.PI * f) * 44];
  }
  const f = span(p, GOAL_AT, 0.8);
  return [424 + f * 5, BALL_REST[1] - Math.abs(Math.cos(f * Math.PI * 1.5)) * (1 - f) * 14.5];
}

const POSE = { wake, ride, research, claude, done, football, sleep: (p, s) => lying(s) };

// ------------------------------------------------------------- the drawing

// What is on the monitor in each of the three desk scenes. The lines are
// "typed" by CSS when their scene comes up; `--i` is their place in the queue.
function Screens() {
  // The code Claude Code writes: [x, width, tone]. Indented like code.
  const written = [
    [280, 54],
    [288, 40, "hot"],
    [288, 62],
    [288, 30, "dim"],
    [280, 22],
  ];
  return (
    <>
      <g className="day-screen scr-research">
        <rect className="dim" x="270" y="103" width="100" height="11" rx="5.5" />
        <circle cx="277" cy="108" r="2.3" />
        <path d="M278.7 109.8 L280.6 111.8" />
        <rect className="ln fill" style={{ "--i": 0 }} x="285" y="107.4" width="46" height="2.2" />
        {[121, 136, 151].map((y, i) => (
          <g key={y} className="row" style={{ "--i": i }}>
            <rect className="dim" x="270" y={y} width="9" height="9" rx="1.5" />
            <rect className="fill" x="285" y={y + 1} width={[72, 60, 78][i]} height="2.2" />
            <rect className="fill dim" x="285" y={y + 5.6} width={[46, 66, 38][i]} height="2.2" />
          </g>
        ))}
      </g>

      {/* Requirements met: the list, ticked off one by one. */}
      <g className="day-screen scr-done">
        {[70, 54, 76, 44].map((w, i) => {
          const y = 106 + i * 13.6;
          return (
            <g key={w}>
              <rect className="dim" x="270" y={y} width="9" height="9" rx="1.5" />
              <path className="tick" style={{ "--i": i }} d={`M272 ${y + 4.7} l2.1 2.3 l3.6 -4.6`} />
              <rect className="fill" x="285" y={y + 3.4} width={w} height="2.2" />
            </g>
          );
        })}
      </g>

      {/* Claude Code: a prompt with what I asked for, the spark turning while
          it works, then the code arriving line by line with a mark beside
          each new line. */}
      <g className="day-screen scr-claude">
        <path className="hot" d="M270.5 105.2 L273.6 108 L270.5 110.8" />
        <rect className="ln fill" style={{ "--i": 0 }} x="279" y="106.9" width="62" height="2.2" />
        <g className="spark hot">
          <path d="M274 115.8 V125.2 M269.3 120.5 H278.7 M270.7 117.2 L277.3 123.8 M277.3 117.2 L270.7 123.8" />
        </g>
        <rect className="status fill dim" x="284" y="119.4" width="34" height="2.2" />
        {written.map(([x, w, tone = ""], i) => (
          <g key={i} className="reply-row" style={{ "--i": i }}>
            <path className="plus dim thin" d={`M271.5 ${133.2 + i * 7.7} h4 M273.5 ${131.2 + i * 7.7} v4`} />
            <rect className={`ln fill reply ${tone}`} style={{ "--i": i }} x={x} y={132 + i * 7.7} width={w} height="2.4" />
          </g>
        ))}
      </g>
    </>
  );
}

export default function DayLoop() {
  const root = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const $ = (name) => el.querySelector(`[data-part="${name}"]`);
    const part = {
      head: $("head"),
      torso: $("torso"),
      arms: [$("arm-back"), $("arm-front")],
      legs: [$("leg-back"), $("leg-front")],
      label: $("label"),
      sun: $("sun"),
      halo: $("halo"),
      horizon: $("horizon"),
      light: $("light"),
      night: $("night"),
      lit: $("lit"),
      helmet: $("helmet"),
      shades: $("shades"),
      dashes: $("dashes"),
      posts: $("posts"),
      far: $("far"),
      wheels: [$("wheel-back"), $("wheel-front")],
      blanket: $("blanket"),
      ball: $("ball"),
    };
    const props = [...el.querySelectorAll("[data-prop]")];

    let current = -1; // index of the scene on screen
    let distance = 0; // how far the bike has travelled
    let wheelTurn = 0;

    function draw(t, dt) {
      let i = SCENES.length - 1;
      while (STARTS[i] > t) i -= 1;
      const scene = SCENES[i];
      const s = t - STARTS[i];
      const p = s / scene.dur;

      if (i !== current) {
        current = i;
        el.dataset.scene = scene.id;
        el.dataset.goal = "0";
        part.label.textContent = scene.label;
        props.forEach((node) => {
          node.dataset.state = propState(PROPS[node.dataset.prop], i);
        });
      }

      // The figure: ease out of where the last scene left it.
      const before = SCENES[(i + SCENES.length - 1) % SCENES.length];
      const pose = blend(POSE[before.id](1, before.dur), POSE[scene.id](p, s), ease(clamp01(s / BLEND)));
      part.head.setAttribute("cx", pose.head[0].toFixed(1));
      part.head.setAttribute("cy", pose.head[1].toFixed(1));
      part.torso.setAttribute("x1", pose.sh[0].toFixed(1));
      part.torso.setAttribute("y1", pose.sh[1].toFixed(1));
      part.torso.setAttribute("x2", pose.hip[0].toFixed(1));
      part.torso.setAttribute("y2", pose.hip[1].toFixed(1));
      [0, 1].forEach((n) => {
        part.arms[n].setAttribute("points", limb(pose.sh, pose.hands[n], ARM, pose.elbow));
        part.legs[n].setAttribute("points", limb(pose.hip, pose.feet[n], LEG, pose.knee));
      });

      // The motorbike: pull away from the bedroom, slow down into the office.
      if (scene.id === "ride") {
        const speed = 150 * ease(span(p, 0.04, 0.2)) * (1 - ease(span(p, 0.88, 1)));
        distance += speed * dt;
        wheelTurn += (speed / 18) * dt;
        const deg = (wheelTurn * 180) / Math.PI;
        part.wheels[0].setAttribute("transform", `rotate(${deg.toFixed(1)} 211 208)`);
        part.wheels[1].setAttribute("transform", `rotate(${deg.toFixed(1)} 275 208)`);
        part.dashes.style.strokeDashoffset = distance.toFixed(1);
        part.posts.setAttribute("transform", `translate(${(-(distance % 260)).toFixed(1)} 0)`);
        part.far.setAttribute("transform", `translate(${(-((distance * 0.4) % 220)).toFixed(1)} 0)`);
      }
      // The helmet stays on the head while the figure gets on and off.
      part.helmet.setAttribute("transform", `translate(${(pose.head[0] - RIDE_HEAD[0]).toFixed(1)} ${(pose.head[1] - RIDE_HEAD[1]).toFixed(1)})`);
      // So do the sunglasses, for the moment the requirements are met.
      part.shades.setAttribute("transform", `translate(${(pose.head[0] - CHILL_HEAD[0]).toFixed(1)} ${(pose.head[1] - CHILL_HEAD[1]).toFixed(1)})`);

      // The blanket comes off as the figure sits up.
      part.blanket.style.opacity = scene.id === "wake" ? (1 - ease(span(p, 0.3, 0.46))).toFixed(2) : "1";

      // The ball.
      const ball = scene.id === "football" ? ballAt(p) : BALL_REST;
      part.ball.setAttribute("cx", ball[0].toFixed(1));
      part.ball.setAttribute("cy", ball[1].toFixed(1));
      if (scene.id === "football" && p >= GOAL_AT) el.dataset.goal = "1";

      // The light. By day the sun climbs from the left horizon and comes down on
      // the right, so football is played at dusk. Through the sleep scene it is
      // below the horizon: the red afterglow fades, the moon and stars come out,
      // and just before the alarm the amber of dawn starts on the other side.
      const day = t / DAY;
      const isDay = day < 1;
      const asleep = isDay ? 0 : p;
      const dawnSide = isDay ? day < 0.5 : asleep >= 0.5;
      const up = isDay ? Math.sin(Math.PI * day) ** 0.6 : 0; // 0 on the horizon, 1 overhead
      const below = isDay ? 0 : dawnSide ? 1 - span(asleep, 0.72, 1) : span(asleep, 0, 0.3);
      const glow = 1 - below; // how much of its light still reaches the sky
      const sunX = isDay ? mix(SUNRISE_X, SUNSET_X, day) : dawnSide ? SUNRISE_X : SUNSET_X;
      const sunY = G - up * (G - 44) + below * 34;
      const low = 1 - ease(span(up, 0.22, 0.96)); // 1 near the horizon, 0 high up
      const colour = rgb(NOON, dawnSide ? DAWN : DUSK, low);

      part.light.style.color = colour;
      part.sun.style.fill = colour;
      part.sun.setAttribute("cx", sunX.toFixed(1));
      part.sun.setAttribute("cy", sunY.toFixed(1));
      part.halo.setAttribute("cx", sunX.toFixed(1));
      part.halo.setAttribute("cy", sunY.toFixed(1));
      part.halo.setAttribute("r", mix(190, 230, low).toFixed(0));
      part.halo.style.opacity = (glow * mix(0.34, 0.66, low)).toFixed(3);
      part.horizon.setAttribute("cx", sunX.toFixed(1));
      part.horizon.style.opacity = (glow * mix(0.12, dawnSide ? 0.6 : 0.9, low)).toFixed(3);
      part.night.style.opacity = (isDay ? 0 : Math.min(span(asleep, 0.1, 0.36), 1 - span(asleep, 0.6, 0.82))).toFixed(2);
      // Everything on the ground is a little dimmer when the sun is down.
      part.lit.style.opacity = mix(0.62, 1, ease(span(up, 0, 0.35))).toFixed(2);
    }

    // Visitors who ask for less motion get one still frame: at the desk, with Claude Code.
    if (reduce) {
      draw(STARTS[3] + 2.4, 0);
      return undefined;
    }

    // Start at the start of the day: in bed, with the alarm going.
    let clock = 0;
    let last = 0;
    let frame = 0;
    let seen = true;
    draw(clock, 0);

    function tick(now) {
      // Never jump: after a hidden tab or a stalled frame, carry on from where it was.
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      clock = (clock + dt) % LOOP;
      draw(clock, dt);
      frame = requestAnimationFrame(tick);
    }
    const start = () => {
      if (frame || !seen || document.hidden) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    // Only run while the hero is on screen and the tab is in front.
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) start();
      else stop();
    });
    watcher.observe(el);
    const onVisibility = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVisibility);
    start();

    return () => {
      stop();
      watcher.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduce]);

  const posts = [-520, -260, 0, 260, 520, 780, 1040];
  const blocks = [
    [-420, 46, 58],
    [-330, 70, 34],
    [-200, 40, 74],
    [-90, 64, 44],
    [20, 44, 66],
    [130, 76, 30],
    [240, 46, 58],
    [350, 60, 42],
    [460, 40, 74],
    [570, 64, 44],
    [680, 44, 66],
    [790, 76, 30],
    [900, 46, 58],
  ];

  return (
    <div ref={root} className="day pointer-events-none absolute inset-0" data-scene="wake" data-goal="0" aria-hidden="true">
      <svg viewBox="130 20 330 250" preserveAspectRatio="xMidYMax meet" className="absolute inset-0 h-full w-full">
        <defs>
          {/* One glow, used for the sun's halo and the band along the horizon.
              Its colour is set from the time of day. */}
          <radialGradient id="day-glow" data-part="light">
            <stop offset="0" stopColor="currentColor" stopOpacity="1" />
            <stop offset="0.28" stopColor="currentColor" stopOpacity="0.42" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="day-moonglow">
            <stop offset="0" stopColor="#f4f1ee" stopOpacity="0.2" />
            <stop offset="1" stopColor="#f4f1ee" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="day-beam" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#ffe9c2" stopOpacity="0.42" />
            <stop offset="1" stopColor="#ffe9c2" stopOpacity="0" />
          </linearGradient>
          {/* Nothing in the sky is drawn below the ground line. */}
          <clipPath id="day-above">
            <rect x="-3000" y="-1200" width="8000" height={G + 1200} />
          </clipPath>
        </defs>

        {/* Sky: the light, the sun, and at night the moon and stars */}
        <g clipPath="url(#day-above)">
          <ellipse data-part="horizon" cx={SUNRISE_X} cy={G} rx="660" ry="96" fill="url(#day-glow)" style={{ opacity: 0 }} />
          <circle data-part="halo" cx={SUNRISE_X} cy={G} r="170" fill="url(#day-glow)" style={{ opacity: 0 }} />
          <circle data-part="sun" cx={SUNRISE_X} cy={G} r="9" />
          <g data-part="night" style={{ opacity: 0 }}>
            {STARS.map(([x, y, r], i) => (
              <circle key={i} className="day-star" style={{ "--i": i }} cx={x} cy={y} r={r} />
            ))}
            <circle cx="372" cy="60" r="62" fill="url(#day-moonglow)" />
            <path className="day-moon" transform="translate(372 60)" d="M-2 -9 A9 9 0 1 0 8 4 A7 7 0 0 1 -2 -9 Z" />
          </g>
        </g>

        <g data-part="lit">
        {/* Ground, and the road markings that move while riding */}
        <line className="day-ground" x1="-1600" x2="2080" y1={G} y2={G} />
        <line data-part="dashes" className="day-dashes" x1="-1600" x2="2080" y1={G + 9} y2={G + 9} />

        {/* The street going past on the ride in */}
        <g data-prop="street" data-state="post" className="day-prop still">
          <g data-part="far" className="far">
            {blocks.map(([x, w, h]) => (
              <rect key={x} x={x} y={G - h} width={w} height={h} />
            ))}
          </g>
          <g data-part="posts">
            {posts.map((x) => (
              <path key={x} d={`M${x} ${G} V${G - 96} q0 -7 7 -7 h9 M${x + 13} ${G - 100} h6`} />
            ))}
          </g>
        </g>

        {/* Bedroom */}
        <g data-prop="bed" data-state="on" className="day-prop">
          <path d="M182 174 V226 M292 188 V226" />
          <rect x="182" y="199.5" width="110" height="8.5" />
          <rect className="dim" x="186" y="193" width="23" height="6.5" rx="3.2" />
          <path className="dim" d="M154 206 H176 M165 206 V226" />
          <g className="alarm">
            <circle cx="165" cy="198" r="6" />
            <path d="M165 198 V194.5 M165 198 L167.5 199.5" />
            <path className="hot" d="M159.5 192 L162 189.8 M170.5 192 L168 189.8" />
          </g>
        </g>

        {/* Motorbike */}
        <g data-prop="bike" data-state="post" className="day-prop still">
          <path fill="url(#day-beam)" stroke="none" d="M267 180 L352 162 V208 L267 185 Z" />
          <path d="M211 208 L236 203 M250 192 L260 180" />
          <path className="dim" d="M195 196.8 A19.5 19.5 0 0 1 220.8 191.1 M259 196.8 A19.5 19.5 0 0 1 284.8 191.1" />
          <circle className="tyre" cx="211" cy="208" r="16.2" />
          <circle className="tyre" cx="275" cy="208" r="16.2" />
          {[
            ["wheel-back", 211],
            ["wheel-front", 275],
          ].map(([name, cx]) => (
            <g key={name} data-part={name} className="dim thin">
              {[0, 72, 144, 216, 288].map((a) => (
                <line key={a} x1={cx} y1="208" x2={cx + 12.5 * Math.cos((a * Math.PI) / 180)} y2={208 + 12.5 * Math.sin((a * Math.PI) / 180)} />
              ))}
            </g>
          ))}
          <path d="M260 180 L275 208" />
          <path className="pipe" d="M197 206 H216" />
          <path d="M233 207 H216" />
          <rect className="monitor" x="231" y="192" width="23" height="16" rx="3.5" />
          <path className="dim thin" d="M236 197 H249 M236 201.5 H249" />
          <path className="seat" d="M208 186.5 Q221 181.5 238 186.5" />
          <path d="M208 186.5 L201.5 184" />
          <path className="tank" d="M237 187 Q245 175.5 258 178.5 L261 185.5 Q249 189.5 237 187 Z" />
          <path d="M260 180 L257 170 L263.5 168.5" />
          <circle className="lamp" cx="265.5" cy="182" r="3.4" />
          <circle className="tail" cx="200.5" cy="184" r="1.7" />
          <g className="puffs dim thin">
            <circle cx="191" cy="205" r="2.2" />
            <circle cx="191" cy="205" r="2.2" />
            <circle cx="191" cy="205" r="2.2" />
          </g>
        </g>

        {/* Desk */}
        <g data-prop="desk" data-state="pre" className="day-prop">
          <path d="M197 199.5 H219 M208 199.5 V220 M199 224.5 L208 220 L217 224.5" />
          <path className="chair-back" d="M198 199.5 V170" />
          <path d="M230 186 H394 M236 186 V226 M388 186 V226" />
          <rect x="233" y="182.5" width="16" height="3" rx="1" />
          <rect x="251" y="182.5" width="5.5" height="3" rx="1.5" />
          <path d="M320 172 V186 M306 186 H334" />
          <rect className="monitor" x="262" y="96" width="116" height="76" rx="5" />
          <Screens />
        </g>

        {/* Pitch */}
        <g data-prop="pitch" data-state="pre" className="day-prop">
          <g className="net dim thin">
            <path d="M412 171.7 L414 226 M421 173.6 L424.5 226 M430 175.5 L435 226 M438 177.2 L443.5 226 M404 188 L446.2 192 M404 207 L447.4 209" />
          </g>
          <path d="M404 226 V170 L442 178 L448 226" />
        </g>

        {/* The figure. Back arm and leg first, so the front ones sit on top. */}
        <g className="day-dude">
          <polyline data-part="leg-back" className="back" />
          <polyline data-part="arm-back" className="back" />
          <line data-part="torso" />
          <polyline data-part="leg-front" />
          <circle data-part="head" r="8" />
          <polyline data-part="arm-front" />
        </g>

        {/* Sunglasses, once the requirements are met */}
        <g data-part="shades" className="day-shades">
          <g transform={`rotate(-16 ${CHILL_HEAD[0]} ${CHILL_HEAD[1]})`}>
            <rect x={CHILL_HEAD[0] + 0.6} y={CHILL_HEAD[1] - 3.9} width="7.2" height="3.5" rx="1.2" />
            <path d={`M${CHILL_HEAD[0] + 0.8} ${CHILL_HEAD[1] - 2.8} H${CHILL_HEAD[0] - 5.6}`} />
          </g>
        </g>

        {/* The helmet goes on with the motorbike */}
        <g data-prop="bike" data-state="post" className="day-prop still">
          <g data-part="helmet">
            <circle className="shell" cx={RIDE_HEAD[0]} cy={RIDE_HEAD[1]} r="9.6" />
            <path className="visor" d="M244.5 140.2 H252.3 A9.6 9.6 0 0 1 252.3 145 H244.5 Z" />
          </g>
        </g>

        {/* Things that sit in front of the figure */}
        <g data-prop="bed" data-state="on" className="day-prop">
          <path data-part="blanket" className="cover" d="M212 199.5 V190 Q250 184.5 290 190.5 V199.5 Z" />
          <g className="zz">
            <text x="205" y="178" fontSize="9">
              z
            </text>
            <text x="212" y="167" fontSize="11">
              z
            </text>
            <text x="220" y="154" fontSize="13">
              z
            </text>
          </g>
        </g>
        <g data-prop="pitch" data-state="pre" className="day-prop">
          <circle data-part="ball" className="ball" r="5.5" cx={BALL_REST[0]} cy={BALL_REST[1]} />
        </g>
        </g>
      </svg>

      <p className="label day-label">
        <span className="day-dot" />
        <span data-part="label">Wake up</span>
      </p>
    </div>
  );
}
