import { chromium } from "playwright";
import { fileURLToPath } from "url";
import path from "path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const url = "file:///" + path.join(dir, "index.html").replace(/\\/g, "/");

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(url);

await page.getByRole("button", { name: "3 — You build it" }).click();
await page.waitForTimeout(400);

const listBefore = (await page.locator("#prac-p-list").textContent()).trim();
await page.locator('#prac-svg g.node-hit[data-node="s"]').click();
const listAfter = (await page.locator("#prac-p-list").textContent()).trim();

await page.locator('#prac-svg line[data-edge="s→a"]').click({ force: true });
const fCount = (await page.locator("#prac-f-count").textContent()).trim();

// toggle pivot off
await page.locator('#prac-svg g.node-hit[data-node="s"]').click();
const listOff = (await page.locator("#prac-p-list").textContent()).trim();

const pass =
  listBefore === "—" &&
  listAfter === "s" &&
  fCount === "1" &&
  listOff === "—";

console.log(JSON.stringify({ listBefore, listAfter, fCount, listOff, pass }, null, 2));
await browser.close();
process.exit(pass ? 0 : 1);