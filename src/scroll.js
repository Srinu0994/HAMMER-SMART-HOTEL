import { useEffect, useRef } from "react";

export const quiet = () =>
  typeof matchMedia !== "undefined" &&
  matchMedia("(prefers-reduced-motion: reduce)").matches;

export function getStage() {
  return document.getElementById("h-stage");
}

export function scrollStageTo(left, instant = false) {
  const stage = getStage();
  if (!stage) return;
  const max = Math.max(0, stage.scrollWidth - stage.clientWidth);
  const clamped = Math.max(0, Math.min(max, left));
  stage.scrollTo({
    left: clamped,
    behavior: instant || quiet() ? "instant" : "smooth",
  });
}

export function scrollStageBy(delta, instant = false) {
  const stage = getStage();
  if (!stage) return;
  scrollStageTo(stage.scrollLeft + delta, instant);
}

export function scrollElementIntoStage(el, offset = 0, instant = false) {
  const stage = getStage();
  if (!stage || !el) return;
  const stageRect = stage.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  const targetLeft = stage.scrollLeft + (elRect.left - stageRect.left) - offset;
  scrollStageTo(targetLeft, instant);
}

function findVerticalScrollable(node, boundary, deltaY) {
  let el = node;
  while (el && el !== boundary && el !== document.body) {
    if (el.nodeType === 1) {
      const style = getComputedStyle(el);
      const oy = style.overflowY;
      if (
        (oy === "auto" || oy === "scroll") &&
        el.scrollHeight > el.clientHeight + 2
      ) {
        const atTop = el.scrollTop <= 1;
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
        if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) {
          return el;
        }
      }
    }
    el = el.parentElement;
  }
  return null;
}

export function useHorizontalEngine(stageRef, enabled = true) {
  const anim = useRef({ raf: 0, target: 0, active: false });

  useEffect(() => {
    if (!enabled) return;
    const stage = stageRef.current;
    if (!stage) return;

    const stopAnim = () => {
      if (anim.current.raf) {
        cancelAnimationFrame(anim.current.raf);
        anim.current.raf = 0;
      }
      anim.current.active = false;
    };

    const stepAnim = () => {
      const max = Math.max(0, stage.scrollWidth - stage.clientWidth);
      anim.current.target = Math.max(0, Math.min(max, anim.current.target));
      const diff = anim.current.target - stage.scrollLeft;
      if (Math.abs(diff) < 0.75) {
        stage.scrollLeft = anim.current.target;
        stopAnim();
        return;
      }
      stage.scrollLeft += diff * 0.22;
      anim.current.raf = requestAnimationFrame(stepAnim);
    };

    const onWheel = (e) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.ctrlKey || e.metaKey) return;
      if (e.target.closest?.(".viewport.zoomed")) return;

      const absX = Math.abs(e.deltaX);
      const absY = Math.abs(e.deltaY);

      // Native horizontal trackpad swipe: cancel any synthetic lerp and let browser handle natively
      if (absX > absY) {
        stopAnim();
        return;
      }

      if (absY === 0) return;

      // Allow nested vertically-scrollable panes (e.g. long booking step / itinerary list) to scroll naturally first
      if (findVerticalScrollable(e.target, stage, e.deltaY)) {
        stopAnim();
        return;
      }

      e.preventDefault();

      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 36;
      else if (e.deltaMode === 2) delta *= stage.clientWidth * 0.85;

      // Reduced motion or fine trackpad ticks: direct responsive scroll; coarse mouse wheel: smooth glide
      if (quiet() || absY < 28) {
        stopAnim();
        stage.scrollLeft += delta;
      } else {
        if (!anim.current.active) {
          anim.current.target = stage.scrollLeft;
          anim.current.active = true;
        }
        anim.current.target += delta * 1.15;
        if (!anim.current.raf) {
          anim.current.raf = requestAnimationFrame(stepAnim);
        }
      }
    };

    const onKeyDown = (e) => {
      if (document.querySelector("dialog[open]")) return;
      const tag = document.activeElement?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        document.activeElement?.isContentEditable
      ) {
        return;
      }

      const step = Math.min(520, stage.clientWidth * 0.48);
      const page = stage.clientWidth * 0.85;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        stopAnim();
        scrollStageBy(step);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stopAnim();
        scrollStageBy(-step);
      } else if (e.key === "PageDown") {
        e.preventDefault();
        stopAnim();
        scrollStageBy(page);
      } else if (e.key === "PageUp") {
        e.preventDefault();
        stopAnim();
        scrollStageBy(-page);
      } else if (e.key === "Home") {
        e.preventDefault();
        stopAnim();
        scrollStageTo(0);
      } else if (e.key === "End") {
        e.preventDefault();
        stopAnim();
        scrollStageTo(stage.scrollWidth);
      } else if (
        e.key === " " &&
        tag !== "BUTTON" &&
        tag !== "A" &&
        tag !== "SUMMARY"
      ) {
        e.preventDefault();
        stopAnim();
        scrollStageBy(e.shiftKey ? -page : page);
      }
    };

    const onPointerDown = () => stopAnim();

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    stage.addEventListener("pointerdown", onPointerDown, { passive: true });
    stage.addEventListener("touchstart", onPointerDown, { passive: true });

    return () => {
      stopAnim();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("touchstart", onPointerDown);
    };
  }, [stageRef, enabled]);
}
