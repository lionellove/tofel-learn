import { unzipSync, strFromU8 } from "fflate";
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join, basename } from "node:path";

const RAW_DIR = "data/raw/tpo-docx";
const OUT_FILE = "src/data/reading-passages.json";

function docxToParagraphs(buf) {
  const files = unzipSync(new Uint8Array(buf));
  let xml = strFromU8(files["word/document.xml"]);
  xml = xml.replace(/<\/w:p>/g, "\n");
  const texts = [...xml.matchAll(/<w:t[^>]*>([\s\S]*?)<\/w:t>/g)]
    .map((t) => t[1])
    .join("");
  const decoded = texts
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#13;|&#xD;|&#xA;/g, "\n");
  // ● marks paragraph/insertion boundaries in these dumps
  return decoded
    .split(/●|\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 0);
}

function main() {
  const entries = readdirSync(RAW_DIR).filter((f) => f.endsWith(".docx"));
  const passages = [];
  const seenTitles = new Set();

  for (const name of entries) {
    try {
      const buf = readFileSync(join(RAW_DIR, name));
      const paras = docxToParagraphs(buf);
      if (paras.length < 2) continue;
      let title = basename(name, ".docx").replace(/^\[\d+\]\s*/, "").trim();
      if (seenTitles.has(title.toLowerCase())) continue;
      seenTitles.add(title.toLowerCase());

      // First paragraph is the title inside the doc; drop it if duplicated
      const body =
        paras[0].toLowerCase().replace(/[^a-z]/g, "") ===
        title.toLowerCase().replace(/[^a-z]/g, "")
          ? paras.slice(1)
          : paras;

      const words = body.join(" ").split(/\s+/).length;
      passages.push({
        id: title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, ""),
        title,
        source: "TPO",
        paragraphs: body,
        wordCount: words,
      });
    } catch (e) {
      console.error(`skip ${name}: ${e.message}`);
    }
  }

  passages.sort((a, b) => a.title.localeCompare(b.title));
  mkdirSync("src/data", { recursive: true });
  writeFileSync(OUT_FILE, JSON.stringify(passages, null, 1), "utf8");
  console.log(`imported ${passages.length} passages -> ${OUT_FILE}`);
}

main();
