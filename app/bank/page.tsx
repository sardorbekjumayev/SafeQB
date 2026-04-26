"use client";

import { useState } from "react";

type ApiResult = {
  label: string;
  status: number;
  size?: number;
  message?: string;
  adminArea?: { title: string; widgets: string[]; note: string } | null;
};

async function readResponse(response: Response) {
  const data = await response.json().catch(() => ({}));
  return {
    status: response.status,
    size: data.responseSize as number | undefined,
    message: data.message as string | undefined,
    adminArea: data.adminArea as ApiResult["adminArea"]
  };
}

export default function BankPage() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [search, setSearch] = useState("");
  const [activity, setActivity] = useState<ApiResult[]>([]);
  const [adminArea, setAdminArea] = useState<ApiResult["adminArea"]>(null);

  async function record(label: string, request: Promise<Response>) {
    const response = await request;
    const result = await readResponse(response);
    if (label === "Login") setAdminArea(result.adminArea ?? null);
    setActivity((current) => [{ label, ...result }, ...current].slice(0, 8));
  }

  return (
    <main className="min-h-screen bg-[#f7fbff] text-slate-950">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <a href="/" className="text-2xl font-bold text-blue-700">SQB Bank</a>
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            {["Home", "Cards", "Loans", "Deposits", "Business", "Login"].map((item) => (
              <a key={item} href="#services" className="hover:text-blue-700">{item}</a>
            ))}
          </nav>
          <a href="/bank/admin" className="rounded-full border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">Admin</a>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,197,94,0.18),transparent_30%),radial-gradient(circle_at_80%_10%,rgba(37,99,235,0.18),transparent_32%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-6 py-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="flex flex-col justify-center">
            <div className="mb-4 inline-flex w-fit rounded-full bg-emerald-100 px-4 py-2 text-sm font-semibold text-emerald-700">SQB Digital Bank Demo</div>
            <h1 className="max-w-2xl text-5xl font-bold tracking-tight text-slate-950 md:text-6xl">Raqamli banking xizmatlari</h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-slate-600">Fast banking surfaces for cards, loans, deposits, and business operations.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#login" className="rounded-full bg-blue-700 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-700/20 hover:bg-blue-800">Login</a>
              <a href="#demo" className="rounded-full border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700">Demo APIs</a>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white bg-white/80 p-5 shadow-2xl shadow-blue-900/10">
            <div className="rounded-[1.5rem] bg-gradient-to-br from-blue-700 via-blue-600 to-emerald-500 p-6 text-white">
              <div className="text-sm uppercase tracking-[0.22em] text-white/70">Digital card</div>
              <div className="mt-10 text-3xl font-semibold">SQB Premium</div>
              <div className="mt-8 grid grid-cols-4 gap-2 text-2xl tracking-[0.25em]">
                <span>4589</span><span>****</span><span>****</span><span>2210</span>
              </div>
              <div className="mt-8 flex justify-between text-sm text-white/80">
                <span>Demo Client</span>
                <span>12/29</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="services" className="mx-auto grid max-w-7xl gap-4 px-6 py-8 md:grid-cols-4">
        {["Mobile Banking", "Kreditlar", "Kartalar", "Biznes Banking"].map((item, index) => (
          <div key={item} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
            <div className="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-lg font-bold text-blue-700">{index + 1}</div>
            <div className="text-lg font-semibold">{item}</div>
            <div className="mt-2 text-sm text-slate-500">Demo service card</div>
          </div>
        ))}
      </section>

      <section id="demo" className="mx-auto grid max-w-7xl gap-6 px-6 py-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div id="login" className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Login</div>
          <div className="mt-4 space-y-3">
            <input value={login} onChange={(event) => setLogin(event.target.value)} placeholder="phone/login" className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500" />
            <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="password" type="password" className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500" />
            <button onClick={() => record("Login", fetch("/api/bank/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ login, password }) }))} className="w-full rounded-2xl bg-blue-700 px-4 py-3 font-semibold text-white hover:bg-blue-800">Login</button>
          </div>
          {adminArea ? (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="font-semibold text-emerald-800">{adminArea.title}</div>
              <div className="mt-3 grid gap-2 text-sm text-emerald-900">
                {adminArea.widgets.map((widget) => <span key={widget} className="rounded-xl bg-white px-3 py-2">{widget}</span>)}
              </div>
              <div className="mt-3 text-xs text-emerald-700">{adminArea.note}</div>
            </div>
          ) : null}
        </div>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-700">Demo Requests</div>
              <div className="mt-1 text-sm text-slate-500">Generates safe website logs</div>
            </div>
            <a href="/soc" className="rounded-full border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">Open SOC</a>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto]">
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Customer search" className="rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500" />
            <button onClick={() => record("Search", fetch(`/api/bank/customer-search?q=${encodeURIComponent(search || "demo")}`))} className="rounded-2xl bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700">Search</button>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <button onClick={() => record("Export Clients", fetch("/api/bank/clients-export"))} className="rounded-2xl border border-slate-200 px-4 py-3 font-semibold hover:border-blue-300 hover:text-blue-700">Export Clients</button>
            <button onClick={() => record("Export Transactions", fetch("/api/bank/transactions-export"))} className="rounded-2xl border border-slate-200 px-4 py-3 font-semibold hover:border-blue-300 hover:text-blue-700">Export Transactions</button>
            <button onClick={() => record("Accounts List", fetch("/api/bank/accounts-list"))} className="rounded-2xl border border-slate-200 px-4 py-3 font-semibold hover:border-blue-300 hover:text-blue-700">Accounts List</button>
          </div>

          <div className="mt-5 rounded-2xl bg-slate-50 p-4">
            <div className="text-sm font-semibold text-slate-700">Recent responses</div>
            <div className="mt-3 space-y-2">
              {activity.length === 0 ? <div className="text-sm text-slate-500">No demo requests yet.</div> : activity.map((item, index) => (
                <div key={`${item.label}-${index}`} className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-sm">
                  <span>{item.label}</span>
                  <span className={item.status >= 400 ? "font-semibold text-red-600" : "font-semibold text-emerald-600"}>{item.status} - {item.size ?? 0} B</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
