// Prints resume.html to Cyber_Naskar_Resume.pdf (A4) with Chromium via Playwright,
// and fails if the result is more than one page. Run through build.sh (.cjs because worker/package.json sets "type": "module").
const path = require("path");
const { chromium } = require("playwright");

(async () => {
  const src = path.join(__dirname, "resume.html");
  const out = process.argv[2] || path.join(__dirname, "Cyber_Naskar_Resume.pdf");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("file://" + src);
  await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true, tagged: true });
  await browser.close();
  const pages = (require("fs").readFileSync(out, "latin1").match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log(`${out}: ${pages} page(s)`);
  if (pages !== 1) process.exit(1);
})();
