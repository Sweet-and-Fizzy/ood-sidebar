// Geometry of the sidebar layout at several widths: nothing overlaps, nothing
// scrolls sideways, dialogs and downloads do not disturb the page.
import { login, D, setLayout, checker, conf } from "./lib.mjs";
const t = checker("layout");
const { browser, ctx, page } = await login();
const go = async (path) => { await page.goto(D + path, { waitUntil: "load" }); await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); };
const geo = () => page.evaluate(() => {
  const r = (sel) => { const e = document.querySelector(sel); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height), shown: getComputedStyle(e).visibility !== "hidden" && getComputedStyle(e).display !== "none" && b.width > 0 }; };
  const de = document.documentElement;
  return { vw: de.clientWidth, vh: window.innerHeight, overflowX: de.scrollWidth - de.clientWidth, side: r("#ws_side"), top: r("body > header"), main: r("#main_container"), footer: r("body > footer"), rail: de.classList.contains("ws-rail") };
});
const PAGES = ["/", "/files/fs/home/jesse", "/activejobs", "/batch_connect/sessions"];
// Stock pages that already scroll sideways at phone width set the bar: the
// sidebar layout must not be worse than the classic one.
await setLayout(ctx, "navbar");
const stockOverflow = {};
for (const [w, h] of [[390, 800], [320, 640]]) {
  await page.setViewportSize({ width: w, height: h });
  for (const path of PAGES) { await go(path); stockOverflow[`${w}${path}`] = Math.max((await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)), 0); }
}
await setLayout(ctx, "sidebar");
await page.addInitScript(() => { try { if (!sessionStorage.getItem("ws-test-cleared")) { localStorage.removeItem("ood-sidebar-rail"); localStorage.removeItem("ood-sidebar-rail-narrow"); sessionStorage.setItem("ws-test-cleared", "1"); } } catch (e) {} });

for (const [w, h] of [[1280, 900], [1080, 1920], [992, 800]]) {
  await page.setViewportSize({ width: w, height: h });
  for (const path of PAGES) {
    await go(path);
    const g = await geo();
    t.ok(g.overflowX <= 0, `${w}px ${path}: no sideways scroll (${g.overflowX})`);
    t.ok(g.side.shown && g.side.l === 0 && g.side.t === 0 && g.side.h === g.vh && g.side.w > 200, `${w}px ${path}: sidebar is full height at the left edge, expanded`);
    t.ok(g.main.l >= g.side.r && g.top.l >= g.side.r, `${w}px ${path}: content and top bar start right of the sidebar`);
    t.ok(g.top.t === 0, `${w}px ${path}: top bar at the top`);
    t.ok(!g.footer || !g.footer.shown, `${w}px ${path}: stock footer hidden`);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const g2 = await geo();
    t.ok(g2.side.t === 0 && g2.side.h === g2.vh && g2.top.t === 0, `${w}px ${path}: sidebar and top bar stay put when scrolled`);
  }
}

// the band where the rail is the default
for (const w of [768, 900, 991]) {
  await page.setViewportSize({ width: w, height: 900 });
  await go("/files/fs/home/jesse");
  const g = await geo();
  t.ok(g.rail && g.side.w < 80 && g.side.shown, `${w}px: sidebar is an icon rail by default (${g.side.w}px)`);
  t.ok(g.main.l >= g.side.r && g.overflowX <= 0 && g.main.w >= w - 80, `${w}px: content has the rest of the width, no sideways scroll`);
}

// phones and 400% zoom (a 1280px window at 400% is 320 CSS px wide)
for (const [w, h] of [[390, 800], [320, 640]]) {
  await page.setViewportSize({ width: w, height: h });
  for (const path of PAGES) {
    await go(path);
    const g = await geo();
    t.ok(g.overflowX <= stockOverflow[`${w}${path}`], `${w}px ${path}: no more sideways scroll than the stock page (${g.overflowX} vs ${stockOverflow[`${w}${path}`]})`);
    const shell = await page.evaluate(() => { const vw = document.documentElement.clientWidth; return [...document.querySelectorAll("body > header, body > header *")].filter((e) => e.getBoundingClientRect().right > vw + 1 && !e.closest(".dropdown-menu")).length; });
    t.eq(shell, 0, `${w}px ${path}: the top bar fits the screen`);
    t.ok(!g.side.shown || g.side.r <= 0, `${w}px ${path}: sidebar is off screen`);
    t.ok(g.main.l >= 0 && g.main.r <= w + 1, `${w}px ${path}: content column fits the screen`);
  }
  await go("/");
  await page.click(".ws-menu-btn");
  await page.waitForTimeout(500);
  const open = await geo();
  t.ok(open.side.shown && open.side.l === 0 && open.side.w >= 240, `${w}px: menu button opens the sidebar`);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  const btn = await page.evaluate(() => { const b = document.querySelector("#ws_search_btn").getBoundingClientRect(); return { w: Math.round(b.width), name: document.querySelector("#ws_search_btn").getAttribute("aria-label") }; });
  t.ok(btn.w >= 40 && btn.w <= 48 && btn.name, `${w}px: search is an icon button with a name (${btn.w}px)`);
}

// dialogs and downloads at desktop width
await page.setViewportSize({ width: 1280, height: 900 });
await go("/files/fs/home/jesse");
const before = await geo();
await page.click("#new-file-btn").catch(() => page.getByRole("button", { name: /New File/ }).click());
await page.waitForTimeout(700);
const modal = await page.evaluate(() => { const m = document.querySelector(".modal.show .modal-dialog, .swal2-popup"); const bd = document.querySelector(".modal-backdrop, .swal2-container"); if (!m) return null; const a = m.getBoundingClientRect(), b = bd ? bd.getBoundingClientRect() : null; return { cx: Math.round(a.left + a.width / 2), backdropW: b && Math.round(b.width), backdropL: b && Math.round(b.left), vw: window.innerWidth }; });
t.ok(modal, "a dialog opens from the Files page");
if (modal) {
  t.ok(modal.backdropL === 0 && modal.backdropW >= modal.vw - 20, `dialog backdrop covers the whole window (${modal.backdropL}, ${modal.backdropW})`);
  t.ok(Math.abs(modal.cx - modal.vw / 2) < 140, `dialog is near the centre of the window (${modal.cx})`);
}
await page.keyboard.press("Escape");
await page.waitForTimeout(500);
await page.locator("tbody tr input[type=checkbox]").nth(1).check();
const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }).catch(() => null), page.click("#download-btn")]);
t.ok(dl, "a download started from the Files page");
await page.waitForTimeout(800);
const after = await geo();
t.ok(JSON.stringify(after.main) === JSON.stringify(before.main) && after.overflowX <= 0, `page layout unchanged after a download was started (${dl ? "download seen" : "no download event"})`);
await page.hover("#ws_nav_list a >> nth=2");
await page.click(".ws-top .dropdown-toggle >> nth=0");
await page.waitForTimeout(300);
const menu = await page.evaluate(() => { const m = document.querySelector(".ws-top .dropdown-menu.show"); if (!m) return null; const b = m.getBoundingClientRect(); return { l: b.left, r: b.right, vw: window.innerWidth }; });
t.ok(menu && menu.l >= 0 && menu.r <= menu.vw, "top bar menus open inside the window");

// footer shown on request sits in the content column
conf("ood_sidebar:\\n  footer: show");
await go("/");
let g = await geo();
t.ok(g.footer && g.footer.shown && g.footer.l >= g.side.r && g.overflowX <= 0, "footer show: footer is visible beside the sidebar");
conf(null);
await setLayout(ctx, "navbar");
await browser.close();
t.done();
