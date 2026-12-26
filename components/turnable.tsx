"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useMotion } from "@/lib/motion";
import { Blocks } from "./blocks";
import { draw } from "@/lib/draw";
import { getForm } from "@/lib/forms";
import { getYaw, onTurn, PITCH, setYaw, START_YAW } from "@/lib/turn";

const STEP = Math.PI / 12;
/** Radians per pixel dragged. */
const TURN = 0.009;

/** The hero object. Drag sideways or use the arrow keys to turn it. */
export function Turnable() {
  const blocks = useMemo(() => getForm("laptop"), []);
  const yaw = useSyncExternalStore(onTurn, getYaw, () => START_YAW);
  const from = useRef<{ x: number; yaw: number } | null>(null);
  const last = useRef({ x: 0, time: 0, speed: 0 });
  const coasting = useRef(0);
  const moving = useMotion();
  useEffect(() => () => cancelAnimationFrame(coasting.current), []);

  /** Let go while turning and it coasts to a stop in about a second. */
  const release = () => {
    if (!from.current) return;
    from.current = null;
    let { speed } = last.current;
    let time = performance.now();
    if (!moving || time - last.current.time > 100) return;
    const coast = (now: number) => {
      const passed = Math.max(0, Math.min(50, now - time));
      time = now;
      setYaw(getYaw() + speed * passed);
      speed *= Math.exp(-passed / 260);
      if (Math.abs(speed) > 0.00005) coasting.current = requestAnimationFrame(coast);
    };
    coasting.current = requestAnimationFrame(coast);
  };
  const degrees = ((Math.round(((yaw - START_YAW) * 180) / Math.PI) % 360) + 360) % 360;

  return (
    <div className="w-full">
      <div
        role="slider"
        tabIndex={0}
        aria-label="Turn the object"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={degrees}
        aria-valuetext={`${degrees} degrees`}
        className="cursor-grab touch-pan-y select-none active:cursor-grabbing"
        onPointerDown={(e) => {
          cancelAnimationFrame(coasting.current);
          from.current = { x: e.clientX, yaw: getYaw() };
          last.current = { x: e.clientX, time: performance.now(), speed: 0 };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!from.current) return;
          const now = performance.now();
          const speed = (-(e.clientX - last.current.x) * TURN) / Math.max(8, now - last.current.time);
          last.current = { x: e.clientX, time: now, speed: last.current.speed * 0.5 + speed * 0.5 };
          setYaw(from.current.yaw - (e.clientX - from.current.x) * TURN);
        }}
        onPointerUp={release}
        onPointerCancel={() => (from.current = null)}
        onKeyDown={(e) => {
          const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (!dir) return;
          e.preventDefault();
          cancelAnimationFrame(coasting.current);
          setYaw(yaw + dir * STEP);
        }}
      >
        <Blocks drawing={draw(blocks, yaw, PITCH, 5.4)} className="h-auto w-full" />
      </div>
      {/* The 3D scene hides this while the blocks are away: they fly through here. */}
      <p data-note className="py-1 text-center text-[16px] text-muted">Drag to turn. Each bright block is a project.</p>
    </div>
  );
}
