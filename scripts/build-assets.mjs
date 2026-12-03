import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [template, css, bundle] = await Promise.all([
  readFile(resolve(root, "web/index.html"), "utf8"),
  readFile(resolve(root, "web/styles.css"), "utf8"),
  build({
    absWorkingDir: root,
    entryPoints: ["web/app.mjs"],
    bundle: true,
    format: "iife",
    target: "chrome100",
    charset: "utf8",
    minify: true,
    legalComments: "inline",
    write: false,
  }),
]);

const script = bundle.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");
const html = template
  .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">`)
  .replace('<link rel="stylesheet" href="./styles.css">', () => `<style>\n${css}</style>`)
  .replace('  <script type="module" src="./app.mjs"></script>\n', "")
  .replace("</body>", () => `<script>\n${script}</script>\n</body>`);

const out = resolve(root, "entry/src/main/resources/rawfile/location_precision_lab.html");
await writeFile(out, html);
console.log(`HAP page packaged · ${Buffer.byteLength(html)} bytes`);
