import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { verifyEntities } from "./verify-entities.mjs";

const websiteDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = path.resolve(websiteDir, "..");
const distDir = path.join(websiteDir, "dist");
const ssrDir = path.join(websiteDir, ".ssr");

const VALID_UPPED_SUBCMDS = new Set([
  "2fa",
  "apply",
  "audit",
  "cert",
  "com",
  "comm",
  "completion",
  "completions",
  "doctor",
  "get",
  "help",
  "history",
  "host",
  "init",
  "learn",
  "ls",
  "mcp",
  "mem",
  "memory",
  "pack",
  "packs",
  "plug",
  "pull",
  "rm",
  "rollback",
  "route",
  "run",
  "scan",
  "shell",
  "status",
  "sync",
  "tag",
  "tune",
  "unplug",
  "upgrade",
  "usage",
  "version",
]);

const LEAKED_PATTERNS = [
  /antigravity-agent-daemon/i,
  /milo-self-improve/i,
  /\bmac-runner\b/i,
  /\bwin-runner\b/i,
  /^\/goal\b/m,
  /\bTODO\b/,
  /\bFIXME\b/,
];

const failures = [];
function fail(msg) {
  failures.push(msg);
}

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

async function main() {
  if (!fs.existsSync(distDir) || !fs.existsSync(ssrDir)) {
    fail("website/dist or website/.ssr missing; run `npm run build` first.");
    reportAndExit();
  }

  // 1. Verify built CSS has zero unresolved @import directives or broken asset URLs
  const cssFiles = walkFiles(distDir, (f) => f.endsWith(".css"));
  if (cssFiles.length === 0) {
    fail("No built CSS files found in website/dist.");
  }
  for (const cssFile of cssFiles) {
    const css = fs.readFileSync(cssFile, "utf8");
    const imports = css.match(/@import[^;]+;/g);
    if (imports && imports.length > 0) {
      fail(`Unresolved @import in ${path.relative(websiteDir, cssFile)}: ${imports.join(", ")}`);
    }
    if (!css.includes("prefers-reduced-motion")) {
      fail(`Missing prefers-reduced-motion rule in ${path.relative(websiteDir, cssFile)}`);
    }
    const urlMatches = css.matchAll(/url\(\s*['"]?(\/[^'")]+)['"]?\s*\)/g);
    for (const m of urlMatches) {
      const target = path.join(distDir, m[1].split("?")[0].split("#")[0]);
      if (!fs.existsSync(target)) {
        fail(`Missing CSS asset referenced in ${path.relative(websiteDir, cssFile)}: ${m[1]}`);
      }
    }
  }

  // 2. Verify all pre-rendered HTML files reference existing local assets and contain no broken SSR output
  const htmlFiles = walkFiles(distDir, (f) => f.endsWith(".html"));
  if (htmlFiles.length === 0) {
    fail("No pre-rendered HTML files found in website/dist.");
  }
  for (const htmlFile of htmlFiles) {
    const html = fs.readFileSync(htmlFile, "utf8");
    const rel = path.relative(websiteDir, htmlFile);
    if (html.includes("<!--SSR_OUTLET-->")) {
      fail(`Unreplaced <!--SSR_OUTLET--> marker in ${rel}`);
    }
    if (!html.includes('class="skip-link"')) {
      fail(`Missing Skip-to-Content link in ${rel}`);
    }
    if (!html.includes('aria-live="polite"')) {
      fail(`Missing aria-live="polite" region in ${rel}`);
    }
    const assetMatches = html.matchAll(/\b(?:href|src)="(\/(?:assets\/|favicon|apple-touch-icon|og-image)[^"]+)"/g);
    for (const m of assetMatches) {
      const assetPath = m[1].split("?")[0].split("#")[0];
      const target = path.join(distDir, assetPath);
      if (!fs.existsSync(target)) {
        fail(`Missing local asset ${assetPath} referenced in ${rel}`);
      }
    }
  }

  // 3. Verify all SSR routes render cleanly and Playground default SSR has zero undefined/NaN
  const ssrMod = await import(pathToFileURL(path.join(ssrDir, "ssr.js")).href);
  const routes = ssrMod.getPrerenderRoutes();
  for (const r of routes) {
    const rendered = ssrMod.renderRoute(r.path);
    if (!rendered || rendered.length < 100) {
      fail(`SSR route ${r.path} rendered empty or unexpectedly short HTML.`);
    }
    if (r.path === "/playground" && (rendered.includes("undefined") || rendered.includes("NaN"))) {
      fail("SSR /playground contains 'undefined' or 'NaN'.");
    }
  }

  // 4. Verify all website docs code snippets, Docs Standard v2 structure, outputs, assets, and related links
  const docsMod = await import(pathToFileURL(path.join(ssrDir, "data/docs.js")).href);
  let checkedJson = 0;
  let checkedCmds = 0;
  let checkedOutputs = 0;
  const chapterSlugs = new Set(docsMod.DOC_CHAPTERS.map((c) => c.slug));
  if (docsMod.DOC_CHAPTERS.length < 15) {
    fail(`Expected >= 15 single-concept doc chapters, found ${docsMod.DOC_CHAPTERS.length}`);
  }
  for (const ch of docsMod.DOC_CHAPTERS) {
    if (!ch.scenarios || !ch.scenarios.solo || !ch.scenarios.team) {
      fail(`Doc chapter '${ch.slug}' missing solo/team scenarios.`);
    }
    if (!ch.pitfalls || ch.pitfalls.length < 2) {
      fail(`Doc chapter '${ch.slug}' must include at least 2 pitfalls.`);
    }
    if (!ch.related || ch.related.length < 2 || ch.related.length > 4) {
      fail(`Doc chapter '${ch.slug}' must link 2-4 related docs.`);
    } else {
      for (const relSlug of ch.related) {
        if (!chapterSlugs.has(relSlug)) {
          fail(`Doc chapter '${ch.slug}' references unknown related slug '${relSlug}'.`);
        }
      }
    }
    if (ch.asset) {
      for (const srcKey of ["src", "lightSrc", "darkSrc"]) {
        if (ch.asset[srcKey]) {
          const target = path.join(distDir, ch.asset[srcKey].replace(/^\/+/, ""));
          if (!fs.existsSync(target)) {
            fail(`Missing doc asset '${ch.asset[srcKey]}' referenced in docs/${ch.slug}`);
          }
        }
      }
    }
    for (const sec of ch.sections || []) {
      if (sec.output && sec.output.trim().length > 0) {
        checkedOutputs++;
      }
      if (!sec.code) continue;
      const lang = sec.codeLang || "bash";
      if (lang === "json") {
        checkedJson++;
        try {
          JSON.parse(sec.code);
        } catch (err) {
          fail(`Invalid JSON snippet in docs/${ch.slug}#${sec.id}: ${err.message}`);
        }
      } else if (lang === "bash") {
        for (const line of sec.code.split("\n")) {
          const m = line.trim().match(/^upped\s+(?:--(?:no-color|color)\s+)*([a-z0-9_-]+)/);
          if (m) {
            checkedCmds++;
            if (!VALID_UPPED_SUBCMDS.has(m[1])) {
              fail(`Unknown upped subcommand '${m[1]}' in docs/${ch.slug}#${sec.id}`);
            }
          }
        }
      }
    }
  }
  if (checkedOutputs < 15) {
    fail(`Expected >= 15 verified CLI output blocks across docs, found ${checkedOutputs}.`);
  }

  // 5. Verify README.md and docs/*.md JSON blocks, upped subcommands, and relative links
  const mdFiles = [
    path.join(repoRoot, "README.md"),
    ...walkFiles(path.join(repoRoot, "docs"), (f) => f.endsWith(".md")),
  ];
  for (const mdFile of mdFiles) {
    const text = fs.readFileSync(mdFile, "utf8");
    const rel = path.relative(repoRoot, mdFile);
    const fenceRe = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let m;
    while ((m = fenceRe.exec(text)) !== null) {
      const lang = m[1] || "plain";
      const code = m[2];
      if (lang === "json") {
        checkedJson++;
        try {
          JSON.parse(code);
        } catch (err) {
          fail(`Invalid JSON block in ${rel}: ${err.message}`);
        }
      } else if (lang === "bash") {
        for (const line of code.split("\n")) {
          const cm = line.trim().match(/^upped\s+([a-z0-9_-]+)/);
          if (cm) {
            checkedCmds++;
            if (!VALID_UPPED_SUBCMDS.has(cm[1])) {
              fail(`Unknown upped subcommand '${cm[1]}' in ${rel}`);
            }
          }
        }
      }
    }
    const linkRe = /\]\(([^)#]+)(?:#[^)]*)?\)/g;
    while ((m = linkRe.exec(text)) !== null) {
      const href = m[1].trim();
      if (/^https?:\/\//i.test(href) || href.startsWith("mailto:")) continue;
      const target = path.resolve(path.dirname(mdFile), href);
      if (!fs.existsSync(target)) {
        fail(`Broken relative link '${href}' in ${rel}`);
      }
    }
  }

  // 6. Verify zero leaked internal hostnames / prompt commentary in README, docs/*.md, and website/src/
  const textFiles = [
    ...mdFiles,
    ...walkFiles(path.join(websiteDir, "src"), (f) => f.endsWith(".upx") || f.endsWith(".css")),
  ];
  for (const file of textFiles) {
    const content = fs.readFileSync(file, "utf8");
    const rel = path.relative(repoRoot, file);
    for (const pat of LEAKED_PATTERNS) {
      if (pat.test(content)) {
        fail(`Disallowed internal/prompt marker ${pat} found in ${rel}`);
      }
    }
  }

  // 7. Verify UpLight token inheritance & UpLight terminal SVG palette parity
  const globalCssPath = path.join(websiteDir, "src/styles/global.css");
  const globalCss = fs.readFileSync(globalCssPath, "utf8");
  if (/^\s*(?:--bg-code|--code-(?:kw|str|num|cmt|type|fn|ann|prop|tag|op))\s*:/m.test(globalCss)) {
    fail("website/src/styles/global.css must not override wrapup/UpLight --bg-code or --code-* tokens.");
  }
  if (/^\s*\.tok-(?:kw|str|num|cmt|type|fn|ann|prop|tag|op)\b/m.test(globalCss)) {
    fail("website/src/styles/global.css must not override wrapup/UpLight .tok-* classes.");
  }
  const LEGACY_SVG_COLORS = ["#22d3ee", "#0891b2", "#eab308", "#ca8a04", "#22c55e", "#16a34a", "#c084fc", "#9333ea", "#ef4444", "#dc2626"];
  for (const svgName of ["demo_dark.svg", "demo_light.svg", "install_dark.svg", "install_light.svg", "upgrade-demo.svg"]) {
    const webSvg = fs.readFileSync(path.join(websiteDir, "public/assets", svgName), "utf8");
    const docsSvg = fs.readFileSync(path.join(repoRoot, "docs/assets", svgName), "utf8");
    if (webSvg !== docsSvg) {
      fail(`Asset drift between website/public/assets/${svgName} and docs/assets/${svgName}`);
    }
    for (const hex of LEGACY_SVG_COLORS) {
      if (webSvg.toLowerCase().includes(hex)) {
        fail(`Legacy minimal terminal color ${hex} found in ${svgName}`);
      }
    }
  }

  // 8. Verify zero literal or double-escaped HTML entities in .upx sources, built HTML, and JS bundles
  const entityRes = verifyEntities();
  for (const ef of entityRes.failures) {
    fail(`HTML entity check: ${ef}`);
  }

  console.log(
    `[audit-site] checked ${cssFiles.length} CSS file(s), ${htmlFiles.length} HTML route(s), ${docsMod.DOC_CHAPTERS.length} doc chapter(s), ${checkedOutputs} verified output(s), ${checkedJson} JSON snippet(s), ${checkedCmds} CLI snippet(s), ${textFiles.length} doc/source file(s), ${entityRes.jsCount} JS bundle/SSR file(s).`
  );
  reportAndExit();
}

function reportAndExit() {
  if (failures.length > 0) {
    console.error(`[audit-site] FAILED (${failures.length} issue(s)):`);
    for (const f of failures) {
      console.error(`  - ${f}`);
    }
    process.exit(1);
  }
  console.log("[audit-site] PASS: 0 issues.");
}

main().catch((err) => {
  console.error("[audit-site] fatal:", err);
  process.exit(1);
});
