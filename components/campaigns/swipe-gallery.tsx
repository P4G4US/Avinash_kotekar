"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { imageProps, type CampaignImage } from "@/lib/campaigns";

export type GalleryItem = { image: CampaignImage; caption?: string };

/** A finger or mouse that moves further than this is a swipe, never a tap. */
const TAP_SLOP = 10;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Horizontal gallery. Swiping is the browser's own scroll with snap points, so vertical
 * page scrolling still works when a finger starts on it. Buttons and a counter sit below.
 */
export function SwipeGallery({ items, label, onOpen }: { items: GalleryItem[]; label: string; onOpen: (index: number) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const press = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [index, setIndex] = useState(0);
  const [atEnd, setAtEnd] = useState(items.length < 2);
  const [scrollable, setScrollable] = useState(items.length > 1);

  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const slides = Array.from(el.children) as HTMLElement[];
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setScrollable(el.scrollWidth > el.clientWidth + 4);
    setAtEnd(end);
    if (end) { setIndex(slides.length - 1); return; }
    let best = 0;
    let bestDistance = Infinity;
    slides.forEach((slide, i) => {
      const distance = Math.abs(slide.offsetLeft - el.scrollLeft);
      if (distance < bestDistance) { best = i; bestDistance = distance; }
    });
    setIndex(best);
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const onScroll = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); };
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    sync();
    return () => { cancelAnimationFrame(frame); el.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [sync]);

  const goTo = (target: number) => {
    const el = track.current;
    const slide = el?.children[Math.max(0, Math.min(items.length - 1, target))] as HTMLElement | undefined;
    if (!el || !slide) return;
    el.scrollTo({ left: slide.offsetLeft, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); goTo(index - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); goTo(index + 1); }
  };

  const onPointerDown = (event: PointerEvent) => { press.current = { x: event.clientX, y: event.clientY, moved: false }; };
  const onPointerMove = (event: PointerEvent) => {
    const p = press.current;
    if (p && Math.hypot(event.clientX - p.x, event.clientY - p.y) > TAP_SLOP) p.moved = true;
  };
  const onPointerCancel = () => { if (press.current) press.current.moved = true; };

  const multiple = items.length > 1 && scrollable;

  return (
    <div className="cg" role="region" aria-roledescription="carousel" aria-label={label}>
      <div
        className="cg-track"
        ref={track}
        tabIndex={multiple ? 0 : -1}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerCancel={onPointerCancel}
      >
        {items.map(({ image, caption }, i) => (
          <figure className="cg-slide" key={image.src} aria-roledescription="slide" aria-label={`${i + 1} of ${items.length}`} style={{ "--ar": image.width / image.height } as CSSProperties}>
            <button
              type="button"
              className="cg-open"
              style={{ aspectRatio: `${image.width} / ${image.height}` }}
              onClick={() => { if (press.current?.moved) return; onOpen(i); }}
              aria-label={`View full screen: ${image.alt}`}
            >
              <img {...imageProps(image, `(max-width: 640px) 84vw, ${Math.min(1100, Math.round((image.width / image.height) * 440))}px`)} loading="lazy" decoding="async" draggable={false} />
            </button>
            {caption && <figcaption>{caption}</figcaption>}
          </figure>
        ))}
      </div>
      {multiple && (
        <div className="cg-controls">
          <button type="button" className="cg-arrow" onClick={() => goTo(index - 1)} disabled={index === 0} aria-label={`Previous image in ${label}`}>←</button>
          <p className="cg-count" aria-live="polite">{index + 1} of {items.length}</p>
          <button type="button" className="cg-arrow" onClick={() => goTo(index + 1)} disabled={atEnd} aria-label={`Next image in ${label}`}>→</button>
        </div>
      )}
    </div>
  );
}
