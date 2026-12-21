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

/** Wavy layer of snow along the top edge of its parent. */
export function SnowCap() {
  return (
    <svg className="snowcap" viewBox="0 0 400 20" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 20Q2 6 20 7T60 6t45 3t50-4t50 4t55-3t50 3t45-4t30 3q14 2 15 12q-25-8-55-5t-60-2t-70 2t-70-1t-70 1T40 14T0 20Z" fill="#e8f1fb" />
    </svg>
  );
}

/*
 * Statue outfits. They are drawn like the engravings themselves: deep colours,
 * white outlines and fine hatching. Coordinates are in each image's own pixels.
 */
type Point = [number, number];

/** A curly fur trim along a curve, drawn in the same style as the carved hair. */
function Fur({ from, via, to, size }: { from: Point; via: Point; to: Point; size: number }) {
  const length = Math.hypot(via[0] - from[0], via[1] - from[1]) + Math.hypot(to[0] - via[0], to[1] - via[1]);
  const count = Math.ceil(length / (size * 0.8)) + 1;
  const curls = Array.from({ length: count }, (_, i) => {
    const t = count > 1 ? i / (count - 1) : 0;
    const at = (axis: 0 | 1) => (1 - t) ** 2 * from[axis] + 2 * (1 - t) * t * via[axis] + t ** 2 * to[axis];
    return { x: at(0), y: at(1), r: size * (i % 2 ? 0.92 : 1.08) };
  });
  return (
    <g>
      {curls.map(({ x, y, r }, i) => <circle key={i} cx={x} cy={y} r={r + 3} fill="#fff" />)}
      {curls.map(({ x, y, r }, i) => <circle key={i} cx={x} cy={y} r={r} fill="#d5d8df" />)}
      {curls.filter((_, i) => i % 2 === 0).map(({ x, y, r }, i) => (
        <path key={i} d={`M${x - r * 0.55} ${y + r * 0.1}q${r * 0.45} ${-r * 0.75} ${r * 0.9} ${-r * 0.1}q${-r * 0.1} ${r * 0.45} ${-r * 0.45} ${r * 0.2}`} fill="none" stroke="#7b808c" strokeWidth="2" strokeLinecap="round" />
      ))}
    </g>
  );
}

const ink = { stroke: "#f2f3f6", strokeWidth: 3.5, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const hatch = { fill: "none", stroke: "#ffffff", strokeOpacity: 0.45, strokeWidth: 2, strokeLinecap: "round" } as const;

function AthenaOutfit() {
  return (
    <>
      {/* Cap pulled over the helmet, its tail falling behind the crest */}
      <path d="M392 184C388 150 390 120 398 104C356 108 334 138 330 186L304 188C298 160 298 138 306 110C330 30 420 6 476 47C522 62 540 110 536 162Z" fill="url(#cloth-red)" {...ink} />
      <path d="M462 56C404 36 344 60 322 128M452 74C414 72 382 84 366 104M486 62C510 84 522 112 524 146M462 70C480 92 488 112 490 132M318 150l-4 24M392 62l-22 14" {...hatch} />
      <Fur from={[388, 188]} via={[462, 112]} to={[540, 166]} size={17} />
      <Fur from={[314, 198]} via={[317, 201]} to={[320, 204]} size={24} />

      {/* Scarf wound round the neck */}
      <path d="M476 338C500 372 506 430 500 500L546 494C546 424 534 366 512 330Z" fill="url(#cloth-red)" {...ink} />
      <path d="M498 366C512 400 518 444 518 490M484 362C494 396 500 436 502 468M502 476l42-6" {...hatch} />
      <path d="M504 500l-3 26M516 499l-1 30M528 497l2 27M541 495l4 24" fill="none" {...ink} />
      <path d="M420 294C448 316 484 320 508 300L520 330C494 358 446 356 414 328Z" fill="url(#cloth-red)" {...ink} />
      <path d="M422 308C450 334 486 336 512 316M428 322C452 344 482 346 504 334M446 318l-6 14M478 328l2 16" {...hatch} />
    </>
  );
}

function HephaestusOutfit() {
  return (
    <>
      {/* Cap sitting on the headband, tail flopping back */}
      <path d="M400 102C402 86 418 70 436 64C392 72 372 106 374 158L346 164C336 136 334 108 342 74C364-8 438-44 502-19C552-12 574 34 570 76C516 60 452 74 400 102Z" fill="url(#cloth-red)" {...ink} />
      <path d="M492-8C430-18 378 16 360 88M484 10C450 14 420 30 404 56M520 0C546 18 554 40 556 62M490 6C512 24 522 42 524 60M354 112l2 30M416-6l-24 18" {...hatch} />
      <Fur from={[398, 104]} via={[476, 56]} to={[570, 80]} size={18} />
      <Fur from={[360, 172]} via={[363, 175]} to={[366, 178]} size={25} />

      {/* Scarf tucked under the beard */}
      <path d="M430 280C420 330 396 380 398 446L446 454C444 394 464 340 480 296Z" fill="url(#cloth-green)" {...ink} />
      <path d="M444 298C430 346 418 388 420 440M462 296C450 336 438 372 438 420M400 424l46 8" {...hatch} />
      <path d="M402 448l-5 26M416 451l-2 30M429 453l1 28M442 454l5 24" fill="none" {...ink} />
      <path d="M388 214C412 250 466 268 524 244L538 276C486 316 410 304 376 250Z" fill="url(#cloth-green)" {...ink} />
      <path d="M384 232C414 274 478 288 530 260M392 256C424 290 476 298 516 282M428 270l-10 18M476 278l2 20" {...hatch} />
    </>
  );
}

/** Wrapped present standing on (x, y), with a shaded side so it reads as a solid box. */
function Gift({ x, y, size, cloth }: { x: number; y: number; size: number; cloth: "red" | "green" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 100})`}>
      <path d="M0-78h76v78H0Z" fill={`url(#cloth-${cloth})`} {...ink} />
      <path d="M76-78l26-16v76L76 0Z" fill="#14151a" {...ink} />
      <path d="M0-78l26-16h76l-26 16Z" fill={`url(#cloth-${cloth})`} {...ink} />
      <path d="M80-66l18-11M80-50l18-11M80-34l18-11M80-18l18-11M6-10h24M50-20h20" {...hatch} />
      <path d="M31-78v78h14v-78l26-16H57Z" fill="#c9a227" {...ink} strokeWidth="2.5" />
      <path d="M51-88c-34-36-44 2 0 0c44 2 34-36 0 0" fill="#c9a227" {...ink} />
    </g>
  );
}

const statues = {
  athena: {
    width: 901,
    height: 1600,
    Outfit: AthenaOutfit,
    snow: "M142 1462Q260 1440 420 1470T668 1482L820 1440L818 1458Q790 1460 770 1478Q740 1470 720 1488Q690 1484 668 1504Q640 1490 600 1494Q570 1510 540 1492Q500 1500 470 1488Q440 1506 405 1486Q370 1498 340 1478Q300 1494 270 1474Q230 1486 200 1470Q170 1484 142 1482Z",
    gifts: [
      { x: 165, y: 1462, size: 100, cloth: "green" },
      { x: 278, y: 1468, size: 68, cloth: "red" },
    ],
  },
  hephaestus: {
    width: 975,
    height: 1600,
    Outfit: HephaestusOutfit,
    snow: "M54 1432Q200 1440 340 1468T668 1494L948 1430L946 1448Q915 1450 895 1468Q865 1460 840 1486Q805 1478 780 1498Q740 1492 710 1510Q685 1500 668 1520Q640 1502 600 1508Q570 1524 535 1504Q495 1516 460 1498Q425 1512 390 1490Q355 1502 320 1480Q280 1492 250 1472Q205 1484 170 1462Q130 1474 100 1456Q75 1464 54 1452Z",
    gifts: [
      { x: 80, y: 1440, size: 104, cloth: "red" },
      { x: 200, y: 1456, size: 70, cloth: "green" },
    ],
  },
} as const;

export function Mascot({ name }: { name: keyof typeof statues }) {
  const { width, height, Outfit, snow, gifts } = statues[name];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className={`mascot mascot-${name}`}
    >
      <defs>
        {/* Both statues share these ids, and the definitions are identical. */}
        <linearGradient id="cloth-red" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b3262e" />
          <stop offset="1" stopColor="#4a0c11" />
        </linearGradient>
        <linearGradient id="cloth-green" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1f7a48" />
          <stop offset="1" stopColor="#08301c" />
        </linearGradient>
      </defs>
      <image href={`/${name}.webp`} width={width} height={height} className="mascot-art" />
      <g className="mascot-outfit">
        <path d={snow} fill="#c9d1de" {...ink} />
        {gifts.map((gift) => <Gift key={gift.x} {...gift} />)}
        <Outfit />
      </g>
    </svg>
  );
}

// Fixed pseudo-random values keep the server and browser renders identical.
const spread = (index: number, step: number) => (index * step) % 101;

export function Snow() {
  return (
    <div className="snow" aria-hidden="true">
      {Array.from({ length: 50 }, (_, i) => (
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
