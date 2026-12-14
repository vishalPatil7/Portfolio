import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { Hero, Nav } from "./components/Hero";
import HowIWork from "./components/HowIWork";
import Projects from "./components/Projects";
import Experience from "./components/Work";
import { Contact, Footer } from "./components/Closing";

// Page order: my name and role, experience, projects, how I work, contact.
// Nothing else.
export default function App() {
  // Eased, inertial scrolling for mouse wheels and trackpads. Touch scrolling
  // stays native, and visitors who ask for reduced motion get the browser default.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const lenis = new Lenis({ lerp: 0.11, anchors: true });
    let frame = requestAnimationFrame(function loop(time) {
      lenis.raf(time);
      frame = requestAnimationFrame(loop);
    });
    return () => {
      cancelAnimationFrame(frame);
      lenis.destroy();
    };
  }, []);

  return (
    // reducedMotion="user": animations are skipped for visitors who ask their OS for less motion.
    <MotionConfig reducedMotion="user">
      <a href="#main" className="skip-link btn-red">
        Skip to content
      </a>
      <Nav />
      <main id="main">
        <Hero />
        <Experience />
        <Projects />
        <HowIWork />
        <Contact />
      </main>
      <Footer />
    </MotionConfig>
  );
}
