// Layout page and saving the choice: other settings are never lost.
import { login, get, D, sh, restartPun, SETTINGS, csrf, setLayout, checker, conf } from "./lib.mjs";
const t = checker("settings");
const readSettings = () => sh(`cat ${SETTINGS} 2>/dev/null || true`);

conf(null);
sh(`mkdir -p $(dirname ${SETTINGS}) && printf 'announcements:\\n  a1: "2026-01-01"\\nbatch_connect_templates:\\n  x:\\n    y: z\\n' > ${SETTINGS} && chown -R jesse:jesse /home/jesse/.config`);
restartPun();
const { browser, ctx } = await login();

let r = await get(ctx, "/settings/layout");
t.eq(r.status, 200, "layout page loads");
t.ok(/<header>\s*<span class="row">/.test(r.body) && r.body.includes("navbar-expand-md"), "layout page is drawn in the classic layout");
t.ok(r.body.includes("Use the sidebar") && r.body.includes("Use the classic top bar"), "both choices are offered");
t.ok(/<button[^>]*disabled[^>]*>Use the classic top bar|Use the classic top bar<\/button>/.test(r.body), "classic button present");

t.eq(await setLayout(ctx, "sidebar"), 302, "saving sidebar redirects");
let s = readSettings();
t.ok(/ood_sidebar_layout: sidebar/.test(s), "layout saved to the settings file");
t.ok(/a1: ['"]?2026-01-01/.test(s) && /"?y"?: z/.test(s), "existing settings kept after saving layout");

r = await get(ctx, "/settings/layout?status=saved");
t.ok(r.body.includes("Your layout was saved.") && r.body.includes('role="status"'), "saved message is in the page body");
t.ok(r.body.includes("navbar-expand-md"), "layout page stays classic for a sidebar user");
r = await get(ctx, "/settings/layout?status=<script>");
t.ok(!r.body.includes("Your layout was saved") && !r.body.includes("not a layout") && !r.body.includes("alert-warning\" role"), "unknown status shows nothing");

// a core settings write must keep the layout
let token = await csrf(ctx);
let p = await ctx.request.post(`${D}/settings`, { form: { "settings[announcements][a2]": "x", authenticity_token: token }, maxRedirects: 0 });
t.ok([302, 204].includes(p.status()), `core settings write accepted (${p.status()})`);
s = readSettings();
t.ok(/ood_sidebar_layout: sidebar/.test(s) && /a2: x/.test(s) && /a1:/.test(s), "layout kept after a core settings write");

const before = readSettings();
t.eq(await setLayout(ctx, "purple"), 302, "invalid value redirects");
t.eq(readSettings(), before, "invalid value changes nothing");
p = await ctx.request.post(`${D}/settings/layout`, { form: { layout: "navbar" }, maxRedirects: 0 });
t.ok(p.status() >= 400, `post without CSRF token refused (${p.status()})`);
t.eq(readSettings(), before, "post without token changes nothing");

conf("ood_sidebar:\\n  lock: true\\n  default_layout: navbar");
r = await get(ctx, "/settings/layout");
t.ok(!r.body.includes("Use the sidebar") && r.body.includes("for everyone"), "locked: no buttons, says so");
await setLayout(ctx, "navbar");
t.eq(readSettings(), before, "locked: post changes nothing");
r = await get(ctx, "/");
t.ok(r.body.includes("navbar-expand-md") && !r.body.includes('class="ws'), "locked to navbar: sidebar user gets classic");

conf("ood_sidebar:\\n  enabled: false");
r = await get(ctx, "/settings/layout");
t.ok(r.status === 200 && r.body.includes("switched off") && !r.body.includes("Use the sidebar"), "switched off: page says so");
conf(null);
t.eq(await setLayout(ctx, "navbar"), 302, "back to navbar");
await browser.close();
t.done();
