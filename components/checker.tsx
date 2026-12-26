"use client";

import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from "react";
import { hasGraphics } from "@/lib/gl-canvas";
import { afterIntro } from "@/lib/intro";
import { useMotion } from "@/lib/motion";

const Scene = lazy(() => import("./checker-scene"));

function canRun3D() {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return !saveData && hasGraphics();
}

/** If the scene can't load or crashes, the still drawings simply stay. */
class KeepStill extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Adds the 3D object once the page has loaded and the browser is idle. */
export function Checker() {
  const moving = useMotion();
  const [ready, setReady] = useState(false);
  const giveUp = useCallback(() => setReady(false), []);

  useEffect(() => {
    if (!moving) return;
    let idle = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      if (canRun3D()) setReady(true);
    };
    const wait = () => {
      if ("requestIdleCallback" in window) idle = requestIdleCallback(start, { timeout: 2000 });
      else timer = setTimeout(start, 300);
    };
    let unhook = () => {};
    const loaded = () => (unhook = afterIntro(wait));
    if (document.readyState === "complete") loaded();
    else window.addEventListener("load", loaded, { once: true });
    return () => {
      window.removeEventListener("load", loaded);
      unhook();
      if (idle) cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, [moving]);

  if (!ready || !moving) return null;
  return (
    <KeepStill>
      <Suspense fallback={null}>
        <Scene onFail={giveUp} />
      </Suspense>
    </KeepStill>
  );
}
