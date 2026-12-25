// Hosted projects (data/play/) and the lessons that link to them.
import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { entryHash } from "../lib/hash.mjs";

const ROOT = join(import.meta.dir, "..");
const PLAY = join(ROOT, "data", "play");
const read = (...p) => JSON.parse(readFileSync(join(ROOT, ...p), "utf8"));
const slugs = readdirSync(PLAY);
const overlays = readdirSync(join(ROOT, "data", "overlays"))
  .filter((f) => f.endsWith(".json"))
  .map((f) => read("data", "overlays", f));

describe("hosted projects", () => {
  for (const slug of slugs) {
    const source = read("data", "play", slug, "SOURCE.json");

    test(`${slug}: every file matches the hash of its source commit`, () => {
      expect(source.commit).toMatch(/^[0-9a-f]{40}$/);
      expect(Object.keys(source.files)).toContain("index.html");
      for (const [file, { sha256 }] of Object.entries(source.files)) {
        const bytes = readFileSync(join(PLAY, slug, file));
        expect(createHash("sha256").update(bytes).digest("hex")).toBe(sha256);
      }
    });

    test(`${slug}: the lesson proves every step and pins its source links to a commit`, () => {
      const overlay = read("data", "overlays", `${slug}.json`);
      const entry = read("data", "first-party", `${slug}.json`);
      expect(entry.repo).toBe(source.repo);
      expect(overlay.sourceHash).toBe(entryHash(overlay.steps));
      // The pin may be older than the hosted build: links are part of a step, so
      // moving them changes sourceHash and clears learners' ticks.
      for (const step of overlay.steps) {
        expect(step.check?.trim()).toBeTruthy();
        for (const { url } of step.links ?? [])
          if (url.startsWith(source.repo)) expect(url.slice(source.repo.length)).toMatch(/^\/blob\/[0-9a-f]{40}\//);
      }
    });
  }
});

describe("step links", () => {
  test("each has a label, and is https or a project hosted here", () => {
    for (const o of overlays)
      for (const { label, url } of o.steps.flatMap((s) => s.links ?? [])) {
        expect(label?.trim()).toBeTruthy();
        const hosted = url.match(/^\/play\/([^/#?]+)\//)?.[1];
        if (hosted) expect(existsSync(join(PLAY, hosted, "index.html"))).toBe(true);
        else expect(url).toStartWith("https://");
      }
  });

  test("a hosted page is never listed under resources, where a click would swap it into the lesson", () => {
    for (const o of overlays) for (const r of o.resources) expect(r.url).not.toContain("/play/");
  });
});
