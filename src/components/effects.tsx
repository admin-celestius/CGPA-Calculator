import { useEffect, useRef, useState } from "react";

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Throws a few sparks outwards from a point on the screen. */
export function burst(x: number, y: number, count = 8, distance = 36) {
  if (still()) return;
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    spark.className = "spark";
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.background = ["#ffcc00", "#ffffff", "#9fd4ff"][i % 3];
    document.body.append(spark);
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const reach = distance * (0.6 + Math.random() * 0.8);
    spark.animate(
      [
        { transform: "translate(-50%, -50%) scale(1)", opacity: 1 },
        { transform: `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px) scale(0)`, opacity: 0 },
      ],
      { duration: 550, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    ).onfinish = () => spark.remove();
  }
}

/** A small burst of sparks on every button press, by mouse or finger. */
export function PressSparks() {
  useEffect(() => {
    const press = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target.closest("button, a, .chip") : null;
      if (target && !target.matches(":disabled")) burst(event.clientX, event.clientY, 6, 28);
    };
    window.addEventListener("pointerdown", press);
    return () => window.removeEventListener("pointerdown", press);
  }, []);

  return null;
}

type Scratch = { x1: number; y1: number; x2: number; y2: number; nx: number; ny: number; born: number };
type Fleck = { x: number; y: number; vx: number; vy: number; size: number; born: number };

const SCRATCH_LIFE = 900;
const FLECK_LIFE = 700;

/**
 * Dragging the mouse or a finger scratches a trail through the snow:
 * icy claw marks that melt away, with shavings thrown off to the sides.
 */
export function SnowScratch() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context || still()) return;

    let scratches: Scratch[] = [];
    let flecks: Fleck[] = [];
    let last: { x: number; y: number; time: number } | null = null;
    let frame = 0;
    let previous = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = window.innerWidth * ratio;
      element.height = window.innerHeight * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    // Runs only while something is visible.
    const draw = (now: number) => {
      const step = Math.min((now - previous) / 16.7, 3);
      previous = now;
      context.clearRect(0, 0, window.innerWidth, window.innerHeight);
      scratches = scratches.filter((mark) => now - mark.born < SCRATCH_LIFE);
      flecks = flecks.filter((fleck) => now - fleck.born < FLECK_LIFE);

      context.lineCap = "round";
      for (const { x1, y1, x2, y2, nx, ny, born } of scratches) {
        const fade = 1 - Math.max(0, now - born) / SCRATCH_LIFE;
        // Three claw marks, the middle one the widest.
        for (const [offset, width, alpha] of [[-7, 1.2, 0.4], [0, 3, 0.55], [7, 1.2, 0.4]]) {
          context.strokeStyle = `rgba(214, 236, 255, ${alpha * fade})`;
          context.lineWidth = width * fade;
          context.beginPath();
          context.moveTo(x1 + nx * offset, y1 + ny * offset);
          context.lineTo(x2 + nx * offset, y2 + ny * offset);
          context.stroke();
        }
      }
      for (const fleck of flecks) {
        fleck.vy += 0.18 * step;
        fleck.x += fleck.vx * step;
        fleck.y += fleck.vy * step;
        context.fillStyle = `rgba(255, 255, 255, ${1 - Math.max(0, now - fleck.born) / FLECK_LIFE})`;
        context.beginPath();
        context.arc(fleck.x, fleck.y, fleck.size, 0, Math.PI * 2);
        context.fill();
      }
      frame = scratches.length || flecks.length ? requestAnimationFrame(draw) : 0;
    };

    const scratch = (x: number, y: number) => {
      const now = performance.now();
      const from = last && now - last.time < 120 ? last : null;
      if (!from) {
        last = { x, y, time: now };
        return;
      }
      const length = Math.hypot(x - from.x, y - from.y);
      if (length < 6) return;
      last = { x, y, time: now };
      // Unit normal to the movement, which spaces the marks and throws the shavings.
      const nx = -(y - from.y) / length;
      const ny = (x - from.x) / length;
      scratches.push({ x1: from.x, y1: from.y, x2: x, y2: y, nx, ny, born: now });
      for (let i = 0; i < Math.min(3, Math.ceil(length / 14)); i++) {
        const speed = (Math.random() - 0.5) * 5;
        flecks.push({ x, y, vx: nx * speed, vy: ny * speed - Math.random() * 1.5, size: 0.8 + Math.random() * 1.8, born: now });
      }
      if (!frame) {
        previous = now;
        frame = requestAnimationFrame(draw);
      }
    };

    // Touch events keep firing while a finger scrolls the page; pointer events do not.
    const mouse = (event: PointerEvent) => {
      if (event.pointerType !== "touch") scratch(event.clientX, event.clientY);
    };
    const touch = (event: TouchEvent) => scratch(event.touches[0].clientX, event.touches[0].clientY);
    const lift = () => { last = null; };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", mouse);
    window.addEventListener("touchstart", lift, { passive: true });
    window.addEventListener("touchmove", touch, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", mouse);
      window.removeEventListener("touchstart", lift);
      window.removeEventListener("touchmove", touch);
    };
  }, []);

  return <canvas ref={canvas} className="scratch" aria-hidden="true" />;
}

/** A score that counts up from zero each time it is mounted. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(() => (still() ? value : 0));

  useEffect(() => {
    if (still()) {
      setShown(value);
      return;
    }
    let frame = 0;
    let start: number | undefined;
    const tick = (time: number) => {
      start ??= time;
      const progress = Math.min((time - start) / 900, 1);
      setShown(value * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span aria-hidden="true">{shown.toFixed(2)}</span>
      <span className="sr-only">{value.toFixed(2)}</span>
    </>
  );
}
