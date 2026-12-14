import { motion } from "framer-motion";
import { SECTION_TOTAL, STACK } from "../data/profile";

const two = (n) => String(n).padStart(2, "0");
const EASE = [0.2, 0.8, 0.2, 1];

// Arrow used on buttons and links.
export function Arrow({ className = "h-3 w-3" }) {
  return (
    <svg viewBox="0 0 12 12" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <path d="M2.5 9.5 9.5 2.5M4 2.5h5.5V8" />
    </svg>
  );
}

// A link that opens in a new tab, with the arrow and a note for screen readers.
export function OutLink({ href, className = "", children }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {children}
      <Arrow />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

// Fades and lifts its children into place the first time they scroll into view.
export function Appear({ className = "", delay = 0, children }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

// Hairline, section number and label: "[ 01 / 04 ]   HOW I WORK".
export function SectionHeader({ n, label, dark = false, className = "" }) {
  return (
    <div className={`gutter ${className}`}>
      <div
        className={`label grid grid-cols-[6rem_1fr] border-t pt-4 md:grid-cols-4 ${
          dark ? "border-black/40 text-black/70" : "border-line text-muted"
        }`}
      >
        <span>
          [ {two(n)} / {two(SECTION_TOTAL)} ]
        </span>
        <span>{label}</span>
      </div>
    </div>
  );
}

// The stack, scrolling sideways under the hero.
export function StackMarquee() {
  const strip = (
    <ul className="flex shrink-0 items-center">
      {STACK.map((name) => (
        <li key={name} className="px-[2.6vw] text-[clamp(0.95rem,1.25vw,1.15rem)] font-medium tracking-tight text-text/90">
          {name}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      <div className="marquee-track">
        {strip}
        <div aria-hidden="true" className="flex shrink-0">
          {strip}
        </div>
      </div>
    </div>
  );
}
