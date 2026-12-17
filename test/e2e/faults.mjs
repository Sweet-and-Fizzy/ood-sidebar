// Break the plugin in different ways; every time the dashboard must still
// start and pages must be the complete classic layout. Also site settings.
import { login, get, csrf, D, sh, restartPun, setLayout, checker, PLUGIN, punLog, conf, SETTINGS } from "./lib.mjs";
const t = checker("faults");
const SITE_VIEWS = "/etc/ood/config/apps/dashboard/views";
const CORE = "/var/www/ood/apps/sys/dashboard/app/views";
const PAGES = ["/", "/files/fs/home/jesse", "/activejobs", "/nope-nope"];
const isClassic = (b) => b.includes("navbar-expand-md") && !b.includes('id="ws_side"') && !/<body class="ws/.test(b) && !b.includes("ood-sidebar.css") && b.trimEnd().endsWith("</html>");
const isSidebar = (b) => b.includes('id="ws_side"') && /<body class="ws/.test(b) && !b.includes("navbar-expand-md");
const logSince = (mark) => punLog().split(mark).pop();

const { browser, ctx } = await login();
await setLayout(ctx, "sidebar");
t.ok(isSidebar((await get(ctx, "/")).body), "baseline: sidebar user gets the sidebar");

async function withFile(path, content, name, check) {
  const bak = `/root/ood-sidebar-bak-${Date.now()}`;
  sh(`cp -p ${path} ${bak}; printf '%s' '${content}' > ${path}; chown root:root ${path}; chmod 644 ${path}; echo MARK-${name} >> /var/log/ondemand-nginx/jesse/error.log`);
  restartPun();
  try { await check(); } finally { sh(`cp -p ${bak} ${path}; rm -f ${bak}`); restartPun(); }
}
async function allClassic(name, logNeedle) {
  for (const p of PAGES) {
    const r = await get(ctx, p);
    t.ok(r.status < 500 && isClassic(r.body), `${name}: ${p} is the complete classic page (${r.status})`);
  }
  if (logNeedle) t.ok(logSince(`MARK-${name}`).includes(logNeedle), `${name}: log says "${logNeedle}"`);
}

await withFile(`${PLUGIN}/views/ood_sidebar/_shell.html.erb`, "<% raise %q(boom) %>", "shell-raises", () => allClassic("shell-raises", "ood-sidebar: classic layout for this page"));
await withFile(`${PLUGIN}/views/ood_sidebar/_sidebar.html.erb`, "<%= this is not ruby ( %>", "partial-syntax", () => allClassic("partial-syntax", "ood-sidebar: classic layout for this page"));
await withFile(`${PLUGIN}/lib/ood_sidebar/shell_helper.rb`, "module OodSidebar; module ShellHelper; def broken(; end; end", "helper-syntax", () => allClassic("helper-syntax", "ood-sidebar: disabled"));
await withFile(`${PLUGIN}/lib/ood_sidebar.rb`, "raise %q(x)", "module-raises", () => allClassic("module-raises", "ood-sidebar: disabled"));
await withFile(`${PLUGIN}/lib/ood_sidebar.rb`, "module OodSidebar; def nope(; end", "module-syntax", () => allClassic("module-syntax", "ood-sidebar: disabled"));
// a second copy of the plugin (a backup left in plugins/) must not stop the dashboard
sh(`cp -a ${PLUGIN} ${PLUGIN}.bak; echo MARK-twice >> /var/log/ondemand-nginx/jesse/error.log`); restartPun();
try {
  const two = await get(ctx, "/");
  t.ok(two.status === 200 && isSidebar(two.body), `second copy: the dashboard starts and the sidebar works (${two.status})`);
  t.ok(logSince("MARK-twice").includes("a second copy at"), "second copy: the log says it was ignored");
} finally { sh(`rm -rf ${PLUGIN}.bak`); restartPun(); }
// site settings that are not understood are reported, and the effective settings logged
sh("echo MARK-conf >> /var/log/ondemand-nginx/jesse/error.log");
conf("ood_sidebar:\\n  enbled: false\\n  footer: sideways");
await get(ctx, "/");
t.ok(/unknown setting "enbled"/.test(logSince("MARK-conf")) && /footer: "sideways" is not one of/.test(logSince("MARK-conf")) && /enabled: true, default_layout: navbar/.test(logSince("MARK-conf")), "mistakes in the site settings are logged, with the settings in effect");
conf(null);
// a settings file that cannot be read is not overwritten
sh(`cp -p ${SETTINGS} /tmp/settings.keep; printf ':sym: 1\\nother: kept\\n' > ${SETTINGS}`);
try {
  const token = await csrf(ctx);
  const resp = await ctx.request.post(D + "/settings/layout", { form: { layout: "sidebar", authenticity_token: token }, maxRedirects: 0 });
  t.ok(/status=failed/.test(resp.headers().location || ""), `unreadable settings file: the save is refused (${resp.headers().location})`);
  t.ok(sh(`cat ${SETTINGS}`).includes("other: kept"), "unreadable settings file: its contents are left as they were");
} finally { sh(`cp -p /tmp/settings.keep ${SETTINGS}; rm -f /tmp/settings.keep`); }
for (const f of ["layout_choice", "user_store", "layouts_controller"]) {
  await withFile(`${PLUGIN}/lib/ood_sidebar/${f}.rb`, "module OodSidebar; def cut_off(", `${f}-truncated`, async () => {
    await allClassic(`${f}-truncated`, "ood-sidebar: disabled");
    t.ok((await get(ctx, "/settings/layout")).status < 500 || f === "layouts_controller", `${f}-truncated: the Layout page is not an error page`);
  });
}
await withFile(`${PLUGIN}/sidebar_views/layouts/application.html.erb`, "<%= raise %q(wrapper) %>", "wrapper-raises", async () => {
  const r = await get(ctx, "/");
  t.ok(r.status === 500 || isClassic(r.body), `wrapper-raises: home is an error page or classic, not half a page (${r.status})`);
  t.ok(!r.body.includes('id="ws_side"'), "wrapper-raises: no shell");
  const lp = await get(ctx, "/settings/layout");
  t.ok(lp.status === 200 && isClassic(lp.body), "wrapper-raises: the Layout page still works, so the user can switch back");
});

// a file not owned by root: the whole plugin stands down (production only)
sh(`chown jesse ${PLUGIN}/lib/ood_sidebar/accent.rb; echo MARK-owner >> /var/log/ondemand-nginx/jesse/error.log`); restartPun();
try { await allClassic("owner", "is not owned by root"); } finally { sh(`chown root:root ${PLUGIN}/lib/ood_sidebar/accent.rb`); restartPun(); }
sh(`chmod g+w ${PLUGIN}/views/ood_sidebar/_topbar.html.erb; echo MARK-writable >> /var/log/ondemand-nginx/jesse/error.log`); restartPun();
try { await allClassic("writable", "writable by group or others"); } finally { sh(`chmod 644 ${PLUGIN}/views/ood_sidebar/_topbar.html.erb`); restartPun(); }

// site layout overrides
sh(`mkdir -p ${SITE_VIEWS}/layouts`);
try {
  sh(`sed 's#<header>#<div class="site-header">#; s#</header>#</div>#' ${CORE}/layouts/application.html.erb > ${SITE_VIEWS}/layouts/application.html.erb; echo MARK-noheader >> /var/log/ondemand-nginx/jesse/error.log`); restartPun();
  for (const p of PAGES) { const r = await get(ctx, p); t.ok(r.status < 500 && !r.body.includes('id="ws_side"') && r.body.includes("site-header"), `site layout without a header: ${p} is the site's page`); }
  t.ok(logSince("MARK-noheader").includes("host layout not recognised"), "site layout without a header: log says not recognised");
  sh(`sed 's#</body>#<!-- site-marker --></body>#' ${CORE}/layouts/application.html.erb > ${SITE_VIEWS}/layouts/application.html.erb`); restartPun();
  const r = await get(ctx, "/");
  t.ok(isSidebar(r.body) && r.body.includes("<!-- site-marker -->"), "site layout with a header: sidebar is built from the site's own layout");
} finally { sh(`rm -f ${SITE_VIEWS}/layouts/application.html.erb`); restartPun(); }

// site header-partial and footer overrides
try {
  sh(`mkdir -p ${SITE_VIEWS}/layouts/nav && printf '<li class="site-logo">SITE</li>' > ${SITE_VIEWS}/layouts/nav/_logo.html.erb && printf '<footer class="footer site-footer"><a href="/privacy">Privacy</a></footer>' > ${SITE_VIEWS}/layouts/_footer.html.erb`); restartPun();
  const r = await get(ctx, "/");
  t.ok(isSidebar(r.body), "site logo and footer overrides: sidebar still renders");
  t.ok(r.body.includes("site-footer") && !/<body class="[^"]*ws-footer-hide/.test(r.body), "footer auto: a site's own footer stays visible");
  conf("ood_sidebar:\\n  footer: hide");
  t.ok(/<body class="[^"]*ws-footer-hide/.test((await get(ctx, "/")).body), "footer hide: hidden even when customised");
} finally { sh(`rm -f ${SITE_VIEWS}/layouts/nav/_logo.html.erb ${SITE_VIEWS}/layouts/_footer.html.erb`); conf(null); }
t.ok(/<body class="[^"]*ws-footer-hide/.test((await get(ctx, "/")).body), "footer auto: the stock footer is hidden");
conf("ood_sidebar:\\n  footer: show");
t.ok(!/<body class="[^"]*ws-footer-hide/.test((await get(ctx, "/")).body), "footer show: stock footer shown");

// site settings
conf("ood_sidebar:\\n  enabled: false");
t.ok(isClassic((await get(ctx, "/")).body), "enabled false: sidebar user gets classic");
conf("ood_sidebar:\\n  slash_shortcut: false");
t.ok((await get(ctx, "/")).body.includes('data-ws-slash="false"'), "slash off is passed to the page");
conf("ood_sidebar:\\n  lock: true\\n  default_layout: sidebar");
let r = await get(ctx, "/");
t.ok(isSidebar(r.body) && !r.body.includes("ws-layout-link"), "locked to sidebar: no layout link in the top bar");
conf("ood_sidebar:\\n  default_layout: sidebar");
sh(`sed -i '/ood_sidebar_layout/d' ${SETTINGS}`);
t.ok(isSidebar((await get(ctx, "/")).body), "site default sidebar applies to a user with no saved choice");
await setLayout(ctx, "navbar");
t.ok(isClassic((await get(ctx, "/")).body), "user choice of navbar wins over a site default of sidebar");
conf("ood_sidebar: nonsense");
t.ok(isClassic((await get(ctx, "/")).body), "malformed site setting: defaults apply, nothing breaks");
conf("brand_bg_color: \"#7a0019\"");
await setLayout(ctx, "sidebar");
r = await get(ctx, "/");
t.ok(/<style[^>]*>html:not\(\[data-bs-theme="dark"\]\) body\.ws\{--ws-accent:#7a0019\}<\/style>/.test(r.body) && r.body.indexOf("--ws-accent:#7a0019") < r.body.indexOf("</head>"), "brand colour with enough contrast becomes the accent, in the head");
conf("brand_bg_color: \"#ffd54a\"");
t.ok(!(await get(ctx, "/")).body.includes("--ws-accent:#"), "brand colour without enough contrast is not used");
conf("nav_bar:\\n  - files\\n  - title: Docs\\n    url: https://example.org/docs\\n  - not_a_thing\\n  - help\\nhelp_bar:\\n  - user");
r = await get(ctx, "/");
t.ok(isSidebar(r.body) && r.body.includes("https://example.org/docs"), "custom nav_bar with an unknown entry: sidebar renders with the site's link");
conf(null);

// other response kinds for a sidebar user
r = await get(ctx, "/files/fs/home/jesse", { Accept: "application/json" });
t.ok(r.body.trim().startsWith("{") && !r.body.includes("ws_side"), "JSON response untouched");
r = await get(ctx, "/");
t.ok(isSidebar(r.body), "everything restored: sidebar works again");
await setLayout(ctx, "navbar");
await browser.close();
t.done();
