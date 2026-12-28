import { useState } from 'react';
import { isDefined } from 'remeda';
import {
  growthBand,
  growthBarClass,
  growthLabel,
  growthProgress,
} from '@/game/growth-stage';
import { phaseGradient } from '@/game/phase-style';
import { speciesLabel } from '@/game/species-label';
import type {
  BuildingTile,
  FieldRiskTile,
  FieldTile,
  HealthBand,
  HerdTile,
} from '@/game/view-model';

// @lat: [[web-client#Web client#Components#Farmstead board]]
export type FarmSelection =
  | { readonly kind: 'field' | 'herd' | 'building'; readonly id: string }
  | undefined;

export interface ApiaryTileSummary {
  readonly hives: number;
  readonly inBloom: number;
  readonly needsAttention: number;
}

const CROP_TONES = [
  'text-emerald-600/70',
  'text-amber-600/70',
  'text-lime-600/70',
  'text-sky-600/70',
  'text-violet-600/70',
  'text-rose-600/70',
  'text-cyan-600/70',
  'text-orange-600/70',
] as const;

function hash(value: string): number {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0;
  }
  return result;
}

/** Row colour for a crop; the name is always printed beside it. */
export function cropTone(crop: string | undefined): string {
  if (crop === undefined) return 'text-muted-foreground/60';
  return CROP_TONES[hash(crop) % CROP_TONES.length] ?? CROP_TONES[0];
}

const HEALTH_BAND_LABELS: Record<HealthBand, string> = {
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
  critical: 'Critical',
};

const HEALTH_BAND_BARS: Record<HealthBand, string> = {
  good: 'bg-success',
  fair: 'bg-chart-2',
  poor: 'bg-warning',
  critical: 'bg-destructive',
};

const RISK_TONES: Record<FieldRiskTile['tone'], string> = {
  info: 'border-border bg-muted/40',
  success: 'border-success/40 bg-success/15',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive',
  muted: 'border-border text-muted-foreground',
};

function selectedClass(
  selection: FarmSelection,
  kind: 'field' | 'herd' | 'building',
  id: string,
): string {
  return selection?.kind === kind && selection.id === id
    ? 'ring-2 ring-primary ring-offset-1 ring-offset-background'
    : '';
}

function riskChips(risk: readonly FieldRiskTile[] | undefined) {
  if (risk === undefined || risk.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {risk.map((chip) => (
        <span
          key={chip.id}
          title={chip.detail}
          className={`rounded border px-1 text-[11px] leading-4 ${RISK_TONES[chip.tone]}`}
        >
          {chip.label} <span className="tabular-nums">{chip.value}</span>
        </span>
      ))}
    </div>
  );
}

/** Growth bar with the engine's own stage words beneath it. */
function StageBar({ stage }: { stage: string }) {
  const band = growthBand(stage);
  if (band === undefined) {
    return <p className="truncate text-xs text-muted-foreground">{stage}</p>;
  }
  return (
    <div className="space-y-0.5">
      <div
        className="h-1 overflow-hidden rounded bg-muted"
        title={growthLabel(band)}
      >
        <div
          className={`h-full ${growthBarClass(band)}`}
          style={{ width: `${growthProgress(band)}%` }}
        />
      </div>
      <p className="truncate text-xs text-muted-foreground">{stage}</p>
    </div>
  );
}

function FieldCard({
  field,
  selection,
  onSelect,
  onInspect,
}: {
  field: FieldTile;
  selection: FarmSelection;
  onSelect: (kind: 'field', id: string) => void;
  onInspect: (key: string | undefined) => void;
}) {
  const fallow = field.crop === undefined;
  const selected = selection?.kind === 'field' && selection.id === field.id;
  const sensors = field.sensors?.length ?? 0;
  const expired =
    field.sensors?.some((sensor) => sensor.expired === true) ?? false;
  const title = [
    `Field ${field.label}`,
    field.crop ?? 'fallow',
    field.stage,
    field.acres === undefined ? undefined : `${field.acres} acres`,
    sensors === 0
      ? 'no sensors'
      : `${sensors} sensors${expired ? ', expired' : ''}`,
    'Click to select.',
  ]
    .filter(isDefined)
    .join(' · ');
  return (
    <button
      type="button"
      data-farm-entity="field"
      title={title}
      aria-pressed={selected}
      onClick={() => onSelect('field', field.id)}
      onMouseEnter={() => onInspect(`field:${field.id}`)}
      onMouseLeave={() => onInspect(undefined)}
      onFocus={() => onInspect(`field:${field.id}`)}
      onBlur={() => onInspect(undefined)}
      className={`fb-focus fb-press group overflow-hidden rounded-xl border bg-card text-left transition hover:-translate-y-0.5 hover:border-primary/60 ${selectedClass(selection, 'field', field.id)}`}
    >
      <div
        aria-hidden="true"
        className={`relative h-14 border-b ${
          fallow
            ? 'fb-furrows bg-muted/40'
            : `fb-crop-rows bg-amber-100/60 dark:bg-amber-950/25 ${cropTone(field.crop)}`
        }`}
      >
        <span className="absolute right-1 top-1 rounded bg-background/85 px-1 font-mono text-[11px] tabular-nums text-foreground">
          {field.acres ?? '?'} ac
        </span>
      </div>
      <div className="space-y-1 p-2">
        <div className="flex items-baseline justify-between gap-1">
          <span className="truncate text-sm font-semibold">{field.label}</span>
          <span className="truncate text-xs text-muted-foreground">
            {field.crop ?? 'fallow'}
          </span>
        </div>
        {field.stage === undefined ? null : <StageBar stage={field.stage} />}
        {riskChips(field.risk)}
        <p className="text-[11px] text-muted-foreground">
          {sensors === 0
            ? 'no sensors'
            : `${sensors} sensor${sensors === 1 ? '' : 's'}${expired ? ' · expired' : ''}`}
        </p>
      </div>
    </button>
  );
}

function herdAlerts(herd: HerdTile): readonly string[] {
  const alerts: string[] = [];
  if (herd.heatDanger === true) alerts.push('Heat danger');
  if (herd.beddingDry === false) alerts.push('Bedding stale');
  if (herd.withdrawalBlocked === true) alerts.push('Withdrawal hold');
  return alerts;
}

function HerdCard({
  herd,
  selection,
  onSelect,
  onInspect,
}: {
  herd: HerdTile;
  selection: FarmSelection;
  onSelect: (kind: 'herd', id: string) => void;
  onInspect: (key: string | undefined) => void;
}) {
  const alerts = herdAlerts(herd);
  const species = speciesLabel(herd.species);
  const extras = [
    herd.productUnits === undefined
      ? undefined
      : `products ${herd.productUnits}`,
    herd.calvingDueDay === undefined
      ? undefined
      : `calving day ${herd.calvingDueDay}`,
    herd.welfareBand === undefined ? undefined : `welfare ${herd.welfareBand}`,
  ].filter(isDefined);
  const title = [
    `Herd ${herd.label}`,
    species,
    herd.head === undefined ? undefined : `${herd.head} head`,
    herd.healthBand === undefined
      ? undefined
      : `health ${HEALTH_BAND_LABELS[herd.healthBand]}`,
    alerts.length === 0 ? undefined : alerts.join(', '),
    'Click to select.',
  ]
    .filter(isDefined)
    .join(' · ');
  return (
    <button
      type="button"
      data-farm-entity="herd"
      title={title}
      aria-pressed={selection?.kind === 'herd' && selection.id === herd.id}
      onClick={() => onSelect('herd', herd.id)}
      onMouseEnter={() => onInspect(`herd:${herd.id}`)}
      onMouseLeave={() => onInspect(undefined)}
      onFocus={() => onInspect(`herd:${herd.id}`)}
      onBlur={() => onInspect(undefined)}
      className={`fb-focus fb-press rounded-xl border bg-card p-2 text-left transition hover:-translate-y-0.5 hover:border-primary/60 ${selectedClass(
        selection,
        'herd',
        herd.id,
      )}`}
    >
      <div className="flex items-baseline justify-between gap-1">
        <span className="truncate text-sm font-semibold">{herd.label}</span>
        {herd.head === undefined ? null : (
          <span className="text-xs tabular-nums text-muted-foreground">
            {herd.head} head
          </span>
        )}
      </div>
      <p className="truncate text-xs text-muted-foreground">{species}</p>
      {herd.healthBand === undefined ? null : (
        <div className="mt-1 space-y-0.5">
          <div className="h-1.5 overflow-hidden rounded bg-muted">
            <div
              className={`h-full ${HEALTH_BAND_BARS[herd.healthBand]}`}
              style={{ width: `${Math.min(100, herd.healthPct ?? 0)}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {HEALTH_BAND_LABELS[herd.healthBand]}
            {herd.healthPct === undefined ? '' : ` ${herd.healthPct}%`}
          </p>
        </div>
      )}
      {extras.length === 0 ? null : (
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {extras.join(' · ')}
        </p>
      )}
      {alerts.length === 0 ? null : (
        <p className="mt-0.5 text-[11px] text-warning">{alerts.join(' · ')}</p>
      )}
    </button>
  );
}

function BuildingCard({
  building,
  selection,
  onSelect,
  onInspect,
}: {
  building: BuildingTile;
  selection: FarmSelection;
  onSelect: (kind: 'building', id: string) => void;
  onInspect: (key: string | undefined) => void;
}) {
  const title = [
    `Building ${building.label}`,
    building.capacity === undefined
      ? undefined
      : `capacity ${building.capacity}`,
    building.condition === undefined
      ? undefined
      : `condition ${building.condition}%`,
    'Click to select.',
  ]
    .filter(isDefined)
    .join(' · ');
  return (
    <button
      type="button"
      data-farm-entity="building"
      title={title}
      aria-pressed={
        selection?.kind === 'building' && selection.id === building.id
      }
      onClick={() => onSelect('building', building.id)}
      onMouseEnter={() => onInspect(`building:${building.id}`)}
      onMouseLeave={() => onInspect(undefined)}
      onFocus={() => onInspect(`building:${building.id}`)}
      onBlur={() => onInspect(undefined)}
      className={`fb-focus fb-press rounded-xl border bg-card p-2 text-left transition hover:-translate-y-0.5 hover:border-primary/60 ${selectedClass(
        selection,
        'building',
        building.id,
      )}`}
    >
      <div className="flex items-baseline justify-between gap-1">
        <span className="truncate text-sm font-semibold">{building.label}</span>
      </div>
      <p className="text-xs text-muted-foreground">
        {building.capacity === undefined
          ? 'building'
          : `capacity ${building.capacity}`}
      </p>
      {building.condition === undefined ? null : (
        <div className="mt-1 space-y-0.5">
          <div className="h-1.5 overflow-hidden rounded bg-muted">
            <div
              className="h-full bg-chart-4"
              style={{ width: `${Math.min(100, building.condition)}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            condition {building.condition}%
          </p>
        </div>
      )}
    </button>
  );
}

function ApiaryCard({
  apiary,
  onOpen,
  onInspect,
}: {
  apiary: ApiaryTileSummary;
  onOpen: () => void;
  onInspect: (key: string | undefined) => void;
}) {
  return (
    <button
      type="button"
      data-farm-entity="apiary"
      title="Apiary · opens the hive records."
      aria-label={`Apiary: ${apiary.hives} hives${
        apiary.inBloom === 0 ? '' : `, ${apiary.inBloom} in bloom`
      }${
        apiary.needsAttention === 0
          ? ''
          : `, ${apiary.needsAttention} need attention`
      }`}
      onClick={onOpen}
      onMouseEnter={() => onInspect('apiary')}
      onMouseLeave={() => onInspect(undefined)}
      onFocus={() => onInspect('apiary')}
      onBlur={() => onInspect(undefined)}
      className="fb-focus fb-press rounded-xl border bg-card p-2 text-left transition hover:-translate-y-0.5 hover:border-primary/60"
    >
      <div className="flex items-baseline justify-between gap-1">
        <span className="text-sm font-semibold">Apiary</span>
      </div>
      <p className="text-xs text-muted-foreground">{apiary.hives} hives</p>
      {apiary.inBloom === 0 ? null : (
        <p className="text-[11px] text-muted-foreground">
          {apiary.inBloom} in bloom
        </p>
      )}
      {apiary.needsAttention === 0 ? null : (
        <p className="text-[11px] text-warning">
          {apiary.needsAttention} need attention
        </p>
      )}
    </button>
  );
}

function joined(parts: readonly (string | undefined)[]): string {
  return parts.filter(isDefined).join(' · ');
}

/** One-line inspector for the hovered or focused card, in plain words. */
function inspectLine(
  inspected: string | undefined,
  fields: readonly FieldTile[],
  herds: readonly HerdTile[],
  buildings: readonly BuildingTile[],
  apiary: ApiaryTileSummary | undefined,
): string {
  if (inspected === undefined) return 'Hover or focus a card to inspect it.';
  const [kind, id] = inspected.split(':');
  if (kind === 'field') {
    const field = fields.find((entry) => entry.id === id);
    if (field === undefined) return 'Field not found.';
    return joined([
      `Field ${field.label}`,
      field.crop ?? 'fallow',
      field.stage,
      field.acres === undefined ? undefined : `${field.acres} ac`,
      field.sensors === undefined || field.sensors.length === 0
        ? 'no sensors'
        : `${field.sensors.length} sensor${field.sensors.length === 1 ? '' : 's'}`,
    ]);
  }
  if (kind === 'herd') {
    const herd = herds.find((entry) => entry.id === id);
    if (herd === undefined) return 'Herd not found.';
    return joined([
      `Herd ${herd.label}`,
      speciesLabel(herd.species),
      herd.head === undefined ? undefined : `${herd.head} head`,
      herd.healthBand === undefined
        ? undefined
        : `health ${HEALTH_BAND_LABELS[herd.healthBand]}`,
      herd.healthPct === undefined ? undefined : `${herd.healthPct}%`,
      herd.welfareBand === undefined
        ? undefined
        : `welfare ${herd.welfareBand}`,
      ...herdAlerts(herd),
    ]);
  }
  if (kind === 'building') {
    const building = buildings.find((entry) => entry.id === id);
    if (building === undefined) return 'Building not found.';
    return joined([
      `Building ${building.label}`,
      building.capacity === undefined
        ? undefined
        : `capacity ${building.capacity}`,
      building.condition === undefined
        ? undefined
        : `condition ${building.condition}%`,
    ]);
  }
  if (kind === 'apiary' && apiary !== undefined) {
    return joined([
      'Apiary',
      `${apiary.hives} hives`,
      apiary.inBloom === 0 ? undefined : `${apiary.inBloom} in bloom`,
      apiary.needsAttention === 0
        ? undefined
        : `${apiary.needsAttention} need attention`,
    ]);
  }
  return 'Hover or focus a card to inspect it.';
}

/**
 * Farmstead board: one clickable card per field, herd, building and the
 * apiary, each with a procedural CSS micro-visual instead of an illustrated
 * map. Scales to any entity count and keeps one grammar for every entity.
 */
export function FarmBoard({
  fields,
  herds,
  buildings,
  apiary,
  orchard,
  power,
  machines,
  nursery,
  neighbours,
  season,
  phase,
  crest,
  selection,
  onSelect,
  onOpenApiary,
  onOpenOrchard,
  onOpenPower,
  onOpenMachines,
  onOpenNursery,
  onOpenNeighbours,
}: {
  fields: readonly FieldTile[];
  herds: readonly HerdTile[];
  buildings: readonly BuildingTile[];
  apiary?: ApiaryTileSummary;
  orchard?: {
    readonly blocks: number;
    readonly bearing: number;
    readonly establishing?: number;
  };
  power?: {
    readonly assets: number;
    readonly totalKw?: number;
    readonly fuelPct?: number;
    readonly backupCount: number;
  };
  nursery?: { readonly batches: number; readonly ready: number };
  machines?: { readonly ordered: number; readonly delivered: number };
  neighbours?: { readonly count: number; readonly averageStanding?: number };
  /** Season word for the board header. */
  season?: string;
  /** Time of day, drawn as a thin ribbon above the board. */
  phase?: string;
  /** Cosmetic crest colour earned from milestones. */
  crest?: string;
  selection: FarmSelection;
  onSelect: (kind: 'field' | 'herd' | 'building', id: string) => void;
  onOpenApiary?: () => void;
  onOpenOrchard?: () => void;
  onOpenPower?: () => void;
  onOpenMachines?: () => void;
  onOpenNursery?: () => void;
  onOpenNeighbours?: () => void;
}) {
  const [inspected, setInspected] = useState<string | undefined>(undefined);
  const acres = fields.reduce((total, field) => total + (field.acres ?? 0), 0);
  return (
    <section aria-label="Farmstead" className="rounded-xl border bg-card p-3">
      {phase === undefined ? null : (
        <div
          aria-hidden="true"
          className={`mb-2 h-1 rounded-full bg-gradient-to-r ${phaseGradient(phase)}`}
        />
      )}
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-[0.18em]">
          <span aria-hidden="true" className={crest ?? 'text-chart-4'}>
            ▣
          </span>{' '}
          Farmstead{season === undefined ? '' : ` · ${season}`}
        </h2>
        <p className="text-xs text-muted-foreground">
          {fields.length} field{fields.length === 1 ? '' : 's'} · {acres} ac ·{' '}
          {herds.length} herd{herds.length === 1 ? '' : 's'} ·{' '}
          {buildings.length} building{buildings.length === 1 ? '' : 's'}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {fields.length === 0 ? (
          <p className="col-span-full rounded-lg border border-dashed px-3 py-4 text-sm text-muted-foreground">
            No fields yet - start one from the Field desk.
          </p>
        ) : (
          fields.map((field) => (
            <FieldCard
              key={field.id}
              field={field}
              selection={selection}
              onSelect={onSelect}
              onInspect={setInspected}
            />
          ))
        )}
        {herds.map((herd) => (
          <HerdCard
            key={herd.id}
            herd={herd}
            selection={selection}
            onSelect={onSelect}
            onInspect={setInspected}
          />
        ))}
        {buildings.map((building) => (
          <BuildingCard
            key={building.id}
            building={building}
            selection={selection}
            onSelect={onSelect}
            onInspect={setInspected}
          />
        ))}
        {apiary === undefined ||
        apiary.hives === 0 ||
        onOpenApiary === undefined ? null : (
          <ApiaryCard
            apiary={apiary}
            onOpen={onOpenApiary}
            onInspect={setInspected}
          />
        )}
        {orchard === undefined || onOpenOrchard === undefined ? null : (
          <button
            type="button"
            className="fb-focus rounded-lg border bg-background p-2 text-left text-xs hover:border-primary/60"
            title="Open the Perennial desk"
            onClick={onOpenOrchard}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-medium">Orchard &amp; vine blocks</span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                perennial
              </span>
            </span>
            <span className="mt-1 block text-muted-foreground">
              {orchard.blocks} block{orchard.blocks === 1 ? '' : 's'} ·{' '}
              {orchard.bearing} bearing
              {orchard.establishing === undefined || orchard.establishing === 0
                ? ''
                : ` · ${orchard.establishing} establishing`}
            </span>
          </button>
        )}
        {power === undefined || onOpenPower === undefined ? null : (
          <button
            type="button"
            className="fb-focus rounded-lg border bg-background p-2 text-left text-xs hover:border-primary/60"
            title="Open the Power panel"
            onClick={onOpenPower}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-medium">Power &amp; backup</span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                power
              </span>
            </span>
            <span className="mt-1 block text-muted-foreground">
              {power.assets} asset{power.assets === 1 ? '' : 's'}
              {power.totalKw === undefined ? '' : ` · ${power.totalKw} kW`}
              {power.fuelPct === undefined
                ? ''
                : ` · fuel ${power.fuelPct}%`}
              {power.backupCount === 0
                ? ''
                : ` · ${power.backupCount} backup`}
            </span>
          </button>
        )}
        {machines === undefined || onOpenMachines === undefined ? null : (
          <button
            type="button"
            className="fb-focus rounded-lg border bg-background p-2 text-left text-xs hover:border-primary/60"
            title="Open the equipment panel"
            onClick={onOpenMachines}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-medium">Machines</span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                equipment
              </span>
            </span>
            <span className="mt-1 block text-muted-foreground">
              {machines.delivered} delivered
              {machines.ordered === 0 ? '' : ` · ${machines.ordered} ordered`}
            </span>
          </button>
        )}
        {nursery === undefined || onOpenNursery === undefined ? null : (
          <button
            type="button"
            className="fb-focus rounded-lg border bg-background p-2 text-left text-xs hover:border-primary/60"
            title="Open the Nursery card on the Field desk"
            onClick={onOpenNursery}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-medium">Nursery</span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                transplants
              </span>
            </span>
            <span className="mt-1 block text-muted-foreground">
              {nursery.batches} batch
              {nursery.batches === 1 ? '' : 'es'} · {nursery.ready} ready
            </span>
          </button>
        )}
        {neighbours === undefined || onOpenNeighbours === undefined ? null : (
          <button
            type="button"
            className="fb-focus rounded-lg border bg-background p-2 text-left text-xs hover:border-primary/60"
            title="Open the Neighbours desk"
            onClick={onOpenNeighbours}
          >
            <span className="flex items-baseline justify-between gap-2">
              <span className="font-medium">Neighbours</span>
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                community
              </span>
            </span>
            <span className="mt-1 block text-muted-foreground">
              {neighbours.count} neighbour
              {neighbours.count === 1 ? '' : 's'}
              {neighbours.averageStanding === undefined
                ? ''
                : ` · avg standing ${neighbours.averageStanding}`}
            </span>
          </button>
        )}
      </div>
      <p
        data-testid="board-inspector"
        className="mt-2 min-h-7 rounded border border-dashed px-2 py-1 font-mono text-[11px] text-muted-foreground"
      >
        {inspectLine(inspected, fields, herds, buildings, apiary)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Every card is clickable · plot rows show the crop colour, named on each
        field · hover or focus a card for details
      </p>
    </section>
  );
}
