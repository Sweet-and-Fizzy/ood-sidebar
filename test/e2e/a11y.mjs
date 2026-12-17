// axe-core (WCAG 2.0/2.1/2.2 A and AA) on each page in both layouts.
// Passes when the sidebar shell has no violations and the sidebar layout adds
// none to a page that the classic layout does not already have.
import { readFileSync, writeFileSync } from "node:fs";
import { login, D, setLayout, checker, load } from "./lib.mjs";
const AXE = readFileSync(process.env.AXE || load("axe-core/axe.min.js").path, "utf8");
const t = checker("a11y");
const PAGES = { home: "/", files: "/files/fs/home/jesse", jobs: "/activejobs", status: "/system-status", projects: "/projects", modules: "/module-browser", sessions: "/batch_connect/sessions", apps: "/apps/index", form: "/batch_connect/sys/bc_desktop/session_contexts/new", layout: "/settings/layout" };
const { browser, ctx, page } = await login();
const run = async () => {
  await page.evaluate(AXE);
  const res = await page.evaluate(() => axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } }));
  const out = [];
  for (const v of res.violations) for (const n of v.nodes) {
    const sel = n.target.join(" ");
    const where = await page.evaluate((s) => { let e; try { e = document.querySelector(s); } catch (x) { return "?"; } if (!e) return "?"; return e.closest("#ws_side") ? "sidebar" : e.closest("body > header, .ws-skip") ? "topbar" : e.closest("#ws_palette") ? "palette" : "content"; }, n.target[0]);
    out.push({ id: v.id, impact: v.impact, target: sel, where, why: (n.failureSummary || "").split("\n")[1] || "" });
  }
  // Contrast that axe could not work out is not a pass. Count it for the shell.
  for (const v of res.incomplete.filter((i) => i.id === "color-contrast")) for (const n of v.nodes) {
    // While the search dialog is open it covers the page, so text behind it, and
    // results scrolled out of its list, are rightly "covered"; those are not counted.
    const inShell = await page.evaluate((s) => { try {
      const e = document.querySelector(s); if (!e) return false;
      const pal = document.getElementById("ws_palette");
      if (pal && !pal.hidden) {
        if (!e.closest("#ws_palette")) return false;
        const list = e.closest("[role=listbox]"); if (list) { const a = e.getBoundingClientRect(), b = list.getBoundingClientRect(); if (a.bottom > b.bottom || a.top < b.top) return false; }
        return true;
      }
      return !!e.closest("#ws_side, body.ws > header, .ws-skip");
    } catch (x) { return false; } }, n.target.join(" "));
    if (inShell) undecided.push(`${n.target.join(" ")} [${page.viewportSize().width}px: ${((n.any[0] || {}).message || "").slice(0, 110)}]`);
  }
  return out;
};
const undecided = [];
const results = { navbar: {}, sidebar: {} };
for (const layout of ["navbar", "sidebar"]) {
  await setLayout(ctx, layout);
  for (const [name, path] of Object.entries(PAGES)) {
    await page.goto(D + path, { waitUntil: "load" }); await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    results[layout][name] = await run();
  }
  if (layout === "sidebar") {
    await page.goto(D + "/", { waitUntil: "load" });
    await page.click("#ws_search_btn"); await page.waitForTimeout(200);
    results.sidebar.palette = await run();
    await page.keyboard.press("Escape");
    await page.setViewportSize({ width: 900, height: 900 }); await page.goto(D + "/", { waitUntil: "load" });
    results.sidebar.rail = await run();
    await page.setViewportSize({ width: 390, height: 800 }); await page.goto(D + "/", { waitUntil: "load" });
    await page.click(".ws-menu-btn"); await page.waitForTimeout(500);
    results.sidebar.phone_menu = await run();
    await page.setViewportSize({ width: 1280, height: 900 });
  }
}
const key = (v) => `${v.id}|${v.target}`;
for (const [name, list] of Object.entries(results.sidebar)) {
  // Parts of the top bar are Open OnDemand's own templates (its menus, its
  // dark-mode switch). A fault in one of those that the classic bar has too,
  // on the same element, is the host's and is listed, not counted.
  const key = (v) => `${v.id}|${v.target}|${v.why.trim()}`;
  const hostFaults = new Set(results.navbar.home.filter((v) => v.where === "topbar").map(key));
  const inherited = list.filter((v) => v.where === "topbar" && hostFaults.has(key(v)));
  if (name === "home" && inherited.length) console.log("  host faults carried into the top bar:", [...new Set(inherited.map((v) => `${v.id} ${v.target}`))].join(" ; "));
  const shell = list.filter((v) => v.where !== "content" && !(v.where === "topbar" && hostFaults.has(key(v))));
  t.eq(shell.length, 0, `${name}: no violations in the sidebar, top bar or search dialog`);
  shell.forEach((v) => console.log(`    ${v.where} ${v.id} (${v.impact}) ${v.target} — ${v.why.trim().slice(0, 150)}`));
  // The baseline is the classic page's content only: violations in the classic
  // header must not make room for new ones in the page.
  const classic = (results.navbar[name] || results.navbar.home).filter((v) => v.where === "content");
  const base = new Set(classic.map(key));
  const baseIds = {}; classic.forEach((v) => { baseIds[v.id] = (baseIds[v.id] || 0) + 1; });
  const added = list.filter((v) => v.where === "content" && !base.has(key(v)));
  const addedNew = added.filter((v) => { const n = list.filter((x) => x.where === "content" && x.id === v.id).length; return n > (baseIds[v.id] || 0); });
  t.eq(addedNew.length, 0, `${name}: no content violations beyond the classic page's`);
  addedNew.slice(0, 6).forEach((v) => console.log(`    content ${v.id} (${v.impact}) ${v.target} — ${v.why.trim().slice(0, 150)}`));
}
t.eq([...new Set(undecided)].join(" ; "), "", "no shell text whose contrast axe could not decide");
const count = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.length]));
console.log("violations per page, classic:", JSON.stringify(count(results.navbar)));
console.log("violations per page, sidebar:", JSON.stringify(count(results.sidebar)));
writeFileSync("a11y-results.json", JSON.stringify(results, null, 1));
await setLayout(ctx, "navbar");
await browser.close();
t.done();
