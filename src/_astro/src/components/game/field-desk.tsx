import { useState } from 'react';
import { isDefined } from 'remeda';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { fieldRisk } from '@/game/crop-plan';
import { fieldEntityLabel } from '@/game/entity-label';
import { asRecord } from '@/game/format.ts';
import { GLOSSARY } from '@/game/glossary';
import { explainCode } from '@/game/language';
import { spreadWindow } from '@/game/manure-plan';
import { wildlifeFieldChips } from '@/game/pest-plan';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { sensorRows } from '@/game/sensor-plan';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { GridTelemetryBoard, zoneQualityLookup } from './grid-telemetry';
import { LimeCard } from './lime-card';
import { NurseryCard } from './nursery-card';

// @lat: [[web-client#Web client#Components#Field desk]]
const FIELD_KIND = /field|paddock|zone|stand|perennial|soil|parcel/i;
const FIELD_TOOL =
  /field|crop|plant|harvest|spray|fertil|scout|irrigat|soil|till|lime|amend|pasture|zone|perennial/i;

type Scalar = string | number | boolean;
type HintTone = 'danger' | 'warning' | 'info';
type LabelledValue = {
  readonly label: string;
  readonly value: Scalar;
  readonly tone?: HintTone;
};

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    if (/cents$/i.test(key)) return money(value);
    const rounded = Math.round(value * 100) / 100;
    return /pct$/i.test(key) ? `${rounded}%` : String(rounded);
  }
  return value;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'field_id', 'fieldId'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function StatChip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border px-3 py-1.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function FieldList({ entries }: { entries: readonly LabelledValue[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className="text-muted-foreground">{titleCase(entry.label)}</dt>
          <dd
            className={`text-right tabular-nums ${
              entry.tone === 'danger'
                ? 'text-destructive'
                : entry.tone === 'warning'
                  ? 'text-warning'
                  : ''
            }`}
          >
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const HINT_GROUPS: readonly { label: string; pattern: RegExp }[] = [
  { label: 'Crop', pattern: /(^|\.)crop(\.id|id|_id)?$/i },
  { label: 'Growth stage', pattern: /stage/i },
  {
    label: 'Soil moisture',
    pattern: /moisture|watermm|soilwater|saturation|wilting|fieldcapacity/i,
  },
  {
    label: 'Nutrients',
    pattern:
      /nitrate|ammonium|nitrogen|phosphorus|potassium|organicn|nutrient|(^|\.)ph$/i,
  },
  {
    label: 'Pest & weeds',
    pattern: /pest|weed|insect|scout|pressure|seedbank/i,
  },
  {
    label: 'Crop health',
    pattern: /disease|blight|rust|mildew|rot|health|infection/i,
  },
];

function scalarEntries(
  record: EntityRecordView,
  context: TurnContext,
  live: readonly RecordMetric[],
): Map<string, Scalar> {
  const entries = new Map<string, Scalar>();
  const add = (key: string, value: unknown, prefix = '', depth = 0): void => {
    if (depth > 3) return;
    if (Array.isArray(value)) {
      value.slice(0, 6).forEach((entry, index) => {
        add(`${key}[${index}]`, entry, prefix, depth + 1);
      });
      return;
    }
    if (typeof value === 'object' && value !== null) {
      for (const [childKey, childValue] of Object.entries(asRecord(value))) {
        add(
          childKey,
          childValue,
          prefix === '' ? key : `${prefix}.${key}`,
          depth + 1,
        );
      }
      return;
    }
    if (
      typeof value !== 'string' &&
      typeof value !== 'number' &&
      typeof value !== 'boolean'
    )
      return;
    const full = prefix === '' ? key : `${prefix}.${key}`;
    if (!entries.has(full)) entries.set(full, value);
  };
  for (const [key, value] of Object.entries(record.fields ?? {}))
    add(key, value);
  const fieldEntry = context.fields
    .map(asRecord)
    .find((entry) => Object.values(entry).some((value) => value === record.id));
  for (const [key, value] of Object.entries(fieldEntry ?? {})) {
    add(key, value);
  }
  for (const metric of live) add(metric.label, metric.value);
  return entries;
}

const MAX_HINTS = 10;

function entryValue(
  entries: Map<string, Scalar>,
  key: string,
): Scalar | undefined {
  const exact = entries.get(key);
  if (exact !== undefined) return exact;
  for (const [entryKey, value] of entries) {
    if (entryKey.endsWith(`.${key}`)) return value;
  }
  return undefined;
}

function numberValue(
  entries: Map<string, Scalar>,
  key: string,
): number | undefined {
  const value = entryValue(entries, key);
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function millimetres(value: number): string {
  return `${Math.round(value * 10) / 10} mm`;
}

/** Agronomy hints for a field record: what blocks work and how the season is going. */
export function agronomyHints(
  record: EntityRecordView | undefined,
  context: TurnContext,
  live: readonly RecordMetric[],
): LabelledValue[] {
  if (record === undefined || !FIELD_KIND.test(record.kind)) return [];
  const entries = scalarEntries(record, context, live);
  const hints: LabelledValue[] = [];
  const push = (hint: LabelledValue): void => {
    if (hints.length < MAX_HINTS) hints.push(hint);
  };

  if (entryValue(entries, 'trafficable') === false) {
    const reason = entryValue(entries, 'trafficabilityReason');
    push({
      label: 'Trafficability',
      value:
        typeof reason === 'string' && reason.trim().length > 0
          ? reason
          : 'blocked until dry',
      tone: 'danger',
    });
  }

  const rain24h = numberValue(entries, 'rainMmLast24h');
  if (rain24h !== undefined) {
    push({ label: 'Weather exposure · Rain 24h', value: millimetres(rain24h) });
  }
  const rain48h = numberValue(entries, 'rainMmLast48h');
  if (rain48h !== undefined) {
    push({ label: 'Weather exposure · Rain 48h', value: millimetres(rain48h) });
  }
  const ponded = numberValue(entries, 'pondedMm');
  if (ponded !== undefined) {
    push({ label: 'Weather exposure · Ponding', value: millimetres(ponded) });
  }

  const gddFraction = numberValue(entries, 'gddFraction');
  if (gddFraction !== undefined) {
    push({
      label: 'Growth · Season progress',
      value: `${Math.round(gddFraction * 100)}%`,
    });
  }
  const standGdd = numberValue(entries, 'standGddAccrued');
  const gddTarget = numberValue(entries, 'gddTarget');
  if (standGdd !== undefined) {
    push({
      label: 'Growth · GDD',
      value:
        gddTarget === undefined || gddTarget <= 0
          ? `${Math.round(standGdd)} GDD`
          : `${Math.round(standGdd)}/${Math.round(gddTarget)} GDD`,
    });
  }

  // The risk strip already names pest pressure, resistance, pollination and
  // the weed band, so the generic groups never spend their two slots on
  // profile ids or names.
  const fieldEntry = context.fields
    .map(asRecord)
    .find(
      (entry) =>
        entry['fieldId'] === record.id ||
        entry['field_id'] === record.id ||
        entry['id'] === record.id ||
        Object.values(entry).some((value) => value === record.id),
    );
  for (const chip of fieldRisk(fieldEntry ?? record)) {
    push({
      label: `Risk · ${chip.label}`,
      value:
        chip.detail === undefined
          ? chip.value
          : `${chip.value} - ${chip.detail}`,
      tone:
        chip.tone === 'danger'
          ? 'danger'
          : chip.tone === 'warning'
            ? 'warning'
            : 'info',
    });
  }

  for (const group of HINT_GROUPS) {
    const matches = [...entries.entries()]
      .filter(([key]) => group.pattern.test(key))
      .filter(([key]) => !/profile(id|name)$/i.test(key))
      .slice(0, 2);
    for (const [key, value] of matches) {
      const label =
        matches.length > 1
          ? `${group.label} · ${titleCase(key.split('.').pop() ?? key)}`
          : group.label;
      push({ label, value });
    }
  }
  return hints;
}

export interface GreenhouseHouse {
  readonly fieldId: string;
  readonly mode?: string;
  readonly setpointC?: number;
  readonly humidityPct?: number;
  readonly targetHumidityPct?: number;
  readonly degreeHours?: number;
  readonly stickyCount?: number;
  readonly beneficialReleases?: number;
  readonly diseaseFactor?: number;
  readonly enablingTool?: string;
}

/** Protected-field climate cards, read from each field's greenhouse observation. */
export function greenhouseHouses(context: TurnContext): GreenhouseHouse[] {
  return context.fields.flatMap((raw, index) => {
    const row = asRecord(raw);
    const house = asRecord(row['greenhouse']);
    if (Object.keys(house).length === 0) return [];
    const id =
      typeof row['id'] === 'string'
        ? row['id']
        : typeof row['fieldId'] === 'string'
          ? row['fieldId']
          : `field-${index + 1}`;
    const number = (key: string): number | undefined => {
      const value = house[key];
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : undefined;
    };
    const text = (key: string): string | undefined => {
      const value = house[key];
      return typeof value === 'string' && value.length > 0 ? value : undefined;
    };
    return [
      {
        fieldId: id,
        ...(text('mode') === undefined ? {} : { mode: text('mode') }),
        ...(number('setpointC') === undefined
          ? {}
          : { setpointC: number('setpointC') }),
        ...(number('humidityPct') === undefined
          ? {}
          : { humidityPct: number('humidityPct') }),
        ...(number('targetHumidityPct') === undefined
          ? {}
          : { targetHumidityPct: number('targetHumidityPct') }),
        ...(number('degreeHours') === undefined
          ? {}
          : { degreeHours: number('degreeHours') }),
        ...(number('stickyCount') === undefined
          ? {}
          : { stickyCount: number('stickyCount') }),
        ...(number('beneficialReleases') === undefined
          ? {}
          : { beneficialReleases: number('beneficialReleases') }),
        ...(number('diseaseFactor') === undefined
          ? {}
          : { diseaseFactor: number('diseaseFactor') }),
        ...(text('enablingTool') === undefined
          ? {}
          : { enablingTool: text('enablingTool') }),
      },
    ];
  });
}

export function GreenhouseBoard({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const houses = greenhouseHouses(context);
  if (houses.length === 0) return null;
  const action = actions.find((entry) =>
    /manage_greenhouse|greenhouse/i.test(entry.toolName),
  );
  return (
    <Card>
      <CardContent className="space-y-2">
        <h3 className="font-medium">Greenhouse houses</h3>
        <div className="grid gap-2 md:grid-cols-2">
          {houses.map((house) => (
            <div key={house.fieldId} className="rounded border p-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold">
                  {fieldEntityLabel({ fieldId: house.fieldId })}
                </span>
                {house.mode === undefined ? null : (
                  <Badge variant="outline">{house.mode}</Badge>
                )}
                {house.setpointC === undefined ? null : (
                  <span className="ml-auto tabular-nums">
                    setpoint {house.setpointC} °C
                  </span>
                )}
              </div>
              {house.humidityPct === undefined ? null : (
                <div className="mt-1">
                  <MetricGauge
                    label="Humidity"
                    value={Math.round(house.humidityPct)}
                    tone={
                      house.targetHumidityPct !== undefined &&
                      house.humidityPct > house.targetHumidityPct
                        ? 'warning'
                        : 'default'
                    }
                  />
                  {house.targetHumidityPct === undefined ? null : (
                    <p className="text-[11px] text-muted-foreground">
                      target {house.targetHumidityPct}%
                    </p>
                  )}
                </div>
              )}
              {house.diseaseFactor === undefined ? null : (
                <p
                  className={
                    house.diseaseFactor > 1.2
                      ? 'text-destructive'
                      : 'text-muted-foreground'
                  }
                >
                  Disease factor ×{Math.round(house.diseaseFactor * 100) / 100}
                </p>
              )}
              <p className="flex flex-wrap gap-2 text-muted-foreground">
                {house.degreeHours === undefined ? null : (
                  <span>{house.degreeHours} degree-hours</span>
                )}
                {house.stickyCount === undefined ? null : (
                  <span>{house.stickyCount} sticky traps</span>
                )}
                {house.beneficialReleases === undefined ? null : (
                  <span>{house.beneficialReleases} beneficial releases</span>
                )}
              </p>
              {action === undefined ? null : (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-1 min-h-11"
                    disabled={!action.available}
                    aria-label={`${action.label} for ${fieldEntityLabel({ fieldId: house.fieldId })}`}
                    title={action.reason ?? action.description}
                    onClick={() =>
                      onOpenAction(action.id, { field_id: house.fieldId })
                    }
                  >
                    {action.label}
                  </Button>
                  {!action.available && action.reason !== undefined ? (
                    <span className="text-[10px] text-muted-foreground">
                      {action.reason}
                    </span>
                  ) : null}
                </>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export interface CompanionField {
  readonly fieldId: string;
  readonly companionId: string;
}

/** Fields with a standing companion crop, read from the field observation. */
export function companionFields(context: TurnContext): CompanionField[] {
  return context.fields.flatMap((raw, index) => {
    const row = asRecord(raw);
    const companion = row['intercropCompanion'];
    if (typeof companion !== 'string' || companion.length === 0) return [];
    const id =
      typeof row['id'] === 'string'
        ? row['id']
        : typeof row['fieldId'] === 'string'
          ? row['fieldId']
          : `field-${index + 1}`;
    return [{ fieldId: id, companionId: companion }];
  });
}

export function CompanionRibbon({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const rows = companionFields(context);
  const profiles =
    context.desks?.catalogues?.intercropProfiles ?? [];
  if (rows.length === 0 && profiles.length === 0) return null;
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-chart-2/50 bg-chart-2/5 p-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium">Companion cover preview</span>
          {profiles.map((profile) => (
            <Badge key={profile.id} variant="outline">
              {profile.label}: {profile.competitionFactor}× competition ·{' '}
              {profile.nitrogenCreditKgHa} kg N/ha credit ·{' '}
              {money(profile.seedCostCentsPerAcre)}/ac
            </Badge>
          ))}
        </div>
      </div>
    );
  }
  const related = actions
    .filter((action) =>
      /intercrop|graze_cover|companion/i.test(
        `${action.toolName} ${action.label}`,
      ),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 4);
  return (
    <div className="rounded-lg border border-chart-2/50 bg-chart-2/5 p-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium">Companion cover</span>
        {rows.map((row) => (
          <Badge key={row.fieldId} variant="outline">
            {fieldEntityLabel({ fieldId: row.fieldId })} ·{' '}
            {titleCase(row.companionId)} companion
          </Badge>
        ))}
        <span className="text-muted-foreground">
          Nitrogen credit settles when the companion is terminated or grazed;
          termination yields no grain or straw, and the nurse crop competes with
          the main crop for light and water while it stands.
        </span>
        {related.map((action) => (
          <span key={action.id} className="flex flex-col items-start gap-0.5">
            <Button
              size="sm"
              variant="outline"
              className="min-h-11"
              disabled={!action.available}
              title={action.reason ?? action.description}
              onClick={() =>
                onOpenAction(action.id, { field_id: rows[0]?.fieldId })
              }
            >
              {action.label}
            </Button>
            {!action.available && action.reason !== undefined ? (
              <span className="text-[10px] text-muted-foreground">
                {action.reason}
              </span>
            ) : null}
          </span>
        ))}
      </div>
    </div>
  );
}

/** One zone row as the Zone Board reads it from the field observation. */
export interface ZoneRow {
  readonly fieldId: string;
  readonly id: string;
  readonly acres: number;
  readonly fieldAcres?: number;
  /** Zone acres as a share of the field, in percent; undefined when unknown. */
  readonly weightSharePct?: number;
  readonly cropId?: string;
  readonly standStage?: string;
  /** Persisted zone yield-potential index (100 = field average). */
  readonly yieldPotentialPct?: number;
  readonly gddAccrued?: number;
  readonly gddTarget?: number;
  readonly status?: string;
  /** Persisted per-zone crop history, oldest first (bounded to four seasons). */
  readonly history?: readonly {
    readonly cropId: string;
    readonly yearIndex: number;
    readonly yieldPerAcre?: number;
  }[];
  /** Settled Night-close quality mean (0-1); undefined until it settles. */
  readonly quality?: number;
  /** True when a work order recorded this zone's commit bit. */
  readonly committed?: boolean;
  /** Operation and crew of the work order that committed this zone. */
  readonly assignedOperation?: string;
  readonly assignedWorker?: string;
  readonly assignedAcres?: number;
  readonly assignedHours?: number;
  /** Strip rows the engine allocated to this zone, from the spatial view. */
  readonly stripRows?: number;
  /** Cells inside those strips. */
  readonly stripCells?: number;
  /** Strip row range in text, e.g. "0–5" or "0–2, 8–9". */
  readonly stripRange?: string;
  /** True when the engine rounded this zone to zero rows. */
  readonly stripNeutral?: boolean;
  /** Burn-adjusted nutrient quality from the Night close, 0-1. */
  readonly nutrientQuality?: number;
  /** Share of the zone worked by the latest recorded pass, 0-1. */
  readonly coverageFraction?: number;
  /** Product named by the latest recorded pass on this zone. */
  readonly coverageProduct?: string;
  /** True when the latest pass worked the whole zone. */
  readonly coverageComplete?: boolean;
}

/** Presentation band for the persisted 0..200% zone yield-potential index. */
export function yieldPotentialBand(value: number | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (value >= 100) return 'Excellent';
  if (value >= 80) return 'Good';
  if (value >= 60) return 'Fair';
  return 'Poor';
}

function stripRangeText(
  strips: readonly { readonly startRow: number; readonly rows: number }[],
): string | undefined {
  if (strips.length === 0) return undefined;
  return strips
    .map((strip) =>
      strip.rows <= 1
        ? String(strip.startRow)
        : `${strip.startRow}–${strip.startRow + strip.rows - 1}`,
    )
    .join(', ');
}

/**
 * Zone rows from every field that publishes zones, heaviest weight first so a
 * small zone can never look bigger than it is. Reads only published values;
 * settled quality comes from the spatial projection keyed by field and zone,
 * and the commit stamp from the work orders' committed zone bits.
 */
export function zoneRows(context: TurnContext): ZoneRow[] {
  const rows: ZoneRow[] = [];
  const quality = zoneQualityLookup(context);
  const strips = new Map<
    string,
    {
      readonly rows: number;
      readonly cells: number;
      readonly range?: string;
      readonly neutral: boolean;
    }
  >();
  const nutrient = new Map<string, number>();
  const coverage = new Map<
    string,
    { readonly fraction: number; readonly product: string }
  >();
  for (const field of context.spatial?.fields ?? []) {
    for (const strip of field.strips ?? []) {
      const range = stripRangeText(strip.strips);
      strips.set(`${field.fieldId}:${strip.zoneId}`, {
        rows: strip.rows,
        cells: strip.cells,
        ...(range === undefined ? {} : { range }),
        neutral: strip.neutral,
      });
    }
    for (const [zoneId, value] of Object.entries(field.nutrientQByZone ?? {})) {
      nutrient.set(`${field.fieldId}:${zoneId}`, value);
    }
    for (const application of field.applications ?? []) {
      if (application.workedFraction === undefined) continue;
      const key = `${field.fieldId}:${application.zoneId}`;
      coverage.set(key, {
        fraction: application.workedFraction,
        product: application.productId,
      });
    }
  }
  const committed = new Set(
    (context.workOrders ?? []).flatMap((order) =>
      (order.committedZones ?? []).map(
        (zoneId) => `${order.fieldId}:${zoneId}`,
      ),
    ),
  );
  const assigned = new Map<
    string,
    {
      readonly assignedOperation: string;
      readonly assignedWorker?: string;
      readonly assignedAcres?: number;
      readonly assignedHours?: number;
    }
  >();
  for (const order of context.workOrders ?? []) {
    for (const zoneId of order.committedZones ?? []) {
      const key = `${order.fieldId}:${zoneId}`;
      if (assigned.has(key)) continue;
      assigned.set(key, {
        assignedOperation: order.operation,
        ...(order.operatorId === null
          ? {}
          : { assignedWorker: order.operatorId }),
        assignedAcres: order.acres,
        ...(order.lastProgressHours === undefined
          ? {}
          : { assignedHours: order.lastProgressHours }),
      });
    }
  }
  context.fields.forEach((raw, index) => {
    const field = asRecord(raw);
    const fieldId =
      typeof field['id'] === 'string'
        ? field['id']
        : typeof field['fieldId'] === 'string'
          ? field['fieldId']
          : `field-${index + 1}`;
    const fieldAcres =
      typeof field['acres'] === 'number' && Number.isFinite(field['acres'])
        ? field['acres']
        : undefined;
    for (const entry of Array.isArray(field['zones']) ? field['zones'] : []) {
      const zone = asRecord(entry);
      if (typeof zone['id'] !== 'string') continue;
      const acres =
        typeof zone['acres'] === 'number' && Number.isFinite(zone['acres'])
          ? zone['acres']
          : 0;
      const zoneQuality = quality.get(`${fieldId}:${zone['id']}`);
      const strip = strips.get(`${fieldId}:${zone['id']}`);
      const nutrientQuality = nutrient.get(`${fieldId}:${zone['id']}`);
      rows.push({
        fieldId,
        id: zone['id'],
        acres,
        ...(zoneQuality === undefined ? {} : { quality: zoneQuality }),
        ...(strip === undefined
          ? {}
          : {
              stripRows: strip.rows,
              stripCells: strip.cells,
              stripNeutral: strip.neutral,
              ...(strip.range === undefined ? {} : { stripRange: strip.range }),
            }),
        ...(nutrientQuality === undefined ? {} : { nutrientQuality }),
        ...(() => {
          const covered = coverage.get(`${fieldId}:${zone['id']}`);
          if (covered === undefined) return {};
          return {
            coverageFraction: covered.fraction,
            coverageProduct: covered.product,
            coverageComplete: covered.fraction >= 0.999,
          };
        })(),
        ...(committed.has(`${fieldId}:${zone['id']}`)
          ? { committed: true }
          : {}),
        ...(assigned.get(`${fieldId}:${zone['id']}`) ?? {}),
        ...(fieldAcres === undefined ? {} : { fieldAcres }),
        ...(fieldAcres === undefined || fieldAcres <= 0
          ? {}
          : { weightSharePct: Math.round((acres / fieldAcres) * 1000) / 10 }),
        ...(typeof zone['cropId'] === 'string'
          ? { cropId: zone['cropId'] }
          : {}),
        ...(typeof zone['standStage'] === 'string'
          ? { standStage: zone['standStage'] }
          : {}),
        ...(typeof zone['yieldPotentialPct'] === 'number'
          ? { yieldPotentialPct: zone['yieldPotentialPct'] }
          : {}),
        ...(typeof zone['gddAccrued'] === 'number'
          ? { gddAccrued: zone['gddAccrued'] }
          : {}),
        ...(typeof zone['gddTarget'] === 'number'
          ? { gddTarget: zone['gddTarget'] }
          : {}),
        ...(typeof zone['status'] === 'string'
          ? { status: zone['status'] }
          : {}),
        ...(Array.isArray(zone['history'])
          ? {
              history: zone['history'].flatMap((entry) => {
                const record = asRecord(entry);
                const cropId = record['cropId'];
                const yearIndex = record['yearIndex'];
                if (
                  typeof cropId !== 'string' ||
                  typeof yearIndex !== 'number'
                ) {
                  return [];
                }
                return [
                  {
                    cropId,
                    yearIndex,
                    ...(typeof record['yieldPerAcre'] === 'number'
                      ? { yieldPerAcre: record['yieldPerAcre'] }
                      : {}),
                  },
                ];
              }),
            }
          : {}),
      });
    }
  });
  return rows.sort(
    (left, right) =>
      left.fieldId.localeCompare(right.fieldId) ||
      (right.weightSharePct ?? 0) - (left.weightSharePct ?? 0) ||
      left.id.localeCompare(right.id),
  );
}

const ZONE_TOOL =
  /^(get_zone_detail|get_zone_alerts|get_grid_status|get_nav_breakdown)$/;

/** One field's strip bands in row order, as the Field desk overlay reads them. */
export interface FieldStripOverlay {
  readonly fieldId: string;
  readonly bands: readonly {
    readonly zoneId: string;
    readonly startRow: number;
    readonly startCol: number;
    readonly rows: number;
    readonly cols: number;
    readonly cells: number;
  }[];
  readonly headlandRows?: number;
  readonly fieldRows?: number;
  readonly fieldAcres?: number;
  readonly fieldCells?: number;
  readonly reconcile?: boolean;
  readonly unavailable?: string;
}

/**
 * Strip overlays from the spatial projection, one row per field with bands in
 * row order. Only published values are read; a field with no live grid carries
 * the reason instead of a guessed band.
 */
export function fieldStripOverlays(context: TurnContext): FieldStripOverlay[] {
  const overlays: FieldStripOverlay[] = [];
  for (const field of context.spatial?.fields ?? []) {
    if (field.strips === undefined && field.stripsUnavailable === undefined) {
      continue;
    }
    const bands = (field.strips ?? [])
      .flatMap((zone) =>
        zone.strips.map((strip) => ({
          zoneId: zone.zoneId,
          startRow: strip.startRow,
          startCol: strip.startCol,
          rows: strip.rows,
          cols: strip.cols,
          cells: strip.rows * strip.cols,
        })),
      )
      .sort((left, right) => left.startRow - right.startRow);
    const fieldRecord = context.fields
      .map(asRecord)
      .find(
        (entry) =>
          entry['fieldId'] === field.fieldId ||
          entry['field_id'] === field.fieldId ||
          entry['id'] === field.fieldId,
      );
    const rawFieldAcres = fieldRecord?.['acres'];
    const fieldAcres =
      typeof rawFieldAcres === 'number' && Number.isFinite(rawFieldAcres)
        ? rawFieldAcres
        : undefined;
    overlays.push({
      fieldId: field.fieldId,
      bands,
      ...(field.headlandRows === undefined
        ? {}
        : { headlandRows: field.headlandRows }),
      ...(field.heightCells === undefined
        ? {}
        : { fieldRows: field.heightCells }),
      ...(fieldAcres === undefined ? {} : { fieldAcres }),
      ...(field.fieldCells === undefined
        ? {}
        : { fieldCells: field.fieldCells }),
      ...(field.stripsReconcile === undefined
        ? {}
        : { reconcile: field.stripsReconcile }),
      ...(field.stripsUnavailable === undefined
        ? {}
        : { unavailable: field.stripsUnavailable }),
    });
  }
  return overlays;
}

/**
 * Zone Board: one table of published zone rows with weight share, plus the
 * honest state of everything the observation does not carry (settled quality,
 * committed stamps, cache freshness) instead of a reconstructed guess.
 */
export function ZoneBoard({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const rows = zoneRows(context);
  const [sortKey, setSortKey] = useState<'weight' | 'acres' | 'quality'>(
    'weight',
  );
  const [shownCount, setShownCount] = useState(25);
  if (rows.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-1">
          <h3 className="font-medium">Zone board</h3>
          <p className="text-xs text-muted-foreground">
            No zones reported. A field with no zone layout - a Standard or
            legacy farm - is worked as one block; per-zone rows, strips and
            quality appear here once the engine publishes a zone split.
          </p>
        </CardContent>
      </Card>
    );
  }
  const overlays = fieldStripOverlays(context);
  const zeroRows = rows.filter((row) => row.stripNeutral === true);
  const fieldsWithZones = new Set(rows.map((row) => row.fieldId)).size;
  const sortedRows = [...rows].sort((left, right) =>
    sortKey === 'acres'
      ? right.acres - left.acres || left.fieldId.localeCompare(right.fieldId)
      : sortKey === 'quality'
        ? (right.quality ?? -1) - (left.quality ?? -1) ||
          left.fieldId.localeCompare(right.fieldId)
        : (right.weightSharePct ?? -1) - (left.weightSharePct ?? -1) ||
          left.fieldId.localeCompare(right.fieldId),
  );
  const visibleRows = sortedRows.slice(0, shownCount);
  const totalAcres = rows.reduce((sum, row) => sum + row.acres, 0);
  const totalStripRows = rows.some((row) => row.stripRows !== undefined)
    ? rows.reduce((sum, row) => sum + (row.stripRows ?? 0), 0)
    : undefined;
  const totalStripCells = rows.some((row) => row.stripCells !== undefined)
    ? rows.reduce((sum, row) => sum + (row.stripCells ?? 0), 0)
    : undefined;
  const plantedAcres = rows
    .filter((row) => row.cropId !== undefined)
    .reduce((sum, row) => sum + row.acres, 0);
  const settledQuality = rows
    .flatMap((row) => (row.quality === undefined ? [] : [row.quality]))
    .sort((left, right) => left - right);
  const lowestQuality = settledQuality[0];
  const highestQuality = settledQuality[settledQuality.length - 1];
  const zoneTools = actions
    .filter((action) => ZONE_TOOL.test(action.toolName))
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    );
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Zone board</h3>
          <p className="text-xs text-muted-foreground">
            {rows.length} zone{rows.length === 1 ? '' : 's'} across{' '}
            {fieldsWithZones} field{fieldsWithZones === 1 ? '' : 's'} · field
            quality is weighted by acres
          </p>
          <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <span>Sort</span>
            <select
              aria-label="Sort zone rows"
              className="fb-focus rounded border bg-background px-1 py-0.5 text-[10px]"
              value={sortKey}
              onChange={(event) =>
                setSortKey(
                  event.target.value === 'acres'
                    ? 'acres'
                    : event.target.value === 'quality'
                      ? 'quality'
                      : 'weight',
                )
              }
            >
              <option value="weight">Weight share</option>
              <option value="acres">Acres</option>
              <option value="quality">Quality</option>
            </select>
          </label>
        </div>
        <p className="text-[11px] text-muted-foreground">
          Totals: {rows.length} zone{rows.length === 1 ? '' : 's'} ·{' '}
          {Math.round(totalAcres * 10) / 10} ac
          {totalStripRows === undefined
            ? ''
            : ` · ${totalStripRows} strip rows`}
          {totalStripCells === undefined
            ? ''
            : ` · ${totalStripCells.toLocaleString('en-US')} cells`}
          {plantedAcres > 0
            ? ` · ${Math.round(plantedAcres * 10) / 10} ac planted`
            : ''}
        </p>
        {settledQuality.length <= 1 ||
        lowestQuality === undefined ||
        highestQuality === undefined ? null : (
          <p className="text-[11px] text-muted-foreground">
            Settled quality ranges {Math.round(lowestQuality * 1000) / 10}% to{' '}
            {Math.round(highestQuality * 1000) / 10}% - the acre-weighted mean
            hides a low outlier; sort by quality to see it.
          </p>
        )}
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-xs">
            <caption className="pb-1 text-left text-[11px] text-muted-foreground">
              Per field · only values the observation publishes
            </caption>
            <thead className="text-[10px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="px-1 py-0.5 text-left">
                  Field
                </th>
                <th scope="col" className="px-1 py-0.5 text-left">
                  Zone
                </th>
                <th scope="col" className="px-1 py-0.5 text-right">
                  Acres
                </th>
                <th scope="col" className="px-1 py-0.5 text-right">
                  Weight
                </th>
                <th scope="col" className="px-1 py-0.5 text-right">
                  Rows
                </th>
                <th scope="col" className="px-1 py-0.5 text-right">
                  Cells
                </th>
                <th scope="col" className="px-1 py-0.5 text-left">
                  Strip rows
                </th>
                <th scope="col" className="px-1 py-0.5 text-left">
                  Stage
                </th>
                <th scope="col" className="px-1 py-0.5 text-right">
                  GDD
                </th>
                <th scope="col" className="px-1 py-0.5 text-left">
                  Status
                </th>
                <th scope="col" className="px-1 py-0.5 text-right">
                  Quality
                </th>
                <th scope="col" className="px-1 py-0.5 text-right">
                  Nutrient
                </th>
                <th scope="col" className="px-1 py-0.5 text-right">
                  Coverage
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={`${row.fieldId}:${row.id}`} className="border-t">
                  <td className="px-1 py-0.5">
                    {fieldEntityLabel({ fieldId: row.fieldId })}
                  </td>
                  <td className="px-1 py-0.5">
                    Zone {row.id}
                    {row.yieldPotentialPct === undefined ? null : (
                      <span className="block text-[10px] text-muted-foreground">
                        yield potential {row.yieldPotentialPct}% ·{' '}
                        {yieldPotentialBand(row.yieldPotentialPct)}
                      </span>
                    )}
                    {row.history === undefined ? null : (
                      <span className="block text-[10px] text-muted-foreground">
                        {row.history.length === 0
                          ? 'no seasons recorded'
                          : row.history
                              .map(
                                (entry) => `${entry.cropId} Y${entry.yearIndex}`,
                              )
                              .join(' → ')}
                      </span>
                    )}
                  </td>
                  <td className="px-1 py-0.5 text-right tabular-nums">
                    {row.acres}
                  </td>
                  <td className="px-1 py-0.5 text-right tabular-nums">
                    {row.weightSharePct === undefined
                      ? 'not published'
                      : `${row.weightSharePct}%`}
                  </td>
                  <td className="px-1 py-0.5 text-right tabular-nums">
                    {row.stripRows === undefined ? (
                      '—'
                    ) : row.stripRows === 0 ? (
                      <Badge variant="outline">no cells</Badge>
                    ) : (
                      row.stripRows
                    )}
                  </td>
                  <td className="px-1 py-0.5 text-right tabular-nums">
                    {row.stripCells ?? '—'}
                  </td>
                  <td className="px-1 py-0.5 font-mono">
                    {row.stripRange ?? '—'}
                  </td>
                  <td className="px-1 py-0.5">
                    {row.cropId === undefined ? null : (
                      <Badge variant="outline" className="mr-1">
                        {titleCase(row.cropId)}
                      </Badge>
                    )}
                    {row.standStage ?? '—'}
                  </td>
                  <td className="px-1 py-0.5 text-right tabular-nums">
                    {row.gddAccrued === undefined
                      ? '—'
                      : row.gddTarget === undefined
                        ? Math.round(row.gddAccrued)
                        : `${Math.round(row.gddAccrued)}/${Math.round(row.gddTarget)}`}
                  </td>
                  <td className="px-1 py-0.5">
                    {row.status ?? '—'}
                    {row.committed === true ? (
                      <Badge variant="secondary" className="ml-1">
                        committed
                      </Badge>
                    ) : null}
                    {row.assignedOperation === undefined ? null : (
                      <span className="ml-1 text-muted-foreground">
                        {row.assignedOperation}
                        {row.assignedWorker === undefined
                          ? ''
                          : ` · ${row.assignedWorker}`}
                        {row.assignedAcres === undefined
                          ? ''
                          : ` · ${row.assignedAcres} ac`}
                        {row.assignedHours === undefined
                          ? ''
                          : ` · ${row.assignedHours} h`}
                      </span>
                    )}
                  </td>
                  <td className="px-1 py-0.5 text-right tabular-nums">
                    {row.quality === undefined
                      ? 'not settled'
                      : `${Math.round(row.quality * 1000) / 10}%`}
                  </td>
                  <td className="px-1 py-0.5 text-right tabular-nums">
                    {row.nutrientQuality === undefined
                      ? 'not published'
                      : `${Math.round(row.nutrientQuality * 1000) / 10}%`}
                  </td>
                  <td className="px-1 py-0.5 text-right tabular-nums">
                    {row.coverageFraction === undefined ? (
                      'not reported'
                    ) : (
                      <span title={row.coverageProduct}>
                        {Math.round(row.coverageFraction * 100)}%
                        {row.coverageComplete === true ? (
                          <Badge variant="secondary" className="ml-1">
                            complete
                          </Badge>
                        ) : null}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {visibleRows.length >= rows.length ? null : (
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-muted-foreground">
              Showing {visibleRows.length} of {rows.length} zones.
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="min-h-11"
              onClick={() => setShownCount((value) => value + 25)}
            >
              Show 25 more
            </Button>
          </div>
        )}
        {zeroRows.length === 0 ? null : (
          <p className="text-[11px]">
            <Badge variant="outline">zero rows</Badge>{' '}
            {zeroRows
              .map(
                (row) =>
                  `${fieldEntityLabel({ fieldId: row.fieldId })} Zone ${row.id}`,
              )
              .join(', ')}{' '}
            {zeroRows.length === 1 ? 'is' : 'are'} too small for a cell at this
            detail;{' '}
            {zeroRows.length === 1 ? 'it contributes' : 'they contribute'}{' '}
            nothing to the field mean. Raise detail or enlarge the zone.
          </p>
        )}
        {overlays.length === 0 ? null : (
          <div className="space-y-1">
            <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Strip overlay
            </h4>
            {overlays.map((overlay) => {
              const totalRows =
                overlay.fieldRows ??
                overlay.bands.reduce((sum, band) => sum + band.rows, 0) +
                  (overlay.headlandRows ?? 0);
              const width = (rowCount: number): string =>
                totalRows > 0 ? `${(rowCount / totalRows) * 100}%` : '0%';
              const bandRange = (band: { startRow: number; rows: number }) =>
                band.rows <= 1
                  ? String(band.startRow)
                  : `${band.startRow}–${band.startRow + band.rows - 1}`;
              const colRange = (band: { startCol: number; cols: number }) =>
                band.cols <= 0
                  ? ''
                  : band.cols <= 1
                    ? ` · col ${band.startCol}`
                    : ` · cols ${band.startCol}–${band.startCol + band.cols - 1}`;
              const bandText = overlay.bands
                .map(
                  (band) =>
                    `Zone ${band.zoneId} ${band.rows} row${band.rows === 1 ? '' : 's'} (${bandRange(band)})${colRange(band)}`,
                )
                .join(' · ');
              const headlandRows = overlay.headlandRows ?? 0;
              const headlandAcres =
                overlay.fieldAcres === undefined ||
                overlay.fieldRows === undefined ||
                overlay.fieldRows <= 0 ||
                headlandRows <= 0
                  ? undefined
                  : Math.round(
                      ((overlay.fieldAcres * headlandRows) /
                        overlay.fieldRows) *
                        10,
                    ) / 10;
              return (
                <div key={overlay.fieldId} className="space-y-0.5">
                  <p className="text-[10px] text-muted-foreground">
                    {fieldEntityLabel({ fieldId: overlay.fieldId })}
                  </p>
                  {overlay.unavailable !== undefined ? (
                    <p className="text-[11px] text-muted-foreground">
                      Not published - {overlay.unavailable}.
                    </p>
                  ) : (
                    <>
                      <div
                        className="flex h-3 w-full overflow-hidden rounded border"
                        role="img"
                        aria-label={`${fieldEntityLabel({ fieldId: overlay.fieldId })} strips: ${bandText}${headlandRows > 0 ? ` · headland ${headlandRows} rows${headlandAcres === undefined ? '' : ` (~${headlandAcres} ac)`}` : ''}`}
                      >
                        {overlay.bands.map((band, index) => (
                          <div
                            key={`${band.zoneId}:${band.startRow}`}
                            className={`h-full ${
                              index % 4 === 0
                                ? 'bg-chart-1/60'
                                : index % 4 === 1
                                  ? 'bg-chart-2/60'
                                  : index % 4 === 2
                                    ? 'bg-chart-3/60'
                                    : 'bg-chart-4/60'
                            }`}
                            style={{ width: width(band.rows) }}
                            title={`${band.zoneId} rows ${bandRange(band)}`}
                          />
                        ))}
                        {headlandRows > 0 ? (
                          <div
                            className="h-full bg-muted-foreground/20"
                            style={{ width: width(headlandRows) }}
                            title={`headland ${headlandRows} rows`}
                          />
                        ) : null}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {bandText}
                        {headlandRows > 0
                          ? ` · headland ${headlandRows} rows${headlandAcres === undefined ? '' : ` (~${headlandAcres} ac)`}`
                          : ''}
                        {overlay.fieldCells === undefined
                          ? ''
                          : ` · ${overlay.fieldCells.toLocaleString('en-US')} field cells`}
                        {overlay.reconcile === true
                          ? ' · strips + headland = field'
                          : overlay.reconcile === false
                            ? ' · totals disagree - report this'
                            : ''}
                      </p>
                    </>
                  )}
                </div>
              );
            })}
            <p className="text-[11px] text-muted-foreground">
              Bands run top to bottom in row order; headland is the tail no
              strip covers. Rows follow acreage with largest-remainder rounding.
            </p>
          </div>
        )}
        {rows.some((row) => row.acres <= 0) ? (
          <p className="text-[11px] text-muted-foreground">
            A zone with no acres contributes nothing to the field mean.
          </p>
        ) : null}
        <ul className="space-y-0.5 text-[11px] text-muted-foreground">
          <li>
            {rows.some((row) => row.quality !== undefined)
              ? 'Zone quality is the Night-close mean, weighted by zone acres; a zone with no acres contributes nothing.'
              : 'Zone quality: not settled yet - it settles at the Night close; open get_grid_status for the live per-zone stats.'}
          </li>
          <li>
            {rows.some((row) => row.committed === true)
              ? 'A committed badge means the engine recorded that zone commit bit for a work order; it is idempotent, so a repeat pass cannot double-apply.'
              : 'Committed zone stamps: none recorded yet - a zone is stamped when its pass commits.'}
          </li>
          <li>
            {context.spatial?.cacheVersion === undefined
              ? 'Roll-up cache freshness: not reported by the observation.'
              : `Roll-up cache v${context.spatial.cacheVersion}${
                  context.spatial.cacheBumps === undefined
                    ? ''
                    : ` after ${context.spatial.cacheBumps} invalidation(s)`
                }${context.spatial.lastBumpReason === undefined ? '' : ` · last: ${context.spatial.lastBumpReason}`}.`}
          </li>
          <li>
            {rows.some((row) => row.stripRows !== undefined)
              ? 'Rows and cells are the live grid strips for this zone; rows follow acreage, and a zone with no cells is neutral in the field mean.'
              : 'Strip rows: not reported - the field has no live grid yet or the engine has not allocated strips.'}
          </li>
          <li>
            {rows.some((row) => row.nutrientQuality !== undefined)
              ? 'Nutrient quality is the Night-close cell-kernel mean per zone; it already includes the N/P/K burn factors, so a low value is a burn signal, not a missing read.'
              : 'Nutrient quality: not published - the cell kernel closes per cell at Night and the observation carries no burn summary.'}
          </li>
        </ul>
        {context.spatial?.burnThresholds === undefined ? null : (
          <details className="text-[11px] text-muted-foreground">
            <summary className="cursor-pointer">
              Burn thresholds · engine rules, checked per cell
            </summary>
            <ul className="mt-1 space-y-0.5">
              {context.spatial.burnThresholds.map((threshold) => (
                <li key={threshold.name}>
                  <span className="font-medium">{threshold.name}</span>{' '}
                  <span className="font-mono">{threshold.value}</span> ·{' '}
                  {threshold.scope}
                </li>
              ))}
            </ul>
            <p className="mt-1">
              A half-field pass at double rate burns only the worked half:
              unworked cells never contribute to the severity. Burned cells
              settle into the same season's quality, shown above once it closes.
            </p>
          </details>
        )}
        {zoneTools.length === 0 ? null : (
          <div className="flex flex-wrap gap-1.5">
            {zoneTools.map((action) => (
              <span
                key={action.id}
                className="flex flex-col items-start gap-0.5"
              >
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!action.available}
                  title={action.reason ?? action.description}
                  onClick={() => onOpenAction(action.id)}
                >
                  {action.label}
                </Button>
                {action.available || action.reason === undefined ? null : (
                  <span className="max-w-56 text-[10px] text-muted-foreground">
                    {action.reason}
                  </span>
                )}
              </span>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** One published forecast interval: low, likely and high. */
interface ForecastBand {
  readonly p10: number;
  readonly p50: number;
  readonly p90: number;
}

/** One field's environment readout, every value mirrored from the observation. */
export interface FieldEnvironmentRow {
  readonly fieldId: string;
  readonly dayLengthHours?: number;
  readonly soilWaterMm?: number;
  readonly fieldCapacityMm?: number;
  readonly wiltingPointMm?: number;
  readonly pondedMm?: number;
  readonly pondedModelled?: boolean;
  /** Saturation band word derived from the filled-pore-space reading. */
  readonly saturationBand?: string;
  readonly drainageRetainedFraction?: number;
  readonly drainageBasis?: string;
  readonly effectiveDrainageMmPerDay?: number;
  readonly tileCapacityMmPerDay?: number;
  /** Persisted setback distances used by manure and irrigation gates. */
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
  readonly seasonPrecipMm?: number;
  readonly seasonAnchorGapMm?: number;
  readonly soilTexture?: string;
  readonly compaction?: number;
  readonly deepCompaction?: number;
  readonly rootingDepthCm?: number;
  readonly residueKgHa?: number;
  /** Published tillage policy for the field, when one is set. */
  readonly tillageSystem?: string;
  readonly strawFate?: string;
  /** Reported erosion loss on this field, kg/ha. */
  readonly soilLostKgHa?: number;
  /** Persisted herbicide carryover 0..1 with its band word and decay horizon. */
  readonly herbicideCarryover?: number;
  readonly herbicideCarryoverBand?: string;
  readonly herbicideDaysToSafe?: number;
  readonly herbicideLastSprayDay?: number;
  readonly herbicideDaysSinceSpray?: number;
  readonly infiltrationCapacityMmPerHour?: number;
  /** Saturated flow rate derived from the soil texture class. */
  readonly hydraulicConductivityMmPerHour?: number;
  readonly microclimate?: {
    readonly relativeElevationM?: number;
    readonly frostPocketOffsetC?: number;
    readonly drydownRatePctPerDay?: number;
    readonly hailRiskMultiplier?: number;
    readonly explicit: boolean;
  };
  readonly hailDamagePct?: number;
  readonly hailDamageBand?: string;
  readonly hailReplantRecommended?: boolean;
  /** Engine harvest quality value factor and the haircut it implies, in percent. */
  readonly qualityValueFactor?: number;
  readonly qualityHaircutPct?: number;
  readonly trafficable?: boolean;
  readonly trafficabilityReason?: string;
  /** Catalogue harvest window for the standing crop, when the engine publishes one. */
  readonly harvestWindow?: {
    readonly kind: string;
    readonly startMonth: number;
    readonly startDay: number;
    readonly endMonth: number;
    readonly endDay: number;
  };
  /** Settlement shatter-loss share (percent) from the harvest explain block. */
  readonly shatterRiskPct?: number;
  /** Producing helper behind the shatter risk, for the detail line. */
  readonly shatterRiskBasis?: string;
  /** Latest purchased imagery reading, freshness and advice. */
  readonly imagery?: {
    readonly orderId: string;
    readonly productId: string;
    readonly confidence: number;
    readonly fresh: boolean;
    readonly daysToExpiry: number;
    readonly validUntilDay: number;
    readonly nitrogenFactor: number;
    readonly irrigationFactor: number;
    readonly enablingTool?: string;
  };
  /** Live pre-harvest interval clock from the last completed spray. */
  readonly phiClock?: {
    readonly productId: string;
    readonly phiDays: number;
    readonly opensYearIndex: number;
    readonly opensDay: number;
    readonly opensInDays: number;
  };
  /** Sensor-informed irrigation advice the engine publishes for the field. */
  readonly irrigationAdvice?: {
    readonly advisedMm: number;
    readonly uncappedDeficitMm: number;
    readonly observedMoistureMm: number;
    readonly confidencePct: number;
    readonly sensorDerived: boolean;
    readonly sensorCount: number;
  };
  /** Grid LOD downgrade the engine published for this field's live raster. */
  readonly lodDegraded?: boolean;
  readonly lodWarning?: string;
  readonly lodPhase?: string;
  readonly spreadWarnings?: readonly string[];
  readonly sprayStop?: {
    readonly workWindowStatus: string;
    readonly workWindowCode: string;
    readonly windGate?: {
      readonly capMs: number;
      readonly nowMs: number;
      readonly headroomMs: number;
      readonly exceeded: boolean;
      readonly basis?: string;
    };
    readonly driftCode?: string;
    readonly driftRisk?: number;
    readonly driftTolerance?: number;
    readonly driftBand?: {
      readonly band: 'low' | 'moderate' | 'high';
      readonly requiredBufferM: number;
    };
    readonly enablingTool?: string;
    readonly forecast?: {
      readonly targetDay: number;
      readonly tMinC?: ForecastBand;
      readonly tMaxC?: ForecastBand;
      readonly windMs?: ForecastBand;
      readonly precipMm?: ForecastBand;
    };
  };
}

/** Reads the per-field environment block; missing keys stay undefined. */
export function fieldEnvironmentRows(
  context: TurnContext,
): FieldEnvironmentRow[] {
  return context.fields.map((raw, index) => {
    const row = asRecord(raw);
    const fieldId =
      typeof row['id'] === 'string'
        ? row['id']
        : typeof row['fieldId'] === 'string'
          ? row['fieldId']
          : `field-${index + 1}`;
    const number = (key: string): number | undefined => {
      const value = row[key];
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : undefined;
    };
    const text = (key: string): string | undefined => {
      const value = row[key];
      return typeof value === 'string' && value.length > 0 ? value : undefined;
    };
    const retention = asRecord(row['drainageRetention']);
    const micro = asRecord(row['microclimate']);
    const retained = retention['fraction'];
    const phiRaw = asRecord(row['phiClock']);
    const phiClock =
      typeof phiRaw['productId'] === 'string' &&
      typeof phiRaw['phiDays'] === 'number' &&
      typeof phiRaw['opensInDays'] === 'number' &&
      typeof phiRaw['opensDay'] === 'number'
        ? {
            productId: phiRaw['productId'],
            phiDays: phiRaw['phiDays'],
            opensYearIndex:
              typeof phiRaw['opensYearIndex'] === 'number'
                ? phiRaw['opensYearIndex']
                : 0,
            opensDay: phiRaw['opensDay'],
            opensInDays: phiRaw['opensInDays'],
          }
        : undefined;
    const adviceRaw = asRecord(row['irrigationAdvice']);
    const lod = context.spatial?.fields.find(
      (entry) => entry.fieldId === fieldId,
    );
    const irrigationAdvice =
      typeof adviceRaw['advisedMm'] === 'number' &&
      typeof adviceRaw['confidencePct'] === 'number'
        ? {
            advisedMm: adviceRaw['advisedMm'],
            uncappedDeficitMm:
              typeof adviceRaw['uncappedDeficitMm'] === 'number'
                ? adviceRaw['uncappedDeficitMm']
                : 0,
            observedMoistureMm:
              typeof adviceRaw['observedMoistureMm'] === 'number'
                ? adviceRaw['observedMoistureMm']
                : 0,
            confidencePct: adviceRaw['confidencePct'],
            sensorDerived: adviceRaw['sensorDerived'] === true,
            sensorCount:
              typeof adviceRaw['sensorCount'] === 'number'
                ? adviceRaw['sensorCount']
                : 0,
          }
        : undefined;
    const microNumber = (key: string): number | undefined => {
      const value = micro[key];
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : undefined;
    };
    const elevation = microNumber('relativeElevationM');
    const frost = microNumber('frostPocketOffsetC');
    const drydown = microNumber('drydownRatePctPerDay');
    const hail = microNumber('hailRiskMultiplier');
    const persistedPonded = number('pondedMm');
    const modelledPonded = number('pondDepthMm');
    const pondedMm = persistedPonded ?? modelledPonded;
    const spray = asRecord(row['sprayStop']);
    const sprayText = (key: string): string | undefined => {
      const value = spray[key];
      return typeof value === 'string' && value.length > 0 ? value : undefined;
    };
    const drift = asRecord(spray['driftDecision']);
    const driftBand = asRecord(spray['driftBand']);
    const driftBandWord = driftBand['band'];
    const forecast = asRecord(spray['forecastBand']);
    const windGateRecord = asRecord(spray['windGate']);
    const windGate =
      typeof windGateRecord['capMs'] === 'number' &&
      typeof windGateRecord['nowMs'] === 'number' &&
      typeof windGateRecord['headroomMs'] === 'number' &&
      typeof windGateRecord['exceeded'] === 'boolean'
        ? {
            capMs: windGateRecord['capMs'],
            nowMs: windGateRecord['nowMs'],
            headroomMs: windGateRecord['headroomMs'],
            exceeded: windGateRecord['exceeded'],
            ...(typeof windGateRecord['basis'] === 'string'
              ? { basis: windGateRecord['basis'] }
              : {}),
          }
        : undefined;
    const band = (key: string): ForecastBand | undefined => {
      const raw = asRecord(forecast[key]);
      return typeof raw['p10'] === 'number' &&
        typeof raw['p50'] === 'number' &&
        typeof raw['p90'] === 'number'
        ? { p10: raw['p10'], p50: raw['p50'], p90: raw['p90'] }
        : undefined;
    };
    const forecastTargetDay =
      typeof forecast['targetDay'] === 'number'
        ? forecast['targetDay']
        : undefined;
    const tMinBand = band('tMinC');
    const tMaxBand = band('tMaxC');
    const windBand = band('windMs');
    const precipBand = band('precipMm');
    const forecastBand =
      forecastTargetDay === undefined
        ? undefined
        : {
            targetDay: forecastTargetDay,
            ...(tMinBand === undefined ? {} : { tMinC: tMinBand }),
            ...(tMaxBand === undefined ? {} : { tMaxC: tMaxBand }),
            ...(windBand === undefined ? {} : { windMs: windBand }),
            ...(precipBand === undefined ? {} : { precipMm: precipBand }),
          };
    const sprayStop =
      sprayText('workWindowStatus') === undefined
        ? undefined
        : {
            workWindowStatus: sprayText('workWindowStatus') as string,
            workWindowCode: sprayText('workWindowCode') ?? 'not published',
            ...(windGate === undefined ? {} : { windGate }),
            ...(typeof drift['code'] !== 'string'
              ? {}
              : { driftCode: drift['code'] }),
            ...(typeof drift['risk'] !== 'number'
              ? {}
              : { driftRisk: drift['risk'] }),
            ...(typeof drift['tolerance'] !== 'number'
              ? {}
              : { driftTolerance: drift['tolerance'] }),
            ...(driftBandWord === 'low' ||
            driftBandWord === 'moderate' ||
            driftBandWord === 'high'
              ? {
                  driftBand: {
                    band: driftBandWord,
                    requiredBufferM:
                      typeof driftBand['requiredBufferM'] === 'number'
                        ? driftBand['requiredBufferM']
                        : 0,
                  },
                }
              : {}),
            ...(sprayText('enablingTool') === undefined
              ? {}
              : { enablingTool: sprayText('enablingTool') }),
            ...(forecastBand === undefined ? {} : { forecast: forecastBand }),
          };
    const harvestRaw = asRecord(row['harvestWindow']);
    const harvestWindow =
      typeof harvestRaw['startMonth'] === 'number' &&
      typeof harvestRaw['startDay'] === 'number' &&
      typeof harvestRaw['endMonth'] === 'number' &&
      typeof harvestRaw['endDay'] === 'number'
        ? {
            kind:
              typeof harvestRaw['kind'] === 'string'
                ? harvestRaw['kind']
                : 'date_range',
            startMonth: harvestRaw['startMonth'],
            startDay: harvestRaw['startDay'],
            endMonth: harvestRaw['endMonth'],
            endDay: harvestRaw['endDay'],
          }
        : undefined;
    const explain = asRecord(row['explain']);
    const harvestHaircut = asRecord(explain['harvestHaircut']);
    const qualityValueFactor =
      typeof harvestHaircut['valueFactor'] === 'number' &&
      Number.isFinite(harvestHaircut['valueFactor'])
        ? harvestHaircut['valueFactor']
        : undefined;
    const qualityHaircutPct =
      typeof harvestHaircut['haircutPct'] === 'number' &&
      Number.isFinite(harvestHaircut['haircutPct'])
        ? harvestHaircut['haircutPct']
        : undefined;
    const limiters = Array.isArray(explain['yieldLimiters'])
      ? explain['yieldLimiters']
      : [];
    const shatter = limiters
      .map(asRecord)
      .find((entry) => entry['factor'] === 'shatter-loss');
    const shatterRiskPct =
      typeof shatter?.['magnitudePct'] === 'number'
        ? shatter['magnitudePct']
        : undefined;
    const shatterRiskBasis =
      typeof shatter?.['source'] === 'string' ? shatter['source'] : undefined;
    return {
      fieldId,
      ...(number('herbicideCarryover') === undefined
        ? {}
        : { herbicideCarryover: number('herbicideCarryover') }),
      ...(text('herbicideCarryoverBand') === undefined
        ? {}
        : { herbicideCarryoverBand: text('herbicideCarryoverBand') }),
      ...(number('herbicideDaysToSafe') === undefined
        ? {}
        : { herbicideDaysToSafe: number('herbicideDaysToSafe') }),
      ...(number('herbicideLastSprayDay') === undefined
        ? {}
        : { herbicideLastSprayDay: number('herbicideLastSprayDay') }),
      ...(number('herbicideDaysSinceSpray') === undefined
        ? {}
        : { herbicideDaysSinceSpray: number('herbicideDaysSinceSpray') }),
      ...(harvestWindow === undefined ? {} : { harvestWindow }),
      ...(shatterRiskPct === undefined ? {} : { shatterRiskPct }),
      ...(shatterRiskBasis === undefined ? {} : { shatterRiskBasis }),
      ...(number('dayLengthHours') === undefined
        ? {}
        : { dayLengthHours: number('dayLengthHours') }),
      ...(number('soilWaterMm') === undefined
        ? {}
        : { soilWaterMm: number('soilWaterMm') }),
      ...(number('fieldCapacityMm') === undefined
        ? {}
        : { fieldCapacityMm: number('fieldCapacityMm') }),
      ...(number('wiltingPointMm') === undefined
        ? {}
        : { wiltingPointMm: number('wiltingPointMm') }),
      ...(pondedMm === undefined ? {} : { pondedMm }),
      ...(text('saturationBand') === undefined
        ? {}
        : { saturationBand: text('saturationBand') }),
      ...(persistedPonded !== undefined
        ? {}
        : modelledPonded === undefined
          ? {}
          : { pondedModelled: true }),
      ...(typeof retained !== 'number'
        ? {}
        : { drainageRetainedFraction: retained }),
      ...(typeof retention['basis'] !== 'string'
        ? {}
        : { drainageBasis: retention['basis'] }),
      ...(number('effectiveDrainageMmPerDay') === undefined
        ? {}
        : { effectiveDrainageMmPerDay: number('effectiveDrainageMmPerDay') }),
      ...(number('tileCapacityMmPerDay') === undefined
        ? {}
        : { tileCapacityMmPerDay: number('tileCapacityMmPerDay') }),
      ...(number('distanceToWaterM') === undefined
        ? {}
        : { distanceToWaterM: number('distanceToWaterM') }),
      ...(number('distanceToWellM') === undefined
        ? {}
        : { distanceToWellM: number('distanceToWellM') }),
      ...(number('distanceToHouseM') === undefined
        ? {}
        : { distanceToHouseM: number('distanceToHouseM') }),
      ...(number('seasonPrecipMm') === undefined
        ? {}
        : { seasonPrecipMm: number('seasonPrecipMm') }),
      ...(number('seasonAnchorGapMm') === undefined
        ? {}
        : { seasonAnchorGapMm: number('seasonAnchorGapMm') }),
      ...(text('soilTexture') === undefined
        ? {}
        : { soilTexture: text('soilTexture') }),
      ...(number('compaction') === undefined
        ? {}
        : { compaction: number('compaction') }),
      ...(number('deepCompaction') === undefined
        ? {}
        : { deepCompaction: number('deepCompaction') }),
      ...(number('rootingDepthCm') === undefined
        ? {}
        : { rootingDepthCm: number('rootingDepthCm') }),
      ...(number('residueKgHa') === undefined
        ? {}
        : { residueKgHa: number('residueKgHa') }),
      ...(text('tillageSystem') === undefined
        ? {}
        : { tillageSystem: text('tillageSystem') }),
      ...(text('strawFate') === undefined
        ? {}
        : { strawFate: text('strawFate') }),
      ...(number('soilLostKgHa') === undefined
        ? {}
        : { soilLostKgHa: number('soilLostKgHa') }),
      ...(number('infiltrationCapacityMmPerHour') === undefined
        ? {}
        : {
            infiltrationCapacityMmPerHour: number(
              'infiltrationCapacityMmPerHour',
            ),
          }),
      ...(number('hydraulicConductivityMmPerHour') === undefined
        ? {}
        : {
            hydraulicConductivityMmPerHour: number(
              'hydraulicConductivityMmPerHour',
            ),
          }),
      ...(elevation === undefined &&
      frost === undefined &&
      drydown === undefined &&
      hail === undefined
        ? {}
        : {
            microclimate: {
              ...(elevation === undefined
                ? {}
                : { relativeElevationM: elevation }),
              ...(frost === undefined ? {} : { frostPocketOffsetC: frost }),
              ...(drydown === undefined
                ? {}
                : { drydownRatePctPerDay: drydown }),
              ...(hail === undefined ? {} : { hailRiskMultiplier: hail }),
              explicit: micro['explicit'] === true,
            },
          }),
      ...(number('hailDamagePct') === undefined
        ? {}
        : { hailDamagePct: number('hailDamagePct') }),
      ...(text('hailDamageBand') === undefined
        ? {}
        : { hailDamageBand: text('hailDamageBand') }),
      ...(row['hailReplantRecommended'] === true
        ? { hailReplantRecommended: true }
        : {}),
      ...(qualityValueFactor === undefined ? {} : { qualityValueFactor }),
      ...(qualityHaircutPct === undefined ? {} : { qualityHaircutPct }),
      ...(typeof row['trafficable'] === 'boolean'
        ? { trafficable: row['trafficable'] as boolean }
        : {}),
      ...(text('trafficabilityReason') === undefined
        ? {}
        : { trafficabilityReason: text('trafficabilityReason') }),
      ...(() => {
        const imagery = asRecord(row['imagery']);
        const orderId = imagery['orderId'];
        const productId = imagery['productId'];
        if (typeof orderId !== 'string' || typeof productId !== 'string') {
          return {};
        }
        const numOr = (key: string, fallback: number): number =>
          typeof imagery[key] === 'number' ? imagery[key] : fallback;
        return {
          imagery: {
            orderId,
            productId,
            confidence: numOr('confidence', 0),
            fresh: imagery['fresh'] === true,
            daysToExpiry: numOr('daysToExpiry', 0),
            validUntilDay: numOr('validUntilDay', 0),
            nitrogenFactor: numOr('nitrogenFactor', 1),
            irrigationFactor: numOr('irrigationFactor', 1),
            ...(typeof imagery['enablingTool'] === 'string'
              ? { enablingTool: imagery['enablingTool'] }
              : {}),
          },
        };
      })(),
      ...(phiClock === undefined ? {} : { phiClock }),
      ...(irrigationAdvice === undefined ? {} : { irrigationAdvice }),
      ...(lod?.lodDegraded === undefined
        ? {}
        : { lodDegraded: lod.lodDegraded }),
      ...(lod?.lodWarning === undefined ? {} : { lodWarning: lod.lodWarning }),
      ...(lod?.lodPhase === undefined ? {} : { lodPhase: lod.lodPhase }),
      ...(sprayStop === undefined ? {} : { sprayStop }),
      ...(spreadWindow(row).length === 0
        ? {}
        : { spreadWarnings: spreadWindow(row) }),
    };
  });
}

const ENV_ROW = 'text-[11px] text-muted-foreground';

function forecastBandText(band: ForecastBand, unit: string): string {
  return `${band.p10}–${band.p90}${unit} (likely ${band.p50}${unit})`;
}

/**
 * Field water and microclimate board: soil-water band, ponding, drainage
 * retention, season rain against the regional normal and the microclimate
 * profile, one compact block per field. Purpose: the field water decision
 * surface; it never computes a threshold the engine owns.
 */
export function FieldEnvironmentBoard({ context }: { context: TurnContext }) {
  const allRows = fieldEnvironmentRows(context);
  const certifiedApplicators = (context.workers ?? [])
    .filter(
      (worker) =>
        worker.injured !== true &&
        worker.ill !== true &&
        ((worker.certifications ?? []).includes('sprayer_applicator') ||
          worker.certificationExempt === true),
    )
    .map((worker) => worker.name ?? worker.workerId ?? 'worker');
  const [showAllFields, setShowAllFields] = useState(false);
  const rows = showAllFields ? allRows : allRows.slice(0, 6);
  if (rows.length === 0) return null;
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Field environment</h3>
          <p className="text-xs text-muted-foreground">
            Water band, ponding, drainage and microclimate per field.
          </p>
        </div>
        {(() => {
          const week = context.weather.days.slice(0, 7);
          if (week.length === 0) return null;
          const firstFrost = week.findIndex(
            (day) => day.tMinC !== undefined && day.tMinC <= 0,
          );
          const missing = week.some((day) => day.tMinC === undefined);
          return (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
              <span>7-day lows:</span>
              {week.map((day) => (
                <span
                  key={day.offset}
                  className={
                    day.tMinC !== undefined && day.tMinC <= 0
                      ? 'text-destructive'
                      : ''
                  }
                >
                  {day.offset === 0 ? 'today' : `+${day.offset}d`}{' '}
                  {day.tMinC === undefined
                    ? 'not published'
                    : `${day.tMinC} °C`}
                </span>
              ))}
              <span>
                ·{' '}
                {firstFrost >= 0
                  ? `frost possible in ${firstFrost} day${firstFrost === 1 ? '' : 's'} - cover or harvest sensitive crops`
                  : missing
                    ? 'frost cannot be ruled out - some days are not published'
                    : 'no frost in the published 7-day forecast'}
              </span>
            </p>
          );
        })()}
        <div className="grid gap-2 md:grid-cols-2">
          {rows.map((row) => {
            const fieldLabel = fieldEntityLabel({ fieldId: row.fieldId });
            return (
              <section
                key={row.fieldId}
                aria-label={`Field environment for ${fieldLabel}`}
                className="space-y-1 rounded border p-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold">{fieldLabel}</span>
                  {row.soilTexture === undefined ? null : (
                    <Badge variant="outline">{row.soilTexture}</Badge>
                  )}
                  {row.trafficable === false ? (
                    <Badge variant="destructive" className="ml-auto">
                      not trafficable
                    </Badge>
                  ) : row.trafficable === true ? (
                    <Badge variant="secondary" className="ml-auto">
                      trafficable
                    </Badge>
                  ) : null}
                </div>
                {row.dayLengthHours === undefined ? null : (
                  <p className={ENV_ROW}>
                    Day length{' '}
                    {Math.round(row.dayLengthHours * 10) / 10} h today.
                  </p>
                )}
                {row.harvestWindow === undefined ? null : (
                  <p className={ENV_ROW}>
                    Harvest window{' '}
                    {row.harvestWindow.startMonth}/{row.harvestWindow.startDay}{' '}
                    to {row.harvestWindow.endMonth}/{row.harvestWindow.endDay}
                    {row.harvestWindow.kind === 'date_range'
                      ? ' (date range)'
                      : ` (${row.harvestWindow.kind.replaceAll('_', ' ')})`}
                    .
                  </p>
                )}
                {row.shatterRiskPct === undefined ? null : (
                  <p className={ENV_ROW}>
                    Shatter risk {row.shatterRiskPct}% of yield
                    {row.shatterRiskBasis === undefined
                      ? ''
                      : ` - ${row.shatterRiskBasis}`}
                    .
                  </p>
                )}
                {row.imagery === undefined ? null : (
                  <p className={ENV_ROW}>
                    Imagery ({row.imagery.productId}): confidence{' '}
                    {Math.round(row.imagery.confidence * 100)}% ·{' '}
                    {row.imagery.fresh
                      ? `valid ${row.imagery.daysToExpiry} more day(s)`
                      : 'reading expired'}{' '}
                    · N ×{row.imagery.nitrogenFactor} · water ×
                    {row.imagery.irrigationFactor}.
                  </p>
                )}
                {row.soilWaterMm === undefined ? (
                  <p className={ENV_ROW}>Soil water not published.</p>
                ) : (
                  <MetricGauge
                    label="Soil water"
                    value={Math.round(row.soilWaterMm * 10) / 10}
                    max={Math.max(
                      1,
                      Math.round(row.fieldCapacityMm ?? row.soilWaterMm),
                    )}
                    unit=" mm"
                    {...(row.wiltingPointMm === undefined
                      ? {}
                      : { min: Math.round(row.wiltingPointMm) })}
                    {...(row.fieldCapacityMm === undefined
                      ? {}
                      : { target: Math.round(row.fieldCapacityMm) })}
                  />
                )}
                <p className={ENV_ROW}>
                  {row.fieldCapacityMm === undefined ||
                  row.wiltingPointMm === undefined
                    ? 'Field capacity / wilting point not published.'
                    : `Field capacity ${Math.round(row.fieldCapacityMm)} mm · wilting point ${Math.round(row.wiltingPointMm)} mm.`}
                </p>
                {row.compaction === undefined &&
                row.deepCompaction === undefined &&
                row.rootingDepthCm === undefined &&
                row.residueKgHa === undefined &&
                row.infiltrationCapacityMmPerHour === undefined &&
                row.hydraulicConductivityMmPerHour === undefined ? (
                  <p className={ENV_ROW}>Soil structure not published.</p>
                ) : (
                  <p className={ENV_ROW}>
                    Soil structure:{' '}
                    {[
                      row.compaction === undefined
                        ? undefined
                        : `topsoil compaction ${Math.round(row.compaction * 100)}%`,
                      row.deepCompaction === undefined
                        ? undefined
                        : `deep compaction ${Math.round(row.deepCompaction * 100)}%`,
                      row.rootingDepthCm === undefined
                        ? undefined
                        : `rooting depth ${row.rootingDepthCm} cm`,
                      row.residueKgHa === undefined
                        ? undefined
                        : `residue ${Math.round(row.residueKgHa)} kg/ha`,
                      row.infiltrationCapacityMmPerHour === undefined
                        ? undefined
                        : `infiltration ${row.infiltrationCapacityMmPerHour} mm/h`,
                      row.hydraulicConductivityMmPerHour === undefined
                        ? undefined
                        : `saturated flow ${row.hydraulicConductivityMmPerHour} mm/h`,
                    ]
                      .filter(isDefined)
                      .join(' · ')}
                    . Compaction caps how deep roots and water can go; residue
                    feeds organic matter, which speeds herbicide carryover
                    decay.
                  </p>
                )}
                {row.tillageSystem === undefined &&
                row.strawFate === undefined ? null : (
                  <p className={ENV_ROW}>
                    Tillage policy: {row.tillageSystem ?? 'not published'}
                    {row.strawFate === undefined
                      ? ''
                      : ` · straw fate ${row.strawFate.replace(/_/g, ' ')}`}
                    .
                  </p>
                )}
                {row.soilLostKgHa === undefined ? null : (
                  <p className={ENV_ROW}>
                    Erosion loss: {Math.round(row.soilLostKgHa)} kg/ha of
                    topsoil reported for this field.
                  </p>
                )}
                {row.herbicideCarryover === undefined ? null : (
                  <div className="space-y-1">
                    <MetricGauge
                      label="Herbicide carryover"
                      value={Math.round(row.herbicideCarryover * 100)}
                      max={100}
                      unit="%"
                    />
                    <p className={ENV_ROW}>
                      Carryover{' '}
                      {row.herbicideCarryoverBand ?? 'band not published'}
                      {row.herbicideDaysToSafe === undefined
                        ? ''
                        : ` · safe for a following crop in ${row.herbicideDaysToSafe} day(s)`}
                      {row.herbicideLastSprayDay === undefined
                        ? ''
                        : ` · last spray day ${row.herbicideLastSprayDay}${row.herbicideDaysSinceSpray === undefined ? '' : ` (${row.herbicideDaysSinceSpray} day(s) ago)`}`}
                      .
                    </p>
                  </div>
                )}
                {row.soilTexture === undefined ? null : (
                  <p className={ENV_ROW}>
                    {row.soilTexture} texture sets the soil&apos;s hydraulics:
                    infiltration{' '}
                    {row.infiltrationCapacityMmPerHour === undefined
                      ? 'not published'
                      : `${row.infiltrationCapacityMmPerHour} mm/h`}
                    , saturated flow{' '}
                    {row.hydraulicConductivityMmPerHour === undefined
                      ? 'not published'
                      : `${row.hydraulicConductivityMmPerHour} mm/h`}
                    , field capacity{' '}
                    {row.fieldCapacityMm === undefined
                      ? 'not published'
                      : `${Math.round(row.fieldCapacityMm)} mm`}{' '}
                    and wilting point{' '}
                    {row.wiltingPointMm === undefined
                      ? 'not published'
                      : `${Math.round(row.wiltingPointMm)} mm`}
                    . A sandier class accepts water faster but holds less; a
                    clayier one holds more and drains slower.
                  </p>
                )}
                {row.saturationBand === undefined ? null : (
                  <p className={ENV_ROW}>
                    Saturation band: {row.saturationBand}.
                  </p>
                )}
                <p className={ENV_ROW}>
                  {row.pondedMm === undefined || row.pondedMm <= 0
                    ? 'No ponding reported.'
                    : `${row.pondedModelled === true ? 'Modelled' : 'Recorded'} ponding ${row.pondedMm} mm.`}
                </p>
                <p className={ENV_ROW}>
                  {row.drainageRetainedFraction === undefined
                    ? 'Drainage retention not reported.'
                    : `Drainage retained ${Math.round(
                        row.drainageRetainedFraction * 100,
                      )}% of the day's water${row.drainageBasis === undefined ? '' : ` - ${row.drainageBasis}`}. Retention is what a controlled outlet holds back; it lowers the water table but leaves compaction already in the soil.`}
                </p>
                {row.effectiveDrainageMmPerDay === undefined ? null : (
                  <p className={ENV_ROW}>
                    Drainage rate {row.effectiveDrainageMmPerDay} mm/day
                    {row.tileCapacityMmPerDay === undefined
                      ? ''
                      : ` · tile design capacity ${row.tileCapacityMmPerDay} mm/day`}
                    .
                  </p>
                )}
                {row.distanceToWaterM === undefined &&
                row.distanceToWellM === undefined &&
                row.distanceToHouseM === undefined ? null : (
                  <p className={ENV_ROW}>
                    Setbacks:{' '}
                    {[
                      row.distanceToWaterM === undefined
                        ? undefined
                        : `water ${row.distanceToWaterM} m`,
                      row.distanceToWellM === undefined
                        ? undefined
                        : `well ${row.distanceToWellM} m`,
                      row.distanceToHouseM === undefined
                        ? undefined
                        : `house ${row.distanceToHouseM} m`,
                    ]
                      .filter(isDefined)
                      .join(' · ')}
                    . These distances trigger the irrigation and manure water
                    setback checks.
                  </p>
                )}
                <p className={ENV_ROW}>
                  {row.seasonPrecipMm === undefined
                    ? 'Season rain not reported.'
                    : `Season rain ${Math.round(row.seasonPrecipMm * 10) / 10} mm${
                        row.seasonAnchorGapMm === undefined
                          ? ''
                          : row.seasonAnchorGapMm >= 0
                            ? ` · ${Math.round(row.seasonAnchorGapMm * 10) / 10} mm ahead of the regional normal`
                            : ` · ${Math.round(-row.seasonAnchorGapMm * 10) / 10} mm behind the regional normal`
                      }${
                        row.seasonAnchorGapMm === undefined
                          ? ''
                          : ' (estimate against a regional average, not a forecast)'
                      }.`}
                </p>
                {row.microclimate === undefined ? (
                  <p className={ENV_ROW}>Microclimate profile not published.</p>
                ) : (
                  <p className={ENV_ROW}>
                    Microclimate{row.microclimate.explicit ? ' (explicit)' : ''}
                    :{' '}
                    {[
                      row.microclimate.relativeElevationM === undefined
                        ? undefined
                        : `elevation ${row.microclimate.relativeElevationM} m`,
                      row.microclimate.frostPocketOffsetC === undefined
                        ? undefined
                        : `frost pocket ${row.microclimate.frostPocketOffsetC} °C`,
                      row.microclimate.drydownRatePctPerDay === undefined
                        ? undefined
                        : `drydown ${row.microclimate.drydownRatePctPerDay}%/day`,
                      row.microclimate.hailRiskMultiplier === undefined
                        ? undefined
                        : `hail ×${row.microclimate.hailRiskMultiplier}`,
                    ]
                      .filter(isDefined)
                      .join(' · ') || 'no values published'}
                    . Elevation and the frost pocket shift this field&apos;s low
                    temperature; drydown is how fast it dries; hail multiplies
                    storm loss.
                  </p>
                )}
                {row.hailDamagePct === undefined ? null : (
                  <p className={ENV_ROW}>
                    Hail damage{' '}
                    {Math.round(row.hailDamagePct * 100)}%
                    {row.hailDamageBand === undefined
                      ? ''
                      : ` · ${row.hailDamageBand}`}
                    {row.hailReplantRecommended === true
                      ? ' · replant recommended'
                      : ''}
                  </p>
                )}
                {row.qualityValueFactor === undefined ? null : (
                  <p className={ENV_ROW}>
                    Harvest quality factor ×{row.qualityValueFactor}
                    {row.qualityHaircutPct === undefined
                      ? ''
                      : ` (${row.qualityHaircutPct}% haircut)`}
                    . Above 1 is an estimate, not a promise.
                  </p>
                )}
                {row.trafficabilityReason === undefined ? null : (
                  <p className="text-[11px] text-destructive">
                    {row.trafficabilityReason}
                  </p>
                )}
                {row.phiClock === undefined ? null : (
                  <p className={ENV_ROW}>
                    Pre-harvest interval: {row.phiClock.productId} (a{' '}
                    {row.phiClock.phiDays}-day PHI) keeps harvest shut until
                    day {row.phiClock.opensDay} — opens in{' '}
                    {row.phiClock.opensInDays} day
                    {row.phiClock.opensInDays === 1 ? '' : 's'}.
                  </p>
                )}
                {row.irrigationAdvice === undefined ? null : (
                  <p className={ENV_ROW}>
                    Irrigation advice:{' '}
                    {row.irrigationAdvice.advisedMm} mm suggested (
                    {row.irrigationAdvice.uncappedDeficitMm} mm deficit),
                    confidence {row.irrigationAdvice.confidencePct}% ·{' '}
                    {row.irrigationAdvice.sensorDerived
                      ? `sensor-derived (${row.irrigationAdvice.sensorCount} live sensor${row.irrigationAdvice.sensorCount === 1 ? '' : 's'})`
                      : 'modelled, no live soil sensor'}.
                  </p>
                )}
                {row.lodDegraded === true ? (
                  <p className="text-[11px] text-warning">
                    Grid telemetry downgraded
                    {row.lodWarning === undefined
                      ? ''
                      : `: ${row.lodWarning}`}
                    {row.lodPhase === undefined
                      ? ''
                      : ` (decided in the ${row.lodPhase} pass)`}
                    .
                  </p>
                ) : null}
                {row.spreadWarnings === undefined ? null : (
                  <p className="text-[11px] text-warning">
                    {row.spreadWarnings.join(' ')}
                  </p>
                )}
                {row.sprayStop === undefined ? (
                  <p className={ENV_ROW}>Spray stop not reported.</p>
                ) : (
                  <div className={ENV_ROW}>
                    <p>
                      Spray window: {row.sprayStop.workWindowStatus} -{' '}
                      {explainCode(row.sprayStop.workWindowCode)}
                    </p>
                    {row.sprayStop.windGate === undefined ? null : (
                      <p>
                        Wind cap: {row.sprayStop.windGate.capMs} m/s · now{' '}
                        {row.sprayStop.windGate.nowMs} m/s ·{' '}
                        {row.sprayStop.windGate.exceeded
                          ? 'over the cap'
                          : `${row.sprayStop.windGate.headroomMs} m/s headroom`}
                        {row.sprayStop.windGate.basis === undefined
                          ? ''
                          : ` (${row.sprayStop.windGate.basis})`}
                        .
                      </p>
                    )}
                    <p
                      className={`text-[11px] ${
                        certifiedApplicators.length === 0
                          ? 'text-destructive'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {certifiedApplicators.length === 0
                        ? 'No certified spray applicator (sprayer_applicator) on the crew.'
                        : `Certified spray applicator: ${certifiedApplicators.join(', ')}.`}
                    </p>
                    {row.sprayStop.driftCode === undefined ? null : (
                      <p>
                        Drift: {explainCode(row.sprayStop.driftCode)}
                        {row.sprayStop.driftRisk === undefined
                          ? ''
                          : ` Risk ${Math.round(row.sprayStop.driftRisk * 100)}%`}
                        {row.sprayStop.driftTolerance === undefined
                          ? ''
                          : ` against a ${Math.round(row.sprayStop.driftTolerance * 100)}% tolerance`}
                        .
                      </p>
                    )}
                    {row.sprayStop.driftBand === undefined ? null : (
                      <p>
                        Drift exposure: {row.sprayStop.driftBand.band}
                        {row.sprayStop.driftBand.band === 'low'
                          ? ' · clear to spray'
                          : row.sprayStop.driftBand.band === 'moderate'
                            ? ' · watch the wind'
                            : ' · hold'}
                        {row.sprayStop.driftBand.requiredBufferM > 0
                          ? ` · ${row.sprayStop.driftBand.requiredBufferM} m buffer required by the label`
                          : ''}
                        .
                      </p>
                    )}
                    {row.sprayStop.forecast === undefined ? null : (
                      <p>
                        Tomorrow (day {row.sprayStop.forecast.targetDay}):{' '}
                        {[
                          row.sprayStop.forecast.tMinC === undefined
                            ? undefined
                            : `low ${forecastBandText(row.sprayStop.forecast.tMinC, ' °C')}`,
                          row.sprayStop.forecast.tMaxC === undefined
                            ? undefined
                            : `high ${forecastBandText(row.sprayStop.forecast.tMaxC, ' °C')}`,
                          row.sprayStop.forecast.windMs === undefined
                            ? undefined
                            : `wind ${forecastBandText(row.sprayStop.forecast.windMs, ' m/s')}`,
                          row.sprayStop.forecast.precipMm === undefined
                            ? undefined
                            : `rain ${forecastBandText(row.sprayStop.forecast.precipMm, ' mm')}`,
                        ]
                          .filter(isDefined)
                          .join(' · ')}
                        . Advisory forecast, not a settlement input.
                      </p>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
        {allRows.length > 6 ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className={ENV_ROW}>
              Showing {rows.length} of {allRows.length} fields.
            </p>
            <Button
              size="sm"
              variant="ghost"
              className="min-h-11"
              onClick={() => setShowAllFields((value) => !value)}
            >
              {showAllFields ? 'Show fewer' : 'Show all'}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function FieldDayCloseReceipt({ context }: { context: TurnContext }) {
  const night = context.nightClose;
  if (night === undefined) return null;
  const harvests = night.harvestsYesterday ?? [];
  return (
    <Card size="sm">
      <CardContent className="space-y-1 text-xs">
        <h3 className="text-sm font-medium">
          Day close receipt · day {night.day}
        </h3>
        <p className="text-muted-foreground">
          {night.postingCount} posting(s) · net {money(night.netCents)} ·
          revenue {money(night.revenueCents)} · expenses{' '}
          {money(night.expensesCents)}
        </p>
        {harvests.length === 0 ? null : (
          <p>
            Harvested:{' '}
            {harvests
              .map(
                (entry) =>
                  `${titleCase(entry.cropId)} ${entry.bushels} bu on ${entry.acres} ac`,
              )
              .join(' · ')}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function FieldDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

  const fieldRows = context.fields.map(asRecord);
  const acresReported = fieldRows.flatMap((row) =>
    typeof row['acres'] === 'number' && Number.isFinite(row['acres'])
      ? [row['acres']]
      : [],
  );
  const acres = acresReported.reduce((sum, value) => sum + value, 0);
  const acresUnknown = fieldRows.length - acresReported.length;
  const cropIds = new Set<string>();
  for (const row of fieldRows) {
    const cropId = asRecord(row['crop'])['id'] ?? row['cropId'];
    if (typeof cropId === 'string') cropIds.add(cropId);
  }
  const planted = fieldRows.filter(
    (row) => typeof (asRecord(row['crop'])['id'] ?? row['cropId']) === 'string',
  ).length;
  const fallow = fieldRows.length - planted;

  const needle = query.trim().toLowerCase();
  const shown = context.records.filter(
    (record) =>
      FIELD_KIND.test(record.kind) &&
      (needle === '' ||
        record.id.toLowerCase().includes(needle) ||
        record.kind.toLowerCase().includes(needle) ||
        (record.label ?? '').toLowerCase().includes(needle)),
  );
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown)
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;

  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const recordFields = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const hints = agronomyHints(selected, context, liveMetrics);
  const wildlifeByField = new Map(
    wildlifeFieldChips(context.fields).map((chip) => [chip.fieldId, chip]),
  );
  const wildlifeChip =
    selected === undefined ? undefined : wildlifeByField.get(selected.id);
  const sensors = sensorRows(context.records, {
    yearIndex: context.session.yearIndex,
    day: context.session.day,
  });
  const selectedSensors =
    selected === undefined
      ? []
      : sensors.filter((row) => row.fieldId === selected.id);
  const farmWideSensors = sensors.filter((row) => row.fieldId === undefined);
  const expiredSensor = selectedSensors.some((row) => row.expired === true);
  const buySensor = actions.find((action) => action.toolName === 'buy_sensor');
  const sensorPrefill =
    selected === undefined || buySensor === undefined
      ? {}
      : buySensor.propertyKeys.includes('field_id')
        ? { field_id: selected.id }
        : buySensor.propertyKeys.includes('fieldId')
          ? { fieldId: selected.id }
          : {};
  const quickActions = actions
    .filter((action) =>
      FIELD_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);
  const fieldTerms = [
    'trafficable',
    'stand',
    'emergence',
    'gdd',
    'cover-crop',
    'residual',
    'harvest-window',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Field desk</h2>
          <p className="text-sm text-muted-foreground">
            Crops, paddocks, and soil across the farm.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatChip label="Fields" value={context.fields.length} />
          <StatChip
            label="Acres"
            value={
              acresUnknown === 0
                ? Math.round(acres * 10) / 10
                : `${Math.round(acres * 10) / 10} + ${acresUnknown} unknown`
            }
          />
          <StatChip label="Planted / fallow" value={`${planted} / ${fallow}`} />
          <StatChip label="Crops" value={cropIds.size} />
        </div>
      </div>

      {fieldTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {fieldTerms.map((term) => (
            <span
              key={term.id}
              className="rounded bg-muted px-1.5 py-0.5"
              title={term.definition}
            >
              {term.term}
            </span>
          ))}
        </p>
      )}

      <p className="text-[11px] text-muted-foreground">
        Planting receipt and planting log: not published by the engine - the
        desk reads the planted crop and stage from the field record instead.
      </p>

      <CompanionRibbon
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      <ZoneBoard
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      <GridTelemetryBoard
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      <LimeCard
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      <FieldEnvironmentBoard context={context} />

      <FieldDayCloseReceipt context={context} />

      <GreenhouseBoard
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      <NurseryCard context={context} onOpenAction={onOpenAction} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <h3 className="font-medium">Field records</h3>
            <Input
              aria-label="Search field records"
              placeholder="Search fields, paddocks, zones…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No field records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      {titleCase(kind)} ({entries.length})
                    </h4>
                    <div className="space-y-0.5">
                      {entries.map((record) => (
                        <button
                          key={`${record.kind}:${record.id}`}
                          type="button"
                          aria-pressed={isActive(record)}
                          onClick={() => setSelected(record)}
                          className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${isActive(record) ? 'bg-muted' : ''}`}
                        >
                          <span className="font-mono">{record.id}</span>
                          {record.label === undefined ? null : (
                            <span className="text-muted-foreground">
                              {record.label}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <h3 className="font-medium">Record details</h3>
            {selected === undefined ? (
              <p className="text-sm text-muted-foreground">
                Select a field, paddock, or zone on the left to see its details
                and agronomy hints.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    aria-label={`Copy id ${selected.id}`}
                    onClick={() =>
                      void navigator.clipboard?.writeText(selected.id)
                    }
                  >
                    Copy id
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className="text-xs text-muted-foreground">
                    {selected.detail}
                  </p>
                )}
                {wildlifeChip === undefined ? null : (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge
                      variant={wildlifeChip.stale ? 'destructive' : 'secondary'}
                    >
                      {wildlifeChip.stale ? 'Stale' : 'Fresh'} wildlife
                    </Badge>
                    <span>
                      Pressure{' '}
                      <span className="tabular-nums">
                        {wildlifeChip.pressure === null
                          ? 'not published'
                          : wildlifeChip.pressure}
                      </span>
                    </span>
                    {wildlifeChip.ageDays === null ? null : (
                      <span className="text-muted-foreground">
                        scouted {wildlifeChip.ageDays} day(s) ago
                      </span>
                    )}
                    {wildlifeChip.confidencePct === null ? null : (
                      <span className="text-muted-foreground">
                        confidence {wildlifeChip.confidencePct}%
                      </span>
                    )}
                    {wildlifeChip.birdDamagePct === undefined ? null : (
                      <span className="text-muted-foreground">
                        bird damage {wildlifeChip.birdDamagePct}%
                      </span>
                    )}
                  </div>
                )}
                <FieldList entries={recordFields} />
                <div>
                  <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Live status
                  </h4>
                  {liveMetrics.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No live values reported for this record.
                    </p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Agronomy
                    </h4>
                    <FieldList entries={hints} />
                  </div>
                )}
                {selected === undefined ||
                !/^fields?$|paddock|parcel/i.test(selected.kind) ? null : (
                  <div>
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Sensors
                    </h4>
                    {selectedSensors.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No sensor on this field. A probe narrows the moisture
                        band; a station covers the whole farm.
                      </p>
                    ) : (
                      <ul className="space-y-0.5 text-xs">
                        {selectedSensors.map((row) => (
                          <li
                            key={`${row.kind}:${row.id}`}
                            className="flex flex-wrap items-baseline gap-2 rounded border px-2 py-1"
                          >
                            <Badge variant="outline">
                              {titleCase(row.kind)}
                            </Badge>
                            {row.label === undefined ? null : (
                              <span>{row.label}</span>
                            )}
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {row.id}
                            </span>
                            <span className="text-muted-foreground">
                              {row.status ?? 'status not published'}
                            </span>
                            <span className="text-muted-foreground">
                              {row.lastRead === undefined
                                ? 'last read not published'
                                : `last read ${row.lastRead}`}
                            </span>
                            {row.noiseMultiplier === undefined ? null : (
                              <span className="tabular-nums text-muted-foreground">
                                noise ×{row.noiseMultiplier}
                              </span>
                            )}
                            {row.coverageAcres === undefined ? null : (
                              <span className="tabular-nums text-muted-foreground">
                                covers {row.coverageAcres} ac
                              </span>
                            )}
                            <span
                              className={`ml-auto tabular-nums ${
                                row.expired === true
                                  ? 'text-destructive'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {row.expired === true
                                ? 'expired - replace it; the scouting band is back to the farm estimate'
                                : row.daysLeft === undefined
                                  ? row.lifetimeDays === undefined
                                    ? 'expiry not published'
                                    : `${row.lifetimeDays} d life`
                                  : `${row.daysLeft} d left`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {farmWideSensors.length === 0 ? null : (
                      <p className="text-[11px] text-muted-foreground">
                        Farm-wide:{' '}
                        {farmWideSensors
                          .map(
                            (row) =>
                              `${row.kind}${row.expired === true ? ' (expired)' : ''}`,
                          )
                          .join(', ')}
                        . A farm-wide device covers every field.
                      </p>
                    )}
                    {buySensor === undefined ? null : (
                      <span className="mt-1 flex flex-col items-start gap-0.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!buySensor.available}
                          title={buySensor.reason ?? buySensor.description}
                          onClick={() =>
                            onOpenAction(buySensor.id, sensorPrefill)
                          }
                        >
                          {selectedSensors.length === 0
                            ? 'Buy a sensor for this field'
                            : expiredSensor
                              ? 'Replace the expired sensor'
                              : 'Add or replace a sensor'}
                        </Button>
                        {buySensor.available ||
                        buySensor.reason === undefined ? null : (
                          <span className="text-[10px] text-muted-foreground">
                            {buySensor.reason}
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Quick actions</h3>
          <div className="flex flex-wrap gap-1.5">
            {quickActions.map((action) => (
              <span
                key={action.id}
                className="flex flex-col items-start gap-0.5"
              >
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!action.available}
                  title={action.reason ?? action.description}
                  onClick={() =>
                    onOpenAction(action.id, prefillFor(action, selected))
                  }
                >
                  {action.label}
                </Button>
                {action.available || action.reason === undefined ? null : (
                  <span className="max-w-56 text-[10px] text-muted-foreground">
                    {action.reason}
                  </span>
                )}
              </span>
            ))}
            {quickActions.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No field actions are available right now.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
