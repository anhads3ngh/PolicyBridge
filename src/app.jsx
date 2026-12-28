import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import Papa from "papaparse";
import { sample, reconcile } from "./rules.js";
import "./style.css";
const api = document.body.hasAttribute("data-api");
const money = (n) =>
  n === null
    ? "—"
    : (n / 100).toLocaleString("en-CA", { currency: "CAD", style: "currency" });
function download(csv, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function App() {
  const [rows, setRows] = useState(() => reconcile(sample)),
    [filter, F] = useState("All"),
    [q, Q] = useState(""),
    [sel, S] = useState(2),
    [error, E] = useState(""),
    [name, N] = useState("Sample batch"),
    [busy, B] = useState(false);
  async function load(file) {
    B(true);
    try {
      if (file?.size > 250000) throw Error("Use a file under 250 KB.");
      const csv = file ? await file.text() : sample;
      let next;
      if (api) {
        const res = await fetch("/api/reconcile", {
          method: "POST",
          body: csv,
        });
        next = await res.json();
        if (!res.ok) throw Error(next.error);
      } else next = reconcile(csv);
      setRows(next);
      S(2);
      Q("");
      F("All");
      E("");
      N(file?.name || "Sample batch");
    } catch (e) {
      E(e.message + " Previous results retained.");
    } finally {
      B(false);
    }
  }
  const shown = rows.filter(
    (x) =>
      (filter === "All" || x.status === filter) &&
      (x.policy + " " + x.broker).toLowerCase().includes(q.toLowerCase()),
  );
  const x = shown.find((r) => r.row === sel) || shown[0];
  const matched = rows.filter((r) => r.status === "Matched").length;
  function report() {
    const data = shown.map((r) => ({
      ...r,
      premium: r.premium === null ? "" : r.premium / 100,
      rate: r.rate === null ? "" : r.rate / 100,
      legacy: r.legacy === null ? "" : r.legacy / 100,
      expected: r.expected === null ? "" : r.expected / 100,
      delta: r.delta === null ? "" : r.delta / 100,
    }));
    download(Papa.unparse(data, { escapeFormulae: true }), "review");
  }
  return (
    <>
      <header>
        <div>
          <strong>
            <i>◩</i> PolicyBridge
          </strong>
          <span>MGA Operations</span>
          <small>●　{api ? "Local API" : "Browser demo"}</small>
        </div>
      </header>
      <main>
        <section>
          <div>
            <b>WORKBOOK MIGRATION　 /　 CAD</b>
            <h1>Commission review</h1>
          </div>
          <nav>
            <button onClick={report} disabled={!shown.length}>
              ↓　Export view
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => document.querySelector("#file").click()}
            >
              ↑　Import CSV
            </button>
            <input
              id="file"
              hidden
              type="file"
              accept=".csv"
              onChange={(e) => {
                if (e.target.files[0]) load(e.target.files[0]);
                e.target.value = "";
              }}
            />
          </nav>
        </section>
        {error && <p role="alert">{error}</p>}
        <article>
          <div>
            <label>Policies checked</label>
            <h2>{rows.length}</h2>
          </div>
          <div>
            <label>Matched</label>
            <h2>{matched}</h2>
          </div>
          <div>
            <label>Needs review</label>
            <h2>{rows.length - matched}</h2>
          </div>
          <div>
            <label>Absolute variance¹</label>
            <h2>
              {money(rows.reduce((s, r) => s + Math.abs(r.delta || 0), 0))}
            </h2>
          </div>
        </article>
        <div className="layout">
          <aside>
            <section>
              <strong>{name}</strong>
              <input
                placeholder="Search policy or broker"
                aria-label="Search"
                value={q}
                onChange={(e) => Q(e.target.value)}
              />
            </section>
            <nav>
              {["All", "Variance", "Invalid", "Matched"].map((t) => (
                <button
                  key={t}
                  aria-pressed={filter === t}
                  onClick={() => F(t)}
                >
                  {t}
                </button>
              ))}
            </nav>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "Policy",
                      "Broker",
                      "Workbook",
                      "Calculated",
                      "Status",
                    ].map((t) => (
                      <th key={t}>{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr
                      key={r.row}
                      onClick={() => S(r.row)}
                      className={x === r ? "selected" : ""}
                    >
                      <td>
                        <button onClick={() => S(r.row)}>
                          {r.policy || "Row " + r.row}
                        </button>
                      </td>
                      <td>{r.broker}</td>
                      <td>{money(r.legacy)}</td>
                      <td>{money(r.expected)}</td>
                      <td>
                        <em className={r.status}>{r.status}</em>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!x && <p>No policies match this view.</p>}
          </aside>
          <aside className="detail">
            <b>CALCULATION DETAILS</b>
            {x ? (
              <>
                <h2>{x.policy || "Missing ID"}</h2>
                {x.broker} · Record {x.row - 1}
                {Object.entries({
                  Premium: money(x.premium),
                  "Commission rate": x.rate === null ? "—" : x.rate / 100 + "%",
                  Workbook: money(x.legacy),
                  Calculated: money(x.expected),
                  Difference: money(x.delta),
                }).map(([k, v]) => (
                  <section key={k}>
                    {k}
                    <strong>{v}</strong>
                  </section>
                ))}
                <p className={x.status}>
                  {x.issue ||
                    (x.delta
                      ? "Check the rate and premium against the original workbook before correcting the difference."
                      : "Both amounts agree to the cent.")}
                </p>
                <small>
                  Calculated = premium × rate, rounded half up to cents.
                  Difference = calculated minus workbook.
                </small>
              </>
            ) : (
              <p>Select a policy to inspect it.</p>
            )}
          </aside>
        </div>
        <footer>
          ¹ Excludes invalid records. Use synthetic data only.{" "}
          <button onClick={() => download(sample, "sample")}>
            Download sample
          </button>
          <button disabled={busy} onClick={() => load()}>
            Reset batch
          </button>
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
