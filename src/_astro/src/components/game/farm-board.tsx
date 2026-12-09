// biome-ignore-all lint/a11y/useSemanticElements: SVG map cells and groups cannot be HTML elements

import type { BuildingTile, FieldTile, HerdTile } from '@/game/view-model';
import { layoutFields } from '../../game/map-layout.ts';

export type FarmSelection =
  | { readonly kind: 'field' | 'herd' | 'building'; readonly id: string }
  | undefined;

const CROP_FILLS = [
  'fill-emerald-500/40',
  'fill-amber-400/40',
  'fill-lime-500/40',
  'fill-sky-400/40',
  'fill-violet-400/40',
  'fill-rose-400/40',
  'fill-cyan-400/40',
  'fill-orange-400/40',
] as const;

function hash(value: string): number {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0;
  }
  return result;
}

function cropFill(crop: string | undefined): string {
  if (crop === undefined) return 'fill-muted';
  return CROP_FILLS[hash(crop) % CROP_FILLS.length] ?? CROP_FILLS[0];
}

function selectedClass(
  selection: FarmSelection,
  kind: 'field' | 'herd' | 'building',
  id: string,
): string {
  return selection?.kind === kind && selection.id === id
    ? 'ring-2 ring-primary ring-offset-1 ring-offset-background'
    : '';
}

export function FarmBoard({
  fields,
  herds,
  buildings,
  selection,
  onSelect,
}: {
  fields: readonly FieldTile[];
  herds: readonly HerdTile[];
  buildings: readonly BuildingTile[];
  selection: FarmSelection;
  onSelect: (kind: 'field' | 'herd' | 'building', id: string) => void;
}) {
  const rects = layoutFields(
    fields.map((field) => ({
      id: field.id,
      label: field.label,
      ...(field.crop === undefined ? {} : { crop: field.crop }),
      ...(field.stage === undefined ? {} : { stage: field.stage }),
      ...(field.acres === undefined ? {} : { acres: field.acres }),
    })),
    { x: 1, y: 1, width: 98, height: 58 },
    0.8,
  );
  const acres = fields.reduce((total, field) => total + (field.acres ?? 0), 0);
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 font-mono text-[11px] text-muted-foreground">
        <span>+-- farmstead map ---------------------------------+</span>
        <span>
          {fields.length} fields · {acres} ac · {herds.length} herds ·{' '}
          {buildings.length} buildings
        </span>
      </div>

      <svg
        viewBox="0 0 100 60"
        className="h-auto w-full"
        role="group"
        aria-label="Farm map sized by field acres"
      >
        <rect
          x="0"
          y="0"
          width="100"
          height="60"
          rx="2"
          className="fill-muted/40"
        />
        {rects.map((rect) => {
          const selected =
            selection?.kind === 'field' && selection.id === rect.id;
          const showId = rect.width > 9 && rect.height > 4;
          const showCrop =
            rect.width > 9 && rect.height > 8 && rect.field.crop !== undefined;
          const showAcres =
            rect.width > 14 &&
            rect.height > 10 &&
            rect.field.acres !== undefined;
          const open = () => onSelect('field', rect.id);
          const cropText =
            rect.field.crop === undefined ? '' : `, ${rect.field.crop}`;
          return (
            <g
              key={rect.id}
              role="button"
              tabIndex={0}
              aria-label={`Field ${rect.id}${cropText}`}
              onClick={open}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                open();
              }}
              className="cursor-pointer outline-none"
            >
              <rect
                x={rect.x}
                y={rect.y}
                width={rect.width}
                height={rect.height}
                rx="1"
                className={`${cropFill(rect.field.crop)} ${
                  selected ? 'stroke-foreground' : 'stroke-border'
                } stroke-[0.35] hover:opacity-80`}
              />
              {showId ? (
                <text
                  x={rect.x + 1}
                  y={rect.y + 3}
                  className="fill-foreground font-mono text-[2.6px]"
                >
                  {rect.id}
                </text>
              ) : null}
              {showCrop ? (
                <text
                  x={rect.x + 1}
                  y={rect.y + 6}
                  className="fill-foreground/70 font-mono text-[2.1px]"
                >
                  {rect.field.crop}
                </text>
              ) : null}
              {showAcres ? (
                <text
                  x={rect.x + 1}
                  y={rect.y + rect.height - 1}
                  className="fill-foreground/60 font-mono text-[1.9px]"
                >
                  {rect.field.acres} ac
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>

      <div className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-4">
        {herds.map((herd) => {
          const headText = herd.head === undefined ? '' : ` · ${herd.head}`;
          return (
            <button
              key={herd.id}
              type="button"
              onClick={() => onSelect('herd', herd.id)}
              className={`rounded border border-chart-2/50 bg-chart-2/10 px-1.5 py-1.5 text-left font-mono text-[11px] hover:bg-muted ${selectedClass(
                selection,
                'herd',
                herd.id,
              )}`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <span className="truncate">{herd.id}</span>
                <span className="font-semibold">L</span>
              </div>
              <div className="truncate text-muted-foreground">
                {herd.species ?? 'herd'}
                {headText}
              </div>
            </button>
          );
        })}
        {buildings.map((building) => (
          <button
            key={building.id}
            type="button"
            onClick={() => onSelect('building', building.id)}
            className={`rounded border border-chart-4/50 bg-chart-4/10 px-1.5 py-1.5 text-left font-mono text-[11px] hover:bg-muted ${selectedClass(
              selection,
              'building',
              building.id,
            )}`}
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="truncate">{building.id}</span>
              <span className="font-semibold">B</span>
            </div>
            <div className="truncate text-muted-foreground">
              {building.capacity === undefined
                ? 'building'
                : `cap ${building.capacity}`}
            </div>
          </button>
        ))}
      </div>

      <p className="mt-2 font-mono text-[10px] text-muted-foreground">
        Legend: area = acres · colour = crop · L herd · B building
      </p>
    </div>
  );
}
