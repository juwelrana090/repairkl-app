// TEMP diagnostic for VB11 — prints the actual differing region per page.
// Same normalize chain as compare-render.ts. Delete after use.
import { readFile } from "node:fs/promises";
import path from "node:path";

const BASE_URL = process.env.BASE_URL ?? "http://localhost:3100";
const BASE_DIR = path.join(process.cwd(), "scripts", ".render-baselines");

const PATHS = [
  "/",
  "/about",
  "/contact",
  "/faq",
  "/our-services",
  "/our-services/washing-machine-repair",
  "/our-services/fridge-repair",
  "/our-services/dryer-repair",
  "/our-services/aircond-service",
  "/our-services/aircond-installation",
  "/privacy",
  "/terms",
];

function fileFor(pagePath: string): string {
  if (pagePath === "/") return "home.html";
  return `${pagePath.slice(1).replaceAll("/", "__")}.html`;
}

function normalize(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<script[^>]*\/>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<link\b[^>]*>/gi, "")
    .replace(/<meta\b[^>]*>/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function region(a: string, b: string) {
  let pre = 0;
  const min = Math.min(a.length, b.length);
  while (pre < min && a[pre] === b[pre]) pre++;
  let suf = 0;
  while (suf < min - pre && a[a.length - 1 - suf] === b[b.length - 1 - suf]) suf++;
  return {
    pre,
    aPart: a.slice(pre, a.length - suf),
    bPart: b.slice(pre, b.length - suf),
  };
}

async function main() {
  for (const p of PATHS) {
    const res = await fetch(`${BASE_URL}${p}`, {
      redirect: "follow",
      headers: { "user-agent": "repairkl-compare-render/1.0" },
    });
    if (!res.ok) {
      console.log(`\n=== ${p} → HTTP ${res.status} ===`);
      continue;
    }
    const cur = normalize(await res.text());
    const base = await readFile(path.join(BASE_DIR, fileFor(p)), "utf8");
    const r = region(base, cur);
    console.log(`\n=== ${p} (base ${base.length} / cur ${cur.length} chars, common prefix ${r.pre}) ===`);
    console.log(`BASELINE: ${JSON.stringify(r.aPart.slice(0, 1400))}`);
    console.log(`CURRENT : ${JSON.stringify(r.bPart.slice(0, 1400))}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
