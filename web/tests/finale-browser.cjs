// Run against a running web preview: node tests/finale-browser.cjs
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const url = process.env.PUZZLE_URL || "http://127.0.0.1:5173/";
const screenshots = process.env.SCREENSHOT_DIR;
const desktop = { viewport: { width: 1280, height: 900 } };
const mobile = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const overlay = "[data-puzzle-finale]";

async function setup(browser, picture, device, reducedMotion = "no-preference") {
  const context = await browser.newContext({ ...device, reducedMotion });
  await context.addInitScript(({ picture, mobile }) => {
    if (localStorage.getItem("shiguang-mode")) return;
    const board = mobile ? "blank" : "guided";
    const saveKey = picture === "rain" && board === "guided" ? "shiguang-react-v1-easy-classic"
      : `shiguang-puzzle-${picture}-${board}-easy-classic`;
    localStorage.setItem("shiguang-mode", JSON.stringify({
      picture, level: "easy", shape: "classic", board, magnet: true,
    }));
    localStorage.setItem(saveKey, JSON.stringify(Array.from({ length: 11 }, (_, i) => i + 1)));
  }, { picture, mobile: !!device.isMobile });
  const page = await context.newPage();
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector('[data-piece="0"]:enabled'));
  assert.equal(await page.locator("#count").innerText(), "11 / 12");
  assert.equal(await page.locator(overlay).count(), 0);
  return page;
}

async function placeLast(page, touch) {
  const piece = page.locator('[data-piece="0"]');
  if (!touch) {
    await piece.press("Enter");
    await page.locator('[data-slot="0"]').press("Enter");
    return;
  }
  const client = await page.context().newCDPSession(page);
  const tray = await piece.boundingBox();
  const board = await page.locator(".board").boundingBox();
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: tray.x + tray.width / 2, y: tray.y + tray.height / 2 }],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: board.x + board.width / 6, y: board.y + board.height / 8 + 46 }],
  });
  await page.locator('[data-slot="0"].placed').waitFor();
  await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

async function capture(page, label) {
  if (!screenshots) return;
  fs.mkdirSync(screenshots, { recursive: true });
  await page.screenshot({ path: path.join(screenshots, `${label}.png`) });
}

(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  });
  try {
    for (const picture of ["rain", "grainRain", "minorHeat"]) {
      for (const [label, device] of [["desktop", desktop], ["mobile", mobile]]) {
        const page = await setup(browser, picture, device);
        await capture(page, `${label}-${picture}-before`);
        await placeLast(page, device.isMobile);
        const effect = page.locator(overlay);
        await effect.waitFor();
        assert.equal(await effect.getAttribute("data-puzzle-finale"), picture);
        assert.equal(await page.locator("#count").innerText(), "12 / 12");
        assert.equal(await effect.evaluate((node) => getComputedStyle(node).animationDuration), "1.8s");
        if (screenshots) {
          const animations = await effect.evaluateHandle((node) => {
            const running = node.getAnimations({ subtree: true });
            for (const animation of running) {
              animation.pause();
              animation.currentTime = 730;
            }
            return running;
          });
          await capture(page, `${label}-${picture}-playing`);
          await animations.evaluate((running) => running.forEach((animation) => animation.play()));
          await animations.dispose();
        }
        await effect.waitFor({ state: "detached" });
        await capture(page, `${label}-${picture}-after`);
        await page.reload();
        assert.equal(await page.locator("#count").innerText(), "12 / 12");
        assert.equal(await effect.count(), 0);
        await page.context().close();
      }
    }
    for (const [picture, motion] of [["rain", "reduce"], ["startSpring", "no-preference"]]) {
      const page = await setup(browser, picture, desktop, motion);
      await placeLast(page, false);
      await page.locator('[data-slot="0"].placed').waitFor();
      assert.equal(await page.locator(overlay).count(), 0);
      await page.context().close();
    }
    console.log("Puzzle finale: desktop, touch, completed saves, reduced motion, and control term passed.");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
