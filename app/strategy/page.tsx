import type { Metadata } from "next";
import Link from "next/link";
import { zones } from "@/lib/content";

export const metadata: Metadata = {
  title: "How this site was marketed | Shivam Mangal",
  description: "The segmentation, positioning and marketing mix behind Shivam Mangal's portfolio.",
};

const SEGMENTS = [
  ["FMCG, retail and energy distribution", "Field teams, stock control, dealer networks", "Strongest: 41 months running a distributorship", "Primary"],
  ["E-commerce and logistics", "Last-mile delivery, service levels", "Strong: dispatch and customer service", "Primary"],
  ["Operations roles at technology companies", "Process and systems fluency", "Good: Keka, Azure DevOps, B.Tech", "Secondary"],
  ["Plant operations", "Production planning, lean methods", "Limited: no plant work yet", "Not targeted"],
];

const MIX = [
  ["Product", "Operations experience, team supervision, quality testing and a PGDM in progress."],
  ["Price", "What a recruiter spends: time, an interview slot and the risk of a wrong hire. The site is built to lower all three."],
  ["Place", "This website, LinkedIn, the campus placement cell and a link on the CV."],
  ["Promotion", "Personalised links for target companies and a LinkedIn post."],
  ["People", "Shivam, as the person delivering the service."],
  ["Process", "The CV is one click away on every screen."],
  ["Physical evidence", "Experience is intangible. Working 3D scenes, named employers and real numbers make it visible."],
];

const FUNNEL = [
  ["Attention", "Opening scene and headline", "Visits by source"],
  ["Interest", "“What are you hiring for?”", "Share who choose a segment"],
  ["Desire", "Keka, HP Gas and the stock count", "Share who try the count"],
  ["Action", "Final stop", "Emails, CV downloads, LinkedIn clicks"],
];

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="mt-5 overflow-x-auto">
      <table>
        <thead>
          <tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map(([first, ...rest]) => (
            <tr key={first}>
              <th scope="row">{first}</th>
              {rest.map((cell) => <td key={cell}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Strategy() {
  return (
    <main className="doc">
      <div className="mx-auto max-w-5xl">
        <nav className="flex flex-wrap justify-between gap-4 pb-12">
          <Link href="/" className="font-bold">Shivam Mangal</Link>
          <Link href="/?view=marketing" className="underline underline-offset-4">Open the site with marketing notes on</Link>
        </nav>

        <h1 className="display max-w-4xl text-[clamp(2.2rem,5vw,4.4rem)]">The recruiter is the customer. I&rsquo;m the product.</h1>
        <p className="lead mt-6">
          This portfolio was planned as a marketing problem: who is buying, what they need, and why they should choose me
          over an equally qualified classmate.
        </p>

        <section className="mt-14">
          <h2 className="display">Positioning</h2>
          <blockquote className="mt-5 bg-[#ff4316] p-6 text-[clamp(1.2rem,2.2vw,1.6rem)] leading-snug sm:p-9">
            For recruiters hiring operations and supply chain talent, Shivam Mangal is the PGDM candidate who has already
            run a distribution operation, because Shivam spent 41 months managing stock, dispatch, cash and a team of
            7&ndash;8 for a distributorship serving 15,000+ customers.
          </blockquote>
          <div className="mt-6 grid gap-8 sm:grid-cols-2">
            <div>
              <h3 className="text-lg font-bold">Points of parity</h3>
              <p>A PGDM at IMT Ghaziabad, an engineering degree and work experience. These earn a place on the shortlist.</p>
            </div>
            <div>
              <h3 className="text-lg font-bold">Points of difference</h3>
              <p>Running a physical operation, supervising a team, and having tested software as well. These win the interview.</p>
            </div>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="display">Segmentation and targeting</h2>
          <Table head={["Segment", "What they value", "Fit", "Priority"]} rows={SEGMENTS} />
        </section>

        <section className="mt-14">
          <h2 className="display">The marketing mix</h2>
          <Table head={["Element", "For this product"]} rows={MIX} />
        </section>

        <section className="mt-14">
          <h2 className="display">From first look to first email</h2>
          <p className="mt-3">The AIDA stages, where each happens on the site, and how it can be measured.</p>
          <Table head={["Stage", "On the site", "Measure"]} rows={FUNNEL} />
        </section>

        <section className="mt-14">
          <h2 className="display">The concept behind each stop</h2>
          <Table head={["Section", "Concept", "How it is used"]} rows={zones.map((z) => [z.nav, z.marketing.concept, z.marketing.note])} />
        </section>

        <section className="mt-14">
          <h2 className="display">Why a chain</h2>
          <p className="mt-4 max-w-3xl">
            A supply chain stops at its missing link. That gives the site one picture to carry the whole pitch. The
            recruiter sees the gap first, follows the one orange link through each job and degree, and sees it close the
            gap at the end. Orange is kept for that link and for what can be acted on, so it always points at the product.
          </p>
        </section>
      </div>
    </main>
  );
}
