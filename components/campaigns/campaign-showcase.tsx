"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { campaigns, findImage, imageProps } from "@/lib/campaigns";
import { CampaignDetail, campaignGroups, type GroupKey } from "./campaign-detail";
import { CampaignViewer } from "./campaign-viewer";

/** Entries this component puts in the browser history, so the back button closes what was opened. */
type HistoryState =
  | { ak: "campaign"; slug: string; pushed: boolean }
  | { ak: "viewer"; slug: string; group: GroupKey; index: number; pushed: boolean };

const SWIPE_DISTANCE = 40;
const TAP_SLOP = 10;

function readState(state: unknown): HistoryState | null {
  const s = state as HistoryState | null;
  return s && (s.ak === "campaign" || s.ak === "viewer") && campaigns.some((c) => c.slug === s.slug) ? s : null;
}

/** Locks page scrolling while an overlay is open, including on iOS Safari. */
function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const y = window.scrollY;
    const body = document.body.style;
    const previous = { position: body.position, top: body.top, width: body.width, overflow: body.overflow };
    Object.assign(body, { position: "fixed", top: `-${y}px`, width: "100%", overflow: "hidden" });
    return () => {
      Object.assign(body, previous);
      window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
    };
  }, [active]);
}

// Browser history is the single source of truth for what is open.
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => { listeners.delete(listener); window.removeEventListener("popstate", listener); };
}
const push = (entry: HistoryState | null, url?: string) => { window.history.pushState(entry, "", url); notify(); };
const replace = (entry: HistoryState | null, url?: string) => { window.history.replaceState(entry, "", url); notify(); };
const noSubscribe = () => () => {};

export function CampaignShowcase() {
  const [picked, setPicked] = useState(0);
  const historyState = useSyncExternalStore(subscribe, () => window.history.state as unknown, () => null);
  const mounted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const state = readState(historyState);
  const swipe = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const lastCard = useRef<HTMLElement | null>(null);

  const campaign = state ? campaigns.find((c) => c.slug === state.slug) ?? null : null;
  // The open campaign is always the one at the front of the stack.
  const active = campaign ? campaigns.indexOf(campaign) : picked;
  useScrollLock(campaign !== null);

  // A #campaign/<slug> link opens that campaign.
  useEffect(() => {
    const fromHash = window.location.hash.match(/^#campaign\/([\w-]+)$/)?.[1];
    if (!readState(window.history.state) && fromHash && campaigns.some((c) => c.slug === fromHash)) {
      replace({ ak: "campaign", slug: fromHash, pushed: false });
    }
  }, []);

  // Give focus back to the card when a campaign closes.
  useEffect(() => {
    if (!campaign) lastCard.current?.focus({ preventScroll: true });
  }, [campaign]);

  const openCampaign = (slug: string, card: HTMLElement) => {
    lastCard.current = card;
    setPicked(campaigns.findIndex((c) => c.slug === slug));
    push({ ak: "campaign", slug, pushed: true }, `#campaign/${slug}`);
  };

  const closeViewer = useCallback(() => {
    const current = readState(window.history.state);
    if (current?.ak !== "viewer") return;
    if (current.pushed) window.history.back();
    else replace({ ak: "campaign", slug: current.slug, pushed: false });
  }, []);

  const closeCampaign = useCallback(() => {
    const current = readState(window.history.state);
    if (current?.ak === "viewer") { closeViewer(); return; }
    if (current?.pushed) { window.history.back(); return; }
    replace(null, `${window.location.pathname}${window.location.search}#campaign`);
  }, [closeViewer]);

  const openViewer = (group: GroupKey, index: number) => {
    if (!campaign) return;
    push({ ak: "viewer", slug: campaign.slug, group, index, pushed: true });
  };

  // Escape closes the campaign. The viewer handles its own keys first.
  useEffect(() => {
    if (!campaign) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") closeCampaign(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [campaign, closeCampaign]);

  const move = (direction: number) => setPicked((current) => (current + direction + campaigns.length) % campaigns.length);

  // Horizontal swipe on the card stack changes campaign; vertical movement is left to the page.
  const onStackDown = (event: PointerEvent) => { swipe.current = { x: event.clientX, y: event.clientY, moved: false }; };
  const onStackMove = (event: PointerEvent) => {
    const s = swipe.current;
    if (s && Math.hypot(event.clientX - s.x, event.clientY - s.y) > TAP_SLOP) s.moved = true;
  };
  const onStackUp = (event: PointerEvent) => {
    const s = swipe.current;
    if (!s || campaigns.length < 2) return;
    const dx = event.clientX - s.x;
    if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(event.clientY - s.y)) move(dx < 0 ? 1 : -1);
  };

  const viewerGroup = campaign && state?.ak === "viewer" ? campaignGroups(campaign).find((g) => g.key === state.group) : undefined;

  return (
    <div className="campaign-stage">
      <div
        className="campaign-stack"
        aria-live="polite"
        onPointerDown={onStackDown}
        onPointerMove={onStackMove}
        onPointerUp={onStackUp}
        onPointerCancel={() => { if (swipe.current) swipe.current.moved = true; }}
      >
        {campaigns.map((item, index) => {
          let offset = index - active;
          if (offset > Math.floor(campaigns.length / 2)) offset -= campaigns.length;
          if (offset < -Math.floor(campaigns.length / 2)) offset += campaigns.length;
          const style = { "--offset": offset, "--abs-offset": Math.abs(offset), zIndex: campaigns.length - Math.abs(offset) } as CSSProperties;
          const cover = findImage(item, item.coverImage) ?? item.images.final[0];
          return (
            <button
              className={`campaign-card ${offset === 0 ? "is-active" : ""} ${Math.abs(offset) > 1 ? "is-far" : ""}`}
              tabIndex={Math.abs(offset) > 1 ? -1 : undefined}
              key={item.slug}
              onClick={(event) => {
                if (swipe.current?.moved) return;
                if (offset !== 0) { setPicked(index); return; }
                openCampaign(item.slug, event.currentTarget);
              }}
              style={style}
              type="button"
              aria-label={offset === 0 ? `Open ${item.client} campaign` : `Show ${item.client} campaign`}
              aria-current={offset === 0 ? "true" : undefined}
            >
              {cover && <img {...imageProps(cover, "(max-width: 640px) 80vw, 600px")} alt="" loading="lazy" decoding="async" draggable={false} />}
              <span className="campaign-card-shade" />
              <span className="campaign-card-copy">
                <span>{item.category}</span>
                <strong>{item.client}</strong>
              </span>
            </button>
          );
        })}
      </div>

      {campaigns.length > 1 && (
        <div className="campaign-controls">
          <button type="button" onClick={() => move(-1)} aria-label="Previous campaign">←</button>
          <div className="campaign-dots" aria-hidden="true">
            {campaigns.map((item, index) => <span key={item.slug} className={index === active ? "active" : ""} />)}
          </div>
          <p className="campaign-count">{active + 1} of {campaigns.length}</p>
          <button type="button" onClick={() => move(1)} aria-label="Next campaign">→</button>
        </div>
      )}

      {mounted && campaign && createPortal(
        <>
          <CampaignDetail campaign={campaign} onBack={closeCampaign} onOpenImage={openViewer} />
          {viewerGroup && state?.ak === "viewer" && (
            <CampaignViewer
              key={`${state.group}-${state.index}`}
              items={viewerGroup.items}
              startIndex={Math.min(state.index, viewerGroup.items.length - 1)}
              title={`${campaign.client}: ${viewerGroup.title}`}
              onClose={closeViewer}
            />
          )}
        </>,
        document.body,
      )}
    </div>
  );
}
