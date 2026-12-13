import { useState } from 'react';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  binStrip,
  cropGuide,
  fieldHistoryRow,
  fieldStress,
  harvestReadiness,
  lossExplanations,
  rotationHint,
  type StressChip,
} from '@/game/crop-plan';
import { asRecord } from '@/game/format.ts';
import { attributeLosses, harvestLots } from '@/game/harvest-attribution';
import {
  amendmentSlots,
  labelChecks,
  nutrientGauges,
  phStatus,
  seedLots,
} from '@/game/input-plan';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import { CropSeasonWizard } from './crop-season-wizard';
import type { DeskProps } from './desk-types';
import { FieldPassPlanner } from './field-pass-planner';
import { FieldStandCard } from './field-stand-card';

const KIND = /crop|stand|variety|seed|rotation|field|zone|soil|perennial/i;
const TOOL =
  /crop|plant|seed|variety|rotation|till|soil|perennial|pasture|harvest/i;
const BOUNDS = [0.15, 0.5, 0.7, 0.95, 1] as const;
const HEAD =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Fact = { readonly label: string; readonly value: Scalar };
type Row = {
  readonly id: string;
  readonly raw: Record<string, unknown>;
  readonly cropId?: string;
  readonly stage?: string;
  readonly acres?: number;
  readonly gdd?: number;
};

function pick(
  r: Record<string, unknown>,
  keys: readonly string[],
): string | number | undefined {
  for (const key of keys) {
    const v = r[key];
    if (typeof v === 'string' && v.length > 0) return v;
    if (typeof v === 'number' && Number.isFinite(v)) return v;
  }
  return undefined;
}

function round(v: number): number {
  return Math.round(v * 10) / 10;
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const v = Math.round(value * 100) / 100;
  return /pct$/i.test(key) ? `${v}%` : String(v);
}

function fieldRows(context: TurnContext): Row[] {
  return context.fields.map((entry, index) => {
    const row = asRecord(entry);
    const stand = asRecord(row['crop']);
    const id = pick(row, ['fieldId', 'field_id', 'id']);
    const cropId =
      pick(stand, ['id', 'cropId']) ?? pick(row, ['cropId', 'crop_id']);
    const stage =
      pick(stand, ['stage']) ?? pick(row, ['stage', 'growthStage', 'status']);
    const acres = pick(row, ['acres', 'areaAcres', 'sizeAcres']);
    const gdd = pick(row, ['gddFraction']);
    return {
      id: typeof id === 'string' ? id : `field-${index + 1}`,
      raw: row,
      ...(typeof cropId === 'string' ? { cropId } : {}),
      ...(typeof stage === 'string' ? { stage } : {}),
      ...(typeof acres === 'number' ? { acres } : {}),
      ...(typeof gdd === 'number' ? { gdd } : {}),
    };
  });
}

function daysToNextPhase(context: TurnContext, rows: readonly Row[]): string {
  const maturity = new Map<string, number>();
  for (const entry of context.crops) {
    const crop = asRecord(entry);
    const cropId = crop['cropId'];
    const days = crop['daysToMaturity'];
    if (typeof cropId === 'string' && typeof days === 'number')
      maturity.set(cropId, days);
  }
  let best: number | undefined;
  for (const { cropId, gdd } of rows) {
    const days = cropId === undefined ? undefined : maturity.get(cropId);
    if (days === undefined || gdd === undefined) continue;
    const next = BOUNDS.find((bound) => bound > gdd) ?? 1;
    const remaining = Math.max(0, Math.round((next - gdd) * days));
    if (best === undefined || remaining < best) best = remaining;
  }
  return best === undefined ? '—' : `${best}d`;
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'crop_id', 'field_id'];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function Chip({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded border px-3 py-1.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

const TONE_CHIP: Record<StressChip['tone'], string> = {
  info: 'border-border bg-muted/40 text-foreground',
  success: 'border-success/40 bg-success/15 text-foreground',
  warning: 'border-warning/40 bg-warning/15 text-warning',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive',
  muted: 'border-border text-muted-foreground',
};

function StressChipView({ chip }: { chip: StressChip }) {
  return (
    <span
      className={`rounded border px-1.5 py-0.5 text-[10px] ${TONE_CHIP[chip.tone]}`}
    >
      <span className="uppercase tracking-wide opacity-70">{chip.label}</span>{' '}
      <span className="font-medium tabular-nums">{chip.value}</span>
    </span>
  );
}

function Facts({ entries }: { entries: readonly Fact[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className="text-muted-foreground">{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-1">
      <dt className={MUTED}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

function CropCard(props: {
  entry: unknown;
  plantAction: GameActionView | undefined;
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const { entry, plantAction, onOpenAction } = props;
  const crop = asRecord(entry);
  const cropId = typeof crop['cropId'] === 'string' ? crop['cropId'] : 'crop';
  const name =
    typeof crop['name'] === 'string' ? crop['name'] : titleCase(cropId);
  const category = crop['category'];
  const rate = crop['seedRateQuantity'];
  const unit = crop['seedRateUnit'];
  const maturity = crop['daysToMaturity'];
  const standLife = crop['standLifeYears'];
  const cropKey = plantAction?.propertyKeys.find((key) =>
    /^(crop|crop_id|cropId)$/.test(key),
  );
  const plan = (): void => {
    if (plantAction === undefined) return;
    onOpenAction(
      plantAction.id,
      cropKey === undefined ? {} : { [cropKey]: cropId },
    );
  };
  return (
    <div className="rounded border p-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <p className="text-sm font-medium">{name}</p>
        {typeof category === 'string' ? (
          <Badge variant="outline">{titleCase(category)}</Badge>
        ) : null}
        <Button
          size="xs"
          variant="outline"
          className="ml-auto"
          aria-label={`Plant ${name}`}
          disabled={plantAction === undefined || !plantAction.available}
          onClick={plan}
        >
          Plant
        </Button>
      </div>
      <dl className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
        <Meta
          label="Seed rate"
          value={
            typeof rate === 'number'
              ? `${rate}${typeof unit === 'string' ? ` ${unit}` : ''}`
              : '—'
          }
        />
        <Meta
          label="Maturity"
          value={
            typeof maturity === 'number' ? `${Math.round(maturity)}d` : '—'
          }
        />
        <Meta
          label="Stand life"
          value={typeof standLife === 'number' ? `${standLife} yr` : 'Annual'}
        />
      </dl>
    </div>
  );
}

type SeedRateRow = {
  readonly cropId: string;
  readonly name: string;
  readonly rate: number;
  readonly unit?: string;
  readonly acres?: number;
  readonly population?: number;
};

function CropInputsCard({
  context,
  rows,
  selected,
}: {
  context: TurnContext;
  rows: readonly Row[];
  selected: EntityRecordView | undefined;
}) {
  const gauges = nutrientGauges(context.fields);
  const ph = phStatus(context.fields);
  const slots = amendmentSlots(context.records);
  const seeds = seedLots(context.products, context.records);
  const labels = labelChecks(context.records);
  const amendments = context.records.filter((record) =>
    /amend|compost|biochar|lime|manure|gypsum|mulch/i.test(record.kind),
  );
  const seedRates: SeedRateRow[] = [];
  for (const raw of context.crops) {
    const crop = asRecord(raw);
    const cropId =
      typeof crop['cropId'] === 'string' ? crop['cropId'] : undefined;
    const rate =
      typeof crop['seedRateQuantity'] === 'number'
        ? crop['seedRateQuantity']
        : undefined;
    if (cropId === undefined || rate === undefined) continue;
    const acres = rows
      .filter((row) => row.cropId === cropId)
      .reduce((sum, row) => sum + (row.acres ?? 0), 0);
    const unit =
      typeof crop['seedRateUnit'] === 'string'
        ? crop['seedRateUnit']
        : undefined;
    seedRates.push({
      cropId,
      name: typeof crop['name'] === 'string' ? crop['name'] : titleCase(cropId),
      rate,
      ...(unit === undefined ? {} : { unit }),
      ...(acres > 0 ? { acres, population: rate * acres } : {}),
    });
  }
  const maxPopulation = Math.max(
    1,
    ...seedRates.map((row) => row.population ?? 0),
  );
  const linked = new Set<string>();
  if (selected !== undefined) {
    for (const record of context.records) {
      const fields = asRecord(record.fields);
      const cropId = fields['cropId'] ?? fields['crop_id'];
      if (record.links?.includes(selected.id) || cropId === selected.id) {
        linked.add(record.id);
      }
    }
  }
  const scopedLabels =
    selected === undefined
      ? labels
      : labels.filter((check) => linked.has(check.id));
  const maxFor = (key: 'n' | 'p' | 'k'): number =>
    Math.max(
      1,
      ...gauges.map((gauge) => gauge[key] ?? 0),
      ...gauges.map((gauge) => gauge.targetBand?.high ?? 0),
    );
  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Crop inputs</h3>
          <p className={`text-xs ${MUTED}`}>
            Nutrients, amendments, seed, and spray labels reported for this
            farm.
          </p>
        </div>

        <section>
          <h4 className={HEAD}>Nutrient gauges</h4>
          {gauges.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>No fields reported.</p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {gauges.map((gauge) => (
                <div key={gauge.id} className="rounded border p-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs">{gauge.id}</span>
                    {gauge.status === undefined ? null : (
                      <Badge variant="outline">{gauge.status}</Badge>
                    )}
                  </div>
                  <div className="mt-1 space-y-1">
                    {(['n', 'p', 'k'] as const).map((key) => {
                      const value = gauge[key];
                      if (value === undefined) return null;
                      return (
                        <MetricGauge
                          key={key}
                          label={key.toUpperCase()}
                          value={round(value)}
                          max={maxFor(key)}
                          unit=""
                          tone={
                            gauge.status === 'low'
                              ? 'warning'
                              : gauge.status === 'high'
                                ? 'danger'
                                : 'default'
                          }
                        />
                      );
                    })}
                  </div>
                  {gauge.targetBand === undefined ? null : (
                    <p className={`mt-1 text-[10px] ${MUTED}`}>
                      Target band {round(gauge.targetBand.low)}–
                      {round(gauge.targetBand.high)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h4 className={HEAD}>Soil pH</h4>
          {ph.ph === undefined ? (
            <p className={`text-xs ${MUTED}`}>No pH reported.</p>
          ) : (
            <MetricGauge label="pH" value={ph.ph} max={14} unit="" />
          )}
          {ph.target === undefined ? null : (
            <p className={`text-[10px] ${MUTED}`}>Target {ph.target}</p>
          )}
          {ph.lagNote === undefined ? null : (
            <p className={`text-[10px] ${MUTED}`}>{ph.lagNote}</p>
          )}
        </section>

        <section>
          <h4 className={HEAD}>Amendments</h4>
          {slots.text === undefined ? (
            <p className={`text-xs ${MUTED}`}>
              Amendment slot capacity not reported.
            </p>
          ) : (
            <p className="text-xs tabular-nums">{slots.text}</p>
          )}
          {amendments.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>No amendment records.</p>
          ) : (
            <ul className="mt-1 space-y-0.5 text-xs">
              {amendments.map((record) => {
                const fields = asRecord(record.fields);
                const amendment =
                  fields['amendmentId'] ??
                  fields['amendment'] ??
                  fields['productId'];
                const until = fields['untilDay'] ?? fields['expiresDay'];
                return (
                  <li
                    key={`${record.kind}:${record.id}`}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    <span className="font-mono">{record.id}</span>
                    {typeof amendment === 'string' ? (
                      <span>{titleCase(amendment)}</span>
                    ) : null}
                    {typeof until === 'number' ? (
                      <span className={MUTED}>until day {until}</span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <h4 className={HEAD}>Seed lots &amp; population</h4>
          {seeds.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>No seed lots reported.</p>
          ) : (
            <ul className="space-y-0.5 text-xs">
              {seeds.map((lot) => (
                <li
                  key={lot.productId}
                  className="flex flex-wrap items-baseline gap-2 tabular-nums"
                >
                  <span className="font-mono">{lot.productId}</span>
                  {lot.name === undefined ? null : <span>{lot.name}</span>}
                  {lot.quantity === undefined ? null : (
                    <span>
                      {round(lot.quantity)} {lot.unit ?? ''}
                    </span>
                  )}
                  {lot.valueCents === undefined ? null : (
                    <span>{money(lot.valueCents)}</span>
                  )}
                  {lot.expiry === undefined ? null : (
                    <span className={MUTED}>exp {lot.expiry}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {seedRates.length === 0 ? (
            <p className={`mt-2 text-xs ${MUTED}`}>No seed rates reported.</p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {seedRates.map((row) => (
                <div key={row.cropId}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                    <span>{row.name}</span>
                    <span className="tabular-nums">
                      {row.rate}
                      {row.unit === undefined ? '' : ` ${row.unit}`}
                      {row.acres === undefined
                        ? ''
                        : ` · ${round(row.acres)} ac`}
                    </span>
                  </div>
                  {row.population === undefined ? (
                    <p className={`text-[10px] ${MUTED}`}>
                      Population needs a seed rate and acres.
                    </p>
                  ) : (
                    <MetricGauge
                      label={`Population${
                        row.unit === undefined
                          ? ''
                          : ` (${row.unit.replace(/\/ac(?:re)?$/i, '')})`
                      }`}
                      value={Math.round(row.population)}
                      max={Math.round(maxPopulation)}
                      unit=""
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h4 className={HEAD}>Spray label checks</h4>
          {scopedLabels.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              {selected === undefined
                ? 'No spray label records.'
                : `No spray label records for ${selected.id}.`}
            </p>
          ) : (
            <ul className="grid gap-1.5 sm:grid-cols-2">
              {scopedLabels.map((check, index) => {
                const entries = [
                  [
                    'PHI',
                    check.phiDays === undefined
                      ? undefined
                      : `${check.phiDays} d`,
                  ],
                  [
                    'REI',
                    check.reiHours === undefined
                      ? undefined
                      : `${check.reiHours} h`,
                  ],
                  [
                    'Buffer',
                    check.bufferM === undefined
                      ? undefined
                      : `${check.bufferM} m`,
                  ],
                  ['Resistance', check.resistanceMode],
                ] as const;
                return (
                  <li
                    key={`${check.id}-${index}`}
                    className="rounded border p-2 text-xs"
                  >
                    <p className="font-mono">{check.id}</p>
                    <ul className="mt-1 space-y-0.5">
                      {entries.map(([label, value]) =>
                        value === undefined ? null : (
                          <li
                            key={label}
                            className="flex items-baseline justify-between gap-2"
                          >
                            <span className={MUTED}>{label}</span>
                            <span className="tabular-nums">{value}</span>
                          </li>
                        ),
                      )}
                    </ul>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </CardContent>
    </Card>
  );
}

function FieldPerformanceCard({ context }: { context: TurnContext }) {
  const lots = harvestLots(context.records);
  const lotsById = new Map(lots.map((lot) => [lot.id, lot]));
  const attribution = attributeLosses({
    lots,
    records: context.records,
    alerts: context.alerts,
  });
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Field performance</h3>
          <p className={`text-xs ${MUTED}`}>
            Harvest lots and attributed causes per field.
          </p>
        </div>
        <p className={`text-xs ${MUTED}`}>
          Attribution names linked causes; it is not a final loss number.
        </p>
        {attribution.length === 0 ? (
          <p className={`py-2 text-center text-sm ${MUTED}`}>
            No field-linked harvest lots or loss factors reported.
          </p>
        ) : (
          <div className="space-y-2">
            {attribution.map((row) => (
              <section
                key={row.fieldId}
                aria-label={`Field performance for ${row.fieldId}`}
                className="rounded border p-2"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-xs">{row.fieldId}</span>
                  <span className={`text-[10px] ${MUTED}`}>
                    {row.lotIds.length} lot
                    {row.lotIds.length === 1 ? '' : 's'} · {row.factors.length}{' '}
                    factor
                    {row.factors.length === 1 ? '' : 's'}
                  </span>
                  {row.reportedLossPct === undefined ? null : (
                    <Badge variant="outline" className="ml-auto">
                      ~{round(row.reportedLossPct)}% reported loss · estimate
                    </Badge>
                  )}
                </div>
                {row.lotIds.length === 0 ? (
                  <p className={`mt-1 text-[10px] ${MUTED}`}>
                    No harvest lots linked.
                  </p>
                ) : (
                  <div className="mt-1 overflow-auto">
                    <table className="w-full text-[11px] tabular-nums">
                      <caption className="sr-only">
                        Harvest lots for {row.fieldId}
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-0.5 font-medium">
                            Lot
                          </th>
                          <th scope="col" className="py-0.5 font-medium">
                            Product
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Quantity
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Grade
                          </th>
                          <th
                            scope="col"
                            className="py-0.5 text-right font-medium"
                          >
                            Moisture
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {row.lotIds.map((lotId) => {
                          const lot = lotsById.get(lotId);
                          return (
                            <tr
                              key={lotId}
                              className="border-b border-border/50"
                            >
                              <th
                                scope="row"
                                className="py-0.5 text-left font-mono font-normal"
                              >
                                {lotId}
                              </th>
                              <td className="py-0.5">
                                {lot?.productId ?? (
                                  <span className={MUTED}>not reported</span>
                                )}
                              </td>
                              <td className="py-0.5 text-right">
                                {lot?.quantity === undefined ? (
                                  <span className={MUTED}>not reported</span>
                                ) : (
                                  `${round(lot.quantity)}${
                                    lot.unit === undefined ? '' : ` ${lot.unit}`
                                  }`
                                )}
                              </td>
                              <td className="py-0.5 text-right">
                                {lot?.grade ?? (
                                  <span className={MUTED}>not reported</span>
                                )}
                              </td>
                              <td className="py-0.5 text-right">
                                {lot?.moisturePct === undefined ? (
                                  <span className={MUTED}>not reported</span>
                                ) : (
                                  `${round(lot.moisturePct)}%`
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
                {row.factors.length === 0 ? (
                  <p className={`mt-1 text-[10px] ${MUTED}`}>
                    No attributed factors.
                  </p>
                ) : (
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {row.factors.map((factor) => (
                      <li
                        key={`${factor.id}:${factor.factor}`}
                        className="rounded border px-1.5 py-0.5 text-[10px]"
                      >
                        <span className="uppercase tracking-wide opacity-70">
                          {factor.kind}
                        </span>{' '}
                        <span className="font-medium">{factor.factor}</span>
                        {factor.value === undefined ? null : (
                          <span className="tabular-nums">
                            {' '}
                            {factor.value}
                            {factor.unit === undefined ? '' : ` ${factor.unit}`}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function CropDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [seasonOpen, setSeasonOpen] = useState(false);
  const [fieldId, setFieldId] = useState<string | undefined>();

  const rows = fieldRows(context);
  const names = new Map<string, string>();
  for (const entry of context.crops) {
    const crop = asRecord(entry);
    const cropId = crop['cropId'];
    if (typeof cropId === 'string')
      names.set(
        cropId,
        typeof crop['name'] === 'string' ? crop['name'] : titleCase(cropId),
      );
  }
  const planted = rows.filter((row) => row.cropId !== undefined);
  const plantedAcres = planted.reduce((sum, row) => sum + (row.acres ?? 0), 0);
  const distinctCrops = new Set(planted.map((row) => row.cropId)).size;
  const rotation = new Map<string, Row[]>();
  for (const row of rows) {
    const key = row.cropId ?? 'fallow';
    rotation.set(key, [...(rotation.get(key) ?? []), row]);
  }
  const activeField = rows.find((row) => row.id === fieldId) ?? rows[0];
  const activeCropId = activeField?.cropId;
  const activeCropEntry =
    activeCropId === undefined
      ? undefined
      : context.crops.find(
          (entry) => asRecord(entry)['cropId'] === activeCropId,
        );
  const readiness =
    activeField === undefined
      ? undefined
      : harvestReadiness(activeField.raw, activeCropEntry);
  const lossLines =
    activeField === undefined
      ? []
      : lossExplanations(context.alerts, activeField.id);
  const bins = binStrip(context.desks?.storage?.lots ?? []);
  const guides = context.crops.map((entry) => cropGuide(entry));
  const plantAction =
    actions.find(
      (a) => a.available && /plant/i.test(`${a.toolName} ${a.id}`),
    ) ?? actions.find((a) => /plant/i.test(`${a.toolName} ${a.id}`));
  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of context.records) {
    if (!KIND.test(record.kind)) continue;
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;
  const recordFields: Fact[] = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const live = selected === undefined ? [] : liveMetricsFor(selected, context);
  const quickActions = actions
    .filter((action) => TOOL.test(`${action.toolName} ${action.description}`))
    .sort(
      (l, r) =>
        Number(r.available) - Number(l.available) ||
        l.label.localeCompare(r.label),
    )
    .slice(0, 16);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Crop desk</h2>
          <p className="text-sm text-muted-foreground">
            Enterprises, rotations, and stands across the farm.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Chip label="Crop enterprises" value={context.crops.length} />
          <Chip label="Planted fields" value={planted.length} />
          <Chip label="Planted acres" value={round(plantedAcres)} />
          <Chip label="Distinct crops" value={distinctCrops} />
          <Chip
            label="Days to next phase"
            value={daysToNextPhase(context, rows)}
          />
        </div>
      </div>

      {seasonOpen ? (
        <CropSeasonWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setSeasonOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setSeasonOpen(true)}>
            Guided season
          </Button>
        </div>
      )}

      <Card>
        <CardContent className="space-y-2">
          <h3 className="font-medium">Crop catalog</h3>
          {context.crops.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No crops in the catalog.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {context.crops.map((entry, index) => (
                <CropCard
                  key={index}
                  entry={entry}
                  plantAction={plantAction}
                  onOpenAction={onOpenAction}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Crop guide</h3>
            <p className={`text-xs ${MUTED}`}>
              Catalog traits reported for each crop.
            </p>
          </div>
          {guides.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No crops in the catalog.
            </p>
          ) : (
            <ul className="grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
              {guides.map((guide, index) => (
                <li
                  key={`${guide.name}-${index}`}
                  className="rounded border p-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{guide.name}</span>
                    {guide.category === undefined ? null : (
                      <Badge variant="outline">
                        {titleCase(guide.category)}
                      </Badge>
                    )}
                  </div>
                  <dl className="mt-1 flex flex-wrap gap-x-3 text-[11px]">
                    {guide.daysToMaturity === undefined ? null : (
                      <Meta
                        label="Maturity"
                        value={`${Math.round(guide.daysToMaturity)}d`}
                      />
                    )}
                    {guide.seedRate === undefined ? null : (
                      <Meta label="Seed rate" value={guide.seedRate} />
                    )}
                    {guide.standLifeYears === undefined ? null : (
                      <Meta
                        label="Stand life"
                        value={`${guide.standLifeYears} yr`}
                      />
                    )}
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Rotation &amp; calendar</h3>
            <p className={`text-xs ${MUTED}`}>
              {planted.length} planted · {rows.length - planted.length} fallow
            </p>
          </div>
          {rows.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No fields reported.
            </p>
          ) : (
            <div className="space-y-1.5">
              {[...rotation.entries()].map(([key, entries]) => (
                <div key={key} className="rounded border p-2">
                  <div className="mb-1 flex flex-wrap items-center gap-1.5 text-xs">
                    <Badge variant={key === 'fallow' ? 'outline' : 'secondary'}>
                      {key === 'fallow'
                        ? 'Fallow'
                        : (names.get(key) ?? titleCase(key))}
                    </Badge>
                    <span className={MUTED}>
                      {entries.length} field(s) ·{' '}
                      {round(entries.reduce((s, r) => s + (r.acres ?? 0), 0))}{' '}
                      ac
                    </span>
                  </div>
                  <ul className="flex flex-wrap gap-1">
                    {entries.map((row) => (
                      <li
                        key={row.id}
                        className="flex items-baseline gap-1.5 rounded bg-muted/40 px-2 text-xs"
                      >
                        <span className="font-mono">{row.id}</span>
                        <span className={MUTED}>
                          {row.stage === undefined
                            ? 'no stage'
                            : titleCase(row.stage)}
                        </span>
                        <span className="tabular-nums">
                          {row.acres === undefined
                            ? '—'
                            : `${round(row.acres)} ac`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Field conditions</h3>
            <p className={`text-xs ${MUTED}`}>
              Stress chips and rotation hints from the current field report.
            </p>
          </div>
          {rows.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No fields reported.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((row) => {
                const chips = fieldStress(row.raw);
                const hint = rotationHint(row.raw, context.records);
                const history = fieldHistoryRow(
                  context.desks?.crop?.fieldHistory,
                  row.id,
                );
                const active = activeField?.id === row.id;
                return (
                  <div
                    key={row.id}
                    className={`rounded border p-2 ${active ? 'border-primary' : ''}`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFieldId(row.id)}
                        className="font-mono text-xs hover:underline"
                      >
                        {row.id}
                      </button>
                      {row.cropId === undefined ? null : (
                        <Badge variant="secondary">
                          {names.get(row.cropId) ?? titleCase(row.cropId)}
                        </Badge>
                      )}
                      {row.acres === undefined ? null : (
                        <span className={`ml-auto text-[10px] ${MUTED}`}>
                          {round(row.acres)} ac
                        </span>
                      )}
                    </div>
                    {chips.length === 0 ? (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        No stress values reported.
                      </p>
                    ) : (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {chips.map((chip) => (
                          <StressChipView
                            key={`${chip.label}-${chip.value}`}
                            chip={chip}
                          />
                        ))}
                      </div>
                    )}
                    {hint === undefined ? null : (
                      <p className="mt-1 text-[10px]">
                        After <span className="font-medium">{hint.after}</span>
                        {hint.note === undefined ? null : (
                          <span className={MUTED}> · {hint.note}</span>
                        )}
                      </p>
                    )}
                    {history === undefined ? null : (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        History {history.seasons.join(' → ') || 'none'} ·{' '}
                        {history.distinctCrops} crops
                        {history.diversityIndex === undefined
                          ? ''
                          : ` · diversity ${Math.round(history.diversityIndex * 100)}%`}
                      </p>
                    )}
                    {history?.rotation === undefined ? null : (
                      <p
                        className={`mt-1 text-[10px] ${
                          history.rotation.rejected ? 'text-destructive' : MUTED
                        }`}
                      >
                        Rotation{' '}
                        {history.rotation.rejected
                          ? 'rejected'
                          : history.rotation.accepted
                            ? 'accepted'
                            : 'penalised'}
                        {history.rotation.penaltyFactor === undefined
                          ? ''
                          : ` · ×${history.rotation.penaltyFactor.toFixed(2)}`}
                        {history.rotation.reasons[0] === undefined
                          ? ''
                          : ` · ${history.rotation.reasons[0]}`}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-medium">Stone and weed pass planner</h3>
            <p className={`text-xs ${MUTED}`}>
              Stone load against tolerance, weed window and crop-injury risk.
            </p>
          </div>
          <FieldPassPlanner
            fields={context.fields}
            onOpen={(id, prefill) => onOpenAction(id, prefill)}
          />
        </CardContent>
      </Card>

      <FieldStandCard context={context} onOpenAction={onOpenAction} />

      <FieldPerformanceCard context={context} />

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-medium">Harvest readiness</h3>
            {activeField === undefined ? null : (
              <Badge variant="outline" className="ml-auto font-mono">
                {activeField.id}
              </Badge>
            )}
          </div>
          {activeField === undefined || readiness === undefined ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              {rows.length === 0 ? 'No fields reported.' : 'No field selected.'}
            </p>
          ) : (
            <div className="rounded border p-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant={readiness.ready ? 'secondary' : 'outline'}>
                  {readiness.ready ? 'Ready' : 'Not ready'}
                </Badge>
                {activeField.stage === undefined ? null : (
                  <span className={`text-[10px] ${MUTED}`}>
                    Stage {activeField.stage}
                  </span>
                )}
              </div>
              {readiness.reasons.length === 0 ? (
                <p className={`mt-1 text-xs ${MUTED}`}>
                  No readiness signals reported.
                </p>
              ) : (
                <ul className="mt-1 space-y-0.5 text-xs">
                  {readiness.reasons.map((reason) => (
                    <li
                      key={reason}
                      className={
                        /above 15%/.test(reason) ? 'text-warning' : MUTED
                      }
                    >
                      {reason}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-medium">Loss explanations</h3>
              {activeField === undefined ? null : (
                <p className={`text-xs ${MUTED}`}>
                  Alerts mentioning {activeField.id}
                </p>
              )}
            </div>
            {activeField === undefined ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                {rows.length === 0
                  ? 'No fields reported.'
                  : 'No field selected.'}
              </p>
            ) : lossLines.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No alerts mention {activeField.id}.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {lossLines.map((line, index) => (
                  <li
                    key={`${line}-${index}`}
                    className="rounded border px-2 py-1"
                  >
                    {line}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-medium">Bins &amp; dryer</h3>
              <p className={`text-xs ${MUTED}`}>
                Storage lots and holding risk.
              </p>
            </div>
            {bins.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No storage lots reported.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-1.5">
                {bins.map((bin) => (
                  <li
                    key={bin.lotId}
                    className="rounded border px-2 py-1 text-[11px]"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono">{bin.lotId}</span>
                      <span>{bin.productId}</span>
                      {bin.structureId === undefined ? null : (
                        <span className={MUTED}>{bin.structureId}</span>
                      )}
                      {bin.moisturePct === undefined ? null : (
                        <span className="tabular-nums">
                          {round(bin.moisturePct)}%
                        </span>
                      )}
                      {bin.holdingWindowExceeded === true ? (
                        <Badge variant="destructive">holding window</Badge>
                      ) : null}
                      {bin.siloHeatingRisk === true ? (
                        <Badge variant="destructive">heating</Badge>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <CropInputsCard context={context} rows={rows} selected={selected} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <h3 className="font-medium">Enterprise records</h3>
            <Input
              aria-label="Search crop enterprise records"
              placeholder="Search crops, stands, varieties, zones…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No crop enterprise records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h4 className={HEAD}>
                      {titleCase(kind)} ({entries.length})
                    </h4>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={isActive(record)}
                            onClick={() => setSelected(record)}
                            className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${isActive(record) ? 'bg-muted' : ''}`}
                          >
                            <span className="font-mono">{record.id}</span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>{record.label}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <h3 className="font-medium">Selected record</h3>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a crop, stand, variety, or zone record on the left to see
                its details.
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
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <Facts entries={recordFields} />
                <div>
                  <h4 className={HEAD}>Live status</h4>
                  {live.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No live values reported for this record.
                    </p>
                  ) : (
                    <Facts entries={live} />
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-1.5">
          <h3 className="w-full font-medium">Quick actions</h3>
          {quickActions.map((action) => (
            <Button
              key={action.id}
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
          ))}
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No crop actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
