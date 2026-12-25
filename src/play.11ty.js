// /play/<slug>/: finished projects hosted beside their lesson. The files in
// data/play/<slug>/ come from the project's own repo, already packed, and are
// published byte for byte: no layout, no template pass. SOURCE.json names the
// commit they were built from, and test/play.test.js holds the hashes to it.
const { readdirSync, readFileSync } = require("node:fs");
const { join } = require("node:path");

const PLAY = join(__dirname, "..", "data", "play");

function hostedFiles() {
  return readdirSync(PLAY, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap(({ name: slug }) => {
      const { files } = JSON.parse(readFileSync(join(PLAY, slug, "SOURCE.json"), "utf8"));
      return Object.keys(files).map((file) => ({ slug, file }));
    });
}

class Play {
  data() {
    return {
      layout: false,
      eleventyExcludeFromCollections: true,
      hosted: hostedFiles(),
      pagination: { data: "hosted", size: 1, alias: "item" },
      permalink: ({ item }) => `/play/${item.slug}/${item.file}`,
    };
  }

  render({ item }) {
    return readFileSync(join(PLAY, item.slug, item.file), "utf8");
  }
}

module.exports = Play;
