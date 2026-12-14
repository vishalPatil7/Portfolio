import { Appear, SectionHeader } from "./Bits";
import { HOW_I_WORK } from "../data/profile";

// [ 03 ] How I work: the heading on the left, one sentence on the right.
export default function HowIWork() {
  return (
    <section id="how-i-work" aria-labelledby="how-h" className="card raised pt-6">
      <SectionHeader n={3} label="How I work" />
      <div className="gutter grid grid-cols-1 gap-x-10 gap-y-10 pb-[16vh] pt-[14vh] md:grid-cols-[1fr_2fr]">
        <Appear>
          <h2 id="how-h" className="text-[clamp(1.8rem,3vw,2.7rem)] leading-[1.05] tracking-[-0.035em]">
            How I work
          </h2>
        </Appear>
        <Appear delay={0.1}>
          <p className="max-w-[26ch] text-[clamp(1.35rem,2.1vw,1.85rem)] font-medium leading-[1.25] tracking-[-0.02em]">
            {HOW_I_WORK}
          </p>
        </Appear>
      </div>
    </section>
  );
}
