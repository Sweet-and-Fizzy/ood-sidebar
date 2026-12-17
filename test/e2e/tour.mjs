// Records the short tour shown in the README, and the README's screenshots.
//   test/e2e/run tour.mjs          writes shots/tour.webm and docs/*.png
// bin/make-media runs this and converts the recording to docs/tour.gif.
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { login, D, setLayout } from "./lib.mjs";
const DOCS = fileURLToPath(new URL("../../docs/", import.meta.url));
mkdirSync("shots/video", { recursive: true });
const SIZE = { width: 1200, height: 750 };
const pause = (page, ms) => page.waitForTimeout(ms);
const settle = async (page) => { await page.waitForLoadState("load"); await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); };

// screenshots first, in a context that is not recorded
{
  const { browser, ctx, page } = await login({ viewport: SIZE });
  await page.addInitScript(() => { try { localStorage.removeItem("ood-sidebar-rail"); localStorage.removeItem("ood-sidebar-rail-narrow"); localStorage.removeItem("ood-sidebar-slash"); } catch (e) { /* ignore */ } });
  await setLayout(ctx, "navbar");
  await page.goto(D + "/files/fs/home/jesse"); await settle(page);
  await page.screenshot({ path: DOCS + "classic.png" });
  await setLayout(ctx, "sidebar");
  await page.goto(D + "/files/fs/home/jesse"); await settle(page);
  await page.screenshot({ path: DOCS + "sidebar.png" });
  await page.click("#ws_search_btn"); await page.keyboard.type("job"); await pause(page, 500);
  await page.screenshot({ path: DOCS + "search.png" });
  await page.keyboard.press("Escape");
  await page.click("#ws_collapse"); await pause(page, 200);
  await page.locator('#ws_side a[title="Active Jobs"]').focus(); await pause(page, 200);
  await page.screenshot({ path: DOCS + "collapsed.png" });
  await page.click("#ws_collapse");
  await page.setViewportSize({ width: 390, height: 750 }); await page.goto(D + "/"); await settle(page);
  await page.click(".ws-menu-btn"); await pause(page, 600);
  await page.screenshot({ path: DOCS + "phone.png" });
  await browser.close();
}

// the tour
const { browser, ctx, page } = await login({ viewport: SIZE, recordVideo: { dir: "shots/video", size: SIZE } });
await page.addInitScript(() => {
  // a visible pointer, since recordings do not show the real one
  window.addEventListener("DOMContentLoaded", () => {
    const dot = document.createElement("div");
    dot.setAttribute("aria-hidden", "true");
    dot.style.cssText = "position:fixed;z-index:99999;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(220,40,60,.55);border:2px solid #fff;pointer-events:none;left:-50px;top:-50px;transition:left .35s ease,top .35s ease";
    document.body.append(dot);
    window.addEventListener("mousemove", (e) => { dot.style.left = e.clientX + "px"; dot.style.top = e.clientY + "px"; }, true);
  });
});
const point = async (selector) => { const box = await page.locator(selector).first().boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 }); await pause(page, 450); };
const press = async (selector) => { await point(selector); await page.locator(selector).first().click(); };
await setLayout(ctx, "navbar");
const started = Date.now();
await page.goto(D + "/"); await settle(page); await pause(page, 1400);
// classic -> Layout page -> sidebar
await page.goto(D + "/settings/layout"); await settle(page); await pause(page, 900);
await press('#ood_sidebar_layout_page button:has-text("Use the sidebar")'); await settle(page); await pause(page, 1200);
await press('a.navbar-brand, header a[href$="/pun/sys/dashboard/"], header a[href$="/pun/sys/dashboard"]'); await settle(page); await pause(page, 1500);
await press('#ws_side a[title="Home Directory"]'); await settle(page); await pause(page, 1500);
// search and run
await press("#ws_search_btn"); await pause(page, 500);
await page.keyboard.type("jobs", { delay: 140 }); await pause(page, 900);
await page.keyboard.press("ArrowDown"); await pause(page, 500);
await page.keyboard.press("ArrowUp"); await pause(page, 500);
await page.keyboard.press("Enter"); await settle(page); await pause(page, 1500);
// collapse to icons, names on hover, expand
await press("#ws_collapse"); await pause(page, 700);
await point('#ws_side a[title="Project Manager"]'); await pause(page, 700);
await point('#ws_side a[title="Module Browser"]'); await pause(page, 700);
await press("#ws_collapse"); await pause(page, 900);
// phone width
await page.setViewportSize({ width: 420, height: 750 }); await pause(page, 900);
await press(".ws-menu-btn"); await pause(page, 1400);
await press(".ws-side-close"); await pause(page, 600);
await page.setViewportSize(SIZE); await pause(page, 900);
console.log("tour seconds:", Math.round((Date.now() - started) / 1000));
await setLayout(ctx, "navbar");
const video = page.video();
await ctx.close();
rmSync("shots/tour.webm", { force: true });
renameSync(await video.path(), "shots/tour.webm");
await browser.close();
console.log("wrote shots/tour.webm and docs/*.png");
