import data from "@/content/campaigns.json";
import { sitePath } from "@/lib/site-path";

export type CampaignImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
  pdfPage: number;
  /** A still standing in for a video that has not been supplied yet. Never shown as playable. */
  placeholder?: boolean;
  /** Link or file for a real video, once supplied. */
  url?: string;
};

export type Placement = { label: string; evidence: string; images: string[] };

export type Campaign = {
  slug: string;
  published: boolean;
  client: string;
  category: string;
  pdfPages: number[];
  summary: string;
  objective: string;
  approach: string;
  execution: string;
  short: boolean;
  placements: Placement[];
  images: { final: CampaignImage[]; placements: CampaignImage[]; video: CampaignImage[]; bts: CampaignImage[] };
  coverImage: string;
  missing: string[];
};

export const campaigns = (data.campaigns as Campaign[]).filter((campaign) => campaign.published);

// Keep in step with scripts/build-campaign-images.mjs, which writes these files.
const WIDTHS = [640, 1280, 1920];
const MAX_WIDTH = 2048;

function variantWidths(width: number) {
  return [...new Set([...WIDTHS.filter((w) => w < width), Math.min(width, MAX_WIDTH)])];
}

function variantPath(src: string, width: number) {
  return sitePath(`/${src.replace(/\.jpe?g$/i, `-${width}.webp`)}`);
}

/** src, srcSet and intrinsic size for an <img>. */
export function imageProps(image: CampaignImage, sizes: string) {
  const widths = variantWidths(image.width);
  return {
    src: variantPath(image.src, widths[Math.min(1, widths.length - 1)]),
    srcSet: widths.map((w) => `${variantPath(image.src, w)} ${w}w`).join(", "),
    sizes,
    width: image.width,
    height: image.height,
    alt: image.alt,
  };
}

export function findImage(campaign: Campaign, src: string) {
  return Object.values(campaign.images).flat().find((image) => image.src === src);
}

/** Videos that can actually be played. Placeholder stills are left out. */
export function playableVideos(campaign: Campaign) {
  return campaign.images.video.filter((video) => !video.placeholder && video.url);
}
