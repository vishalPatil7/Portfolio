import { Appear, SectionHeader } from "./Bits";
import { JOBS } from "../data/profile";

// [ 01 ] Experience: the heading on the left, the two jobs on the right.
// It is the first card after the hero, so it is the one with the red glow
// along its top edge.
export default function Experience() {
  return (
    <section id="experience" aria-labelledby="exp-h" className="card glow z-10 pt-6">
      <SectionHeader n={1} label="Professional experience" />
      <div className="gutter grid grid-cols-1 gap-x-10 gap-y-12 pb-[16vh] pt-[14vh] md:grid-cols-[1fr_2fr]">
        <Appear>
          <h2 id="exp-h" className="text-[clamp(1.8rem,3vw,2.7rem)] leading-[1.05] tracking-[-0.035em]">
            Experience
          </h2>
        </Appear>

        <div>
          {JOBS.map((job, i) => (
            <Appear key={job.company} delay={i * 0.08} className={`border-t border-line pt-5 ${i ? "mt-12" : ""}`}>
              <p className="label text-muted">
                {job.when} · {job.where}
              </p>
              <h3 className="mt-3 text-2xl tracking-[-0.02em]">{job.company}</h3>
              <p className="text-muted">{job.role}</p>

              <p className="mt-4 max-w-xl text-[1.02rem] leading-relaxed">{job.line}</p>
            </Appear>
          ))}
        </div>
      </div>
    </section>
  );
}
