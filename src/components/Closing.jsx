import { useCallback, useEffect, useRef } from "react";
import {
  motion,
  useAnimationControls,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { Arrow, SectionHeader } from "./Bits";
import { LINKS } from "../data/profile";

const CONTACT = [
  { label: "Email", value: LINKS.email, href: `mailto:${LINKS.email}` },
  { label: "LinkedIn", value: "Vishal Patil", href: LINKS.linkedin, external: true },
  { label: "GitHub", value: "vishalPatil7", href: LINKS.github, external: true },
  { label: "Résumé", value: "Open the PDF", href: LINKS.resume, external: true },
].filter((item) => item.href); // a row with no link is left out, not shown broken

// [ 04 ] The red card: a two-word heading and the four links.
// It arrives narrower and widens to the same width as the other cards as you scroll.
export function Contact() {
  // The scroll position is read from a wrapper that never changes size, so
  // growing the card can't feed back into its own measurement.
  const track = useRef(null);
  const reduce = useReducedMotion();
  // 0 as the card's top edge enters at the bottom of the screen,
  // 1 once that edge has almost reached the top of it.
  const { scrollYProgress } = useScroll({ target: track, offset: ["start end", "start 0.08"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.8, 1]);

  return (
    <div ref={track}>
      <motion.section
        id="contact"
        aria-labelledby="contact-h"
        className="card red min-h-[82svh] origin-top pt-6"
        style={reduce ? undefined : { scale }}
      >
        <SectionHeader n={4} label="Contact" dark />
        <div className="gutter pb-[12vh] pt-[12vh]">
          <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-[1fr_2fr]">
            <h2 id="contact-h" className="display text-[clamp(2.8rem,5.6vw,5.2rem)]">
              Say hi.
            </h2>
            <ul>
              {CONTACT.map((item) => (
                <li key={item.label} className="border-b border-black/40 first:border-t">
                  <a
                    href={item.href}
                    {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="group grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-baseline gap-4 py-5 md:py-6"
                  >
                    <span className="label">{item.label}</span>
                    <span className="break-words text-[clamp(1.25rem,2.7vw,2.3rem)] leading-tight tracking-[-0.035em] group-hover:underline">
                      {item.value}
                    </span>
                    <Arrow className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    {item.external && <span className="sr-only"> (opens in a new tab)</span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </motion.section>
    </div>
  );
}

// One bounce: push off, three hops that get smaller, settle. Distances are in
// dot-heights, and the squash keeps the dot's base on the ground.
const DOT = {
  rest: { y: "0%", scaleX: 1, scaleY: 1 },
  bounce: {
    y: ["0%", "-190%", "0%", "-85%", "0%", "-28%", "0%"],
    scaleX: [1.2, 0.94, 1.22, 0.97, 1.12, 1, 1],
    scaleY: [0.78, 1.08, 0.76, 1.04, 0.88, 1, 1],
    transition: {
      duration: 1.3,
      times: [0, 0.24, 0.46, 0.62, 0.77, 0.88, 1],
      ease: ["easeOut", "easeIn", "easeOut", "easeIn", "easeOut", "easeIn"],
    },
  },
};

// The name, enormous, with its lower half below the edge of the page. The
// "i" is typed without its dot, and the dot is drawn as its own element so it
// can bounce: once, the first time the name is on screen, and after that only
// when the pointer moves onto the "i".
function Wordmark() {
  const ref = useRef(null);
  const busy = useRef(false);
  const controls = useAnimationControls();
  const reduce = useReducedMotion();
  // Becomes true the first time the name is on screen, and stays true.
  const seen = useInView(ref, { once: true, amount: 0.5 });

  const bounce = useCallback(() => {
    if (reduce || busy.current) return;
    busy.current = true;
    controls.start("bounce").finally(() => {
      busy.current = false;
    });
  }, [controls, reduce]);

  useEffect(() => {
    if (seen) bounce();
  }, [seen, bounce]);

  return (
    // The box ends partway down the letters and hides the rest. The padding
    // above it (cancelled by the margin) is headroom for the dot to jump into.
    <div
      ref={ref}
      className="pointer-events-none -mt-[0.34em] h-[0.76em] overflow-hidden pt-[0.34em] text-[37vw]"
      aria-hidden="true"
    >
      <p className="select-none text-center font-semibold leading-[0.78]">
        <span className="tracking-[-0.075em]">v</span>
        {/* A zero-size anchor sitting on the baseline where the "ı" starts. */}
        <span className="relative inline-block h-0 w-0 align-baseline">
          <span className="wordmark-hit pointer-events-auto" onPointerEnter={bounce} />
          <motion.span
            className="wordmark-dot"
            style={{ originX: 0.5, originY: 1 }}
            variants={DOT}
            initial="rest"
            animate={controls}
          />
        </span>
        <span className="tracking-[-0.075em]">ıshal</span>
      </p>
    </div>
  );
}

// The sign-off: the name, half of it below the page edge.
export function Footer() {
  return (
    <footer className="bg-bg">
      <p className="gutter label py-5 text-muted">© {new Date().getFullYear()} Vishal Patil</p>
      <Wordmark />
    </footer>
  );
}
