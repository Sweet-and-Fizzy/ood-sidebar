// The mechanism on every kind of page: sidebar users get the shell, everything
// else is untouched, and classic pages are identical to stock.
import { readFileSync } from "node:fs";
import { login, get, sh, restartPun, setLayout, normalise, checker, PLUGIN, punLog } from "./lib.mjs";
const t = checker("mechanism");
const PAGES = {
  home: "/", files: "/files/fs/home/jesse", activejobs: "/activejobs", editor: "/files/edit/fs/home/jesse/spike.txt",
  sessions: "/batch_connect/sessions", bc_form: "/batch_connect/sys/bc_desktop/session_contexts/new",
  projects: "/projects", notfound: "/nope-nope",
};
const RAW = { download: "/files/fs/home/jesse/spike.txt?download=1", user_html: "/files/fs/home/jesse/spike.html" };
sh(`printf '<html><body><header>user header</header><p>mine</p></body></html>' > /home/jesse/spike.html; echo hello > /home/jesse/spike.txt; chown jesse:jesse /home/jesse/spike.*`);

const { browser, ctx } = await login();
const VERSION = readFileSync(new URL("../../VERSION", import.meta.url), "utf8").trim();
const readyLines = () => Number(sh(`grep -c "ood-sidebar: ${VERSION} ready" /var/log/ondemand-nginx/jesse/error.log || true`).trim());
const readyBefore = readyLines();
restartPun();
await get(ctx, "/");
t.ok(readyLines() > readyBefore, "this start-up logged a ready line");

// classic, plugin installed
await setLayout(ctx, "navbar");
const classic = {};
for (const [n, p] of Object.entries({ ...PAGES, ...RAW })) classic[n] = await get(ctx, p);
const frame = await get(ctx, PAGES.files, { "Turbo-Frame": "directory" });

// sidebar
await setLayout(ctx, "sidebar");
for (const [n, p] of Object.entries(PAGES)) {
  const r = await get(ctx, p);
  t.eq(r.status, classic[n].status, `${n}: same status as classic`);
  t.ok(/<body class="ws[^"]*" data-ws-slash="true">/.test(r.body), `${n}: body has the sidebar class`);
  t.ok(r.body.includes('id="ws_side"') && r.body.includes('class="ws-top'), `${n}: shell present`);
  t.ok(!r.body.includes("navbar-expand-md"), `${n}: classic navbar absent`);
  t.eq((r.body.match(/<header>/g) || []).length, 1, `${n}: one header`);
  t.ok(/<link[^>]+ood-sidebar\/ood-sidebar\.css\?v=/.test(r.body) && /<script[^>]+ood-sidebar\/ood-sidebar\.js\?v=/.test(r.body), `${n}: plugin stylesheet and script loaded`);
  t.ok(r.body.trimEnd().endsWith("</html>"), `${n}: page is complete`);
  t.ok(r.body.indexOf('class="skip-link') < r.body.indexOf('id="ws_side"'), `${n}: skip link comes before the sidebar`);
}
for (const [n, p] of Object.entries(RAW)) t.eq((await get(ctx, p)).body, classic[n].body, `${n}: untouched for a sidebar user`);
const f2 = await get(ctx, PAGES.files, { "Turbo-Frame": "directory" });
t.eq(normalise(f2.body), normalise(frame.body), "turbo-frame response untouched for a sidebar user");
t.ok(!f2.body.includes("ws_side"), "turbo-frame response has no shell");
const lp = await get(ctx, "/settings/layout");
t.ok(lp.body.includes("navbar-expand-md") && !lp.body.includes('id="ws_side"'), "layout page is classic for a sidebar user");

// classic with the plugin installed is identical to stock (plugin removed)
await setLayout(ctx, "navbar");
sh(`mv ${PLUGIN} /root/ood-sidebar.off`); restartPun();
try {
  for (const [n, p] of Object.entries(PAGES)) {
    const stock = await get(ctx, p);
    const same = normalise(stock.body) === normalise(classic[n].body);
    t.ok(same, `${n}: classic page identical to stock`);
    if (!same) {
      const a = normalise(stock.body).split("\n"), b = normalise(classic[n].body).split("\n");
      const i = a.findIndex((l, k) => l !== b[k]);
      console.log(`    first difference line ${i}:\n      stock : ${(a[i] || "").trim().slice(0, 160)}\n      plugin: ${(b[i] || "").trim().slice(0, 160)}`);
    }
  }
} finally { sh(`mv /root/ood-sidebar.off ${PLUGIN}`); restartPun(); }
await browser.close();
t.done();
