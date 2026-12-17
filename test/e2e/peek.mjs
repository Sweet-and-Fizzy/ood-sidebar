// Dev aid: screenshot pages in the sidebar layout and print problems.
import { login, D, setLayout, punLog } from "./lib.mjs";
import { mkdirSync } from "node:fs";
mkdirSync("shots", { recursive: true });
const w = Number(process.argv[2] || 1280), h = Number(process.argv[3] || 900);
const pages = (process.argv[4] || "home:/,files:/files/fs/home/jesse,jobs:/activejobs,sessions:/batch_connect/sessions").split(",").map((p) => p.split(":"));
const { browser, ctx, page } = await login({ viewport: { width: w, height: h } });
console.log("set sidebar:", await setLayout(ctx, process.env.LAYOUT || "sidebar"));
for (const [name, path] of pages) {
  const errs = []; page.removeAllListeners("pageerror"); page.removeAllListeners("console");
  page.on("pageerror", (e) => errs.push(String(e).slice(0, 120)));
  const r = await page.goto(D + path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 10000 }).catch(() => {});
  const info = await page.evaluate(() => ({ ws: document.body.classList.contains("ws"), side: !!document.querySelector("#ws_side"), scrollX: document.documentElement.scrollWidth - document.documentElement.clientWidth, css: !!document.querySelector('link[href*="ood-sidebar.css"]') }));
  console.log(name, r.status(), JSON.stringify(info), errs.join(" | "));
  await page.screenshot({ path: `shots/${name}-${w}.png` });
}
await browser.close();
console.log(punLog().split("\n").filter((l) => l.includes("ood-sidebar:")).slice(-4).join("\n"));
