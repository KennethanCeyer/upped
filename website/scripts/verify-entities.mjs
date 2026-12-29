import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const websiteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(websiteDir, "src");
const distDir = path.join(websiteDir, "dist");
const ssrDir = path.join(websiteDir, ".ssr");

const NAMED_OR_NUM_ENTITY_RE =
  /&(?:amp|lt|gt|quot|apos|nbsp|mdash|ndash|hellip|copy|reg|trade|laquo|raquo|bull|middot|times|divide|plusmn|rarr|larr|uarr|darr);|&#[0-9]{2,6};|&#x[0-9a-fA-F]{2,6};/g;

const DOUBLE_ESCAPED_RE =
  /&amp;(?:amp|lt|gt|quot|apos|nbsp|mdash|ndash|hellip|copy|reg|trade|#[0-9]{2,6}|#x[0-9a-fA-F]{2,6});/g;

function walkFiles(dir, predicate) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, predicate));
    } else if (!predicate || predicate(full)) {
      out.push(full);
    }
  }
  return out;
}

function decodeHtmlOnce(str) {
  return str
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&#39;", "'")
    .replaceAll("&#x27;", "'")
    .replaceAll("&amp;", "&");
}

function isKnownHtmlEscaperContext(content, index) {
  const start = Math.max(0, index - 80);
  const end = Math.min(content.length, index + 80);
  const ctx = content.slice(start, end);
  // Allow genuine HTML-escaping lookup tables / char-by-char escapers in bundled libraries
  // (e.g. React DOM / termrec-player's `if (ch === "&") out += "&amp;"` or `replace(/&/g, "&amp;")`).
  return (
    /(?:ch|c|char|str)\s*===\s*['"][&<>"']['"]/.test(ctx) ||
    /replace(?:All)?\s*\([^)]*['"][&<>"']/.test(ctx) ||
    /['"][&<>"']['"]\s*:\s*['"]&(?:amp|lt|gt|quot|#39|#x27);['"]/.test(ctx) ||
    /case\s+(?:34|38|39|60|62)\s*:/.test(ctx)
  );
}

export function verifyEntities() {
  const failures = [];

  // 1. Audit all website/src/**/*.upx files for raw HTML entities
  const upxFiles = walkFiles(srcDir, (f) => f.endsWith(".upx"));
  for (const file of upxFiles) {
    const rel = path.relative(websiteDir, file);
    const lines = fs.readFileSync(file, "utf8").split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const matches = [...line.matchAll(NAMED_OR_NUM_ENTITY_RE)];
      for (const m of matches) {
        if (!isKnownHtmlEscaperContext(line, m.index)) {
          failures.push(`${rel}:${i + 1} contains raw HTML entity '${m[0]}' (use JSX expression like {"<"} or plain UTF-8)`);
        }
      }
    }
  }

  // 2. Audit website/index.html for double-escaped entities
  const indexHtmlPath = path.join(websiteDir, "index.html");
  if (fs.existsSync(indexHtmlPath)) {
    const raw = fs.readFileSync(indexHtmlPath, "utf8");
    for (const m of raw.matchAll(DOUBLE_ESCAPED_RE)) {
      failures.push(`index.html contains double-escaped HTML entity '${m[0]}'`);
    }
  }

  // 3. Audit all built dist/**/*.html files
  const htmlFiles = walkFiles(distDir, (f) => f.endsWith(".html"));
  if (htmlFiles.length === 0) {
    failures.push("No built HTML files found in website/dist.");
  }
  for (const file of htmlFiles) {
    const rel = path.relative(websiteDir, file);
    const html = fs.readFileSync(file, "utf8");

    for (const m of html.matchAll(DOUBLE_ESCAPED_RE)) {
      failures.push(`${rel} contains double-escaped HTML entity '${m[0]}'`);
    }

    // Check JSON-LD scripts contain no raw HTML entities
    for (const sm of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
      const ldMatches = [...sm[1].matchAll(NAMED_OR_NUM_ENTITY_RE)];
      for (const em of ldMatches) {
        failures.push(`${rel} JSON-LD contains literal HTML entity '${em[0]}'`);
      }
    }

    // Strip script/style blocks, decode once, verify zero literal entities survive in rendered HTML text/attributes
    const stripped = html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
    const decodedOnce = decodeHtmlOnce(stripped);
    for (const m of decodedOnce.matchAll(NAMED_OR_NUM_ENTITY_RE)) {
      failures.push(`${rel} renders literal HTML entity '${m[0]}' after single HTML decode`);
    }
  }

  // 4. Audit all built JS bundles in dist/ and SSR modules in .ssr/ (exclude .js.map)
  const jsFiles = [
    ...walkFiles(distDir, (f) => f.endsWith(".js")),
    ...walkFiles(ssrDir, (f) => f.endsWith(".js")),
  ];
  if (jsFiles.length === 0) {
    failures.push("No built JS files found in website/dist or website/.ssr.");
  }
  for (const file of jsFiles) {
    const rel = path.relative(websiteDir, file);
    const content = fs.readFileSync(file, "utf8");
    for (const m of content.matchAll(NAMED_OR_NUM_ENTITY_RE)) {
      if (!isKnownHtmlEscaperContext(content, m.index)) {
        const snippet = content
          .slice(Math.max(0, m.index - 24), Math.min(content.length, m.index + m[0].length + 24))
          .replace(/\s+/g, " ");
        failures.push(`${rel} contains literal HTML entity '${m[0]}' near "${snippet}"`);
      }
    }
  }

  return {
    upxCount: upxFiles.length,
    htmlCount: htmlFiles.length,
    jsCount: jsFiles.length,
    failures,
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const res = verifyEntities();
  console.log(
    `[verify-entities] scanned ${res.upxCount} .upx source(s), ${res.htmlCount} built HTML file(s), ${res.jsCount} JS bundle/SSR file(s).`
  );
  if (res.failures.length > 0) {
    console.error(`[verify-entities] FAILED (${res.failures.length} issue(s)):`);
    for (const f of res.failures) {
      console.error(`  - ${f}`);
    }
    process.exit(1);
  }
  console.log("[verify-entities] PASS: 0 literal or double-escaped HTML entities.");
}
