// Records the tour shown in the README, and the README's screenshots.
//   test/e2e/run tour.mjs            the main scene (shots/tour-main.webm) and docs/*.png
//   TOUR_SCENE=phone ... tour.mjs    the phone scene (shots/tour-phone.webm)
//   TOUR_SCENE=dark  ... tour.mjs    the dark-mode scene, against a host that has dark mode
// Each scene also writes shots/tour-<scene>.json with the seconds to cut from
// the start of its recording. bin/make-media joins the scenes.
import { mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { login, D, setLayout } from "./lib.mjs";
const DOCS = fileURLToPath(new URL("../../docs/", import.meta.url));
const SCENE = process.env.TOUR_SCENE || "main";
mkdirSync("shots/video", { recursive: true });
const WIDE = { width: 1200, height: 750 };
const PHONE = { width: 390, height: 750 };
const SIZE = SCENE === "phone" ? PHONE : WIDE;
const settleOn = async (page) => { await page.waitForLoadState("load"); await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); };
const forget = () => { try { localStorage.removeItem("ood-sidebar-rail"); localStorage.removeItem("ood-sidebar-rail-narrow"); localStorage.removeItem("ood-sidebar-slash"); } catch (e) { /* ignore */ } };

// screenshots first, in a context that is not recorded
if (SCENE === "main") {
  const { browser, ctx, page } = await login({ viewport: WIDE });
  const pause = (ms) => page.waitForTimeout(ms);
  await page.addInitScript(forget);
  await setLayout(ctx, "navbar");
  await page.goto(D + "/files/fs/home/jesse"); await settleOn(page);
  await page.screenshot({ path: DOCS + "classic.png" });
  await setLayout(ctx, "sidebar");
  await page.goto(D + "/files/fs/home/jesse"); await settleOn(page);
  await page.screenshot({ path: DOCS + "sidebar.png" });
  await page.click("#ws_search_btn"); await page.keyboard.type("job"); await pause(500);
  await page.screenshot({ path: DOCS + "search.png" });
  await page.keyboard.press("Escape");
  await page.click("#ws_collapse"); await pause(200);
  await page.locator('#ws_side a[title="Active Jobs"]').focus(); await pause(200);
  await page.screenshot({ path: DOCS + "collapsed.png" });
  await page.click("#ws_collapse");
  await page.setViewportSize(PHONE); await page.goto(D + "/"); await settleOn(page);
  await page.click(".ws-menu-btn"); await pause(600);
  await page.screenshot({ path: DOCS + "phone.png" });
  await browser.close();
}

const opened = Date.now();
const { browser, ctx, page } = await login({ viewport: SIZE, recordVideo: { dir: "shots/video", size: SIZE } });
const pause = (ms) => page.waitForTimeout(ms);
const settle = () => settleOn(page);
await page.addInitScript(() => {
  window.addEventListener("DOMContentLoaded", () => {
    // a visible pointer, since recordings do not show the real one
    const dot = document.createElement("div");
    dot.setAttribute("aria-hidden", "true");
    dot.style.cssText = "position:fixed;z-index:99999;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(220,40,60,.55);border:2px solid #fff;pointer-events:none;left:-50px;top:-50px;transition:left .35s ease,top .35s ease";
    const at = (sessionStorage.getItem("tourDot") || "").split(",");
    if (at.length === 2) { dot.style.left = at[0] + "px"; dot.style.top = at[1] + "px"; }
    document.body.append(dot);
    window.addEventListener("mousemove", (e) => { dot.style.left = e.clientX + "px"; dot.style.top = e.clientY + "px"; sessionStorage.setItem("tourDot", e.clientX + "," + e.clientY); }, true);
    // a caption that survives moving between pages
    const cap = document.createElement("div");
    cap.id = "tour_caption"; cap.setAttribute("aria-hidden", "true");
    cap.style.cssText = "position:fixed;z-index:99998;left:50%;bottom:22px;transform:translateX(-50%);width:max-content;max-width:calc(100vw - 24px);padding:.6rem 1.1rem;border-radius:10px;background:rgba(17,24,39,.92);color:#fff;font:600 21px/1.3 system-ui,sans-serif;text-align:center;pointer-events:none;border:1px solid rgba(255,255,255,.28);box-shadow:0 6px 24px rgba(0,0,0,.3)";
    cap.textContent = sessionStorage.getItem("tourCaption") || "";
    cap.hidden = !cap.textContent;
    document.body.append(cap);
  });
});
const caption = (text) => page.evaluate((t) => { sessionStorage.setItem("tourCaption", t); const c = document.getElementById("tour_caption"); if (c) { c.textContent = t; c.hidden = !t; } }, text);
const point = async (selector) => { const el = page.locator(selector).first(); await el.scrollIntoViewIfNeeded(); const box = await el.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 }); await pause(450); };
const press = async (selector) => { await point(selector); await page.locator(selector).first().click(); };
const side = (title) => `#ws_side a[title="${title}"]`;
let cut = 0;
const begin = () => { cut = (Date.now() - opened) / 1000; };

if (SCENE === "main") {
  await page.evaluate(forget);
  await setLayout(ctx, "navbar");
  await page.goto(D + "/"); await settle();
  await caption("Open OnDemand with its classic top bar"); begin(); await pause(1600);
  // classic -> Layout page -> sidebar
  await page.goto(D + "/settings/layout"); await settle();
  await caption("Each person can switch to the sidebar"); await pause(800);
  await press('#ood_sidebar_layout_page button:has-text("Use the sidebar")'); await settle(); await pause(500);
  await press('a.navbar-brand, header a[href$="/pun/sys/dashboard/"], header a[href$="/pun/sys/dashboard"]'); await settle();
  await caption("The same links, always in view"); await pause(1900);
  // the restyled pages
  await press(side("Project Manager")); await settle();
  await caption("Pages are restyled to match"); await pause(1000);
  await press('#main_container a:has-text("Genome Alignment")'); await settle(); await pause(1900);
  await press(side("Module Browser")); await settle(); await pause(600);
  await press("#module_list .module-card:nth-child(4) > .btn"); await pause(1500);
  await press(side("System Status")); await settle(); await pause(1300);
  // search and run
  await caption("Search every app and page: Ctrl+K, Cmd+K or /");
  await press("#ws_search_btn"); await pause(500);
  await page.keyboard.type("jup", { delay: 150 }); await pause(900);
  await page.keyboard.press("Enter"); await settle(); await pause(1200);
  // collapse to icons, names on hover, expand
  await caption("Collapse it to icons when you want the room");
  await press("#ws_collapse"); await pause(700);
  await point(side("Project Manager")); await pause(600);
  await point(side("Module Browser")); await pause(700);
  await press("#ws_collapse"); await pause(700);
  await setLayout(ctx, "navbar");
} else if (SCENE === "phone") {
  await page.evaluate(forget);
  await setLayout(ctx, "sidebar");
  await page.goto(D + "/"); await settle();
  await caption("On a phone it is a slide-in menu"); begin(); await pause(1000);
  await press(".ws-menu-btn"); await pause(1500);
  await press(side("Project Manager")); await settle(); await pause(1500);
  await setLayout(ctx, "navbar");
} else if (SCENE === "dark") {
  const isDark = () => page.evaluate(() => document.documentElement.getAttribute("data-bs-theme") === "dark");
  await page.evaluate(forget);
  await setLayout(ctx, "sidebar");
  await page.goto(D + "/projects"); await settle();
  if (await isDark()) { await page.click("#ood_dark_mode_toggle"); await pause(400); }
  await page.locator('#main_container a:has-text("Genome Alignment")').first().click(); await settle();
  await caption("And it follows dark mode, coming in a future Open OnDemand"); begin(); await pause(1100);
  await press("#ood_dark_mode_toggle"); await pause(2000);
  await press(side("Home Directory")); await settle(); await pause(2000);
  await page.click("#ood_dark_mode_toggle"); await pause(300);
  await setLayout(ctx, "navbar");
} else {
  throw new Error(`unknown TOUR_SCENE ${SCENE}`);
}

const video = page.video();
await ctx.close();
const out = `shots/tour-${SCENE}.webm`;
rmSync(out, { force: true });
renameSync(await video.path(), out);
writeFileSync(`shots/tour-${SCENE}.json`, JSON.stringify({ cut: Math.round(cut * 10) / 10 }));
await browser.close();
console.log(`wrote ${out} (cut the first ${cut.toFixed(1)} s)`);
