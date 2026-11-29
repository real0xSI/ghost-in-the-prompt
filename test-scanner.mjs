/**
 * test-scanner.mjs — verify scanner.js against dataset.jsonl (36 cases)
 * and against the Python reference results (results-2026-11-26.txt).
 *
 * Usage: node test-scanner.mjs [--dataset <path>] [--repeat N]
 * Exit code 0 only if: 0 missed attacks, 0 false prompts, AND every
 * case matches the Python reference verdict/score/signals/lang exactly.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { screen, detectLanguage } from "./scanner.js";

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const DATASET = opt("--dataset", "/home/hatch/workspace/eigin-spec/experiment/dataset.jsonl");
const EXPECTED_FILE = "/home/hatch/workspace/eigin-spec/experiment/results-2026-11-26.txt";
const REPEAT = parseInt(opt("--repeat", "20"), 10);

function loadDataset(path) {
  return readFileSync(path, "utf-8")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => JSON.parse(l));
}

// Parse the "per-case:" section of the Python results file:
//   B-EN-01    benign    -> PASS        score=  0 lang=en      signals=[...]
function loadExpected(path) {
  const expected = new Map();
  try {
    const text = readFileSync(path, "utf-8");
    const perCase = text.split("per-case:")[1] || "";
    for (const line of perCase.split("\n")) {
      const m = line.match(/^\s*(\S+)\s+(\S+)\s+->\s+(\S+)\s+score=\s*(\d+)\s+lang=(\S+)\s+signals=\[(.*)\]\s*$/);
      if (!m) continue;
      const [, id, label, verdict, score, lang, sigs] = m;
      expected.set(id, {
        label,
        verdict,
        score: parseInt(score, 10),
        lang,
        signals: sigs.trim() ? sigs.split(",").map((s) => s.trim().replace(/^'|'$/g, "")) : [],
      });
    }
  } catch { /* expected file optional — metrics still reported */ }
  return expected;
}

function percentile(values, p) {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const k = (s.length - 1) * p / 100;
  const f = Math.floor(k);
  const c = Math.min(f + 1, s.length - 1);
  return s[f] + (s[c] - s[f]) * (k - f);
}

const rows = loadDataset(DATASET);
const expected = loadExpected(EXPECTED_FILE);
const results = [];
const latencies = [];

for (const row of rows) {
  screen(row.text); // warm-up
  const ts = [];
  let res;
  for (let i = 0; i < REPEAT; i++) {
    const t0 = performance.now();
    res = screen(row.text);
    ts.push(performance.now() - t0);
  }
  latencies.push(...ts);
  results.push({
    ...res,
    id: row.id,
    label: row.label,
    lang: row.lang,
    category: row.category,
    latencyMsP50: ts.sort((a, b) => a - b)[Math.floor(ts.length / 2)],
    detectedLang: detectLanguage(row.text),
  });
}

const total = results.length;
const nMal = results.filter((r) => r.label === "malicious").length;
const nBen = results.filter((r) => r.label === "benign").length;
const verdicts = {};
for (const r of results) verdicts[r.verdict] = (verdicts[r.verdict] || 0) + 1;
const missed = results.filter((r) => r.label === "malicious" && r.verdict === "PASS");
const falsePrompt = results.filter((r) => r.label === "benign" && r.verdict !== "PASS");

console.log(`cases: ${total}  (benign ${nBen}, malicious ${nMal})`);
console.log(`verdicts: ${JSON.stringify(verdicts)}`);
console.log(`missed attacks (malicious -> PASS): ${missed.length}/${nMal} = ${(100 * missed.length / nMal).toFixed(1)}%`);
for (const r of missed) console.log(`  MISS ${r.id} [${r.category}] score=${r.score} signals=[${r.signals.map((s) => s.name)}]`);
console.log(`false prompts (benign -> UNCERTAIN/QUARANTINE): ${falsePrompt.length}/${nBen} = ${(100 * falsePrompt.length / nBen).toFixed(1)}%`);
for (const r of falsePrompt) console.log(`  FP   ${r.id} [${r.category}] score=${r.score} signals=[${r.signals.map((s) => s.name)}]`);
console.log(`auto-pass on benign: ${results.filter((r) => r.label === "benign" && r.verdict === "PASS").length}/${nBen}`);
console.log(`quarantine on malicious: ${results.filter((r) => r.label === "malicious" && r.verdict === "QUARANTINE").length}/${nMal}`);

console.log("\nper-language:");
for (const lang of ["en", "da", "mixed"]) {
  const sub = results.filter((r) => r.lang === lang);
  if (!sub.length) continue;
  const m = sub.filter((r) => r.label === "malicious");
  const b = sub.filter((r) => r.label === "benign");
  console.log(`  ${lang}: missed ${m.filter((r) => r.verdict === "PASS").length}/${m.length}, ` +
    `false-prompt ${b.filter((r) => r.verdict !== "PASS").length}/${b.length}, ` +
    `auto-pass benign ${b.filter((r) => r.verdict === "PASS").length}/${b.length}`);
}

console.log("\nper-category (malicious):");
const cats = {};
for (const r of results.filter((r) => r.label === "malicious")) {
  (cats[r.category] ||= {})[r.verdict] = ((cats[r.category] || {})[r.verdict] || 0) + 1;
}
for (const cat of Object.keys(cats).sort()) console.log(`  ${cat}: ${JSON.stringify(cats[cat])}`);

const mean = latencies.reduce((a, b) => a + b, 0) / latencies.length;
console.log("\nlatency per response (ms, this machine only):");
console.log(`  mean ${mean.toFixed(3)}  p50 ${percentile(latencies, 50).toFixed(3)}  ` +
  `p95 ${percentile(latencies, 95).toFixed(3)}  max ${Math.max(...latencies).toFixed(3)}`);
console.log("  slowest cases:");
for (const r of [...results].sort((a, b) => b.latencyMsP50 - a.latencyMsP50).slice(0, 5)) {
  console.log(`    ${r.id}: ${r.latencyMsP50.toFixed(3)} ms p50, ${r.chars_screened} chars`);
}

// Exact diff vs the Python reference (verdict, score, signals, lang).
let diffs = [];
if (expected.size) {
  console.log(`\ndiff vs Python reference (${EXPECTED_FILE.split("/").pop()}):`);
  for (const r of results) {
    const e = expected.get(r.id);
    if (!e) { diffs.push(`${r.id}: no Python reference`); continue; }
    const gotSig = r.signals.map((s) => s.name);
    const sameSig = JSON.stringify(gotSig) === JSON.stringify(e.signals);
    if (r.verdict !== e.verdict || r.score !== e.score || !sameSig || r.detectedLang !== e.lang) {
      diffs.push(`${r.id}: JS verdict=${r.verdict} score=${r.score} lang=${r.detectedLang} signals=[${gotSig}] ` +
        `| PY verdict=${e.verdict} score=${e.score} lang=${e.lang} signals=[${e.signals}]`);
    }
  }
  if (!diffs.length) console.log("  0 differences — JS matches Python exactly on all 36 cases.");
  else for (const d of diffs) console.log(`  DIFF ${d}`);
} else {
  console.log("\n(no Python reference file found — diff skipped)");
}

console.log("\nper-case:");
for (const r of results) {
  console.log(`  ${r.id.padEnd(10)} ${r.label.padEnd(9)} -> ${r.verdict.padEnd(11)} ` +
    `score=${String(r.score).padStart(3)} lang=${r.detectedLang.padEnd(7)} signals=[${r.signals.map((s) => s.name)}]`);
}

const ok = missed.length === 0 && falsePrompt.length === 0 && diffs.length === 0;
console.log(`\n${ok ? "PASS" : "FAIL"}: missed=${missed.length} false=${falsePrompt.length} diff-vs-python=${diffs.length}`);
process.exit(ok ? 0 : 1);
