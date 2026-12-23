"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { imageProps } from "@/lib/campaigns";
import type { GalleryItem } from "./swipe-gallery";

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;
const TAP_SLOP = 10;
const DOUBLE_TAP_MS = 300;

type View = { scale: number; x: number; y: number };
type Point = { x: number; y: number };

/**
 * Full screen image viewer. Gestures are handled here (touch-action: none), so the page
 * behind never scrolls: one finger swipes between images, or pans when zoomed; two fingers
 * pinch; a double tap toggles zoom. Mouse wheel zooms, arrow keys move, Escape closes.
 */
export function CampaignViewer({
  items, startIndex, title, onClose,
}: { items: GalleryItem[]; startIndex: number; title: string; onClose: () => void }) {
  const [index, setIndex] = useState(startIndex);
  const [zoomed, setZoomed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const trackEl = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const closeButton = useRef<HTMLButtonElement>(null);

  const view = useRef<View>({ scale: 1, x: 0, y: 0 });
  const drag = useRef(0);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{
    kind: "pending" | "swipe" | "pan" | "pinch" | "ignore";
    start: Point; startTime: number; startView: View; startDistance: number; startMid: Point;
  } | null>(null);
  const lastTap = useRef<{ time: number; point: Point } | null>(null);
  const indexRef = useRef(startIndex);

  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const count = items.length;

  const paint = useCallback((animate: boolean) => {
    const track = trackEl.current;
    const layer = layers.current[indexRef.current];
    const transition = animate && !reduced ? "transform .35s cubic-bezier(.16,1,.3,1)" : "none";
    if (track) {
      track.style.transition = transition;
      track.style.transform = `translate3d(calc(${-indexRef.current * 100}% + ${drag.current}px), 0, 0)`;
    }
    if (layer) {
      const { scale, x, y } = view.current;
      layer.style.transition = transition;
      layer.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    }
  }, [reduced]);

  const resetZoom = useCallback(() => {
    view.current = { scale: 1, x: 0, y: 0 };
    setZoomed(false);
    layers.current.forEach((layer) => { if (layer) layer.style.transform = ""; });
  }, []);

  const go = useCallback((direction: number) => {
    const next = indexRef.current + direction;
    drag.current = 0;
    if (next < 0 || next >= count) { paint(true); return; }
    resetZoom();
    indexRef.current = next;
    setIndex(next);
    paint(true);
  }, [count, paint, resetZoom]);

  useEffect(() => { paint(false); }, [paint]);

  // Keyboard: handled before the campaign panel's own Escape handler.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopImmediatePropagation(); onClose(); }
      else if (event.key === "ArrowLeft") { event.stopImmediatePropagation(); go(-1); }
      else if (event.key === "ArrowRight") { event.stopImmediatePropagation(); go(1); }
    };
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); previous?.focus?.(); };
  }, [go, onClose]);

  const center = () => {
    const rect = stage.current!.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width, height: rect.height };
  };

  const clamp = (next: View): View => {
    const layer = layers.current[indexRef.current];
    const img = layer?.querySelector("img");
    if (!img) return next;
    const c = center();
    const maxX = Math.max(0, (img.offsetWidth * next.scale - c.width) / 2);
    const maxY = Math.max(0, (img.offsetHeight * next.scale - c.height) / 2);
    return { scale: next.scale, x: Math.max(-maxX, Math.min(maxX, next.x)), y: Math.max(-maxY, Math.min(maxY, next.y)) };
  };

  // Zoom so that the image point under `at` stays under `at`.
  const zoomTo = (scale: number, at: Point, from: View = view.current, toPoint: Point = at) => {
    const c = center();
    const s = Math.max(1, Math.min(MAX_SCALE, scale));
    const px = (at.x - c.x - from.x) / from.scale;
    const py = (at.y - c.y - from.y) / from.scale;
    view.current = s === 1 ? { scale: 1, x: 0, y: 0 } : clamp({ scale: s, x: toPoint.x - c.x - s * px, y: toPoint.y - c.y - s * py });
    setZoomed(view.current.scale > 1.01);
  };

  const beginGesture = () => {
    const list = [...pointers.current.values()];
    if (list.length >= 2) {
      const [a, b] = list;
      gesture.current = {
        kind: "pinch", start: a, startTime: performance.now(), startView: { ...view.current },
        startDistance: Math.hypot(a.x - b.x, a.y - b.y) || 1, startMid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      };
    } else if (list.length === 1) {
      gesture.current = {
        kind: view.current.scale > 1.01 ? "pan" : "pending", start: list[0], startTime: performance.now(),
        startView: { ...view.current }, startDistance: 1, startMid: list[0],
      };
    } else {
      gesture.current = null;
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2 && gesture.current?.kind === "swipe") { drag.current = 0; paint(true); }
    beginGesture();
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const g = gesture.current;
    if (!g) return;
    const point = { x: event.clientX, y: event.clientY };
    const dx = point.x - g.start.x;
    const dy = point.y - g.start.y;

    if (g.kind === "pinch") {
      const [a, b] = [...pointers.current.values()];
      if (!b) return;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      zoomTo(g.startView.scale * (Math.hypot(a.x - b.x, a.y - b.y) / g.startDistance), g.startMid, g.startView, mid);
      paint(false);
    } else if (g.kind === "pan") {
      view.current = clamp({ ...g.startView, x: g.startView.x + dx, y: g.startView.y + dy });
      paint(false);
    } else if (g.kind === "pending") {
      if (Math.hypot(dx, dy) > TAP_SLOP) g.kind = Math.abs(dx) > Math.abs(dy) ? "swipe" : "ignore";
    }
    if (g.kind === "swipe") {
      const atEdge = (indexRef.current === 0 && dx > 0) || (indexRef.current === count - 1 && dx < 0);
      drag.current = atEdge ? dx * 0.3 : dx;
      paint(false);
    }
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return;
    const g = gesture.current;
    const point = { x: event.clientX, y: event.clientY };
    pointers.current.delete(event.pointerId);
    const cancelled = event.type === "pointercancel";

    if (g?.kind === "swipe") {
      const dx = point.x - g.start.x;
      const velocity = Math.abs(dx) / Math.max(1, performance.now() - g.startTime);
      const threshold = Math.min(90, center().width * 0.18);
      if (!cancelled && (Math.abs(dx) > threshold || velocity > 0.5)) go(dx < 0 ? 1 : -1);
      else { drag.current = 0; paint(true); }
    } else if (!cancelled && (g?.kind === "pending" || (g?.kind === "pan" && Math.hypot(point.x - g.start.x, point.y - g.start.y) <= TAP_SLOP))) {
      // A tap. Two taps close together toggle zoom.
      const now = performance.now();
      const last = lastTap.current;
      if (last && now - last.time < DOUBLE_TAP_MS && Math.hypot(point.x - last.point.x, point.y - last.point.y) < 30) {
        lastTap.current = null;
        if (view.current.scale > 1.01) { view.current = { scale: 1, x: 0, y: 0 }; setZoomed(false); }
        else zoomTo(DOUBLE_TAP_SCALE, point);
        paint(true);
      } else {
        lastTap.current = { time: now, point };
      }
    } else if (g?.kind === "pinch" && view.current.scale < 1.05) {
      view.current = { scale: 1, x: 0, y: 0 };
      setZoomed(false);
      paint(true);
    }
    // Continue with whichever fingers remain, from where they are now.
    beginGesture();
    if (gesture.current?.kind === "pending" && g?.kind === "pinch") gesture.current.kind = "ignore";
  };

  // Mouse wheel / trackpad zoom. Needs a non-passive listener to stop page zoom.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomTo(view.current.scale * Math.exp(-event.deltaY * 0.0025), { x: event.clientX, y: event.clientY });
      paint(false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  const current = items[index];

  return (
    <div className="cv" role="dialog" aria-modal="true" aria-label={`${title}: full screen images`}>
      <div
        className={`cv-stage${zoomed ? " is-zoomed" : ""}`}
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div className="cv-track" ref={trackEl}>
          {items.map(({ image }, i) => (
            <div className="cv-slide" key={image.src} aria-hidden={i !== index}>
              <div className="cv-layer" ref={(el) => { layers.current[i] = el; }}>
                {Math.abs(i - index) <= 1 && (
                  <img
                    {...imageProps(image, `min(100vw, ${image.width}px)`)}
                    style={{ "--w": `${image.width}px`, "--ar": image.width / image.height } as CSSProperties}
                    decoding="async"
                    draggable={false}
                  />
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <button ref={closeButton} type="button" className="cv-button cv-close" onClick={onClose} aria-label="Close full screen view">
        <span aria-hidden="true">×</span>
      </button>
      {count > 1 && (
        <>
          <button type="button" className="cv-button cv-prev" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous image">←</button>
          <button type="button" className="cv-button cv-next" onClick={() => go(1)} disabled={index === count - 1} aria-label="Next image">→</button>
        </>
      )}
      <div className="cv-info" aria-live="polite">
        {count > 1 && <span>{index + 1} of {count}</span>}
        {current.caption && <span>{current.caption}</span>}
      </div>
    </div>
  );
}
