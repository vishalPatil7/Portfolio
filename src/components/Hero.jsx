import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { StackMarquee } from "./Bits";
import DayLoop from "./DayLoop";
import { HEADLINE, WHERE } from "../data/profile";

const EASE = [0.2, 0.8, 0.2, 1];

// The mark: a lowercase "v" and a red dot, the same one the browser tab shows.
function Mark() {
  return (
    <svg viewBox="0 0 34 34" className="mark h-7 w-7" aria-hidden="true">
      <path d="M2 8h6.4l5.1 13.4L18.6 8H25l-7.9 18h-7.2z" fill="currentColor" />
      <circle className="mark-dot" cx="29.4" cy="23" r="3" fill="var(--accent)" />
    </svg>
  );
}

// The sections the header links to, by the id each one has on the page.
const SECTIONS = [
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "how-i-work", label: "How I work" },
  { id: "contact", label: "Contact" },
];

// How far down the page counts as "scrolled", in pixels.
const SCROLLED_AT = 30;

// The header stays at the top of the screen. At the very top of the page it is
// only the mark and the contact button, with no border. Once you scroll, it
// becomes a bordered card with the section links in it, and narrows around
// them as you go. The link for the section you are reading is lit.
export function Nav() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  // 0 until the card appears, 1 once you are 320px further down. The
  // stylesheet turns this into the card's width (see .topbar-card).
  const narrow = useTransform(scrollY, [SCROLLED_AT, SCROLLED_AT + 320], [0, 1], { clamp: true });

  const [scrolled, setScrolled] = useState(false);
  const [current, setCurrent] = useState("");
  const read = () => {
    setScrolled(window.scrollY > SCROLLED_AT);
    // The current section is the last one whose top has passed 40% of the
    // way down the screen.
    const line = window.innerHeight * 0.4;
    let found = "";
    SECTIONS.forEach(({ id }) => {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top <= line) found = id;
    });
    setCurrent(found);
  };
  useMotionValueEvent(scrollY, "change", read);
  // Also once on arrival, in case the page opens part-way down.
  useEffect(read, []);

  return (
    <header className="topbar">
      <motion.nav
        aria-label="Main"
        className="topbar-card"
        data-scrolled={scrolled ? "" : undefined}
        style={reduce ? undefined : { "--narrow": narrow }}
      >
        <a href="#top" aria-label="Vishal Patil, back to top" className="mark-link">
          <Mark />
        </a>
        <ul className="topbar-links label">
          {SECTIONS.map(({ id, label }) => (
            <li key={id}>
              <a href={`#${id}`} aria-current={current === id ? "true" : undefined}>
                {label}
              </a>
            </li>
          ))}
        </ul>
      </motion.nav>
    </header>
  );
}

export function Hero() {
  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col overflow-hidden">
      {/* The backdrop: a small figure going through my working day, on a loop.
          It fills whatever height is left above the name. */}
      <motion.div
        className="relative mt-16 min-h-[11rem] flex-1"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.4, ease: EASE }}
      >
        <DayLoop />
      </motion.div>

      <div className="gutter relative pb-[7vh] pt-7 text-center">
        <motion.h1
          className="display grad-text pb-[0.16em] text-[clamp(2.3rem,7.6vw,8.2rem)]"
          initial={{ opacity: 0, y: 40, filter: "blur(12px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 1.1, delay: 0.25, ease: EASE }}
        >
          {HEADLINE.map((line) => (
            <span key={line.text} className={`block ${line.quiet ? "text-muted" : ""}`}>
              {line.text}{" "}
            </span>
          ))}
        </motion.h1>
        <motion.p
          className="label mt-5 text-muted"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 0.8 }}
        >
          {WHERE}
        </motion.p>
      </div>

      <motion.div
        className="relative pb-7"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.9 }}
      >
        <p className="label mb-5 text-center text-muted">My stack</p>
        <StackMarquee />
      </motion.div>
    </section>
  );
}
