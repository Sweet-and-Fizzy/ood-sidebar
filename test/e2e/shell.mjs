// Structure of the sidebar shell in a real browser: landmarks, ids, parity
// with the classic menus, current-page marking, layout link.
import { login, D, setLayout, checker, conf } from "./lib.mjs";
const t = checker("shell");
const { browser, ctx, page } = await login();
const go = async (path) => { await page.goto(D + path, { waitUntil: "load" }); await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); };

await setLayout(ctx, "navbar");
await go("/");
const classicLinks = await page.evaluate(() => [...document.querySelectorAll("header nav .navbar-nav")].slice(0, 2)
  .flatMap((ul) => [...ul.querySelectorAll("a[href]")]).map((a) => a.getAttribute("href")).filter((h) => h && h !== "#"));
const classicTools = await page.evaluate(() => [...document.querySelectorAll("header nav a.dropdown-item[href], header nav a.nav-link[href]")].map((a) => a.getAttribute("href")).filter((h) => h && h !== "#"));

// duplicate ids the stock pages already have are the host's, not the plugin's
const PATHS = ["/", "/files/fs/home/jesse", "/activejobs", "/module-browser", "/batch_connect/sessions"];
const hostDups = {};
for (const path of PATHS) {
  await go(path);
  hostDups[path] = await page.evaluate(() => { const ids = {}; document.querySelectorAll("[id]").forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; }); return Object.entries(ids).filter(([, n]) => n > 1).map(([k]) => k); });
}

await setLayout(ctx, "sidebar");
for (const path of PATHS) {
  await go(path);
  const s = await page.evaluate(() => {
    const ids = {}; document.querySelectorAll("[id]").forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; });
    const focusable = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((e) => !e.closest("[hidden]"));
    return {
      dupIds: Object.entries(ids).filter(([, n]) => n > 1).map(([k]) => k),
      headers: document.querySelectorAll("header").length, mains: document.querySelectorAll('[role="main"], main').length,
      navs: [...document.querySelectorAll("nav")].map((n) => n.getAttribute("aria-label")),
      first: focusable[0] && focusable[0].className, skipTarget: !!document.querySelector("#main_container"),
      badLi: [...document.querySelectorAll("#ws_nav_list li")].filter((li) => !["UL", "OL"].includes(li.parentElement.tagName)).length,
      badUl: [...document.querySelectorAll("#ws_side ul")].filter((ul) => [...ul.children].some((c) => c.tagName !== "LI")).length,
      presentational: document.querySelectorAll('#ws_side [role="presentation"]').length,
      inlineStyles: document.querySelectorAll("#ws_side [style], header [style], #ws_palette [style]").length,
      current: [...document.querySelectorAll('#ws_nav_list a[aria-current="page"]')].map((a) => a.textContent.trim()),
      palHidden: document.querySelector("#ws_palette").hidden,
      labelled: [...document.querySelectorAll("#ws_nav_list .ws-nav-section:not(.ws-nav-loose) > ul")].every((ul) => (ul.getAttribute("aria-label") || "").trim()),
    };
  });
  t.eq(s.dupIds.filter((i) => !hostDups[path].includes(i)).join(","), "", `${path}: no duplicate ids beyond the stock page's own`);
  t.eq(s.headers, 1, `${path}: one header`); t.eq(s.mains, 1, `${path}: one main region`);
  t.ok(s.navs.includes("Main Menu") && s.navs.includes("Tools") && new Set(s.navs).size === s.navs.length, `${path}: navigation regions have distinct names (${s.navs})`);
  t.ok(/skip-link/.test(s.first || "") && s.skipTarget, `${path}: skip link is the first focusable element`);
  t.eq(s.badLi + s.badUl + s.presentational, 0, `${path}: sidebar lists are well formed`);
  t.eq(s.inlineStyles, 0, `${path}: no inline styles in the shell`);
  t.ok(s.palHidden && s.labelled, `${path}: search dialog hidden; section lists are labelled`);
  if (path === "/") t.eq(s.current.join(","), "Home", "home: Home is the current page");
  if (path.startsWith("/files")) t.eq(s.current.join(","), "Home Directory", "files: Home Directory is the current page");
  if (path === "/activejobs") t.eq(s.current.join(","), "Active Jobs", "active jobs: marked current");
  if (path === "/module-browser") t.eq(s.current.join(","), "Module Browser", "module browser: marked current");
  if (path.includes("sessions")) t.eq(s.current.join(","), "My Interactive Sessions", "sessions: marked current");
}

await go("/");
const side = await page.evaluate(() => [...document.querySelectorAll("#ws_nav_list a[href]")].map((a) => a.getAttribute("href")));
const tools = await page.evaluate(() => [...document.querySelectorAll("header a.dropdown-item[href], header a.nav-link[href]")].map((a) => a.getAttribute("href")).filter((h) => h && h !== "#"));
const all = new Set([...side, ...tools]);
const missing = [...new Set([...classicLinks, ...classicTools])].filter((h) => !all.has(h));
t.eq(missing.join(" "), "", "every link in the classic menus is reachable in the sidebar layout");

// pinned apps: the same entries the classic menu shows, cut to the site's menu length, with All Apps
conf("pinned_apps:\\n  - sys/*\npinned_apps_menu_length: 2");
await setLayout(ctx, "navbar");
await go("/");
const pinnedClassic = await page.evaluate(() => { const ul = document.querySelector('header ul.dropdown-menu[title="Apps"]'); return ul ? [...ul.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")) : null; });
await setLayout(ctx, "sidebar");
await go("/");
const pinnedSide = await page.evaluate(() => { const s = document.querySelector("#ws_nav_list .ws-nav-section"); return s ? { label: (s.querySelector(".ws-nav-label") || {}).textContent, hrefs: [...s.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")) } : null; });
t.ok(pinnedClassic && pinnedClassic.length >= 2, `classic shows a pinned apps menu (${pinnedClassic && pinnedClassic.length} links)`);
t.eq(pinnedSide && pinnedSide.label.trim(), "Apps", "pinned apps are the first sidebar section");
t.eq(JSON.stringify(pinnedSide && pinnedSide.hrefs), JSON.stringify(pinnedClassic), "pinned section lists exactly the classic menu's links, in order");
t.eq(await page.evaluate(() => document.querySelectorAll('#ws_nav_list a[href$="/apps/index"]').length), 1, "All Apps appears once");
conf(null);
await go("/");

const link = await page.evaluate(() => { const a = document.querySelector("a.ws-layout-link"); if (!a) return null; const r = a.getBoundingClientRect(); return { href: a.getAttribute("href"), w: r.width, h: r.height, name: (a.getAttribute("title") || "") + a.textContent.trim(), glyph: getComputedStyle(a.querySelector("i"), "::before").content }; });
t.ok(link && link.href.endsWith("/settings/layout") && link.w > 20 && link.h > 20 && /Layout/.test(link.name), "layout link is in the top bar, visible and named");
t.ok(link && link.glyph && link.glyph !== "none" && link.glyph !== "normal", `layout link icon has a glyph (${link && link.glyph})`);
await page.click("a.ws-layout-link");
t.ok(page.url().endsWith("/settings/layout") && await page.locator("#ood_sidebar_layout_page").isVisible(), "layout link opens the Layout page");
await page.getByRole("button", { name: "Use the classic top bar" }).click();
await page.waitForLoadState("load");
t.ok(await page.getByText("Your layout was saved.").isVisible(), "choosing a layout on the page saves and says so");
await go("/");
t.ok(await page.locator("nav.navbar-expand-md").isVisible() && !(await page.locator("#ws_side").count()), "after choosing classic, home is classic");
await setLayout(ctx, "navbar");
await browser.close();
t.done();
