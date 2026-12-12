#!/usr/bin/env node
// Validates every case data file. Run: node scripts/validate.mjs
import { readFileSync, existsSync } from "node:fs";

const CATEGORIES = ["incident", "investigation", "legal", "family", "community", "government", "international", "media"];
const errors = [];
const warnings = [];

function load(path) {
  try { return JSON.parse(readFileSync(path, "utf8")); }
  catch (e) { errors.push(`${path}: invalid JSON — ${e.message}`); return null; }
}

const index = load("data/cases.json");
if (index) {
  for (const c of index.cases || []) {
    for (const k of ["slug", "name"]) if (!c[k]) errors.push(`data/cases.json: case missing "${k}"`);
    if (c.slug && !/^[a-z0-9-]+$/.test(c.slug)) errors.push(`data/cases.json: slug "${c.slug}" must be lowercase letters, digits and dashes`);
    if (c.fundraiser) {
      try { if (new URL(c.fundraiser.url).protocol !== "https:") throw 0; } catch { errors.push(`data/cases.json: ${c.slug} fundraiser url must be https`); }
      if (!(c.fundraiser.confirmed_by || []).length) errors.push(`data/cases.json: ${c.slug} fundraiser needs at least one news source in "confirmed_by"`);
    }
    const file = `data/${c.slug}.json`;
    if (!existsSync(file)) { errors.push(`missing data file ${file}`); continue; }
    checkCase(file, load(file));
  }
}

function checkCase(file, data) {
  if (!data) return;
  if (!Array.isArray(data.entries)) { errors.push(`${file}: "entries" must be a list`); return; }
  (data.phases || []).forEach((p, i) => {
    for (const k of ["start", "end"]) if (!/^\d{4}-\d{2}-\d{2}$/.test(p[k] || "")) errors.push(`${file} phase #${i + 1}: "${k}" must be YYYY-MM-DD`);
    if (!p.label) errors.push(`${file} phase #${i + 1}: "label" is required`);
    if (p.start > p.end) errors.push(`${file} phase #${i + 1}: start is after end`);
  });
  const seen = new Set();
  data.entries.forEach((e, i) => {
    const where = `${file} entry #${i + 1}${e.title ? ` ("${e.title}")` : ""}`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date || "") || isNaN(Date.parse(e.date))) errors.push(`${where}: "date" must be YYYY-MM-DD`);
    if (!CATEGORIES.includes(e.category)) errors.push(`${where}: "category" must be one of ${CATEGORIES.join(", ")}`);
    if (!e.title || e.title.length > 120) errors.push(`${where}: "title" is required (max 120 chars)`);
    if (e.title_zh != null && (typeof e.title_zh !== "string" || e.title_zh.length > 120)) errors.push(`${where}: "title_zh" must be text (max 120 chars)`);
    if (e.summary_zh != null && (typeof e.summary_zh !== "string" || e.summary_zh.length > 700)) errors.push(`${where}: "summary_zh" must be text (max 700 chars)`);
    if (!e.summary) errors.push(`${where}: "summary" is required`);
    else if (e.summary.length > 700) errors.push(`${where}: "summary" is too long (max 700 chars) — summarize, don't paste`);
    if ("upcoming" in e && typeof e.upcoming !== "boolean") errors.push(`${where}: "upcoming" must be true or false`);
    if (!Array.isArray(e.sources) || !e.sources.length) errors.push(`${where}: at least one source is required`);
    (e.sources || []).forEach((s, j) => {
      let u; try { u = new URL(s.url); } catch { errors.push(`${where} source ${j + 1}: invalid url`); return; }
      if (!/^https?:$/.test(u.protocol)) errors.push(`${where} source ${j + 1}: url must be http(s)`);
      if (!s.outlet) errors.push(`${where} source ${j + 1}: "outlet" is required`);
      if (!s.title) errors.push(`${where} source ${j + 1}: "title" is required`);
    });
    const key = `${e.date}|${(e.title || "").toLowerCase()}`;
    if (seen.has(key)) warnings.push(`${where}: possible duplicate (same date and title)`);
    seen.add(key);
  });
  console.log(`✓ ${file}: ${data.entries.length} entries checked`);
}

warnings.forEach((w) => console.warn("warning:", w));
if (errors.length) {
  errors.forEach((e) => console.error("error:", e));
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log("All data valid.");
