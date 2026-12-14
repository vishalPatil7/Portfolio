import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Appear, OutLink, SectionHeader } from "./Bits";
import { PROJECTS } from "../data/profile";
import foxStill from "../assets/images/foxmovies-search.webp";
import foxMp4 from "../assets/video/foxmovies-search.mp4";
import foxWebm from "../assets/video/foxmovies-search.webm";

// ---- What each project shows. SOS has a diagram drawn in SVG (motion and
// colours: .pfig in index.css). FoxMovies has a short screen recording of a
// real search on the live site, with its diagram kept as the stand-in if the
// recording can't play.

// Screen recordings, by project id.
const CLIPS = {
  fox: {
    mp4: foxMp4,
    webm: foxWebm,
    still: foxStill,
    label:
      "Screen recording of FoxMovies: typing \"a man keeps reliving the same day over and over\" into the search box and getting Groundhog Day back.",
  },
};

// A silent, looping recording. It only plays while its project is the one
// selected, and starts from the beginning each time. Nothing is downloaded
// until then. Visitors who ask for less motion get the still with a play button.
function Clip({ clip, playing, fallback }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (playing && !reduce) {
      video.play().catch(() => {});
    } else {
      video.pause();
      video.currentTime = 0;
    }
  }, [playing, reduce]);

  if (broken) return fallback;
  return (
    <video
      ref={ref}
      className="block aspect-[400/230] w-full bg-[#0b0b0b] object-cover"
      muted
      loop
      playsInline
      preload="none"
      poster={clip.still}
      controls={Boolean(reduce)}
      aria-label={clip.label}
    >
      <source src={clip.mp4} type="video/mp4" />
      {/* If neither file can be played, the error lands on the last source. */}
      <source src={clip.webm} type="video/webm" onError={() => setBroken(true)} />
    </video>
  );
}

function Grid({ id }) {
  return (
    <>
      <defs>
        <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="400" height="230" fill="#0b0b0b" />
      <rect width="400" height="230" fill={`url(#${id})`} />
    </>
  );
}

// An SOS in the middle, a 10 km ring, three hospitals inside it.
function Dispatch() {
  const hospitals = [
    { x: 112, y: 70 },
    { x: 296, y: 84 },
    { x: 262, y: 168 },
  ];
  return (
    <svg viewBox="0 0 400 230" role="img" aria-label="Sketch: an SOS alert reaching three hospitals inside a 10 km ring" className="pfig">
      <Grid id="pg-dispatch" />
      <circle cx="200" cy="112" r="92" fill="none" stroke="var(--muted)" strokeWidth="1" strokeDasharray="2 5" />
      <text x="200" y="14" textAnchor="middle">
        10 km
      </text>
      {hospitals.map((h) => (
        <line key={h.x} className="pfig-flow" x1="200" y1="112" x2={h.x} y2={h.y} />
      ))}
      <circle className="pfig-ping" cx="200" cy="112" r="9" />
      <circle className="pfig-ping late" cx="200" cy="112" r="9" />
      <circle cx="200" cy="112" r="9" fill="var(--accent)" />
      <text className="strong" x="200" y="138" textAnchor="middle">
        SOS
      </text>
      {hospitals.map((h) => (
        <g key={h.x}>
          <rect x={h.x - 8} y={h.y - 8} width="16" height="16" fill="#0b0b0b" stroke="var(--text)" strokeWidth="1.1" />
          <path d={`M${h.x - 4} ${h.y}h8M${h.x} ${h.y - 4}v8`} stroke="var(--text)" strokeWidth="1.3" />
        </g>
      ))}
      <text x="16" y="216">
        SOS → accept → ambulance
      </text>
    </svg>
  );
}

// A request in plain words going in, a row of films coming out.
function Search() {
  return (
    <svg viewBox="0 0 400 230" role="img" aria-label="Sketch: a plain-language film request turning into a row of results" className="pfig">
      <Grid id="pg-search" />
      <rect x="30" y="30" width="340" height="36" rx="18" fill="#111" stroke="var(--text)" strokeWidth="1.1" />
      <text className="strong" x="50" y="52" style={{ textTransform: "none", letterSpacing: "0.02em" }}>
        something funny for a rainy Sunday
      </text>
      <line className="pfig-flow" x1="200" y1="70" x2="200" y2="104" />
      <text x="210" y="92">
        Gemini API
      </text>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} className="pfig-card" style={{ animationDelay: `${i * 0.18}s` }}>
          <rect x={30 + i * 88} y="110" width="76" height="80" />
          <line x1={38 + i * 88} y1="176" x2={84 + i * 88} y2="176" stroke="var(--text)" strokeWidth="1.1" />
          <line x1={38 + i * 88} y1="182" x2={66 + i * 88} y2="182" stroke="var(--text)" strokeWidth="1.1" opacity="0.5" />
        </g>
      ))}
      <text x="16" y="216">
        Ask in plain words
      </text>
      <text x="384" y="216" textAnchor="end">
        React + Express
      </text>
    </svg>
  );
}

const FIGURES = { dispatch: Dispatch, search: Search };

const linkClass =
  "flex items-center gap-2 border-b border-white/40 pb-0.5 transition-colors hover:border-accent hover:text-accent";

// [ 02 ] Projects. The page shows the names; selecting one shows its diagram,
// description and links beside it.
// - Mouse: point at a name or click it.
// - Touch: tap a name.
// - Keyboard: every name is a Tab stop. Enter or Space selects it, the arrow
//   keys move between names and select as they go, and Tab carries on into
//   the open panel's links.
export default function Projects() {
  const [active, setActive] = useState(0);
  const tabs = useRef([]);
  const timer = useRef(0);

  // Pointing at a name selects it after a short pause, so crossing a name on
  // the way to the panel doesn't switch what you were about to click.
  const hover = (i) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setActive(i), 90);
  };
  const pick = (i) => {
    clearTimeout(timer.current);
    setActive(i);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const onKeyDown = (event) => {
    const last = PROJECTS.length - 1;
    const next = {
      ArrowDown: active === last ? 0 : active + 1,
      ArrowUp: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    pick(next);
    tabs.current[next]?.focus();
  };

  return (
    <section id="projects" aria-labelledby="projects-h" className="card line pt-6">
      <SectionHeader n={2} label="Projects" />
      <div className="gutter pb-[14vh] pt-[10vh]">
        <h2 id="projects-h" className="sr-only">
          Projects
        </h2>
        <p id="projects-hint" className="label flex items-center gap-2 text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
          Select a project
        </p>

        <div className="mt-8 grid grid-cols-1 items-start gap-x-16 gap-y-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Appear>
            <div
              role="tablist"
              aria-label="Projects"
              aria-describedby="projects-hint"
              aria-orientation="vertical"
              onKeyDown={onKeyDown}
              onMouseLeave={() => clearTimeout(timer.current)}
            >
              {PROJECTS.map((item, i) => {
                const on = i === active;
                return (
                  <button
                    key={item.id}
                    ref={(el) => (tabs.current[i] = el)}
                    type="button"
                    role="tab"
                    id={`tab-${item.id}`}
                    aria-selected={on}
                    aria-controls={`panel-${item.id}`}
                    onClick={() => pick(i)}
                    onMouseEnter={() => hover(i)}
                    className={`proj-tab grid w-full grid-cols-[2.25rem_minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-line py-6 text-left first:border-t md:grid-cols-[4rem_minmax(0,1fr)_auto] md:py-8 ${
                      on ? "is-on" : ""
                    }`}
                  >
                    <span className="proj-n label" aria-hidden="true">
                      0{i + 1}
                    </span>
                    <span className="display pb-[0.08em] text-[clamp(2rem,4.6vw,4.2rem)]">{item.title}</span>
                    <span className="proj-arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                );
              })}
            </div>
          </Appear>

          {/* Every panel sits in the same grid cell, so the height never jumps when you switch. */}
          <Appear delay={0.12} className="grid">
            {PROJECTS.map((item, i) => {
              const Figure = FIGURES[item.figure];
              return (
                <div
                  key={item.id}
                  role="tabpanel"
                  id={`panel-${item.id}`}
                  aria-labelledby={`tab-${item.id}`}
                  tabIndex={0}
                  className={`proj-panel col-start-1 row-start-1 ${i === active ? "is-on" : ""}`}
                >
                  <div className="overflow-hidden rounded-2xl border border-white/15 shadow-[0_0_90px_rgba(255,75,62,0.16)]">
                    {CLIPS[item.id] ? (
                      <Clip clip={CLIPS[item.id]} playing={i === active} fallback={<Figure />} />
                    ) : (
                      <Figure />
                    )}
                  </div>
                  <ul className="mt-6 flex flex-wrap items-center gap-2">
                    {item.featured && (
                      <li className="flex">
                        <span className="tag">Featured</span>
                      </li>
                    )}
                    {[item.kind, ...(item.notes ?? [])].map((note) => (
                      <li key={note} className="chip">
                        {note}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-4 max-w-xl text-[1.12rem] leading-snug tracking-[-0.01em]">{item.story}</p>
                  <p className="label mt-7 flex flex-wrap gap-x-6 gap-y-3">
                    <OutLink href={item.live} className={linkClass}>
                      Live demo
                    </OutLink>
                    {item.code && (
                      <OutLink href={item.code} className={linkClass}>
                        Source code
                      </OutLink>
                    )}
                  </p>
                  {item.hint && <p className="label mt-4 max-w-xs text-muted">{item.hint}</p>}
                </div>
              );
            })}
          </Appear>
        </div>
      </div>
    </section>
  );
}
