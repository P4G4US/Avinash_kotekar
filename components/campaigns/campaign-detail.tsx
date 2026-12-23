"use client";

import { useEffect, useRef } from "react";
import { findImage, playableVideos, type Campaign, type CampaignImage } from "@/lib/campaigns";
import { SwipeGallery, type GalleryItem } from "./swipe-gallery";

export type GroupKey = "placements" | "final" | "bts";

/** The galleries a campaign has, in display order. Empty ones are left out. */
export function campaignGroups(campaign: Campaign): { key: GroupKey; title: string; items: GalleryItem[] }[] {
  const placementItems = campaign.placements.flatMap((placement) =>
    placement.images
      .map((src) => findImage(campaign, src))
      .filter((image): image is CampaignImage => Boolean(image))
      .map((image) => ({ image, caption: placement.label })),
  );
  const groups: { key: GroupKey; title: string; items: GalleryItem[] }[] = [
    { key: "placements", title: "Where it ran", items: placementItems },
    { key: "final", title: "Final campaign images", items: campaign.images.final.map((image) => ({ image })) },
    { key: "bts", title: "Behind the scenes", items: campaign.images.bts.map((image) => ({ image })) },
  ];
  return groups.filter((group) => group.items.length > 0);
}

export function CampaignDetail({
  campaign, onBack, onOpenImage,
}: { campaign: Campaign; onBack: () => void; onOpenImage: (group: GroupKey, index: number) => void }) {
  const backButton = useRef<HTMLButtonElement>(null);
  const groups = campaignGroups(campaign);
  const story = [
    { title: "Objective", text: campaign.objective },
    { title: "Approach", text: campaign.approach },
    { title: "Execution", text: campaign.execution },
  ].filter((part) => part.text.trim());
  const placementLabels = campaign.placements.map((placement) => placement.label);
  const videos = playableVideos(campaign);
  const titleId = `campaign-${campaign.slug}-title`;

  useEffect(() => { backButton.current?.focus({ preventScroll: true }); }, [campaign.slug]);

  const gallery = (key: GroupKey) => {
    const group = groups.find((g) => g.key === key);
    if (!group) return null;
    return <SwipeGallery items={group.items} label={`${campaign.client}: ${group.title}`} onOpen={(i) => onOpenImage(key, i)} />;
  };

  const placementGallery = gallery("placements");
  const finalGallery = gallery("final");
  const btsGallery = gallery("bts");

  return (
    <div className="category-view campaign-detail" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="category-view-backdrop" aria-hidden="true" onClick={onBack} />
      <div className="category-view-panel campaign-detail-panel">
        <div className="campaign-detail-bar">
          <button ref={backButton} type="button" className="campaign-back" onClick={onBack}>
            <span aria-hidden="true">←</span> All campaigns
          </button>
          <button type="button" className="close-button campaign-close" onClick={onBack} aria-label="Close campaign and return to all campaigns">
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <header className="campaign-detail-head">
          <p className="eyebrow">{campaign.category}</p>
          <h2 id={titleId}>{campaign.client}<em>.</em></h2>
          {campaign.summary && <p className="campaign-detail-summary">{campaign.summary}</p>}
        </header>

        {story.length > 0 && (
          <div className={`campaign-detail-story parts-${story.length}`}>
            {story.map((part) => (
              <div key={part.title}><h3>{part.title}</h3><p>{part.text}</p></div>
            ))}
          </div>
        )}

        {(placementLabels.length > 0 || placementGallery) && (
          <section className="campaign-detail-section" aria-labelledby={`${titleId}-where`}>
            <h3 id={`${titleId}-where`}>Where it ran</h3>
            {placementLabels.length > 0 && (
              <ul className="campaign-placements">{placementLabels.map((label) => <li key={label}>{label}</li>)}</ul>
            )}
            {placementGallery}
          </section>
        )}

        {finalGallery && (
          <section className="campaign-detail-section" aria-labelledby={`${titleId}-final`}>
            <h3 id={`${titleId}-final`}>Final campaign images</h3>
            {finalGallery}
          </section>
        )}

        {videos.length > 0 && (
          <section className="campaign-detail-section" aria-labelledby={`${titleId}-video`}>
            <h3 id={`${titleId}-video`}>Video</h3>
            <ul className="campaign-videos">
              {videos.map((video) => (
                <li key={video.src}>
                  <a href={video.url} target="_blank" rel="noreferrer">Watch: {video.alt}</a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {btsGallery && (
          <section className="campaign-detail-section" aria-labelledby={`${titleId}-bts`}>
            <h3 id={`${titleId}-bts`}>Behind the scenes</h3>
            {btsGallery}
          </section>
        )}

        <div className="campaign-detail-foot">
          <button type="button" className="campaign-back" onClick={onBack}>
            <span aria-hidden="true">←</span> All campaigns
          </button>
        </div>
      </div>
    </div>
  );
}
