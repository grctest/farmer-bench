// biome-ignore-all lint/a11y/useSemanticElements: SVG map cells and groups cannot be HTML elements

import { speciesGlyph } from '@/game/species-glyph';
import type {
  BuildingTile,
  FieldTile,
  HealthBand,
  HerdTile,
} from '@/game/view-model';
import { layoutFields } from '../../game/map-layout.ts';
import { FarmScene } from './farm-scene';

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

const HEALTH_BAND_LABELS: Record<HealthBand, string> = {
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
  critical: 'Critical',
};

const HEALTH_BAND_CLASSES: Record<HealthBand, string> = {
  good: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  fair: 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  poor: 'border-orange-500/50 bg-orange-500/10 text-orange-700 dark:text-orange-300',
  critical: 'border-red-500/50 bg-red-500/10 text-red-700 dark:text-red-300',
};

/** Alert texts stay words, so meaning never relies on the dot colour alone. */
function herdAlerts(herd: HerdTile): readonly string[] {
  const alerts: string[] = [];
  if (herd.heatDanger === true) alerts.push('Heat danger');
  if (herd.beddingDry === false) alerts.push('Bedding stale');
  if (herd.withdrawalBlocked === true) alerts.push('Withdrawal hold');
  return alerts;
}

function herdAriaLabel(herd: HerdTile): string {
  const parts = [`Herd ${herd.id}`, herd.species ?? 'species unknown'];
  if (herd.head !== undefined) parts.push(`${herd.head} head`);
  if (herd.healthBand !== undefined) parts.push(`health ${herd.healthBand}`);
  for (const alert of herdAlerts(herd)) parts.push(alert.toLowerCase());
  return parts.join(', ');
}

export interface ApiaryTileSummary {
  readonly hives: number;
  readonly inBloom: number;
  readonly needsAttention: number;
}

export function FarmBoard({
  fields,
  herds,
  buildings,
  apiary,
  phase = 'morning',
  season,
  barnTint = 'fill-chart-4',
  celebrate,
  selection,
  onSelect,
  onOpenApiary,
}: {
  fields: readonly FieldTile[];
  herds: readonly HerdTile[];
  buildings: readonly BuildingTile[];
  apiary?: ApiaryTileSummary;
  phase?: string;
  season?: string;
  /** Cosmetic barn paint earned from milestones. */
  barnTint?: string;
  /** Field to flash after a successful chore; `key` restarts the animation. */
  celebrate?: { readonly fieldId: string; readonly key: number };
  selection: FarmSelection;
  onSelect: (kind: 'field' | 'herd' | 'building', id: string) => void;
  onOpenApiary?: () => void;
}) {
  const rects = layoutFields(
    fields.map((field) => ({
      id: field.id,
      label: field.label,
      ...(field.crop === undefined ? {} : { crop: field.crop }),
      ...(field.stage === undefined ? {} : { stage: field.stage }),
      ...(field.acres === undefined ? {} : { acres: field.acres }),
    })),
    { x: 38, y: 22, width: 59, height: 28 },
    0.8,
  );
  const acres = fields.reduce((total, field) => total + (field.acres ?? 0), 0);
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 font-mono text-xs text-muted-foreground">
        <span className="font-semibold uppercase tracking-[0.18em] text-foreground">
          ▣ farmstead{season === undefined ? '' : ` · ${season}`}
        </span>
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
        <desc>
          A top-down farmstead: fields sized by acreage, a barn, trees, a
          tractor, pens for the herds and hives for the apiary.
        </desc>
        <defs>
          <pattern
            id="fb-furrow"
            width="2.4"
            height="2.4"
            patternUnits="userSpaceOnUse"
          >
            <rect width="2.4" height="2.4" className="fill-muted/50" />
            <path
              d="M0 1.2 H2.4"
              className="stroke-border"
              strokeWidth="0.35"
            />
          </pattern>
        </defs>
        <FarmScene
          phase={phase}
          {...(season === undefined ? {} : { season })}
          herds={herds}
          {...(apiary === undefined ? {} : { apiaryHives: apiary.hives })}
          barnTint={barnTint}
        />
        {fields.length === 0 ? (
          <text
            x="67.5"
            y="36"
            textAnchor="middle"
            className="fill-muted-foreground font-mono text-[2.6px]"
          >
            no fields yet - start one from the Field desk
          </text>
        ) : null}
        {rects.map((rect) => {
          const selected =
            selection?.kind === 'field' && selection.id === rect.id;
          const showId = rect.width > 9 && rect.height > 4;
          const showCrop =
            rect.width > 9 && rect.height > 8 && rect.field.crop !== undefined;
          const showStage =
            showCrop &&
            rect.width > 22 &&
            rect.height > 12 &&
            rect.field.stage !== undefined;
          const showAcres =
            rect.width > 14 &&
            rect.height > 10 &&
            rect.field.acres !== undefined;
          const open = () => onSelect('field', rect.id);
          const cropText =
            rect.field.crop === undefined ? '' : `, ${rect.field.crop}`;
          const idSize = Math.min(5, Math.max(2.4, rect.width / 18));
          const cropSize = idSize * 0.78;
          const fallow = rect.field.crop === undefined;
          return (
            <g
              key={rect.id}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={`Field ${rect.id}${cropText}`}
              onClick={open}
              onKeyDown={(event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                open();
              }}
              className="fb-focus cursor-pointer outline-none"
            >
              <rect
                x={rect.x}
                y={rect.y}
                width={rect.width}
                height={rect.height}
                rx="1"
                fill={fallow ? 'url(#fb-furrow)' : undefined}
                className={`${fallow ? '' : cropFill(rect.field.crop)} ${
                  selected ? 'stroke-foreground' : 'stroke-border'
                } stroke-[0.35] hover:opacity-80`}
              />
              {showId ? (
                <text
                  x={rect.x + 1}
                  y={rect.y + idSize + 0.6}
                  className="fill-foreground font-mono font-semibold"
                  fontSize={idSize}
                >
                  {rect.id}
                </text>
              ) : null}
              {showCrop ? (
                <text
                  x={rect.x + 1}
                  y={rect.y + idSize + cropSize + 1}
                  className="fill-foreground/70 font-mono"
                  fontSize={cropSize}
                >
                  {rect.field.crop}
                </text>
              ) : null}
              {showStage ? (
                <text
                  x={rect.x + 1}
                  y={rect.y + idSize + cropSize * 2 + 1.4}
                  className="fill-foreground/50 font-mono"
                  fontSize={cropSize * 0.85}
                >
                  {rect.field.stage.slice(0, 18)}
                </text>
              ) : null}
              {showAcres ? (
                <text
                  x={rect.x + 1}
                  y={rect.y + rect.height - 1}
                  className="fill-foreground/60 font-mono"
                  fontSize={cropSize * 0.9}
                >
                  {rect.field.acres} ac
                </text>
              ) : null}
              {fallow && rect.width > 9 && rect.height > 8 ? (
                <text
                  x={rect.x + 1}
                  y={rect.y + idSize + cropSize + 1}
                  className="fill-muted-foreground font-mono"
                  fontSize={cropSize}
                >
                  fallow
                </text>
              ) : null}
              {celebrate !== undefined && celebrate.fieldId === rect.id ? (
                <rect
                  key={`${rect.id}-${celebrate.key}`}
                  x={rect.x}
                  y={rect.y}
                  width={rect.width}
                  height={rect.height}
                  rx="1"
                  className="fb-burst pointer-events-none fill-none stroke-success stroke-2"
                />
              ) : null}
            </g>
          );
        })}
      </svg>

      <div className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-4">
        {herds.map((herd) => {
          const alerts = herdAlerts(herd);
          return (
            <button
              key={herd.id}
              type="button"
              aria-label={herdAriaLabel(herd)}
              aria-pressed={
                selection?.kind === 'herd' && selection.id === herd.id
              }
              onClick={() => onSelect('herd', herd.id)}
              className={`fb-focus rounded border border-chart-2/50 bg-chart-2/10 px-1.5 py-1.5 text-left font-mono text-xs hover:bg-muted ${selectedClass(
                selection,
                'herd',
                herd.id,
              )}`}
            >
              <div className="flex items-baseline justify-between gap-1">
                <span className="truncate">{herd.id}</span>
                <span
                  aria-hidden="true"
                  className="rounded bg-chart-2/20 px-1 font-semibold"
                >
                  {speciesGlyph(herd.species)}
                </span>
              </div>
              <div className="truncate text-muted-foreground">
                {herd.species ?? 'herd'}
                {herd.head === undefined ? '' : ` · ${herd.head} head`}
              </div>
              {herd.healthBand === undefined ? null : (
                <div className="mt-0.5 flex flex-wrap items-center gap-1">
                  <span
                    className={`rounded border px-1 text-[11px] ${HEALTH_BAND_CLASSES[herd.healthBand]}`}
                  >
                    {HEALTH_BAND_LABELS[herd.healthBand]}
                    {herd.healthPct === undefined ? '' : ` ${herd.healthPct}%`}
                  </span>
                </div>
              )}
              {alerts.length === 0 ? null : (
                <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[11px]">
                  <span
                    aria-hidden="true"
                    className="text-amber-600 dark:text-amber-400"
                  >
                    ●
                  </span>
                  <span>{alerts.join(' · ')}</span>
                </div>
              )}
            </button>
          );
        })}
        {buildings.map((building) => (
          <button
            key={building.id}
            type="button"
            aria-label={`Building ${building.label}${building.capacity === undefined ? '' : `, capacity ${building.capacity}`}`}
            aria-pressed={
              selection?.kind === 'building' && selection.id === building.id
            }
            onClick={() => onSelect('building', building.id)}
            className={`fb-focus rounded border border-chart-4/50 bg-chart-4/10 px-1.5 py-1.5 text-left font-mono text-xs hover:bg-muted ${selectedClass(
              selection,
              'building',
              building.id,
            )}`}
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="truncate">{building.label}</span>
              <span className="font-semibold">B</span>
            </div>
            <div className="truncate text-muted-foreground">
              {building.capacity === undefined
                ? building.id
                : `cap ${building.capacity}`}
              {building.condition === undefined
                ? ''
                : ` · cond ${building.condition}%`}
            </div>
          </button>
        ))}
        {apiary === undefined ||
        apiary.hives === 0 ||
        onOpenApiary === undefined ? null : (
          <button
            type="button"
            onClick={onOpenApiary}
            aria-label={`Apiary: ${apiary.hives} hives${
              apiary.inBloom === 0 ? '' : `, ${apiary.inBloom} in bloom`
            }${
              apiary.needsAttention === 0
                ? ''
                : `, ${apiary.needsAttention} need attention`
            }`}
            className="fb-focus rounded border border-chart-5/50 bg-chart-5/10 px-1.5 py-1.5 text-left font-mono text-xs hover:bg-muted"
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="truncate">Apiary</span>
              <span aria-hidden="true" className="font-semibold">
                BEE
              </span>
            </div>
            <div className="truncate text-muted-foreground">
              {apiary.hives} hives
              {apiary.inBloom === 0 ? '' : ` · ${apiary.inBloom} in bloom`}
            </div>
            {apiary.needsAttention === 0 ? null : (
              <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px]">
                <span
                  aria-hidden="true"
                  className="text-amber-600 dark:text-amber-400"
                >
                  ●
                </span>
                <span>{apiary.needsAttention} need attention</span>
              </div>
            )}
          </button>
        )}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {fields.map((field) => (
          <span key={field.id} className="inline-flex items-center gap-1">
            <svg viewBox="0 0 4 4" className="size-2.5" aria-hidden="true">
              <rect
                width="4"
                height="4"
                rx="0.5"
                className={cropFill(field.crop)}
              />
            </svg>
            {field.id} · {field.crop ?? 'fallow'}
          </span>
        ))}
      </div>
      <p className="mt-1 font-mono text-[11px] text-muted-foreground">
        Legend: area = acres · colour = crop (named above) · herd badge =
        species · B building · BEE apiary
      </p>
    </div>
  );
}
