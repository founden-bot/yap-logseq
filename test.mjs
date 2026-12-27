#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const core = await import(path.join(here, "dist/core.mjs"));

const words = core.parseCustomWordsText(`
# Comment line
Krstić = Kirstitsch
PostgreSQL = post gres, postgres
in2comp
`);
assert.equal(words.length, 3);
assert.equal(
  core.applyWords("Spoke with Kirstitsch about post gres and in 2 comp.", words),
  "Spoke with Krstić about PostgreSQL and in2comp."
);

const templates = core.parseSavedTextsText(`
meeting template => ## Notes\\n- Actions:
`);
assert.equal(templates.length, 1);
assert.equal(
  core.writeMine("Meeting template.", { words, texts: templates }),
  "## Notes\n- Actions:"
);

const blocks = core.formatLogseqSegments(
  [
    { startSec: 0, text: "First point." },
    { startSec: 65, text: "Second point." },
  ],
  true,
  10
);
assert.equal(blocks.length, 3);
assert.equal(blocks[0], "**[00:00]** First point.");
assert.equal(blocks[1], "**[01:05]** Second point.");
assert.ok(blocks[2].includes("Stopped at 10 minutes"));
assert.ok(blocks[2].includes("https://yapapp.cc/logseq?utm_source=logseq&utm_medium=plugin&utm_campaign=logseq-plugin&from=plugin#pro"));
assert.equal(core.YAP_LINKS.logseqProPage, "https://yapapp.cc/logseq?utm_source=logseq&utm_medium=plugin&utm_campaign=logseq-plugin&from=plugin#pro");

const pkg = JSON.parse(fs.readFileSync(path.join(here, "package.json"), "utf8"));
const readme = fs.readFileSync(path.join(here, "README.md"), "utf8");
assert.equal(pkg.logseq.id, "yap-logseq");
// Without it Logseq runs the plugin on another origin, where it is refused the microphone: 1.0.0 and 1.0.1 never dictated.
assert.equal(pkg.effect, true);
assert.ok(!readme.includes("\u2014"), "README must not contain em-dashes");
assert.ok(fs.existsSync(path.join(here, "dist/index.js")));
assert.ok(fs.existsSync(path.join(here, "dist/index.html")));
assert.ok(fs.existsSync(path.join(here, "icon.png")));
assert.ok(fs.existsSync(path.join(here, `yap-logseq-${pkg.version}.zip`)));

console.log("All Yap for Logseq unit and package tests passed.");
