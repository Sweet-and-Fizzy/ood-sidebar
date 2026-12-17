// Project Manager, end to end, in both layouts: create a project, open it,
// open the new-launcher form, edit, delete. The sidebar layout must behave as
// classic does: same script errors, same result, nothing pushed off the page.
import { login, D, setLayout, checker } from "./lib.mjs";
const t = checker("projects");
const { browser, ctx, page } = await login();
const errors = []; page.on("pageerror", (e) => errors.push(String(e).slice(0, 120)));
const settle = async () => { await page.waitForLoadState("load"); await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {}); };
const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const out = {};
for (const layout of ["navbar", "sidebar"]) {
  await setLayout(ctx, layout);
  errors.length = 0;
  const o = (out[layout] = { steps: {} });
  const name = `Sidebar test ${layout}`;
  await page.goto(D + "/projects/new"); await settle();
  await page.fill("#project_name", name);
  await page.getByRole("button", { name: "Save" }).click(); await settle();
  o.steps.created = await page.getByText(name).first().isVisible().catch(() => false);
  o.indexOverflow = await overflow();
  await page.getByRole("link", { name }).first().click(); await settle();
  o.showUrl = /\/projects\/[^/]+$/.test(new URL(page.url()).pathname);
  o.steps.show = await page.locator("#main_container").getByText(name).first().isVisible().catch(() => false);
  o.showOverflow = await overflow();
  o.showHeadings = await page.evaluate(() => [...document.querySelectorAll("#main_container :is(h1,h2,h3)")].map((h) => h.tagName + ":" + h.textContent.trim().replace(/(Navbar|Sidebar|:.*)$/i, "").slice(0, 30)));
  if (layout === "sidebar") {
    o.current = await page.evaluate(() => [...document.querySelectorAll('#ws_nav_list a[aria-current="page"]')].map((a) => a.textContent.trim()));
    await page.screenshot({ path: "shots/project-show-1280.png" });
    await page.setViewportSize({ width: 390, height: 800 }); await settle();
    o.phoneOverflow = await overflow();
    await page.screenshot({ path: "shots/project-show-390.png" });
    await page.setViewportSize({ width: 1280, height: 900 });
  } else {
    await page.setViewportSize({ width: 390, height: 800 }); await settle();
    o.phoneOverflow = await overflow();
    await page.setViewportSize({ width: 1280, height: 900 });
  }
  const showUrl = page.url();
  const newLauncher = page.getByRole("link", { name: /new launcher/i }).first();
  o.steps.launcherLink = await newLauncher.isVisible().catch(() => false);
  if (o.steps.launcherLink) {
    await newLauncher.click(); await settle();
    o.steps.launcherForm = await page.locator("#main_container form").first().isVisible().catch(() => false);
    if (layout === "sidebar") await page.screenshot({ path: "shots/project-launcher-1280.png" });
    const title = page.locator('#main_container input[type="text"]').first();
    if (await title.isVisible().catch(() => false)) {
      await title.fill("Test launcher");
      await page.getByRole("button", { name: /save/i }).first().click(); await settle();
      o.steps.launcherSaved = await page.getByText("Test launcher").first().isVisible().catch(() => false);
    }
  }
  await page.goto(showUrl); await settle();
  o.files = await page.locator("#main_container").getByText(/directory|files/i).first().isVisible().catch(() => false);
  // delete, through the index page's own control
  await page.goto(D + "/projects"); await settle();
  page.once("dialog", (d) => d.accept());
  const del = page.locator('#main_container a[data-method="delete"], #main_container form[method="post"] button').filter({ hasText: /delete/i }).first();
  o.steps.deleteControl = await del.isVisible().catch(() => false);
  if (o.steps.deleteControl) { await del.click(); await settle(); await page.locator(".modal.show .btn-danger, .modal.show button:has-text('Confirm')").first().click({ timeout: 2000 }).catch(() => {}); await settle(); }
  await page.goto(D + "/projects"); await settle();
  o.steps.deleted = !(await page.getByText(name).first().isVisible().catch(() => false));
  o.errors = [...errors];
}
console.log(JSON.stringify(out, null, 1));
const c = out.navbar, s = out.sidebar;
t.eq(JSON.stringify(s.steps), JSON.stringify(c.steps), "every Project Manager step ends the same way in both layouts");
t.ok(s.steps.created && s.steps.show, "a project can be created and opened in the sidebar layout");
t.eq(JSON.stringify(s.showHeadings), JSON.stringify(c.showHeadings), "the project page has the same headings in both layouts");
t.ok(s.errors.length <= c.errors.length, `no script errors beyond classic (${s.errors.length} vs ${c.errors.length})`);
t.ok(s.indexOverflow <= Math.max(0, c.indexOverflow) && s.showOverflow <= Math.max(0, c.showOverflow), "nothing is pushed off the page at desktop width");
t.ok(s.phoneOverflow <= Math.max(0, c.phoneOverflow), `phone width: no more sideways scroll than classic (${s.phoneOverflow} vs ${c.phoneOverflow})`);
t.eq((s.current || []).join(","), "Project Manager", "Project Manager stays marked as the current page inside a project");
await setLayout(ctx, "navbar");
await browser.close();
t.done();
