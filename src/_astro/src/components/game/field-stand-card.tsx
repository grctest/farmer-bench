import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { asRecord } from '@/game/format.ts';
import { titleCase } from '@/lib/format';

const MUTED = 'text-muted-foreground';

type ValueBand = {
  readonly low: number;
  readonly high: number;
};

type StandOutlook = {
  readonly lowC?: ValueBand;
  readonly highC?: ValueBand;
  readonly precipMm?: ValueBand;
  readonly uncertaintyLabel?: string;
};

type StandRow = {
  readonly fieldId: string;
  readonly cropId?: string;
  readonly emergedPlantsPerAcre?: number;
  readonly crustLossPct?: number;
  readonly replantRecommended?: boolean;
  readonly outlook?: StandOutlook;
};

function textIn(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function numberIn(
  record: Record<string, unknown>,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function bandOf(raw: unknown): ValueBand | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return { low: raw, high: raw };
  }
  const record = asRecord(raw);
  const low = numberIn(record, ['p10', 'low', 'min']);
  const high = numberIn(record, ['p90', 'high', 'max']);
  if (low !== undefined && high !== undefined) return { low, high };
  const single = numberIn(record, ['p50', 'median', 'value']) ?? low ?? high;
  return single === undefined ? undefined : { low: single, high: single };
}

function outlookOf(raw: unknown): StandOutlook | undefined {
  const outlook = asRecord(raw);
  if (Object.keys(outlook).length === 0) return undefined;
  const forecast = asRecord(outlook['forecast']);
  const band = asRecord(forecast['band']);
  const lowC =
    bandOf(band['tMinC'] ?? band['minC']) ??
    bandOf(forecast['tMinC'] ?? forecast['minC']);
  const highC =
    bandOf(band['tMaxC'] ?? band['maxC']) ??
    bandOf(forecast['tMaxC'] ?? forecast['maxC']);
  const precipMm =
    bandOf(band['precipMm'] ?? band['precip']) ??
    bandOf(forecast['precipMm'] ?? forecast['precip']);
  const uncertaintyLabel =
    textIn(band, ['uncertaintyLabel']) ??
    textIn(forecast, ['uncertaintyLabel']);
  if (lowC === undefined && highC === undefined && precipMm === undefined) {
    return undefined;
  }
  return {
    ...(lowC === undefined ? {} : { lowC }),
    ...(highC === undefined ? {} : { highC }),
    ...(precipMm === undefined ? {} : { precipMm }),
    ...(uncertaintyLabel === undefined ? {} : { uncertaintyLabel }),
  };
}

function standRow(entry: unknown, index: number): StandRow | undefined {
  const field = asRecord(entry);
  const crop = asRecord(field['crop']);
  const cropId =
    textIn(crop, ['id', 'cropId', 'crop_id', 'name']) ??
    textIn(field, ['cropId', 'crop_id']);
  if (cropId === undefined && Object.keys(crop).length === 0) return undefined;
  const fieldId =
    textIn(field, ['fieldId', 'field_id', 'id']) ?? `field-${index + 1}`;
  const emergedPlantsPerAcre = numberIn(field, [
    'emergedPlantsPerAcre',
    'emerged_plants_per_acre',
  ]);
  const crustLossPct = numberIn(field, ['crustLossPct', 'crust_loss_pct']);
  const replantRecommended =
    field['replantRecommended'] === true ||
    field['replant_recommended'] === true
      ? true
      : undefined;
  const outlook = outlookOf(field['weatherOutlook']);
  return {
    fieldId,
    ...(cropId === undefined ? {} : { cropId }),
    ...(emergedPlantsPerAcre === undefined ? {} : { emergedPlantsPerAcre }),
    ...(crustLossPct === undefined ? {} : { crustLossPct }),
    ...(replantRecommended === undefined ? {} : { replantRecommended }),
    ...(outlook === undefined ? {} : { outlook }),
  };
}

function rangeText(band: ValueBand, unit: string): string {
  return band.low === band.high
    ? `${round(band.low)} ${unit}`
    : `${round(band.low)}–${round(band.high)} ${unit}`;
}

function OutlookLine({ outlook }: { outlook: StandOutlook }) {
  const parts: string[] = [];
  if (outlook.lowC !== undefined) {
    parts.push(`low ${rangeText(outlook.lowC, '°C')}`);
  }
  if (outlook.highC !== undefined) {
    parts.push(`high ${rangeText(outlook.highC, '°C')}`);
  }
  if (outlook.precipMm !== undefined) {
    parts.push(`rain ${rangeText(outlook.precipMm, 'mm')}`);
  }
  return (
    <p className={`text-[10px] ${MUTED}`}>
      <span className="font-medium uppercase tracking-wide">Forecast</span>{' '}
      (estimate
      {outlook.uncertaintyLabel === undefined
        ? ''
        : ` · ${outlook.uncertaintyLabel}`}
      ): <span className="tabular-nums">{parts.join(' · ')}</span>
    </p>
  );
}

/**
 * Stand emergence against the engine's replant trigger after crusting.
 * Purpose: the desk shows the engine's stand verdict and forecast band; it
 * never derives a replant call from a UI-side threshold. Owner: this file.
 */
export function FieldStandCard({
  context,
  onOpenAction,
}: {
  context: TurnContext;
  onOpenAction?: (id: string, prefill?: Record<string, unknown>) => void;
}) {
  const rows = context.fields
    .map((entry, index) => standRow(entry, index))
    .filter((row): row is StandRow => row !== undefined);
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Stand &amp; replant</h3>
          <p className={`text-xs ${MUTED}`}>
            Emergence, crust loss, and the engine&apos;s replant trigger.
          </p>
        </div>
        {rows.length === 0 ? (
          <p className={`py-2 text-center text-sm ${MUTED}`}>
            No crop stand reported yet.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {rows.map((row, index) => {
              const highCrust =
                row.crustLossPct !== undefined && row.crustLossPct > 20;
              return (
                <li
                  key={`${row.fieldId}-${index}`}
                  aria-label={`Crop stand for ${row.fieldId}`}
                  className="rounded border p-2"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-xs">{row.fieldId}</span>
                    {row.cropId === undefined ? null : (
                      <Badge variant="secondary">{titleCase(row.cropId)}</Badge>
                    )}
                    {row.replantRecommended === true ? (
                      <Badge variant="destructive" className="ml-auto">
                        Replant recommended
                      </Badge>
                    ) : null}
                  </div>
                  <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
                    <div className="flex gap-1">
                      <dt className={MUTED}>Emerged</dt>
                      <dd className="tabular-nums">
                        {row.emergedPlantsPerAcre === undefined
                          ? 'not reported'
                          : `${Math.round(
                              row.emergedPlantsPerAcre,
                            ).toLocaleString('en-US')} plants/ac`}
                      </dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className={MUTED}>Crust loss</dt>
                      <dd
                        className={`tabular-nums ${
                          highCrust ? 'font-medium text-warning' : ''
                        }`}
                      >
                        {row.crustLossPct === undefined
                          ? 'not reported'
                          : `${round(row.crustLossPct)}%`}
                      </dd>
                    </div>
                    {highCrust ? (
                      <Badge
                        variant="outline"
                        className="border-warning/40 text-warning"
                      >
                        High crust loss
                      </Badge>
                    ) : null}
                  </dl>
                  {row.outlook === undefined ? null : (
                    <OutlookLine outlook={row.outlook} />
                  )}
                  {onOpenAction === undefined ? null : (
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Button
                        size="xs"
                        variant="outline"
                        aria-label={`Replant ${row.fieldId}`}
                        onClick={() =>
                          onOpenAction('plant', { field_id: row.fieldId })
                        }
                      >
                        Replant this field
                      </Button>
                      <span className={`text-[10px] ${MUTED}`}>
                        Costs a second planting pass.
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
