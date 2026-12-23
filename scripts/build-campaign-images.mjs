// Builds resized WebP copies of every campaign image listed in content/campaigns.json.
// Originals in content/ are only read. Output: public/<same path>-<width>.webp
// Existing outputs are skipped, so re-running after adding a campaign only does the new work.
// Keep WIDTHS/MAX_WIDTH in step with lib/campaigns.ts.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const WIDTHS = [640, 1280, 1920];
const MAX_WIDTH = 2048;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function variantWidths(width) {
  return [...new Set([...WIDTHS.filter((w) => w < width), Math.min(width, MAX_WIDTH)])];
}

const { campaigns } = JSON.parse(readFileSync(join(root, "content/campaigns.json"), "utf8"));
const images = campaigns.flatMap((c) => Object.values(c.images).flat());

let made = 0;
let skipped = 0;
for (const image of images) {
  const source = join(root, "content", image.src);
  for (const width of variantWidths(image.width)) {
    const out = join(root, "public", image.src.replace(/\.jpe?g$/i, `-${width}.webp`));
    if (existsSync(out)) { skipped += 1; continue; }
    mkdirSync(dirname(out), { recursive: true });
    await sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 88, smartSubsample: true }).toFile(out);
    made += 1;
  }
}
console.log(`campaign images: ${made} written, ${skipped} already present`);
