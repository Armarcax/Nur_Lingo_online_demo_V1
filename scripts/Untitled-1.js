const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

const DEVICES = [
  { name: "mobile-small", width: 320, height: 640 },
  { name: "mobile", width: 375, height: 812 },
  { name: "mobile-large", width: 430, height: 932 },
  { name: "tablet", width: 768, height: 1024 },
];

const OUTPUT = "mobile-qa-results";

fs.mkdirSync(OUTPUT, { recursive: true });

const results = [];

async function testPage(browser, url, device) {
  const page = await browser.newPage({
    viewport: {
      width: device.width,
      height: device.height,
    },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });

  const errors = [];
  const failedRequests = [];

  page.on("pageerror", error => {
    errors.push(error.message);
  });

  page.on("console", message => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });

  page.on("requestfailed", request => {
    failedRequests.push({
      url: request.url(),
      error: request.failure()?.errorText,
    });
  });

  let status = null;

  try {
    const response = await page.goto(url, {
      waitUntil: "networkidle",
      timeout: 30000,
    });

    status = response?.status() ?? null;

    await page.waitForTimeout(1500);

    const layout = await page.evaluate(() => {
      const body = document.body;
      const html = document.documentElement;

      const overflowing = [...document.querySelectorAll("*")]
        .filter(el => {
          const rect = el.getBoundingClientRect();

          return (
            rect.width > 0 &&
            (rect.right > window.innerWidth + 2 ||
             rect.left < -2)
          );
        })
        .slice(0, 20)
        .map(el => ({
          tag: el.tagName,
          class: String(el.className).slice(0, 100),
          text: (el.innerText || "").slice(0, 60),
          width: Math.round(el.getBoundingClientRect().width),
          left: Math.round(el.getBoundingClientRect().left),
          right: Math.round(el.getBoundingClientRect().right),
        }));

      const smallButtons = [...document.querySelectorAll(
        "button, a, input, select"
      )]
        .filter(el => {
          const rect = el.getBoundingClientRect();
          return rect.width > 0 &&
            rect.height > 0 &&
            (rect.width < 40 || rect.height < 40);
        })
        .slice(0, 20)
        .map(el => ({
          tag: el.tagName,
          text: (el.innerText || el.getAttribute("aria-label") || "")
            .slice(0, 50),
          width: Math.round(el.getBoundingClientRect().width),
          height: Math.round(el.getBoundingClientRect().height),
        }));

      return {
        title: document.title,
        viewportWidth: window.innerWidth,
        documentWidth: html.scrollWidth,
        bodyWidth: body.scrollWidth,
        horizontalOverflow:
          html.scrollWidth > window.innerWidth + 2,
        overflowingElements: overflowing,
        smallInteractiveElements: smallButtons,
      };
    });

    const screenshotName =
      `${device.name}-${encodeURIComponent(new URL(url).pathname || "home")}`
        .replace(/[^a-zA-Z0-9_-]/g, "_") + ".png";

    await page.screenshot({
      path: path.join(OUTPUT, screenshotName),
      fullPage: true,
    });

    const result = {
      url,
      device: device.name,
      status,
      layout,
      errors,
      failedRequests,
    };

    results.push(result);

    console.log(
      `\n[${device.name}] ${url}\n` +
      `HTTP: ${status}\n` +
      `Horizontal overflow: ${layout.horizontalOverflow ? "YES" : "NO"}\n` +
      `JS errors: ${errors.length}\n` +
      `Failed requests: ${failedRequests.length}`
    );

  } catch (error) {
    results.push({
      url,
      device: device.name,
      fatalError: error.message,
    });

    console.log(`\n[FAIL] ${url}: ${error.message}`);
  }

  await page.close();
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
  });

  console.log("NUR Lingo Mobile QA");
  console.log("Base URL:", BASE_URL);

  // Գլխավոր էջից հավաքում ենք ներքին հղումները։
  const page = await browser.newPage();

  const discovered = new Set([BASE_URL]);

  try {
    await page.goto(BASE_URL, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    const links = await page.locator("a[href]").evaluateAll(anchors =>
      anchors.map(a => a.href)
    );

    for (const link of links) {
      try {
        const parsed = new URL(link);

        if (
          parsed.origin === new URL(BASE_URL).origin &&
          !parsed.pathname.includes("/api/") &&
          !parsed.pathname.includes("/_next/")
        ) {
          discovered.add(parsed.origin + parsed.pathname);
        }
      } catch {}
    }
  } catch (error) {
    console.log("Չհաջողվեց կարդալ գլխավոր էջը:", error.message);
  }

  await page.close();

  const routes = [...discovered].slice(0, 25);

  console.log(`\nԳտնված էջեր: ${routes.length}`);

  for (const route of routes) {
    for (const device of DEVICES) {
      await testPage(browser, route, device);
    }
  }

  await browser.close();

  fs.writeFileSync(
    path.join(OUTPUT, "report.json"),
    JSON.stringify(results, null, 2),
    "utf8"
  );

  const overflowCount = results.filter(
    r => r.layout?.horizontalOverflow
  ).length;

  const errorCount = results.reduce(
    (sum, r) => sum + (r.errors?.length || 0),
    0
  );

  const failedCount = results.reduce(
    (sum, r) => sum + (r.failedRequests?.length || 0),
    0
  );

  console.log("\n========== QA SUMMARY ==========");
  console.log("Ստուգված էջ/սարք զույգեր:", results.length);
  console.log("Հորիզոնական overflow:", overflowCount);
  console.log("JavaScript սխալներ:", errorCount);
  console.log("Ձախողված հարցումներ:", failedCount);
  console.log("Արդյունքները:", OUTPUT);
}

main().catch(console.error);