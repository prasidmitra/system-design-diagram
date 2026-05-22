const fs = require("fs");
const { JSDOM } = require("jsdom");
const { Resvg } = require("@resvg/resvg-js");
const sharp = require("sharp");

const [, , inFile, outFile] = process.argv;
const html = fs.readFileSync(inFile, "utf8");

// Execute the page so its script builds the inline SVG.
const dom = new JSDOM(html, { runScripts: "dangerously", pretendToBeVisual: true });
const doc = dom.window.document;
const svg = doc.getElementById("diagram");

// Collect the page CSS, resolve custom properties (resvg has no var() support),
// and force a concrete sans font for text.
const vars = {
  "--ink": "#111", "--user-fill": "#7ED957", "--changed-fill": "#FFF6C2",
  "--group-fill": "#ECECEC", "--node-fill": "#FFFFFF"
};
let css = [...doc.querySelectorAll("style")].map(s => s.textContent).join("\n");
for (const [k, v] of Object.entries(vars)) css = css.split(`var(${k})`).join(v);
css += "\ntext { font-family: 'DejaVu Sans', sans-serif; }\n";

const styleEl = doc.createElementNS("http://www.w3.org/2000/svg", "style");
styleEl.textContent = css;
svg.insertBefore(styleEl, svg.firstChild);
svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");

const svgStr = svg.outerHTML;

const resvg = new Resvg(svgStr, {
  fitTo: { mode: "zoom", value: 2 },
  font: { loadSystemFonts: true, defaultFontFamily: "DejaVu Sans" },
  background: "white"
});
const pngBuf = resvg.render().asPng();

// crop tight to the content, then add a 1px white margin
sharp(pngBuf)
  .trim({ background: "#ffffff" })
  .extend({ top: 1, bottom: 1, left: 1, right: 1, background: "#ffffff" })
  .toFile(outFile)
  .then(info => console.log("wrote", outFile, `${info.width}x${info.height}`))
  .catch(err => { console.error(err); process.exit(1); });
