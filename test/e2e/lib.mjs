// Shared helpers for the end-to-end checks. They drive a local test container.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
// Playwright and axe-core come from `npm install` in this directory, or from
// another install named by NODE_MODULES_FROM (a directory containing node_modules).
export function load(name) {
  const tried = [];
  for (const from of [import.meta.url, process.env.NODE_MODULES_FROM && process.env.NODE_MODULES_FROM.replace(/\/?$/, "/"), process.env.AXE_FROM && process.env.AXE_FROM.replace(/\/?$/, "/")]) {
    if (!from) continue;
    try { const r = createRequire(from); return { require: r, path: r.resolve(name) }; } catch (e) { tried.push(from); }
  }
  throw new Error(`${name} not found. Run "npm install" in test/e2e, or set NODE_MODULES_FROM.`);
}
export const { chromium } = (() => { const l = load("playwright"); return l.require("playwright"); })();

export const BASE = process.env.OOD_BASE || "http://127.0.0.1:8083";
export const D = `${BASE}/pun/sys/dashboard`;
export const C = process.env.OOD_SIDEBAR_CONTAINER || "ood-sidebar-42";
export const PLUGIN = "/etc/ood/config/plugins/ood-sidebar";
export const SETTINGS = "/home/jesse/.config/ondemand/settings.yml";

// Run a shell command as root inside the container.
export const sh = (cmd) => execFileSync("docker", ["exec", C, "sh", "-c", cmd], { encoding: "utf8" });
export const restartPun = () => { sh("/opt/ood/nginx_stage/sbin/nginx_stage nginx_clean -f >/dev/null 2>&1 || true; sleep 1"); };
// Write (or with null remove) a site configuration file for a test case, then restart.
const CONF = "/etc/ood/config/ondemand.d/ood_sidebar_test.yml";
export const conf = (yaml) => { sh(yaml ? `printf '%b\\n' '${yaml}' > ${CONF}` : `rm -f ${CONF}`); restartPun(); };
export const punLog = () => sh("cat /var/log/ondemand-nginx/jesse/error.log 2>/dev/null | tail -400");

export async function login(opts = {}) {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const page = await ctx.newPage();
  await page.goto(`${D}/`, { waitUntil: "load" });
  if (await page.getByRole("textbox", { name: "Email Address" }).isVisible().catch(() => false)) {
    await page.getByRole("textbox", { name: "Email Address" }).fill(process.env.DEMO_USER);
    await page.getByRole("textbox", { name: "Password" }).fill(process.env.DEMO_PASSWORD);
    await page.getByRole("button", { name: /Log in/ }).click();
    await page.waitForURL(/dashboard/, { timeout: 60000 });
  }
  return { browser, ctx, page };
}

// The PUN is restarted between cases; the first request after a restart can be
// dropped while it starts, so a failed GET is retried.
export async function get(ctx, path, headers = {}) {
  const url = path.startsWith("http") ? path : `${D}${path}`;
  for (let attempt = 0; ; attempt += 1) {
    try {
      const r = await ctx.request.get(url, { headers, maxRedirects: 0, timeout: 45000 });
      if (r.status() >= 502 && attempt < 5) throw new Error(`status ${r.status()}`);
      return { status: r.status(), body: await r.text(), headers: r.headers() };
    } catch (e) {
      if (attempt >= 5) throw e;
      await new Promise((res) => setTimeout(res, 1500));
    }
  }
}

// Strip what legitimately differs between two loads of the same page.
export const normalise = (html) => html
  .replace(/name="authenticity_token" value="[^"]*"/g, 'name="authenticity_token" value="T"')
  .replace(/name="csrf-token" content="[^"]*"/g, 'name="csrf-token" content="T"')
  .replace(/nonce="[^"]*"/g, 'nonce="N"')
  .replace(/data-current-directory-updatead-at="\d+"/g, 'data-current-directory-updatead-at="0"');

export async function csrf(ctx) {
  const { body } = await get(ctx, "/settings/layout");
  const m = body.match(/name="csrf-token" content="([^"]*)"/);
  return m ? m[1] : "";
}

// Save a layout through the plugin's own form endpoint.
export async function setLayout(ctx, layout) {
  const token = await csrf(ctx);
  const r = await ctx.request.post(`${D}/settings/layout`, { form: { layout, authenticity_token: token }, maxRedirects: 0 });
  return r.status();
}

// Tiny assertion collector so a script reports every failure, not just the first.
export function checker(name) {
  const fails = [];
  let n = 0;
  return {
    ok(cond, msg) { n += 1; if (!cond) { fails.push(msg); console.log(`  FAIL ${msg}`); } },
    eq(a, b, msg) { n += 1; if (a !== b) { fails.push(msg); console.log(`  FAIL ${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); } },
    done() {
      console.log(`${name}: ${n - fails.length}/${n} checks passed`);
      if (fails.length) process.exitCode = 1;
      return fails.length === 0;
    },
  };
}
