import { speciesGlyph } from '@/game/species-glyph';
import type { HerdTile } from '@/game/view-model';

const SEASON_GROUND: Readonly<Record<string, string>> = {
  spring: 'fill-lime-100/70 dark:fill-lime-950/40',
  summer: 'fill-amber-100/60 dark:fill-amber-950/35',
  fall: 'fill-orange-100/70 dark:fill-orange-950/40',
  winter: 'fill-sky-100/70 dark:fill-sky-950/40',
};

export function seasonGroundClass(season: string | undefined): string {
  return (
    (season === undefined ? undefined : SEASON_GROUND[season]) ??
    'fill-muted/40'
  );
}

function canopyClass(season: string | undefined): string {
  if (season === 'fall') return 'fill-orange-400/70';
  if (season === 'winter') return 'fill-sky-300/60';
  return 'fill-emerald-500/60';
}

const SKY = (
  <rect
    x="0"
    y="0"
    width="100"
    height="24"
    className="fill-sky-100/80 dark:fill-sky-950/40"
  />
);

const HILLS = (
  <>
    <path
      d="M0 20 Q 14 12 30 17 T 62 15 T 100 18 V 30 H 0 Z"
      className="fill-emerald-200/70 dark:fill-emerald-900/40"
    />
    <path
      d="M0 24 Q 18 18 38 21 T 74 20 T 100 22 V 34 H 0 Z"
      className="fill-emerald-300/60 dark:fill-emerald-800/40"
    />
  </>
);

function SkyLife({ phase }: { phase: string }) {
  const night = phase === 'night';
  return (
    <g>
      {night ? (
        <>
          <circle cx="82" cy="7" r="3.4" className="fill-indigo-200/80" />
          <circle cx="83.4" cy="6.1" r="3.1" className="fill-sky-950/80" />
          {[
            [20, 5],
            [34, 9],
            [48, 4],
            [62, 8],
            [70, 3],
          ].map(([x, y], index) => (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="0.28"
              className="fill-foreground/60"
            />
          ))}
        </>
      ) : (
        <>
          <circle cx="82" cy="7" r="5.4" className="fill-amber-200/40" />
          <circle cx="82" cy="7" r="3.4" className="fill-amber-300/90" />
          <ellipse
            cx="18"
            cy="6"
            rx="4.4"
            ry="1.4"
            className="fill-sky-50/80 dark:fill-sky-200/10"
          />
          <ellipse
            cx="22"
            cy="5.2"
            rx="2.8"
            ry="1.2"
            className="fill-sky-50/80 dark:fill-sky-200/10"
          />
          <ellipse
            cx="52"
            cy="9"
            rx="3.6"
            ry="1.1"
            className="fill-sky-50/80 dark:fill-sky-200/10"
          />
        </>
      )}
      {[
        [38, 7],
        [43, 5],
        [47, 8],
      ].map(([x, y], index) => (
        <path
          key={index}
          d={`M${x - 0.9} ${y} Q ${x - 0.45} ${y - 0.8} ${x} ${y} Q ${x + 0.45} ${y - 0.8} ${x + 0.9} ${y}`}
          fill="none"
          strokeWidth="0.25"
          className="stroke-foreground/40"
        />
      ))}
    </g>
  );
}

function Farmhouse() {
  return (
    <g>
      <rect
        x="4"
        y="26"
        width="9"
        height="7.5"
        className="fill-amber-50/90 dark:fill-amber-100/20"
      />
      <polygon points="3,26 8.5,21.6 14,26" className="fill-orange-700/80" />
      <rect
        x="10.6"
        y="22.4"
        width="1.2"
        height="2.6"
        className="fill-rose-900/70"
      />
      <rect
        x="7.6"
        y="29.4"
        width="1.7"
        height="4.1"
        className="fill-amber-800/80"
      />
      <rect
        x="5.3"
        y="28.2"
        width="1.7"
        height="1.7"
        className="fill-sky-300/80"
      />
      <rect
        x="10.1"
        y="28.2"
        width="1.7"
        height="1.7"
        className="fill-sky-300/80"
      />
    </g>
  );
}

function Barn({ barnTint }: { barnTint: string }) {
  return (
    <g>
      <rect x="15" y="24.5" width="11" height="9" className={barnTint} />
      <polygon points="14,24.5 20.5,19.4 27,24.5" className="fill-rose-900/80" />
      <rect
        x="19.4"
        y="27.8"
        width="3.4"
        height="5.7"
        className="fill-amber-50/90 dark:fill-amber-100/30"
      />
      <path
        d="M19.4 27.8 L22.8 33.5 M22.8 27.8 L19.4 33.5"
        strokeWidth="0.22"
        className="stroke-rose-900/60"
      />
      <rect
        x="19.7"
        y="21.6"
        width="1.8"
        height="1.5"
        className="fill-amber-50/80 dark:fill-amber-100/30"
      />
      <path
        d="M15 30.2 H19.4 M22.8 30.2 H26"
        strokeWidth="0.22"
        className="stroke-amber-50/70"
      />
    </g>
  );
}

function Silo() {
  return (
    <g>
      <rect
        x="27.4"
        y="18.8"
        width="2.8"
        height="14.7"
        className="fill-slate-300/90 dark:fill-slate-600/70"
      />
      <path
        d="M27.4 19.4 Q 28.8 17.4 30.2 19.4 Z"
        className="fill-slate-400/90 dark:fill-slate-500/80"
      />
      <path
        d="M27.4 23 H30.2 M27.4 27 H30.2 M27.4 31 H30.2"
        strokeWidth="0.18"
        className="stroke-slate-500/50"
      />
    </g>
  );
}

function Windmill() {
  const blades = [0, 90, 180, 270].map((angle) => (
    <rect
      key={angle}
      x="-0.35"
      y="-3.1"
      width="0.7"
      height="3.1"
      transform={`rotate(${angle})`}
      className="fill-amber-50/90 dark:fill-amber-100/30"
    />
  ));
  return (
    <g transform="translate(33.6 21)">
      <polygon
        points="-1.2,12.5 0,0 1.2,12.5"
        className="fill-amber-100/80 dark:fill-amber-100/20"
      />
      {blades}
      <circle r="0.5" className="fill-amber-900/70" />
    </g>
  );
}

function Tree({ x, y, r, season }: { x: number; y: number; r: number; season?: string }) {
  return (
    <g>
      <rect
        x={x - 0.18}
        y={y}
        width="0.36"
        height={r * 0.9}
        className="fill-amber-800/70"
      />
      <circle cx={x} cy={y - r * 0.5} r={r} className={canopyClass(season)} />
      <circle
        cx={x - r * 0.45}
        cy={y - r * 0.1}
        r={r * 0.6}
        className={canopyClass(season)}
      />
      <circle
        cx={x + r * 0.45}
        cy={y - r * 0.2}
        r={r * 0.55}
        className={canopyClass(season)}
      />
    </g>
  );
}

function Orchard({ season }: { season?: string }) {
  const trees: { x: number; y: number }[] = [];
  for (let row = 0; row < 2; row += 1) {
    for (let column = 0; column < 3; column += 1) {
      trees.push({ x: 23.5 + column * 4.2, y: 37 + row * 3.6 });
    }
  }
  return (
    <g>
      {trees.map((tree, index) => (
        <Tree
          key={index}
          x={tree.x}
          y={tree.y}
          r={1.25}
          {...(season === undefined ? {} : { season })}
        />
      ))}
    </g>
  );
}

function Pond() {
  return (
    <g>
      <path
        d="M4 49 Q 3 45.5 8 45 Q 15 44.4 17 48 Q 18.4 51.5 14 54 Q 8 56.4 5 53.6 Q 3.2 51.6 4 49 Z"
        className="fill-sky-300/70 dark:fill-sky-800/50"
      />
      <path
        d="M7 49.5 Q 10 47.8 13.5 49.5 Q 11 51.6 7 51 Z"
        className="fill-sky-200/70"
      />
      <g className="fill-background/90 stroke-foreground/30" strokeWidth="0.12">
        <ellipse cx="9" cy="50" rx="0.7" ry="0.4" />
        <circle cx="9.7" cy="49.6" r="0.25" />
        <ellipse cx="12" cy="52" rx="0.55" ry="0.32" />
        <circle cx="12.5" cy="51.7" r="0.2" />
      </g>
      {[5.5, 6.4, 15.2].map((x, index) => (
        <path
          key={index}
          d={`M${x} 53.5 Q ${x - 0.3} 51 ${x} 49`}
          fill="none"
          strokeWidth="0.16"
          className="stroke-emerald-700/60"
        />
      ))}
    </g>
  );
}

function Path() {
  return (
    <path
      d="M20.5 33.5 C 21.6 39 18.2 43 19.6 48 C 20.8 52 19.2 55 21 58.5"
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
      className="stroke-amber-200/90 dark:stroke-amber-900/60"
    />
  );
}

function Tractor() {
  return (
    <g transform="translate(17.4 53.4)">
      <rect x="0" y="1.4" width="4.4" height="2.2" rx="0.5" className="fill-rose-600/80" />
      <rect x="4.2" y="0.6" width="2.4" height="1.6" rx="0.4" className="fill-rose-700/80" />
      <rect x="4.9" y="0.1" width="1.2" height="1" rx="0.2" className="fill-sky-300/80" />
      <circle cx="1.5" cy="4.2" r="1.3" className="fill-foreground/40" />
      <circle cx="5.6" cy="4.4" r="0.85" className="fill-foreground/40" />
      <rect x="6.6" y="2.2" width="3.2" height="1.6" rx="0.3" className="fill-amber-200/80 dark:fill-amber-800/60" />
      <circle cx="7.5" cy="4.2" r="0.7" className="fill-foreground/30" />
      <circle cx="9.2" cy="4.2" r="0.7" className="fill-foreground/30" />
    </g>
  );
}

function Fence({ from, to, y }: { from: number; to: number; y: number }) {
  const posts: number[] = [];
  for (let x = from; x <= to; x += 4.5) posts.push(x);
  return (
    <g className="stroke-amber-700/60" strokeWidth="0.28" fill="none">
      <path d={`M${from} ${y - 0.8} H${to}`} />
      <path d={`M${from} ${y} H${to}`} />
      {posts.map((x) => (
        <path key={x} d={`M${x} ${y - 1.3} V${y + 0.5}`} />
      ))}
    </g>
  );
}

function Animal({
  kind,
  x,
  y,
}: {
  kind: 'sheep' | 'cow';
  x: number;
  y: number;
}) {
  if (kind === 'sheep') {
    return (
      <g transform={`translate(${x} ${y})`}>
        <ellipse
          rx="1.35"
          ry="0.8"
          className="fill-background stroke-foreground/40"
          strokeWidth="0.16"
        />
        <circle
          cx="1.2"
          cy="-0.45"
          r="0.42"
          className="fill-foreground/50"
        />
        <path
          d="M-0.7 0.75 V1.5 M0.7 0.75 V1.5"
          strokeWidth="0.2"
          className="stroke-foreground/40"
        />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse
        rx="2"
        ry="0.95"
        className="fill-background stroke-foreground/40"
        strokeWidth="0.16"
      />
      <ellipse
        cx="-0.6"
        cy="-0.2"
        rx="0.55"
        ry="0.4"
        className="fill-foreground/25"
      />
      <ellipse
        cx="0.8"
        cy="0.2"
        rx="0.45"
        ry="0.35"
        className="fill-foreground/25"
      />
      <circle cx="1.9" cy="-0.5" r="0.45" className="fill-foreground/50" />
      <path
        d="M-1.2 0.9 V1.8 M0 0.9 V1.8 M1.2 0.9 V1.8"
        strokeWidth="0.2"
        className="stroke-foreground/40"
      />
    </g>
  );
}

function HerdPens({ herds }: { herds: readonly HerdTile[] }) {
  if (herds.length === 0) {
    return (
      <g>
        <rect
          x="58"
          y="51"
          width="14"
          height="6.5"
          rx="0.8"
          className="fill-muted/30 stroke-border"
          strokeWidth="0.2"
        />
        <text
          x="65"
          y="54.8"
          textAnchor="middle"
          fontSize="1.9"
          className="fill-muted-foreground font-mono"
        >
          empty paddock
        </text>
      </g>
    );
  }
  return (
    <g>
      {herds.slice(0, 4).map((herd, index) => {
        const x = 57 + index * 9.2;
        const sheep = /layer|broiler|chicken|poultry|sheep|lamb|goat|duck|turkey/.test(
          (herd.species ?? '').toLowerCase(),
        );
        return (
          <g key={herd.id}>
            <rect
              x={x}
              y="51"
              width="8.4"
              height="6.5"
              rx="0.8"
              className="fill-chart-2/10 stroke-chart-2/50"
              strokeWidth="0.2"
            />
            <Animal
              kind={sheep ? 'sheep' : 'cow'}
              x={x + (sheep ? 2.2 : 2.4)}
              y={54.4}
            />
            <text
              x={x + 6.4}
              y={53.6}
              textAnchor="middle"
              fontSize="1.6"
              className="fill-foreground/70 font-mono font-semibold"
            >
              {speciesGlyph(herd.species)}
            </text>
            <text
              x={x + 6.4}
              y={55.8}
              textAnchor="middle"
              fontSize="1.4"
              className="fill-muted-foreground font-mono"
            >
              {herd.head ?? '?'}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Hives({ hives }: { hives: number }) {
  const shown = Math.min(hives, 3);
  return (
    <g>
      {Array.from({ length: shown }, (_, index) => (
        <g key={index} transform={`translate(${93 + index * 1.9} 52)`}>
          <rect
            x="0"
            y="0"
            width="1.6"
            height="2.4"
            rx="0.2"
            className="fill-amber-200/90 dark:fill-amber-700/60 stroke-amber-800/50"
            strokeWidth="0.12"
          />
          <path
            d="M0 0.8 H1.6 M0 1.6 H1.6"
            strokeWidth="0.1"
            className="stroke-amber-800/40"
          />
        </g>
      ))}
      <text
        x="94.5"
        y="56.4"
        textAnchor="middle"
        fontSize="1.4"
        className="fill-muted-foreground font-mono"
      >
        BEE
      </text>
    </g>
  );
}

/**
 * Decorative layer of the farmstead map, drawn in the flat pastoral style:
 * sky and hills, farmhouse, barn, silo and windmill, orchard, pond, path,
 * tractor, fences, and data-driven paddocks and hives. Purely cosmetic and
 * hidden from assistive tech; the field shapes carry the real data.
 */
export function FarmScene({
  phase,
  season,
  herds,
  apiaryHives,
  barnTint,
}: {
  phase: string;
  season?: string;
  herds: readonly HerdTile[];
  apiaryHives?: number;
  barnTint: string;
}) {
  return (
    <g aria-hidden="true">
      <rect
        x="0"
        y="0"
        width="100"
        height="60"
        rx="2"
        className={seasonGroundClass(season)}
      />
      {SKY}
      <SkyLife phase={phase} />
      {HILLS}
      <Tree x={3} y={30} r={1.8} {...(season === undefined ? {} : { season })} />
      <Tree x={6.5} y={24} r={1.3} {...(season === undefined ? {} : { season })} />
      <Tree x={2.5} y={41} r={1.5} {...(season === undefined ? {} : { season })} />
      <Farmhouse />
      <Barn barnTint={barnTint} />
      <Silo />
      <Windmill />
      <Orchard {...(season === undefined ? {} : { season })} />
      <Pond />
      <Path />
      <Tractor />
      <Fence from={24} to={55} y={52.5} />
      <Animal kind="sheep" x={30} y={56.5} />
      <Animal kind="sheep" x={35.5} y={54.6} />
      <Animal kind="cow" x={44} y={56.8} />
      <HerdPens herds={herds} />
      {apiaryHives === undefined || apiaryHives === 0 ? null : (
        <Hives hives={apiaryHives} />
      )}
    </g>
  );
}
