"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { hpMetrics, learning, person, proof, segments, skills, whyTheMove, zones, type Segment } from "@/lib/content";
import { goToPhoto, photos, thumb } from "@/lib/interests";
import { setUI, useUI } from "@/lib/store";

/** Something Shivam still has to supply. Only visible with ?draft in the address. */
function Gap({ children }: { children: ReactNode }) {
  return useUI((s) => s.draft) ? <span className="gap-mark">{children}</span> : null;
}

/** One stop on the journey. Each child is a beat: a screen of text that holds still while the 3D plays. */
function Stop({ index, beats, className = "" }: { index: number; beats: ReactNode[]; className?: string }) {
  const zone = zones[index];
  const active = useUI((s) => s.active);
  const marketing = useUI((s) => s.marketing);
  return (
    <>
      <section
        id={zone.id}
        data-stop={index}
        data-active={active === index}
        className={`stop ${className}`}
        style={{ "--floor": zone.floor, "--ink": zone.ink } as CSSProperties}
      >
        <div className="stop-view" aria-hidden="true" />
        {beats.map((beat, i) => (
          <div className="beat" key={i}>
            <div className="panel">
              {beat}
              {marketing && i === beats.length - 1 && (
                <aside className="note" aria-label="Marketing note">
                  <strong>{zone.marketing.concept}.</strong> {zone.marketing.note}
                </aside>
              )}
            </div>
          </div>
        ))}
      </section>
      {index < zones.length - 1 && <div className="gap" aria-hidden="true" />}
    </>
  );
}

function mailto(segment: Segment) {
  const subject = encodeURIComponent(`${segments[segment].label} internship`);
  return `mailto:${person.email}?subject=${subject}&body=${encodeURIComponent("Hi Shivam,\n\n")}`;
}

function Home() {
  const segment = useUI((s) => s.segment);
  const lead = proof[segments[segment].proof[0]];
  return (
    <Stop
      index={0}
      className="stop-home"
      beats={[
        <div key="a">
          <h1 className="display text-[clamp(2.7rem,min(6.4vw,11vh),6.6rem)]">Your supply chain is missing a link.</h1>
          <div className="mt-6 grid gap-x-16 gap-y-6 lg:grid-cols-[1.1fr_1fr]">
            <p className="lead">
              I&rsquo;m Shivam Mangal. I spent 41 months running operations at an HP Gas distributorship serving 15,000+
              customers. Now I&rsquo;m a PGDM student at IMT Ghaziabad, looking for a summer internship.
            </p>
            <div>
              <fieldset>
                <legend className="mb-2 font-semibold">What are you hiring for?</legend>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(segments) as Segment[]).map((id) => (
                    <label key={id} className="choice">
                      <input type="radio" name="segment" checked={segment === id} onChange={() => setUI({ segment: id })} />
                      {segments[id].label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <p className="mt-3" aria-live="polite">
                <strong>{lead.figure}</strong> {lead.text}.
              </p>
            </div>
          </div>
        </div>,
      ]}
    />
  );
}

function About() {
  return (
    <Stop
      index={1}
      beats={[
        <div key="a">
          <h2 className="display h2">Here&rsquo;s what I&rsquo;m made of.</h2>
          <div className="prose">
            <p>
              I&rsquo;m an engineer who went into distribution. I studied computer science and communication engineering,
              then tested HR software for five months. After that I spent 41 months managing an LPG distributorship.
            </p>
            {whyTheMove ? <p>{whyTheMove}</p> : <Gap>Why I made that move: two sentences from Shivam</Gap>}
            <p>Now I&rsquo;m at IMT Ghaziabad, building a career in operations and supply chain.</p>
          </div>
        </div>,
      ]}
    />
  );
}

function Keka() {
  return (
    <Stop
      index={2}
      beats={[
        <div key="a">
          <h2 className="display h2">Find the problem before the customer does.</h2>
          <p className="role">
            <strong>Quality Analyst, Keka HR Technologies</strong>
            <br />
            May to October 2022
          </p>
          <div className="prose">
            <p>
              Keka makes cloud-based HR software. I designed and ran <strong>500+ test scenarios and cases</strong>,
              covering functional and regression testing.
            </p>
            <p>
              I tracked defects in Azure DevOps and VSTS, and tested third-party integrations, including the Razorpay
              payment gateway.
            </p>
          </div>
        </div>,
      ]}
    />
  );
}

function StockCount() {
  const [answer, setAnswer] = useState<number | null>(null);
  return (
    <div>
      <h3 className="display h2">The register says 24. Count the yard.</h3>
      <p className="prose">
        Matching physical stock to system records was part of my job. Here&rsquo;s a ten-second version of it.
      </p>
      <div className="mt-6 flex gap-3">
        {[22, 23, 24].map((n) => (
          <button
            key={n}
            type="button"
            className="btn btn-line min-w-20 text-xl tabular-nums"
            aria-pressed={answer === n}
            onClick={() => {
              setAnswer(n);
              if (n === 23) setUI({ countSolved: true });
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <p className="mt-5 min-h-[4.6rem] max-w-md" aria-live="polite">
        {answer === null
          ? "An illustration, not real stock data."
          : answer === 23
            ? "23. One was missing, and you found it before dispatch did. That’s stock reconciliation."
            : "Look again. The yard doesn’t match the register."}
      </p>
    </div>
  );
}

function HpGas() {
  const draft = useUI((s) => s.draft);
  const metrics = hpMetrics.filter((m) => draft || m.value);
  return (
    <Stop
      index={3}
      beats={[
        <div key="a">
          <h2 className="display h2">15,000+ customers depended on this chain.</h2>
          <p className="role">
            <strong>Operations Manager, HP Gas Agency</strong>
            <br />
            November 2022 to March 2026
          </p>
          <dl className="facts">
            <div>
              <dt>Operations</dt>
              <dd>I ran inventory, dispatch, cash and customer service for an authorised HP Gas distributorship.</dd>
            </div>
            <div>
              <dt>Team</dt>
              <dd>I supervised 7&ndash;8 employees across all four areas.</dd>
            </div>
            <div>
              <dt>Growth</dt>
              <dd>
                I introduced customer outreach and cross-selling. Refills became more frequent and safety accessory sales
                went up.
              </dd>
            </div>
            {metrics.length > 0 && (
              <div>
                <dt>Results</dt>
                <dd className="flex flex-wrap gap-x-3 gap-y-2">
                  {metrics.map((m) =>
                    m.value ? (
                      <span key={m.label}>{m.label}: <strong>{m.value}</strong></span>
                    ) : (
                      <Gap key={m.label}>{m.label}: XX</Gap>
                    ),
                  )}
                </dd>
              </div>
            )}
          </dl>
        </div>,
        <StockCount key="b" />,
      ]}
    />
  );
}

function Skills() {
  const selected = useUI((s) => s.skill);
  return (
    <Stop
      index={4}
      beats={[
        <div key="a">
          <h2 className="display h2">Every gear here has done real work.</h2>
          <ul className="skills">
            {skills.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  aria-expanded={selected === i}
                  aria-controls={`proof-${s.id}`}
                  onClick={() => setUI({ skill: i })}
                >
                  {s.name}
                </button>
                <p id={`proof-${s.id}`} hidden={selected !== i}>{s.proof}</p>
              </li>
            ))}
          </ul>
          {learning ? <p>Adding next: {learning}.</p> : <Gap>Adding next: software, certifications and PGDM subjects</Gap>}
        </div>,
      ]}
    />
  );
}

function Education() {
  return (
    <Stop
      index={5}
      beats={[
        <div key="a">
          <h2 className="display h2">Still in the fire.</h2>
          <dl className="facts facts-big">
            <div>
              <dt>PGDM, Dual Country Program</dt>
              <dd>IMT Ghaziabad, class of 2028</dd>
            </div>
            <div>
              <dt>B.Tech, Computer Science and Communication Engineering</dt>
              <dd>Kalinga Institute of Industrial Technology, 2022, with 82.3%</dd>
            </div>
          </dl>
        </div>,
      ]}
    />
  );
}

function Achievements() {
  return (
    <Stop
      index={6}
      beats={[
        <div key="a">
          <h2 className="display h2">Captain first, manager later.</h2>
          <div className="prose">
            <p>
              I captained my kho-kho team at national and state-level tournaments, and was part of the team that{" "}
              <strong>won the DAV National Kho-Kho Tournament</strong>.
            </p>
            <p>At KIIT, I was on the winning team at the KIITFest Dance Competition.</p>
          </div>
        </div>,
      ]}
    />
  );
}

function Interests() {
  const current = useUI((s) => s.photo);
  const paused = useUI((s) => s.videoPaused);
  return (
    <Stop
      index={7}
      className="stop-photos"
      beats={[
        <div key="a">
          <h2 className="display h2">Off shift, I go up.</h2>
          <dl className="facts">
            <div>
              <dt>Paragliding</dt>
              <dd>Helmet, harness and a camera in hand.</dd>
            </div>
            <div>
              <dt>Trekking</dt>
              <dd>A full pack and a long way up.</dd>
            </div>
          </dl>
          <ul className="thumbs">
            {photos.map((p, i) => (
              <li key={p.id}>
                <button type="button" aria-label={`Show ${p.label}`} aria-pressed={current === i} onClick={() => goToPhoto(i)}>
                  {/* Already sized for this spot, so no image optimiser needed */}
                  <img src={thumb(p)} alt={p.alt} width={200} height={200} loading="lazy" />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex min-h-11 items-center gap-4">
            {photos[current].label}
            {photos[current].video && (
              <button type="button" className="underline underline-offset-4" onClick={() => setUI({ videoPaused: !paused })}>
                {paused ? "Play video" : "Pause video"}
              </button>
            )}
          </p>
        </div>,
      ]}
    />
  );
}

function Contact() {
  const segment = useUI((s) => s.segment);
  const company = useUI((s) => s.company);
  const marketing = useUI((s) => s.marketing);
  return (
    <Stop
      index={8}
      className="stop-last"
      beats={[
        <div key="a">
          <h2 className="display h2">{company ? `${company}, let’s connect.` : "Let’s connect."}</h2>
          <p className="lead mt-4">I&rsquo;m looking for a summer internship in operations or supply chain.</p>
          <ul className="proofs">
            {segments[segment].proof.map((key) => (
              <li key={key}>
                <strong>{proof[key].figure}</strong> {proof[key].text}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a className="btn btn-solid" href={mailto(segment)}>Email Shivam</a>
            <a className="btn btn-line" href={person.cv} download>Download CV</a>
            <a className="btn btn-line" href={person.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
          </div>
          <p className="mt-2 select-all">{person.email}</p>
          <footer className="mt-5 text-[.95rem]">
            <label className="flex w-fit cursor-pointer items-center gap-2 py-1">
              <input
                type="checkbox"
                className="size-4 accent-[#14181b]"
                checked={marketing}
                onChange={(e) => setUI({ marketing: e.target.checked })}
              />
              Show the marketing concept behind each section
            </label>
            <p className="mt-1">
              <Link href="/strategy" className="underline underline-offset-4">How this site was marketed</Link>
            </p>
            <p className="mt-1">Independent student project, not affiliated with HP Gas or Keka.</p>
          </footer>
        </div>,
      ]}
    />
  );
}

export function Sections() {
  return (
    <main className="site-main">
      <Home />
      <About />
      <Keka />
      <HpGas />
      <Skills />
      <Education />
      <Achievements />
      <Interests />
      <Contact />
    </main>
  );
}
