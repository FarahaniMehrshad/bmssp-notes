/**
 * Full E2E: in-page algorithm invariants + UI flows (Playwright).
 * Exit 0 only if all pass.
 */
import { chromium } from "playwright";
import { fileURLToPath } from "url";
import path from "path";

const dir = path.dirname(fileURLToPath(import.meta.url));
const url = "file:///" + path.join(dir, "index.html").replace(/\\/g, "/");

const failures = [];

function fail(msg) {
  failures.push(msg);
  console.error("FAIL:", msg);
}

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(url);

  const self = await page.evaluate(() => globalThis.__forestTutor.runSelfTests());
  if (!self.ok) {
    for (const f of self.failures) fail(`self-test: ${f}`);
  } else {
    console.log(`OK: self-tests (${self.count} examples)`);
  }

  await page.getByRole("button", { name: "1 — Learn" }).click();
  const ind0 = await page.locator("#lesson-indicator").textContent();
  await page.getByRole("button", { name: "Next →" }).click();
  const ind1 = await page.locator("#lesson-indicator").textContent();
  if (ind0 === ind1) fail("lesson Next did not advance");
  else console.log("OK: lesson navigation");

  await page.getByRole("button", { name: "2 — Watch simulation" }).click();
  await page.waitForTimeout(200);
  for (let i = 0; i < 5; i++) {
    await page.getByRole("button", { name: "One relaxation round" }).click();
  }
  const simStatus = await page.locator("#sim-status").textContent();
  if (!simStatus.includes("Done")) fail(`simulation did not finish: ${simStatus}`);
  else console.log("OK: simulation steps (default example)");

  await page.getByRole("button", { name: "3 — You build it" }).click();
  await page.waitForTimeout(200);

  const nExamples = await page.evaluate(() => globalThis.__forestTutor.EXAMPLES.length);
  for (let i = 0; i < nExamples; i++) {
    await page.selectOption("#prac-example", String(i));
    await page.waitForTimeout(80);
    await page.getByRole("button", { name: "Show solution" }).click();
    await page.waitForTimeout(80);
    await page.getByRole("button", { name: "Check my answer" }).click();
    await page.waitForTimeout(80);
    const fb = page.locator("#prac-feedback");
    const cls = await fb.getAttribute("class");
    const id = await page.evaluate(
      (idx) => globalThis.__forestTutor.EXAMPLES[idx].id,
      i
    );
    if (!cls || !cls.includes("ok")) {
      const text = await fb.textContent();
      fail(`check failed for example ${id}: ${text?.slice(0, 200)}`);
    } else {
      console.log(`OK: reveal+check — ${id}`);
    }
  }

  await page.selectOption("#prac-example", "0");
  await page.waitForTimeout(100);
  await page.locator('#prac-svg g.node-hit[data-node="s"]').click();
  const pivot = (await page.locator("#prac-p-list").textContent()).trim();
  if (pivot !== "s") fail(`pivot click: expected s, got ${pivot}`);
  else console.log("OK: practice pivot click");

  await page.selectOption("#prac-example", "3");
  await page.waitForTimeout(150);
  const f0 = await page.locator("#prac-f-count").textContent();
  await page.locator('#prac-svg line[data-edge="a→c"]').click({ force: true });
  await page.waitForTimeout(100);
  const f1 = await page.locator("#prac-f-count").textContent();
  if (Number(f1) <= Number(f0)) fail("free pick: should allow selecting non-tight a→c");
  await page.getByRole("button", { name: "Check my answer" }).click();
  const fbNonTight = await page.locator("#prac-feedback").textContent();
  if (!fbNonTight.includes("not tight")) fail(`checker should explain non-tight edge: ${fbNonTight?.slice(0, 120)}`);
  console.log("OK: free pick edge + check explains non-tight");

  const hardIds = ["triple-campaign", "octopus", "k4-binary", "wide-dag"];
  for (const hid of hardIds) {
    const idx = await page.evaluate(
      (id) => globalThis.__forestTutor.EXAMPLES.findIndex((x) => x.id === id),
      hid
    );
  if (idx < 0) fail(`missing example ${hid}`);
    await page.selectOption("#prac-example", String(idx));
    await page.waitForTimeout(100);
    await page.getByRole("button", { name: "Show solution" }).click();
    await page.waitForTimeout(80);
    await page.getByRole("button", { name: "Check my answer" }).click();
    const cls = await page.locator("#prac-feedback").getAttribute("class");
    if (!cls?.includes("ok")) fail(`hard example ${hid}: reveal+check failed`);
    const meta = await page.evaluate(
      (id) => globalThis.__forestTutor.canonicalSolution(
        globalThis.__forestTutor.EXAMPLES.find((x) => x.id === id)
      ),
      hid
    );
    console.log(
      `OK: hard — ${hid} (|W|=${meta.W.length}, |F|=${meta.F.length}, P={${meta.P.join(",")}})`
    );
  }

  const hubIdx = await page.evaluate(() =>
    globalThis.__forestTutor.EXAMPLES.findIndex((x) => x.id === "triple-campaign")
  );
  await page.selectOption("#prac-example", String(hubIdx));
  await page.waitForTimeout(100);
  await page.locator('#prac-svg g.node-hit[data-node="hub"]').click();
  await page.getByRole("button", { name: "Check my answer" }).click();
  const hubFb = await page.locator("#prac-feedback").textContent();
  if (!hubFb.includes("must lie in S")) {
    fail(`hub pivot should fail S rule: ${hubFb?.slice(0, 150)}`);
  }
  console.log("OK: triple-campaign hub pivot rejected on check");

  await page.getByRole("button", { name: "2 — Watch simulation" }).click();
  const twinIdx = await page.evaluate(() =>
    globalThis.__forestTutor.EXAMPLES.findIndex((x) => x.id === "twin-pillars")
  );
  await page.selectOption("#sim-example", String(twinIdx));
  await page.getByRole("button", { name: "Run remaining rounds + build F" }).click();
  await page.waitForTimeout(150);
  const twinStatus = await page.locator("#sim-status").textContent();
  if (!twinStatus.includes("s") || !twinStatus.includes("t")) {
    fail(`twin-pillars sim pivots missing: ${twinStatus}`);
  } else console.log("OK: twin-pillars simulation pivots");

  await page.getByRole("button", { name: "3 — You build it" }).click();
  await page.selectOption("#prac-example", "0");
  await page.getByRole("button", { name: "Check my answer" }).click();
  await page.waitForTimeout(100);
  const badCls = await page.locator("#prac-feedback").getAttribute("class");
  if (!badCls?.includes("bad") && !badCls?.includes("partial")) {
    fail("empty answer should not pass check");
  } else console.log("OK: checker rejects empty answer");

  await browser.close();

  if (failures.length) {
    console.error(`\n${failures.length} failure(s).`);
    process.exit(1);
  }
  console.log("\nAll E2E checks passed.");
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});