// Everything the site says lives here, so updating it means editing one file.
// The page is short on purpose: my name and role, where I've worked, what I've
// built, how I work, how to reach me. Each fact appears once. Details wait
// behind a hover or a tap, so keep each line short and resist adding more.

export const LINKS = {
  email: "vishalypat@gmail.com",
  github: "https://github.com/vishalPatil7",
  linkedin: "https://www.linkedin.com/in/vishal-patil-2a2719101/",
  // The résumé link comes from the environment, so it can change without a
  // code change: VITE_RESUME_URL in .env locally, and in the host's build
  // settings for the deployed site. See .env.example.
  resume: import.meta.env.VITE_RESUME_URL,
};

// Numbered sections. The count shows in each header as [ 02 / 04 ].
export const SECTION_TOTAL = 4;

// The one place the stack is listed: the strip under the headline.
export const STACK = [
  "React",
  "TypeScript",
  "Python",
  "FastAPI",
  "Django",
  "PostgreSQL",
  "Redis",
  "Celery",
  "Docker",
  "GitHub Actions",
  "Node.js",
  "pytest",
];

// The headline: a greeting with my name, then my role. One entry per line on
// screen. A `quiet` line is shown in grey, so the role is what stands out.
export const HEADLINE = [
  { text: "Hello, I am Vishal,", quiet: true },
  { text: "a full-stack developer" },
];

// Shown under the headline.
export const WHERE = "Bangalore, GMT +5:30";

// How I work: one plain sentence. No figures and no examples here; the
// details are for a conversation.
export const HOW_I_WORK = "I try to understand what's happening before I make a change.";

// Projects. The page shows only the names; the story, the diagram and the
// links appear when you select one. Each story says what the project does
// and nothing else. `code` is set only where the repository is public.
export const PROJECTS = [
  {
    id: "sos",
    title: "SOS Emergency Response",
    kind: "Web dashboard + mobile app",
    featured: true,
    figure: "dispatch",
    story:
      "You send an SOS from your phone, and hospitals within 10 km get the alert on a web dashboard. One accepts with a click and sends an ambulance with a live ETA.",
    live: "https://sos-web-five.vercel.app/",
    hint: "You land on the hospital dashboard. Register a hospital and look around.",
  },
  {
    id: "fox",
    title: "FoxMovies",
    kind: "Web app",
    figure: "search",
    story:
      "Tell it what you're in the mood for, in plain words. It asks the Gemini API and comes back with films.",
    live: "https://fox-movies-brown.vercel.app/",
    code: "https://github.com/vishalPatil7/Fox_Movies",
  },
];

// Experience: one plain sentence per job, naming the areas I worked in. No
// lists of fixes, tools or figures.
export const JOBS = [
  {
    company: "InfoHive Technologies",
    role: "Software Developer Intern",
    where: "Belagavi",
    when: "Aug 2026 – now",
    line: "I contribute to security, sign-in and backend improvements on a KPI platform, and to deployment and background processing on a sugarcane procurement platform.",
  },
  {
    company: "Capgemini",
    role: "Senior Analyst (Associate Application Developer)",
    where: "Bangalore",
    when: "Feb 2023 – Dec 2025",
    line: "I built front-end features in React for an enterprise application.",
  },
];
