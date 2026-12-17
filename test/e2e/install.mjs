// The install and uninstall scripts, run inside the test container.
import { execFileSync } from "node:child_process";
import { login, get, sh, restartPun, setLayout, checker, PLUGIN, C } from "./lib.mjs";
const t = checker("install");
const REPO = new URL("../..", import.meta.url).pathname;
const W = "/var/www/ood/public/ood-sidebar";
const tryRun = (cmd) => { try { return { ok: true, out: sh(cmd) }; } catch (e) { return { ok: false, out: String(e.stdout || "") + String(e.stderr || "") }; } };
sh("rm -rf /tmp/ood-sidebar-src");
execFileSync("docker", ["cp", REPO, `${C}:/tmp/ood-sidebar-src`]);
sh("chmod -R a+rX /tmp/ood-sidebar-src");

const { browser, ctx } = await login();
await setLayout(ctx, "sidebar");

let r = tryRun("cd /tmp/ood-sidebar-src && su jesse -c 'sh bin/install' 2>&1");
t.ok(!r.ok && /run as root/.test(r.out), "install refuses to run as an ordinary user");

sh(`rm -rf ${PLUGIN} ${W}`);
r = tryRun("cd /tmp/ood-sidebar-src && sh bin/install --dry-run 2>&1");
t.ok(r.ok && /would run/.test(r.out) && !tryRun(`test -e ${PLUGIN}`).ok && !tryRun(`test -e ${W}`).ok, "dry run prints its steps and changes nothing");

restartPun();
r = await get(ctx, "/");
t.ok(r.status === 200 && r.body.includes("navbar-expand-md"), "without the plugin a sidebar user gets the stock classic page");
t.eq((await get(ctx, "/settings/layout")).status, 404, "without the plugin the Layout page does not exist");

// a directory of that name that is not this plugin is left alone
sh(`mkdir -p ${PLUGIN} && touch ${PLUGIN}/someone-elses-file`);
r = tryRun("cd /tmp/ood-sidebar-src && sh bin/install 2>&1");
t.ok(!r.ok && /is not ood-sidebar/.test(r.out) && tryRun(`test -e ${PLUGIN}/someone-elses-file`).ok, "install refuses to replace a directory that is not this plugin");
t.eq(sh("ls -A /etc/ood/config /var/www/ood/public | grep -c ood-sidebar.new || true").trim(), "0", "a refused install leaves no working files behind");
sh(`rm -rf ${PLUGIN} && mkdir -p ${PLUGIN}/lib && touch ${PLUGIN}/lib/ood_sidebar.rb ${PLUGIN}/stale-file.rb`);
r = tryRun("cd /tmp/ood-sidebar-src && sh bin/install 2>&1");
t.ok(r.ok && /installed/.test(r.out), "install runs as root");
t.ok(!tryRun(`test -e ${PLUGIN}/stale-file.rb`).ok, "install removes files left from an older copy");
t.eq(sh(`find ${PLUGIN} ${W} ! -user root | wc -l`).trim(), "0", "everything installed is owned by root");
t.eq(sh(`find ${PLUGIN} ${W} -perm /022 ! -type l | wc -l`).trim(), "0", "nothing installed is writable by group or others");
t.ok(tryRun(`su jesse -c 'test -r ${PLUGIN}/lib/ood_sidebar.rb && test -r ${W}/ood-sidebar.css'`).ok, "installed files are readable by users");
restartPun();
r = await get(ctx, "/");
t.ok(r.body.includes('id="ws_side"'), "after install a sidebar user gets the sidebar");
const css = await ctx.request.get(new URL("/public/ood-sidebar/ood-sidebar.css", "http://127.0.0.1:8083").href);
t.eq(css.status(), 200, "the stylesheet is served");

// a hardened root umask, and no plugins directory yet: users must still be able to read everything
sh("rm -rf /tmp/alt-config /tmp/alt-public && mkdir -p /tmp/alt-config /tmp/alt-public && chmod 755 /tmp/alt-config /tmp/alt-public");
r = tryRun("cd /tmp/ood-sidebar-src && (umask 077; sh bin/install --config-root /tmp/alt-config --public-root /tmp/alt-public) 2>&1");
t.ok(r.ok && tryRun("su jesse -c 'ls /tmp/alt-config/plugins >/dev/null && test -r /tmp/alt-config/plugins/ood-sidebar/lib/ood_sidebar.rb && test -r /tmp/alt-public/ood-sidebar/ood-sidebar.css'").ok, "installed under umask 077: a user can list the plugins directory and read the files");
r = tryRun("cd /tmp/ood-sidebar-src && sh bin/uninstall --config-root /tmp/alt-config --public-root /tmp/alt-public 2>&1");
t.ok(r.ok && !tryRun("test -e /tmp/alt-config/plugins").ok && !tryRun("test -e /tmp/alt-public/ood-sidebar").ok, "uninstall with custom roots removes both, and the empty plugins directory");
// a plugins directory that already exists and is closed to users is opened
sh("mkdir -p /tmp/alt-config/plugins && chmod 700 /tmp/alt-config/plugins");
r = tryRun("cd /tmp/ood-sidebar-src && sh bin/install --config-root /tmp/alt-config --public-root /tmp/alt-public 2>&1");
t.ok(r.ok && tryRun("su jesse -c 'ls /tmp/alt-config/plugins >/dev/null'").ok, "an existing plugins directory that users could not read is made readable");
r = tryRun("cd /tmp/ood-sidebar-src && sh bin/install --config-root 2>&1");
t.ok(!r.ok && /needs a directory/.test(r.out), "an option without its value is reported");
sh("rm -rf /tmp/alt-config /tmp/alt-public && mkdir -p /tmp/alt-config /tmp/alt-public");
r = tryRun("cd /tmp/ood-sidebar-src && sh bin/install --config-root /tmp/alt-config --public-root /tmp/alt-public 2>&1");
t.ok(r.ok && tryRun("test -f /tmp/alt-config/plugins/ood-sidebar/initializers/ood_sidebar.rb && test -f /tmp/alt-public/ood-sidebar/ood-sidebar.js").ok, "custom roots are honoured");
r = tryRun("cd /tmp/ood-sidebar-src && sh bin/install --public-root /nonexistent 2>&1");
t.ok(!r.ok && /does not exist/.test(r.out), "a missing directory is reported, not created");

r = tryRun("cd /tmp/ood-sidebar-src && sh bin/uninstall 2>&1");
t.ok(r.ok && !tryRun(`test -e ${PLUGIN}`).ok && !tryRun(`test -e ${W}`).ok, "uninstall removes both directories");
restartPun();
r = await get(ctx, "/");
t.ok(r.status === 200 && r.body.includes("navbar-expand-md") && !r.body.includes("ws_side"), "after uninstall the page is classic again");

sh("rm -rf /tmp/ood-sidebar-src /tmp/alt-config /tmp/alt-public");
execFileSync(`${REPO}bin/dev-sync`, [], { stdio: "ignore" });
await new Promise((res) => setTimeout(res, 1500));
t.ok((await get(ctx, "/")).body.includes('id="ws_side"'), "development copy restored");
await setLayout(ctx, "navbar");
await browser.close();
t.done();
