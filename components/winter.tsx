import type { CSSProperties } from "react";

/** Santa hat drawn in a 200 x 150 box. The brim's bottom centre is at (112, 138). */
export function SantaHat(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 200 150" aria-hidden="true" {...props}>
      <path d="M52 118C56 62 92 20 126 20c28 0 44 46 50 98Z" fill="#d7262b" />
      <path d="M126 20C82 4 34 26 26 82l20 6c12-30 34-46 66-40Z" fill="#b71c22" />
      <circle cx="34" cy="90" r="19" fill="#fff" />
      <rect x="40" y="108" width="148" height="30" rx="15" fill="#fff" />
    </svg>
  );
}

/** Scarf drawn around (0, 0), which should sit at the middle of the neck. */
function Scarf() {
  return (
    <g>
      <path d="M-78-14Q0 28 78-14L86 22Q0 70-86 22Z" fill="#d7262b" />
      <path d="M28 30l40-10 26 150-44 8Z" fill="#b71c22" />
      <path d="M37 76l39-7M43 112l39-7" stroke="#fff" strokeWidth="11" />
      <path d="M52 178v24M66 175v24M80 173v24M93 171v24" stroke="#b71c22" strokeWidth="7" />
    </g>
  );
}

// Coordinates are in each image's own pixels, so the outfit scales with the statue.
const statues = {
  athena: {
    width: 901,
    height: 1600,
    hat: { x: 318, y: -16, width: 232, rotate: -10 },
    scarf: "translate(468 330) scale(0.9)",
  },
  hephaestus: {
    width: 975,
    height: 1600,
    hat: { x: 366, y: -36, width: 240, rotate: -6 },
    scarf: "translate(478 262)",
  },
};

export function Mascot({ name }: { name: keyof typeof statues }) {
  const { width, height, hat, scarf } = statues[name];
  const hatHeight = hat.width * 0.75;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className={`mascot mascot-${name}`}
    >
      <image href={`/${name}.webp`} width={width} height={height} className="mascot-art" />
      <g className="mascot-outfit">
        <g transform={scarf}>
          <Scarf />
        </g>
        <g transform={`rotate(${hat.rotate} ${hat.x + hat.width / 2} ${hat.y + hatHeight})`}>
          <SantaHat x={hat.x} y={hat.y} width={hat.width} height={hatHeight} />
        </g>
      </g>
    </svg>
  );
}

// Fixed pseudo-random values keep the server and browser renders identical.
const spread = (index: number, step: number) => (index * step) % 101;

export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: 60 }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${spread(i, 37)}%`,
            width: `${2 + (i % 4)}px`,
            height: `${2 + (i % 4)}px`,
            opacity: 0.25 + (i % 5) * 0.1,
            animationDuration: `${9 + (spread(i, 17) % 12)}s`,
            animationDelay: `-${spread(i, 53) / 5}s`,
            "--drift": `${(i % 2 ? 1 : -1) * (10 + (i % 30))}px`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}
