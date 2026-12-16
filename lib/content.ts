/**
 * All copy lives here. `null` means "Shivam still has to supply this".
 * Missing items stay hidden unless the page is opened with ?draft
 */

export const person = {
  name: "Shivam Mangal",
  email: "shivam2001mangal@gmail.com",
  linkedin: "https://www.linkedin.com/in/shivam-mangal/",
  cv: "/Shivam-Mangal-CV.pdf",
};

export type Segment = "operations" | "supply" | "tech";

export const segments: Record<Segment, { label: string; proof: string[] }> = {
  operations: { label: "Operations", proof: ["months", "team", "customers", "tests", "degree"] },
  supply: { label: "Supply chain", proof: ["stock", "customers", "months", "team", "degree"] },
  tech: { label: "Technology operations", proof: ["tests", "tools", "btech", "months", "team"] },
};

export const proof: Record<string, { figure: string; text: string }> = {
  months: { figure: "41 months", text: "as Operations Manager of an HP Gas distributorship" },
  team: { figure: "7–8 people", text: "supervised across stock, dispatch, cash and service" },
  customers: { figure: "15,000+ customers", text: "served by the distributorship" },
  tests: { figure: "500+ test scenarios and cases", text: "designed and run at Keka" },
  stock: { figure: "Stock control", text: "with the physical count matched to system records" },
  tools: { figure: "Azure DevOps and VSTS", text: "used to track and validate defects" },
  degree: { figure: "PGDM", text: "at IMT Ghaziabad, class of 2028" },
  btech: { figure: "B.Tech", text: "in Computer Science and Communication Engineering, 82.3%" },
};

export type Zone = {
  id: string;
  nav: string;
  /** Edge and centre of the studio backdrop */
  floor: string;
  glow: string;
  ink: string;
  marketing: { concept: string; note: string };
};

const DARK = "#14181b";
const LIGHT = "#f2f4f5";

export const zones: Zone[] = [
  {
    id: "home", nav: "Home", floor: "#0c1418", glow: "#36505c", ink: LIGHT,
    marketing: {
      concept: "Need recognition and positioning",
      note: "The broken chain shows the recruiter's problem before offering anything. The headline then claims one position: the missing link. Their answer to “What are you hiring for?” segments the audience.",
    },
  },
  {
    id: "about", nav: "About", floor: "#b9c0c3", glow: "#e6e9ea", ink: DARK,
    marketing: {
      concept: "Product anatomy",
      note: "The link opens into its parts, the way a product launch shows what is inside. Each part is something the recruiter gets: operations, quality, engineering and management training.",
    },
  },
  {
    id: "experience", nav: "Experience", floor: "#04110e", glow: "#0e3d32", ink: LIGHT,
    marketing: {
      concept: "Reasons to believe",
      note: "A claim about quality is backed by a named employer, a number and named tools. Specific evidence lowers the perceived risk of a wrong hire.",
    },
  },
  {
    id: "hp-gas", nav: "HP Gas", floor: "#050c22", glow: "#1a3878", ink: LIGHT,
    marketing: {
      concept: "Product trial and retention",
      note: "The stock count lets a recruiter sample the work before committing. The work itself is a retention story: customers refilled more often and bought more.",
    },
  },
  {
    id: "skills", nav: "Skills", floor: "#b4bcc0", glow: "#e4e8e9", ink: DARK,
    marketing: {
      concept: "Features to benefits",
      note: "A skill is a feature. Each gear opens to where it was used, which is the part a recruiter can judge. Meshed together, they show the value of the whole.",
    },
  },
  {
    id: "education", nav: "Education", floor: "#0d0808", glow: "#47201a", ink: LIGHT,
    marketing: {
      concept: "Points of parity",
      note: "The PGDM and B.Tech put Shivam in the set recruiters consider. They are stated plainly, because the experience is the point of difference.",
    },
  },
  {
    id: "achievements", nav: "Achievements", floor: "#1a0610", glow: "#6b1a3c", ink: LIGHT,
    marketing: {
      concept: "Brand personality",
      note: "Captaincy adds a human side that a list of duties cannot. It also supports the team leadership claim.",
    },
  },
  {
    id: "interests", nav: "Interests", floor: "#7fa9c2", glow: "#e2eff5", ink: DARK,
    marketing: {
      concept: "Psychographics and relatability",
      note: "Degrees and job titles make candidates look alike. Real photos of how someone spends their time are easier to remember, and they give a recruiter something to open the conversation with.",
    },
  },
  {
    id: "contact", nav: "Contact", floor: "#bfc6c8", glow: "#eceeee", ink: DARK,
    marketing: {
      concept: "Need satisfied, call to action",
      note: "The link locks in and the machine starts: the problem from the first screen is solved. One main action follows, with proof ordered by what the visitor chose at the start.",
    },
  },
];

/** Labels on the opened link, front to back. */
export const anatomy = [
  { title: "Operations", text: "41 months, HP Gas" },
  { title: "Quality", text: "500+ tests, Keka" },
  { title: "Engineering", text: "B.Tech, KIIT" },
  { title: "Management", text: "PGDM, IMT Ghaziabad" },
];

/** Two sentences in Shivam's own words on leaving software for the distributorship. */
export const whyTheMove: string | null = null;

export const hpMetrics: { label: string; value: string | null }[] = [
  { label: "LPG refill frequency", value: null },
  { label: "Safety accessory sales", value: null },
  { label: "Deliveries per day", value: null },
];

export const skills = [
  { id: "stock", name: "Inventory control", proof: "Matched physical stock against system records and maintained the stock registers at HP Gas." },
  { id: "team", name: "Team supervision", proof: "Supervised 7–8 employees at the HP Gas distributorship." },
  { id: "dispatch", name: "Dispatch and service", proof: "Oversaw dispatch and customer service for a distributorship with 15,000+ customers." },
  { id: "cash", name: "Cash management", proof: "Oversaw cash management as Operations Manager." },
  { id: "growth", name: "Customer growth", proof: "Introduced outreach and cross-selling that raised refill frequency and safety accessory sales." },
  { id: "testing", name: "Quality testing", proof: "Designed and ran 500+ test scenarios and cases at Keka, covering functional and regression testing." },
  { id: "defects", name: "Defect tracking", proof: "Tracked and validated defects in Azure DevOps and VSTS." },
];

/** Software, certifications and current PGDM subjects. */
export const learning: string | null = null;

/** Companies allowed in personalised links, e.g. /?for=demo */
export const companies: Record<string, string> = {
  demo: "Demo Company",
};
