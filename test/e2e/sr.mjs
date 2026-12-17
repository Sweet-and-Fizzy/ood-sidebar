// What a screen reader is given: the browser's accessibility tree for the
// sidebar shell (roles, names, states), the Tab order, and what is announced
// while searching. This is not a screen reader run; it checks the information
// a screen reader works from.
import { writeFileSync } from "node:fs";
import { login, D, setLayout, checker } from "./lib.mjs";
const t = checker("sr");
const { browser, ctx, page } = await login();
const go = async (p) => { await page.goto(D + p, { waitUntil: "load" }); await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); };
await setLayout(ctx, "sidebar");
await go("/files/fs/home/jesse");
let log = "";
const say = (title, text) => { log += `\n## ${title}\n${text}\n`; };

// landmarks: each has a role, and same-role landmarks have different names
const marks = await page.evaluate(() => {
  const role = (e) => e.getAttribute("role") || ({ NAV: "navigation", MAIN: "main", HEADER: e.parentElement === document.body ? "banner" : "", FOOTER: e.parentElement === document.body ? "contentinfo" : "", ASIDE: "complementary", SECTION: e.hasAttribute("aria-label") || e.hasAttribute("aria-labelledby") ? "region" : "" })[e.tagName] || "";
  const name = (e) => e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") || "").split(" ").map((i) => (document.getElementById(i) || {}).textContent || "").join(" ").trim();
  return [...document.querySelectorAll("header, nav, main, footer, aside, section, [role]")].map((e) => ({ role: role(e), name: name(e), hidden: !e.getClientRects().length }))
    .filter((m) => ["banner", "navigation", "main", "contentinfo", "complementary", "region", "search", "dialog"].includes(m.role) && !m.hidden);
});
say("Landmarks on the Files page", marks.map((m) => `${m.role}${m.name ? ` "${m.name}"` : ""}`).join("\n"));
const navs = marks.filter((m) => m.role === "navigation");
t.ok(navs.length >= 1 && navs.every((n) => n.name) && new Set(navs.map((n) => n.name)).size === navs.length, `every navigation landmark has its own name (${navs.map((n) => n.name).join(" | ")})`);
t.eq(marks.filter((m) => m.role === "main").length, 1, "one main landmark");
t.eq(marks.filter((m) => m.role === "banner").length, 1, "one banner landmark");

// the tree a screen reader walks
const side = await page.locator("#ws_side").ariaSnapshot();
const top = await page.locator("body > header").ariaSnapshot();
say("Sidebar, as exposed", side); say("Top bar, as exposed", top);
t.ok(/- navigation/.test(side) || /navigation/.test(marks.map((m) => m.role).join()), "the sidebar is a navigation landmark");
t.ok(/link "Home Directory"[^\n]*\n?/.test(side), "links are exposed by their visible name");
t.ok(/\[current\]|current=page|\[current=page\]/.test(side) || await page.locator('#ws_side a[aria-current="page"]').count() === 1, "exactly one link is exposed as the current page");
t.ok(!/img(?! ")|button\n|link\n|- link$/m.test(side + top), "no unnamed images, buttons or links in the shell");
const groups = await page.evaluate(() => [...document.querySelectorAll("#ws_nav_list ul[aria-label]")].map((u) => u.getAttribute("aria-label").trim()));
t.ok(groups.length >= 3 && groups.every(Boolean), `each group of links is a list named by its heading (${groups.join(", ")})`);

// Tab order from the top of the page: role and name of each stop
await page.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
const stops = [];
for (let i = 0; i < 40; i++) {
  await page.keyboard.press("Tab");
  const s = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect();
    return { tag: e.tagName.toLowerCase(), role: e.getAttribute("role") || "", name: (e.getAttribute("aria-label") || e.textContent.trim() || e.getAttribute("title") || e.getAttribute("placeholder") || "").replace(/\s+/g, " ").slice(0, 40), where: e.closest("#ws_side") ? "sidebar" : e.closest("body > header") ? "topbar" : e.classList.contains("ws-skip") ? "skip" : "content", seen: r.width > 0 && r.height > 0, expanded: e.getAttribute("aria-expanded"), ring: getComputedStyle(e).outlineStyle !== "none" || getComputedStyle(e).boxShadow !== "none" }; });
  if (!s) break; stops.push(s); if (s.where === "content") break;
}
say("Tab order to the first stop in the page content", stops.map((s, i) => `${i + 1}. [${s.where}] ${s.role || s.tag} "${s.name}"${s.expanded !== null ? ` expanded=${s.expanded}` : ""}`).join("\n"));
t.eq(stops[0] && stops[0].where, "skip", "first Tab stop is the skip link");
t.ok(stops.every((s) => s.name), "every Tab stop has a name");
t.ok(stops.every((s) => s.seen), "every Tab stop is visible when focused");
t.ok(stops.every((s) => s.ring), "every Tab stop shows a focus indicator");
const order = stops.map((s) => s.where).filter((w, i, a) => w !== a[i - 1]).join(" > ");
say("Order of regions", order);
t.ok(/^skip > (sidebar > topbar|topbar > sidebar) > content$/.test(order), `regions are visited once each, shell before content (${order})`);
// the skip link moves focus past the shell
await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0, 0); });
await page.keyboard.press("Tab"); await page.keyboard.press("Enter"); await page.keyboard.press("Tab");
t.eq(await page.evaluate(() => !!document.activeElement.closest("#main_container")), true, "after the skip link, the next Tab stop is in the page content");

// search: what is announced
await go("/");
const opener = page.locator("#ws_search_btn");
say("Search button, as exposed", await opener.ariaSnapshot());
await opener.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(500);
const dlg = await page.locator("#ws_palette").ariaSnapshot();
say("Search dialog, as opened", dlg);
t.ok(/dialog "/.test(dlg), "the search is exposed as a named dialog");
t.ok(/combobox "/.test(dlg), "its field is exposed as a named combobox");
const live = await page.evaluate(() => { const s = document.getElementById("ws_pal_status"); return { live: s.getAttribute("aria-live") || (s.getAttribute("role") === "status" ? "polite" : ""), hiddenFromSight: s.getBoundingClientRect().width <= 1 || getComputedStyle(s).clip !== "auto" || s.className.includes("visually-hidden"), text: s.textContent.trim() }; });
t.ok(live.live === "polite" && live.text, `the number of results is in a polite live region ("${live.text}")`);
await page.keyboard.type("jobs"); await page.waitForTimeout(500);
const after = await page.evaluate(() => { const i = document.querySelector("#ws_palette input"); const o = document.getElementById(i.getAttribute("aria-activedescendant")); return { status: document.getElementById("ws_pal_status").textContent.trim(), active: o ? o.textContent.trim().replace(/\s+/g, " ") : null, selected: o && o.getAttribute("aria-selected"), expanded: i.getAttribute("aria-expanded"), controls: !!document.getElementById(i.getAttribute("aria-controls")) }; });
say("After typing \"jobs\"", JSON.stringify(after, null, 1));
t.ok(/\d+ results?/.test(after.status), `typing updates the announced count ("${after.status}")`);
t.ok(after.active && after.selected === "true" && after.controls, `the highlighted result is exposed to the field ("${after.active}")`);
await page.keyboard.press("ArrowDown");
const moved = await page.evaluate(() => { const i = document.querySelector("#ws_palette input"); const o = document.getElementById(i.getAttribute("aria-activedescendant")); return o && o.textContent.trim().replace(/\s+/g, " "); });
t.ok(moved && moved !== after.active, `arrow keys move the exposed selection ("${moved}")`);
const behind = await page.evaluate(() => { const p = document.getElementById("ws_palette"); return { modal: p.getAttribute("aria-modal") || (p.querySelector("[aria-modal]") || { getAttribute() {} }).getAttribute("aria-modal"), inert: ["#ws_side", "#main_container"].map((s) => { const e = document.querySelector(s); return !!(e.closest("[inert]") || e.closest("[aria-hidden=true]")); }) }; });
say("Page behind the open dialog", JSON.stringify(behind));
t.ok(behind.modal === "true", "the dialog says it is modal");
const cut = await page.evaluate(() => ["#ws_side", "body > header", "#main_container"].every((s) => document.querySelector(s).closest("[inert]")));
t.ok(cut, "while the dialog is open, the sidebar, top bar and page are inert");
const none = await (async () => { await page.keyboard.type("zzzz"); await page.waitForTimeout(500); return page.evaluate(() => ({ expanded: document.querySelector("#ws_pal_input").getAttribute("aria-expanded"), strays: document.querySelectorAll("#ws_pal_list > :not([role=option])").length, shown: !document.getElementById("ws_pal_none").hidden, status: document.getElementById("ws_pal_status").textContent })); })();
t.ok(none.expanded === "false" && none.strays === 0 && none.shown && /Nothing matches/.test(none.status), "no results: the list reports closed, holds nothing but options, and the message is shown and announced");
// Tab moves between the dialog's own controls and never leaves it
const seen = new Set();
for (let i = 0; i < 6; i++) { await page.keyboard.press("Tab"); seen.add(await page.evaluate(() => document.activeElement.id + "|" + !!document.activeElement.closest("#ws_palette"))); }
t.ok([...seen].every((x) => x.endsWith("|true")) && [...seen].some((x) => x.startsWith("ws_pal_close")), `Tab reaches a Close button and stays in the dialog (${[...seen].join(" ")})`);
// anyone can turn the "/" shortcut off for themselves
await page.locator("#ws_pal_slash").focus(); await page.keyboard.press("Enter");
t.eq((await page.textContent("#ws_pal_slash")).trim(), "Turn on the / shortcut", "the / shortcut has an off switch in the dialog");
await page.locator("#ws_pal_close").focus(); await page.keyboard.press("Enter");
t.eq(await page.evaluate(() => document.getElementById("ws_palette").hidden && !document.querySelector("[inert]")), true, "the Close button closes the dialog and frees the page");
await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press("/"); await page.waitForTimeout(200);
t.eq(await page.evaluate(() => document.getElementById("ws_palette").hidden), true, "with the shortcut turned off, / does nothing");
t.eq(await page.evaluate(() => document.querySelector(".ws-slash-hint").hidden), true, "and the / hint on the search button is removed");
await page.evaluate(() => localStorage.removeItem("ood-sidebar-slash"));
await page.locator("#ws_search_btn").focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(300);
await page.keyboard.press("Escape");
t.eq(await page.evaluate(() => document.activeElement.id), "ws_search_btn", "closing returns focus to the search button");

// top bar: plain links and buttons, not a menu bar without arrow keys
const bar = await page.evaluate(() => ({ menubar: document.querySelectorAll(".ws-top [role=menubar]").length, orphans: document.querySelectorAll(".ws-top .navbar-nav > li > [role=menuitem]").length, toggles: [...document.querySelectorAll(".ws-top .navbar-nav > li > .dropdown-toggle")].map((e) => e.getAttribute("role")).join(",") }));
t.ok(bar.menubar === 0 && bar.orphans === 0 && /^button(,button)*$/.test(bar.toggles), `the top bar is links and menu buttons, not a menu bar (${JSON.stringify(bar)})`);
t.ok(/link "Log Out"|link "[^"]*Layout/.test(await page.locator("body > header").ariaSnapshot()), "top-bar entries are exposed as links");
await page.locator(".ws-top .dropdown-toggle >> nth=0").focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(200);
t.eq(await page.evaluate(() => document.activeElement.getAttribute("aria-expanded")), "true", "a top-bar menu opens from the keyboard and reports it");
await page.keyboard.press("Escape");

// collapse button: state is exposed
await page.locator("#ws_collapse").focus(); await page.keyboard.press("Enter");
const railed = await page.locator("#ws_side").ariaSnapshot();
say("Sidebar collapsed to icons, as exposed", railed);
t.ok(/link "Home Directory"/.test(railed), "collapsed to icons, links keep their names");
t.ok(/button "[^"]*(Expand|expand)[^"]*"/.test(railed), "the collapse button's name says what it will do now");
// collapsed: a sighted keyboard user sees the name of the focused icon
await page.locator('#ws_side a[title="Active Jobs"]').focus(); await page.waitForTimeout(100);
const tip = await page.evaluate(() => { const t = document.querySelector(".ws-tip"); const r = t.getBoundingClientRect(); const a = document.activeElement.getBoundingClientRect(); return { text: t.textContent, shown: !t.hidden && r.width > 0, beside: r.left >= a.right && Math.abs((r.top + r.height / 2) - (a.top + a.height / 2)) < 6 }; });
t.ok(tip.shown && tip.text === "Active Jobs" && tip.beside, `collapsed to icons, the focused link's name is shown beside it (${JSON.stringify(tip)})`);
await page.keyboard.press("Escape");
t.eq(await page.evaluate(() => document.querySelector(".ws-tip").hidden), true, "Escape dismisses the name");
await page.locator("#ws_collapse").focus(); await page.keyboard.press("Enter");

// phone menu
await page.setViewportSize({ width: 390, height: 800 }); await go("/");
const menu = page.locator(".ws-menu-btn");
say("Phone: menu button", await menu.ariaSnapshot());
const hiddenLinks = await page.evaluate(() => [...document.querySelectorAll("#ws_side a")].filter((a) => { const s = getComputedStyle(a.closest("#ws_side")); return s.visibility !== "hidden"; }).length);
t.eq(hiddenLinks, 0, "phone: the closed menu's links are hidden from screen readers and the Tab order");
await menu.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(500);
const closeBtn = await page.evaluate(() => { const b = document.querySelector("#ws_side .ws-side-close"); return !!b && b.getBoundingClientRect().width > 20 && !!b.getAttribute("aria-label"); });
t.ok(closeBtn, "phone: the open menu has a named Close button");
const open = await page.evaluate(() => ({ expanded: document.querySelector(".ws-menu-btn").getAttribute("aria-expanded"), focusIn: !!document.activeElement.closest("#ws_side"), visible: getComputedStyle(document.getElementById("ws_side")).visibility }));
say("Phone: menu opened", JSON.stringify(open));
t.eq(open.expanded, "true", "phone: the menu button reports that its menu is open");
t.ok(open.visible === "visible" && open.focusIn, "phone: opening the menu moves focus into it");
await page.keyboard.press("Escape"); await page.waitForTimeout(500);
t.eq(await page.evaluate(() => document.activeElement.classList.contains("ws-menu-btn")), true, "phone: Escape closes the menu and returns focus to its button");

// Layout page
await page.setViewportSize({ width: 1280, height: 900 }); await go("/settings/layout");
await setLayout(ctx, "sidebar"); await page.goto(D + "/settings/layout?status=saved", { waitUntil: "load" }); await page.waitForTimeout(400);
t.eq(await page.evaluate(() => document.activeElement.textContent.trim()), "Your layout was saved.", "Layout page: the result of saving has focus on arrival, so it is read out");
t.ok(/^Layout - /.test(await page.title()), `Layout page: the title names the page and the site (${await page.title()})`);
say("Layout page, as exposed", await page.locator("#main_container").ariaSnapshot());
const transcript = "# What a screen reader is given (accessibility tree), OOD 4.2.5, sidebar layout\n" + log;
writeFileSync("sr-transcript.md", transcript);
// The published copy; only refreshed from the stock container, not from other hosts.
if (!process.env.OOD_BASE) writeFileSync(new URL("../../docs/accessibility-tree.md", import.meta.url), transcript);
await setLayout(ctx, "navbar");
await browser.close();
t.done();
