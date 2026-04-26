import Link from "next/link";

const cards = [
  { href: "/bank", title: "Open SQB Bank Website", desc: "Public demo site" },
  { href: "/simulator", title: "Open Attack Simulator", desc: "Safe traffic generator" },
  { href: "/soc", title: "Open SafeQB SOC", desc: "Live detection panel" },
  { href: "/bank/admin", title: "Open Bank Admin", desc: "Website operations view" },
  { href: "/soc/log-analyzer", title: "Open Log Analyzer", desc: "Upload Nginx logs" }
];

export default function HomePage() {
  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-7xl">
        <section className="panel-shell overflow-hidden rounded-[2rem] p-8 md:p-12">
          <div className="max-w-3xl">
            <div className="inline-flex rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-xs uppercase tracking-[0.32em] text-cyan-200">
              Safe connected demo
            </div>
            <h1 className="mt-6 text-5xl font-semibold leading-tight text-white md:text-7xl">
              SafeQB - SOC Analytics Platform
            </h1>
            <p className="mt-5 text-lg leading-8 text-slate-300">
              Bank website logs, safe simulated traffic, SOC detection, blocking, and reporting.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {cards.map((card, index) => (
              <Link key={card.href} href={card.href} className="group rounded-3xl border border-white/10 bg-white/5 p-5 transition hover:-translate-y-1 hover:border-cyan-300/40 hover:bg-white/10 hover:shadow-glow">
                <div className="mb-8 flex h-10 w-10 items-center justify-center rounded-2xl bg-cyan-300/10 text-sm font-bold text-cyan-200">{index + 1}</div>
                <div className="text-lg font-semibold text-white">{card.title}</div>
                <div className="mt-2 text-sm text-slate-400">{card.desc}</div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
