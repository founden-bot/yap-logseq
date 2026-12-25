#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const distDir = path.join(here, "dist");
fs.mkdirSync(distDir, { recursive: true });

// Sync shared pure modules from obsidian/src (Single Source of Truth in workspace)
// into logseq/src/shared so the published yap-logseq repo is 100% self-contained.
const obsidianSrc = path.join(root, "obsidian/src");
const sharedDir = path.join(here, "src/shared");
if (fs.existsSync(obsidianSrc)) {
  if (!fs.existsSync(path.join(obsidianSrc, "generated-worker.ts"))) {
    execFileSync("node", [path.join(root, "obsidian/build.mjs")], { stdio: "inherit" });
  }
  fs.mkdirSync(sharedDir, { recursive: true });
  for (const f of ["types.ts", "text-processing.ts", "account.ts", "audio.ts", "speech-engine.ts", "generated-worker.ts"]) {
    fs.copyFileSync(path.join(obsidianSrc, f), path.join(sharedDir, f));
  }
}

// Install @logseq/libs locally if missing
if (!fs.existsSync(path.join(here, "node_modules/@logseq/libs"))) {
  execFileSync("npm", ["install", "--no-audit", "--no-fund"], { cwd: here, stdio: "inherit" });
}

fs.copyFileSync(path.join(here, "src/index.html"), path.join(distDir, "index.html"));

const esbuildArgs = (extra) => ["--yes", "esbuild@0.25.0", ...extra];

execFileSync(
  "npx",
  esbuildArgs([
    path.join(here, "src/index.ts"),
    "--bundle",
    "--platform=browser",
    "--format=esm",
    "--target=es2020",
    "--minify",
    `--alias:yap-vendor/generated-worker=${path.join(here, "src/shared/generated-worker.ts")}`,
    `--outfile=${path.join(distDir, "index.js")}`,
  ]),
  { stdio: "inherit" }
);

execFileSync(
  "npx",
  esbuildArgs([
    path.join(here, "src/core.ts"),
    "--bundle",
    "--platform=neutral",
    "--format=esm",
    "--target=es2020",
    `--outfile=${path.join(distDir, "core.mjs")}`,
  ]),
  { stdio: "inherit" }
);

// Policy and em-dash scan on our own TypeScript sources
for (const entry of fs.readdirSync(path.join(here, "src"))) {
  if (!entry.endsWith(".ts")) continue;
  const content = fs.readFileSync(path.join(here, "src", entry), "utf8");
  for (const [label, pat] of [
    ["innerHTML", /\binnerHTML\b/],
    ["outerHTML", /\bouterHTML\b/],
    ["insertAdjacentHTML", /\binsertAdjacentHTML\b/],
    ["eval(", /\beval\s*\(/],
    ["console.log(", /\bconsole\.log\s*\(/],
    ["em-dash", /\u2014/],
  ]) {
    if (pat.test(content)) {
      throw new Error(`Policy check failed in logseq/src/${entry}: found ${label}`);
    }
  }
}

const pkg = JSON.parse(fs.readFileSync(path.join(here, "package.json"), "utf8"));
const zipName = `yap-logseq-${pkg.version}.zip`;
const zipPath = path.join(here, zipName);
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
execFileSync(
  "zip",
  ["-q", "-X", zipName, "package.json", "dist/index.html", "dist/index.js", "icon.png", "README.md", "LICENSE"],
  { cwd: here }
);

// Mirror downloadable zip into apps/app/public/plugins/ when inside workspace.
const publicPluginsDir = path.join(root, "apps/app/public/plugins");
if (fs.existsSync(publicPluginsDir)) {
  fs.copyFileSync(zipPath, path.join(publicPluginsDir, zipName));
}

const jsSize = fs.statSync(path.join(distDir, "index.js")).size;
const zipSize = fs.statSync(zipPath).size;
console.log(`Built dist/index.js (${jsSize.toLocaleString()} bytes) and ${zipName} (${zipSize.toLocaleString()} bytes)`);
