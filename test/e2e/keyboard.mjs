// Keyboard use: skip link, tab order, the search dialog, shortcuts, the rail.
import { login, D, setLayout, checker, conf, sh, SETTINGS } from "./lib.mjs";
const t = checker("keyboard");
const { browser, ctx, page } = await login();
const go = async (path) => { await page.goto(D + path, { waitUntil: "load" }); await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); };
const active = () => page.evaluate(() => { const e = document.activeElement; return { id: e.id, cls: String(e.className), tag: e.tagName, inSide: !!e.closest("#ws_side"), inTop: !!e.closest("body > header"), inPal: !!e.closest("#ws_palette"), inMain: !!e.closest("#main_container") || e.id === "main_container" }; });
const palOpen = () => page.evaluate(() => !document.querySelector("#ws_palette").hidden);
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 100)));

// errors the stock pages already raise are not the plugin's
await setLayout(ctx, "navbar");
const stockErrors = {};
for (const p of ["/", "/files/fs/home/jesse", "/activejobs", "/module-browser"]) { errors.length = 0; await go(p); stockErrors[p] = errors.length; }

await setLayout(ctx, "sidebar");
await page.addInitScript(() => { try { if (!sessionStorage.getItem("ws-test-cleared")) { localStorage.removeItem("ood-sidebar-rail"); localStorage.removeItem("ood-sidebar-rail-narrow"); sessionStorage.setItem("ws-test-cleared", "1"); } } catch (e) {} });
for (const p of ["/", "/files/fs/home/jesse", "/activejobs", "/module-browser"]) { errors.length = 0; await go(p); t.ok(errors.length <= stockErrors[p], `${p}: no script errors beyond the stock page's (${errors.length} vs ${stockErrors[p]}) ${errors[0] || ""}`); }

await go("/");
await page.keyboard.press("Tab");
let a = await active();
t.ok(/skip-link/.test(a.cls), "first Tab lands on the skip link");
const skipBox = await page.evaluate(() => { const b = document.activeElement.getBoundingClientRect(); const top = document.elementFromPoint(b.left + 5, b.top + 5); return { w: b.width, onTop: top === document.activeElement }; });
t.ok(skipBox.w > 40 && skipBox.onTop, "focused skip link is visible above the sidebar");
await page.keyboard.press("Enter");
await page.keyboard.press("Tab");
a = await active();
t.ok(a.inMain, "after the skip link, Tab continues inside the main content");

await go("/");
const order = [];
for (let i = 0; i < 40; i += 1) { await page.keyboard.press("Tab"); const x = await active(); order.push(x.inSide ? "S" : x.inTop ? "T" : x.inMain ? "M" : "?"); }
const seq = order.join("").replace(/(.)\1+/g, "$1");
t.ok(/^\??T+S+M/.test(seq), `tab order is skip link, top bar (search first), sidebar, then content (${seq})`);

// search dialog
await go("/");
await page.focus("#ws_search_btn");
t.ok(!(await palOpen()), "focusing the search button does not open the dialog");
t.eq(await page.getAttribute("#ws_search_btn", "aria-expanded"), "false", "search button reports collapsed");
await page.keyboard.press("Enter");
t.ok(await palOpen(), "Enter on the search button opens the dialog");
a = await active();
t.eq(a.id, "ws_pal_input", "focus moves into the dialog's field");
t.eq(await page.getAttribute("#ws_search_btn", "aria-expanded"), "true", "search button reports expanded");
for (let i = 0; i < 10; i += 1) await page.keyboard.press(i % 3 ? "Tab" : "Shift+Tab");
t.ok((await active()).inPal, "Tab and Shift+Tab stay inside the dialog");
const first = await page.getAttribute("#ws_pal_input", "aria-activedescendant");
await page.keyboard.press("ArrowDown");
const second = await page.getAttribute("#ws_pal_input", "aria-activedescendant");
const sel = await page.evaluate((id) => { const e = document.getElementById(id); return e && e.getAttribute("role") === "option" && e.getAttribute("aria-selected") === "true" && document.querySelectorAll('#ws_pal_list [aria-selected="true"]').length === 1; }, second);
t.ok(first && second && first !== second && sel, "arrow keys move the selection and it is exposed to assistive technology");
await page.locator("#ws_pal_input").focus();
await page.keyboard.type("zzzzqq");
await page.waitForTimeout(450);
t.ok((await page.textContent("#ws_pal_status")).includes("Nothing matches"), "an empty result is announced");
await page.keyboard.press("Escape");
t.ok(!(await palOpen()), "Esc closes the dialog");
t.eq((await active()).id, "ws_search_btn", "focus returns to the search button");

await page.click("#ws_search_btn");
await page.keyboard.type("active jobs");
await page.waitForTimeout(450);
t.ok((await page.textContent("#ws_pal_status")).trim() === "1 result", "the number of results is announced");
await page.keyboard.press("Enter");
await page.waitForURL(/activejobs/, { timeout: 15000 }).catch(() => {});
t.ok(page.url().includes("/activejobs"), "Enter opens the chosen page");

// shortcuts
await go("/");
await page.keyboard.press("/");
t.ok(await palOpen(), "/ opens the dialog when the shortcut is on");
await page.keyboard.press("Escape");
await page.keyboard.press("Control+k");
t.ok(await palOpen(), "Ctrl+K opens the dialog");
await page.keyboard.press("Escape");
t.ok((await active()).tag !== "INPUT", "focus is not left in the dialog");
await page.click("#ws_search_btn"); await page.keyboard.type("/");
t.eq(await page.inputValue("#ws_pal_input"), "/", "typing / inside the field types a slash");
await page.keyboard.press("Escape");
conf("ood_sidebar:\\n  slash_shortcut: false");
await go("/");
await page.keyboard.press("/");
t.ok(!(await palOpen()), "/ does nothing when the site turns the shortcut off");
t.eq(await page.locator("#ws_search_btn kbd").count(), 0, "the / hint is not shown when the shortcut is off");
await page.keyboard.press("Control+k");
t.ok(await palOpen(), "Ctrl+K still works when / is off");
conf(null);

// a menu entry that posts (the profile links do) must still post from the dialog
conf("profiles:\\n  team_a:\\n    dashboard_title: Team A\\nprofile_links:\\n  - profile: team_a\\n    title: Team A profile");
await go("/");
const hasProfile = await page.evaluate(() => !![...document.querySelectorAll('header a[data-method="post"]')].length);
if (hasProfile) {
  await page.click("#ws_search_btn"); await page.keyboard.type("Team A profile");
  const req = page.waitForRequest((r) => r.url().includes("/settings") && r.method() === "POST", { timeout: 8000 }).catch(() => null);
  await page.keyboard.press("Enter");
  t.ok(await req, "a menu entry that posts is posted, not opened as a plain link");
  await page.waitForLoadState("load").catch(() => {});
} else { t.ok(false, "the test profile link is present, so the posting case can run"); }
conf(null);
sh(`sed -i '/^profile:/d' ${SETTINGS}`);
await setLayout(ctx, "sidebar");

// rail
await page.setViewportSize({ width: 1280, height: 900 });
await go("/");
const rail = () => page.evaluate(() => ({ rail: document.documentElement.classList.contains("ws-rail"), exp: document.querySelector("#ws_collapse").getAttribute("aria-expanded"), text: document.querySelector("#ws_collapse").title }));
let r = await rail();
t.ok(!r.rail && r.exp === "true" && r.text === "Collapse sidebar", "wide screen: expanded by default, button says Collapse");
await page.click("#ws_collapse");
r = await rail();
t.ok(r.rail && r.exp === "false" && r.text === "Expand sidebar", "collapse button collapses and updates its state and name");
await go("/files/fs/home/jesse");
t.ok((await rail()).rail, "collapsed state survives a page load");
const names = await page.evaluate(() => [...document.querySelectorAll("#ws_nav_list a")].every((a) => (a.getAttribute("title") || "").length > 0));
t.ok(names, "collapsed links keep an accessible name");
await page.setViewportSize({ width: 900, height: 900 });
await page.waitForTimeout(200);
t.ok((await rail()).rail, "900px: rail by default");
await page.click("#ws_collapse");
await go("/");
t.ok(!(await rail()).rail, "900px: expanding is remembered at that width");
await page.setViewportSize({ width: 1280, height: 900 });
await page.waitForTimeout(200);
t.ok((await rail()).rail, "the wide-screen choice is kept separately");
await page.click("#ws_collapse");
await setLayout(ctx, "navbar");
await browser.close();
t.done();
