#!/usr/bin/env node
/**
 * generate-inline-lang.mjs
 *
 * Injects the contents of every /lang/*.json file into index.html as inline
 * <script type="application/json"> blocks (placed at the __INLINE_LANG__
 * marker, or re-replacing a previously generated block region). This lets the
 * page fully switch languages even when it is opened directly via file://
 * (where fetch() of local JSON is blocked by browsers).
 *
 * The script is idempotent: running it again re-syncs the inline blocks with
 * the current /lang/*.json files. Run it after editing any /lang/*.json file:
 *     node scripts/generate-inline-lang.mjs
 *
 * No build step is required to deploy — this only needs to be run locally
 * if you edit translations and want file:// language switching to stay in sync.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const langs = ["en", "fr", "ar", "es", "de", "it"];

const blocks = langs
  .map((code) => {
    const json = readFileSync(resolve(root, "lang", `${code}.json`), "utf8").trim();
    return `<script type="application/json" id="lang-data-${code}">\n${json}\n</script>`;
  })
  .join("\n\n");

const wrapper = (content) => `<!-- INLINE_LANG_BEGIN -->\n${content}\n<!-- INLINE_LANG_END -->`;

const indexPath = resolve(root, "index.html");
const html = readFileSync(indexPath, "utf8");

let next;
if (html.includes("__INLINE_LANG__")) {
  next = html.replace("__INLINE_LANG__", wrapper(blocks));
} else if (html.includes("<!-- INLINE_LANG_BEGIN -->")) {
  const re = /<!-- INLINE_LANG_BEGIN -->[\s\S]*?<!-- INLINE_LANG_END -->/;
  if (!re.test(html)) {
    console.error("ERROR: found INLINE_LANG_BEGIN but no matching INLINE_LANG_END");
    process.exit(1);
  }
  next = html.replace(re, wrapper(blocks));
} else {
  const startMark = '<script type="application/json" id="lang-data-en">';
  const endMark = '<script type="application/json" id="lang-data-it">';
  const start = html.indexOf(startMark);
  if (start === -1) {
    console.error("ERROR: neither __INLINE_LANG__ marker, an existing INLINE_LANG block, nor lang-data-en block found in index.html");
    process.exit(1);
  }
  const endIndex = html.indexOf(endMark, start);
  if (endIndex === -1) {
    console.error("ERROR: lang-data-en found but no lang-data-it block in index.html");
    process.exit(1);
  }
  const end = html.indexOf("</script>", endIndex) + "</script>".length;
  next = html.slice(0, start) + wrapper(blocks) + html.slice(end);
}

writeFileSync(indexPath, next);
console.log("Inline language data injected into index.html");
