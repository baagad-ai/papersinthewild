#!/usr/bin/env node
// check-layout.mjs - 390/1440 px layout check with screenshots.
//
// Serves out/ through scripts/preview.mjs (port 3112), visits 9 routes at
// 1440x900 and 390x844 in light and dark (reducedMotion on) and asserts:
//   - no horizontal overflow (scrollWidth <= innerWidth)
//   - no uncaught page errors
//   - the W35 chart exposes svg[role=img][aria-label] and an sr-only data table
// Saves 36 full-page PNGs to site/.tmp/screenshots.
//
// Playwright is resolved from site/node_modules or the global npm root, and
// never downloaded. PLAYWRIGHT_MODULE_DIR may point at an existing install.
// Exit codes: 0 pass, 1 failure, 2 playwright not found (not run).
//
// Usage: npm run build && npm run check:layout

import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.join(HERE, "..");
const SHOTS = path.join(SITE, ".tmp", "screenshots");
const PORT = 3112;
const BASE = `http://localhost:${PORT}/papersinthewild`;

const ROUTES = [
  "/",
  "/start-here",
  "/about",
  "/sources",
  "/topics",
  "/episodes/2026-w35-agent-skills-decay",
  "/episodes/2026-w37-market-street",
  "/episodes/2026-w40-debate-stop-sign",
  "/playback/2026-w37-market-street",
];
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];
const SCHEMES = ["light", "dark"];

async function loadPlaywright() {
  try {
    return await import("playwright");
  } catch {
    // fall through to the global npm root
  }
  const roots = [];
  try {
    roots.push(execSync("npm root -g", { encoding: "utf8" }).trim());
  } catch {
    // npm not on PATH
  }
  if (process.env.PLAYWRIGHT_MODULE_DIR) roots.push(process.env.PLAYWRIGHT_MODULE_DIR);
  for (const root of roots) {
    try {
      const req = createRequire(path.join(root, "noop.js"));
      return req("playwright");
    } catch {
      // try the next root
    }
  }
  return null;
}

const pw = await loadPlaywright();
if (!pw) {
  console.log("check-layout: playwright not found (not run)");
  process.exit(2);
}
const chromium = pw.chromium ?? pw.default?.chromium;

if (!fs.existsSync(path.join(SITE, "out"))) {
  console.error("check-layout: out/ missing; run npm run build first");
  process.exit(1);
}

// Start the preview server and wait for its self-check line.
const server = spawn(process.execPath, ["scripts/preview.mjs"], {
  cwd: SITE,
  env: { ...process.env, PREVIEW_PORT: String(PORT) },
  stdio: ["ignore", "pipe", "pipe"],
});
const ready = new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error("preview did not start in 30 s")), 30000);
  server.stdout.on("data", (d) => {
    if (String(d).includes("self-check: styled preview verified")) {
      clearTimeout(timer);
      resolve();
    }
  });
  server.on("exit", (code) => {
    clearTimeout(timer);
    reject(new Error(`preview exited early (code ${code})`));
  });
});

const slug = (r) => (r === "/" ? "home" : r.replace(/^\//, "").replace(/\//g, "_"));
const rows = [];
let browser;
try {
  await ready;
  fs.mkdirSync(SHOTS, { recursive: true });
  browser = await chromium.launch();
  for (const vp of VIEWPORTS) {
    for (const scheme of SCHEMES) {
      const ctx = await browser.newContext({
        viewport: vp,
        colorScheme: scheme,
        reducedMotion: "reduce",
      });
      for (const route of ROUTES) {
        const problems = [];
        const page = await ctx.newPage();
        page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
        try {
          await page.goto(BASE + route, { waitUntil: "networkidle" });
          await page.evaluate(async () => {
            window.scrollTo(0, document.documentElement.scrollHeight);
            await new Promise((r) => setTimeout(r, 300));
            window.scrollTo(0, 0);
            await new Promise((r) => setTimeout(r, 100));
          });
          const over = await page.evaluate(() => {
            const w = window.innerWidth;
            if (document.documentElement.scrollWidth <= w) return null;
            const list = [...document.querySelectorAll("body *")]
              .filter((el) => {
                if (el.getBoundingClientRect().right <= w + 1) return false;
                // Content inside its own horizontal scroller does not widen the page.
                for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
                  const ox = getComputedStyle(a).overflowX;
                  if ((ox === "auto" || ox === "scroll" || ox === "hidden" || ox === "clip") && a.getBoundingClientRect().right <= w + 1) return false;
                }
                return true;
              })
              .slice(0, 5)
              .map(
                (el) =>
                  `${el.tagName.toLowerCase()}.${String(el.getAttribute("class") ?? "")
                    .split(/\s+/)
                    .slice(0, 4)
                    .join(".")} ${Math.round(el.getBoundingClientRect().width)}px`
              );
            return { scrollWidth: document.documentElement.scrollWidth, list };
          });
          if (over)
            problems.push(
              `overflow: scrollWidth ${over.scrollWidth} > ${vp.width}; ${over.list.join(" | ")}`
            );
          if (route.endsWith("2026-w35-agent-skills-decay")) {
            const svgs = await page.locator('figure svg[role="img"][aria-label]').count();
            const trs = await page.locator("figure .sr-only table tbody tr").count();
            if (svgs < 1) problems.push("no figure svg[role=img][aria-label]");
            if (trs < 1) problems.push("no figure .sr-only table tbody tr");
          }
          await page.screenshot({
            path: path.join(SHOTS, `${slug(route)}-${vp.width}-${scheme}.png`),
            fullPage: true,
          });
        } catch (e) {
          problems.push(`error: ${e.message}`);
        }
        rows.push({ route, width: vp.width, scheme, ok: problems.length === 0, problems });
        await page.close();
      }
      await ctx.close();
    }
  }
} catch (e) {
  console.error(`check-layout: ${e.message}`);
  rows.push({ route: "(setup)", width: 0, scheme: "-", ok: false, problems: [e.message] });
} finally {
  if (browser) await browser.close();
  server.kill();
}

for (const r of rows) {
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${String(r.width).padStart(4)} ${r.scheme.padEnd(5)} ${r.route}`);
  for (const p of r.problems) console.log(`        ${p}`);
}
const passed = rows.filter((r) => r.ok).length;
console.log(`check-layout: ${passed}/${rows.length} pass`);
process.exit(passed === rows.length && rows.length === 36 ? 0 : 1);
