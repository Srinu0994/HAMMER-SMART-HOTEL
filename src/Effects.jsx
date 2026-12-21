import React, { useEffect, useRef } from "react";

export function Effects({ path }) {
  const cursor = useRef();
  useEffect(() => {
    const home = path === "/";
    const stage = home ? document.getElementById("h-stage") : null;
    const root = document.querySelector("main");
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches || !root) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("inked");
            io.unobserve(e.target);
          }
        });
      },
      home
        ? { root: stage, rootMargin: "0px 4% 0px 4%" }
        : { rootMargin: "0px 0px 3% 0px" },
    );
    root
      .querySelectorAll("h2,.sprig,.script,.engraving,.goodnight")
      .forEach((el) => io.observe(el));
    let last = null;
    const guide = cursor.current;
    const follow = (e) => {
      if (e.pointerType !== "mouse" || media.matches) return;
      const target = e.target.closest(
        ".action,.reserve,.gallery button,.roomshow .openpic,.details button,.viewport.zoomed,.trio a,.tile",
      );
      if (target !== last) {
        if (last) {
          last.style.removeProperty("--dx");
          last.style.removeProperty("--dy");
        }
        guide.hidden = true;
        last = target;
      }
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (target.matches(".action,.reserve")) {
        target.style.setProperty(
          "--dx",
          (e.clientX - rect.left - rect.width / 2) * 0.045 + "px",
        );
        target.style.setProperty(
          "--dy",
          (e.clientY - rect.top - rect.height / 2) * 0.15 + "px",
        );
      } else {
        guide.hidden = false;
        guide.innerText = target.matches(".viewport")
          ? "Pan"
          : target.matches("a")
            ? "Open"
            : "Look";
        guide.style.transform =
          "translate3d(" +
          (e.clientX - 33) +
          "px," +
          (e.clientY - 33) +
          "px,0)";
      }
    };
    const hide = () => (guide.hidden = true);
    const scroller = home ? stage : window;
    document.addEventListener("pointermove", follow);
    document.addEventListener("pointerleave", hide);
    document.addEventListener("click", hide);
    scroller?.addEventListener("scroll", hide, { passive: true });
    return () => {
      io.disconnect();
      document.removeEventListener("pointermove", follow);
      document.removeEventListener("pointerleave", hide);
      document.removeEventListener("click", hide);
      scroller?.removeEventListener("scroll", hide);
      hide();
    };
  }, [path]);
  return <span aria-hidden="true" ref={cursor} hidden className="cursor" />;
}
