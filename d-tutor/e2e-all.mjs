/**
 * E2E: Learn tab content, playground, guided scenarios (file:// and optional http).
 */
import { chromium } from "playwright";
import { fileURLToPath } from "url";
import path from "path";
import { spawn } from "child_process";

const dir = path.dirname(fileURLToPath(import.meta.url));
const fileUrl = "file:///" + path.join(dir, "index.html").replace(/\\/g, "/");
const failures = [];

function fail(msg) {
  failures.push(msg);
  console.error("FAIL:", msg);
}

async function assertLearn(page, label) {
  const h2 = await page.locator("#lesson-container .lesson-step h2").textContent();
  if (!h2 || !h2.trim()) fail(`${label}: learn h2 empty`);
  else console.log(`OK: ${label} learn visible — "${h2.trim().slice(0, 40)}…"`);

  const ind0 = (await page.locator("#lesson-indicator").textContent()).trim();
  await page.getByRole("button", { name: "Next →" }).click();
  const ind1 = (await page.locator("#lesson-indicator").textContent()).trim();
  if (ind0 === ind1) fail(`${label}: lesson Next did not advance (${ind0})`);
  else console.log(`OK: ${label} lesson navigation`);
}

async function assertPlayground(page, label) {
  await page.getByRole("button", { name: "2 — Playground" }).click();
  await page.getByRole("button", { name: "Initialize" }).click();
  const status = await page.locator("#play-status").textContent();
  if (!status.includes("Initialized")) fail(`${label}: playground init — ${status}`);
  else console.log(`OK: ${label} playground initialize`);

  await page.getByRole("button", { name: "Insert → 𝒟₁" }).click();
  const chips = await page.locator("#play-viz .chip").count();
  if (chips < 1) fail(`${label}: insert did not render chips`);
  else console.log(`OK: ${label} playground insert`);
}

async function assertGuide(page, label) {
  await page.getByRole("button", { name: "3 — Guided scenarios" }).click();
  await page.getByRole("button", { name: "Next step →" }).click();
  await page.getByRole("button", { name: "Next step →" }).click();
  const prev = page.getByRole("button", { name: "← Previous step" });
  if (await prev.isDisabled()) fail(`${label}: guide prev disabled after 2 steps`);
  await prev.click();
  const st = await page.locator("#g-status").textContent();
  if (!st.includes("After step 1/")) fail(`${label}: guide prev — ${st}`);
  else console.log(`OK: ${label} guided previous step`);

  await page.selectOption("#g-scenario", "pull");
  await page.getByRole("button", { name: "Reset scenario" }).click();
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Next step →" }).click();
  const activeNodes = await page.locator("#guide-pull-flow .flow-node.active").count();
  if (activeNodes < 5) fail(`${label}: pull flowchart not highlighted (${activeNodes})`);
  const cap = await page.locator("#guide-pull-caption").textContent();
  if (!cap.includes("M=4")) fail(`${label}: pull caption — ${cap}`);
  else console.log(`OK: ${label} pull flowchart trace`);

  await page.getByRole("button", { name: "Run all" }).click();
  const st2 = await page.locator("#g-status").textContent();
  if (!st2.includes("finished")) fail(`${label}: guided run — ${st2}`);
  else console.log(`OK: ${label} guided scenario run all`);
}

async function runSuite(page, label) {
  const self = await page.evaluate(() => globalThis.__dTutor?.runSelfTests?.() ?? { ok: false, failures: ["__dTutor missing"] });
  if (!self.ok) {
    for (const f of self.failures) fail(`${label} self-test: ${f}`);
  } else console.log(`OK: ${label} self-tests`);

  await page.getByRole("button", { name: "1 — Learn" }).click();
  await assertLearn(page, label);
  await assertPlayground(page, label);
  await assertGuide(page, label);
}

async function main() {
  const browser = await chromium.launch();

  {
    const page = await browser.newPage();
    const errs = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await page.goto(fileUrl);
    await page.waitForTimeout(300);
    await runSuite(page, "file");
    if (errs.length) fail(`file: page errors — ${errs.join("; ")}`);
    await page.close();
  }

  const server = spawn("python", ["-m", "http.server", "8767", "--bind", "127.0.0.1"], {
    cwd: dir,
    stdio: "ignore",
  });
  let httpReady = false;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch("http://127.0.0.1:8767/");
      if (res.ok) {
        httpReady = true;
        break;
      }
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  try {
    if (!httpReady) fail("http: local server did not start (python http.server)");
    else {
      const page = await browser.newPage();
      await page.goto("http://127.0.0.1:8767/");
      await page.waitForTimeout(200);
      await runSuite(page, "http");
      await page.close();
    }
  } finally {
    server.kill();
  }

  await browser.close();

  if (failures.length) {
    console.error(`\n${failures.length} failure(s).`);
    process.exit(1);
  }
  console.log("\nAll E2E checks passed.");
}

main();