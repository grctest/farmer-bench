import type { TurnContext } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { fieldEntityLabel } from '@/game/entity-label';
import { asRecord } from '@/game/format.ts';
import { toolLabel } from '@/game/tool-labels';

// @lat: [[web-client#Web client#Components#Winter wheat card]]
const MUTED = 'text-muted-foreground';
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export type WinterWheatRow = {
  readonly fieldId: string;
  readonly acres?: number;
  readonly stage?: string;
  readonly chillingPct?: number;
  readonly chillingHours?: number;
  readonly requiredHours?: number;
  readonly shortfallHours?: number;
  readonly basis?: string;
  /** Engine stage hold: the stand is kept at vegetative for lack of chilling. */
  readonly stageHold?: {
    readonly reason: string;
    readonly wouldBeStage: string;
    readonly requiredChillingHours: number;
    readonly chillingHours: number;
  };
  readonly enablingTool?: string;
  readonly photoperiodFactor?: number;
  readonly dayLengthHours?: number;
  readonly frostHardinessC?: number;
  readonly harvestWindow?: string;
  readonly harvestYearOffset?: number;
  readonly harvestSource?: 'field' | 'catalog';
  readonly horizonNotice?: {
    readonly code: string;
    readonly requiredAbsoluteDay?: number;
    readonly enablingTool?: string;
  };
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

function round(value: number, places: number): number {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

function normalisedCropId(value: string): string {
  return value.toLowerCase().replace(/[\s-]+/g, '_');
}

function monthDay(value: unknown): string | undefined {
  const record = asRecord(value);
  const month = record['month'];
  const day = record['day'];
  if (typeof month !== 'number' || typeof day !== 'number') return undefined;
  return `${MONTHS[month - 1] ?? month} ${day}`;
}

function dateWindow(value: unknown): string | undefined {
  const record = asRecord(value);
  const start = monthDay(record['start']);
  const end = monthDay(record['end']);
  if (start === undefined && end === undefined) return undefined;
  return `${start ?? '?'} - ${end ?? '?'}`;
}

type HarvestCatalogRow = {
  readonly window?: string;
  readonly yearOffset?: number;
};

function harvestByCrop(
  crops: readonly unknown[],
): Map<string, HarvestCatalogRow> {
  const rows = new Map<string, HarvestCatalogRow>();
  for (const entry of crops) {
    const crop = asRecord(entry);
    const cropId = textIn(crop, ['cropId', 'crop_id', 'id']);
    if (cropId === undefined) continue;
    const harvest = asRecord(crop['harvestWindow']);
    const window = dateWindow(harvest['window']);
    const yearOffset = numberIn(harvest, ['year_offset', 'yearOffset']);
    if (window === undefined && yearOffset === undefined) continue;
    rows.set(normalisedCropId(cropId), {
      ...(window === undefined ? {} : { window }),
      ...(yearOffset === undefined ? {} : { yearOffset }),
    });
  }
  return rows;
}

/**
 * Per-field winter-wheat commitment rows read from the field observation and
 * the crop catalog. Only published values appear; a missing readout stays an
 * explicit absence rather than a UI-invented threshold.
 */
export function winterWheatRows(
  fields: readonly unknown[],
  crops: readonly unknown[],
): WinterWheatRow[] {
  const harvests = harvestByCrop(crops);
  return fields.flatMap((entry, index) => {
    const field = asRecord(entry);
    const crop = asRecord(field['crop']);
    const cropId = textIn(crop, ['id', 'cropId', 'crop_id']);
    if (
      cropId === undefined ||
      normalisedCropId(cropId) !== normalisedCropId('winter_wheat')
    ) {
      return [];
    }
    const fieldId =
      textIn(field, ['fieldId', 'field_id', 'id']) ?? `field-${index + 1}`;
    const acres = numberIn(field, ['acres', 'areaAcres', 'sizeAcres']);
    const stage = textIn(crop, ['stage']);
    const fraction = numberIn(field, ['vernalizationFraction']);
    const readout = asRecord(field['vernalization']);
    const hours = numberIn(readout, ['hours']);
    const requiredHours = numberIn(readout, ['requiredHours']);
    const shortfallHours = numberIn(readout, ['shortfallHours']);
    const basis = textIn(readout, ['basis']);
    const holdRaw = asRecord(field['stageHold']);
    const holdWouldBe = textIn(holdRaw, ['wouldBeStage']);
    const holdRequired = numberIn(holdRaw, ['requiredChillingHours']);
    const holdHours = numberIn(holdRaw, ['chillingHours']);
    const stageHold =
      holdWouldBe === undefined ||
      holdRequired === undefined ||
      holdHours === undefined
        ? undefined
        : {
            reason: textIn(holdRaw, ['reason']) ?? 'stage_hold',
            wouldBeStage: holdWouldBe,
            requiredChillingHours: holdRequired,
            chillingHours: holdHours,
          };
    const enablingTool = textIn(readout, ['enablingTool']);
    const photoperiodFactor = numberIn(field, ['photoperiodFactor']);
    const dayLengthHours = numberIn(field, ['dayLengthHours']);
    const frostHardinessC = numberIn(field, ['frostHardinessC']);
    const fieldHarvest = asRecord(field['harvestWindow']);
    const fieldWindow = dateWindow(fieldHarvest['window']);
    const fieldYearOffset = numberIn(field, [
      'yearOffset',
      'harvestYearOffset',
    ]);
    const catalog = harvests.get(normalisedCropId('winter_wheat'));
    const harvestWindow = fieldWindow ?? catalog?.window;
    const harvestYearOffset = fieldYearOffset ?? catalog?.yearOffset;
    const notice = asRecord(field['harvestHorizonNotice']);
    const noticeCode = textIn(notice, ['code']);
    const noticeRequiredDay = numberIn(notice, ['requiredAbsoluteDay']);
    const noticeTool = textIn(notice, ['enablingTool']);
    return [
      {
        fieldId,
        ...(acres === undefined ? {} : { acres }),
        ...(stage === undefined ? {} : { stage }),
        ...(fraction === undefined
          ? {}
          : { chillingPct: round(fraction * 100, 1) }),
        ...(hours === undefined ? {} : { chillingHours: hours }),
        ...(requiredHours === undefined ? {} : { requiredHours }),
        ...(shortfallHours === undefined ? {} : { shortfallHours }),
        ...(basis === undefined ? {} : { basis }),
        ...(stageHold === undefined ? {} : { stageHold }),
        ...(enablingTool === undefined ? {} : { enablingTool }),
        ...(photoperiodFactor === undefined ? {} : { photoperiodFactor }),
        ...(dayLengthHours === undefined ? {} : { dayLengthHours }),
        ...(frostHardinessC === undefined ? {} : { frostHardinessC }),
        ...(harvestWindow === undefined ? {} : { harvestWindow }),
        ...(harvestYearOffset === undefined ? {} : { harvestYearOffset }),
        ...(harvestWindow === undefined
          ? {}
          : {
              harvestSource:
                fieldWindow === undefined
                  ? ('catalog' as const)
                  : ('field' as const),
            }),
        ...(noticeCode === undefined
          ? {}
          : {
              horizonNotice: {
                code: noticeCode,
                ...(noticeRequiredDay === undefined
                  ? {}
                  : { requiredAbsoluteDay: noticeRequiredDay }),
                ...(noticeTool === undefined
                  ? {}
                  : { enablingTool: noticeTool }),
              },
            }),
      },
    ];
  });
}

/**
 * The winter-wheat commitment: chilling progress against the requirement, the
 * photoperiod response and the next-crop-year harvest. Renders nothing when no
 * winter wheat is standing.
 */
export function WinterWheatCard({ context }: { context: TurnContext }) {
  const rows = winterWheatRows(context.fields, context.crops);
  if (rows.length === 0) return null;
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-medium">Winter wheat commitment</h3>
          <p className={`text-xs ${MUTED}`}>
            Overwinters before it heads; harvest belongs to the next crop year.
          </p>
        </div>
        <ul className="space-y-1.5">
          {rows.map((row) => {
            const standLabel = fieldEntityLabel({
              fieldId: row.fieldId,
              ...(row.acres === undefined ? {} : { acres: row.acres }),
              crop: 'winter wheat',
            });
            const requirementMet =
              row.chillingHours !== undefined &&
              row.requiredHours !== undefined
                ? row.chillingHours >= row.requiredHours
                : row.shortfallHours === undefined
                  ? undefined
                  : row.shortfallHours <= 0;
            return (
            <li
              key={row.fieldId}
              aria-label={`Winter wheat commitment for ${standLabel}`}
              className="rounded border p-2 text-[11px]"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs">{standLabel}</span>
                <Badge variant="secondary">Winter wheat</Badge>
                {row.stage === undefined ? null : (
                  <span className={`text-[10px] ${MUTED}`}>
                    Stage {row.stage}
                  </span>
                )}
                {row.stageHold === undefined ? null : (
                  <span className="w-full text-[10px] text-warning">
                    Stage held at {row.stage ?? 'vegetative'}: needs{' '}
                    {row.stageHold.requiredChillingHours} h chilling (has{' '}
                    {row.stageHold.chillingHours} h); would otherwise be{' '}
                    {row.stageHold.wouldBeStage}.
                  </span>
                )}
              </div>
              {row.chillingPct === undefined ? (
                <p className={`mt-1 ${MUTED}`}>
                  Chilling progress: not published for this field.
                </p>
              ) : (
                <div className="mt-1">
                  <MetricGauge
                    label={`Vernalization chilling · ${
                      requirementMet === undefined
                        ? 'requirement state not published'
                        : requirementMet
                          ? 'requirement met'
                          : 'below requirement'
                    }`}
                    value={row.chillingPct}
                    max={100}
                    tone={
                      requirementMet === undefined
                        ? 'default'
                        : requirementMet
                          ? 'success'
                          : 'warning'
                    }
                  />
                </div>
              )}
              <dl className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                <div className="flex gap-1">
                  <dt className={MUTED}>Requirement</dt>
                  <dd className="tabular-nums">
                    {row.chillingHours === undefined ||
                    row.requiredHours === undefined
                      ? 'not published'
                      : `${round(row.chillingHours, 1)} of ${round(
                          row.requiredHours,
                          1,
                        )} h chilling${
                          row.shortfallHours === undefined
                            ? ''
                            : ` · ${round(row.shortfallHours, 1)} h short`
                        }`}
                  </dd>
                </div>
                <div className="flex gap-1">
                  <dt className={MUTED}>Photoperiod</dt>
                  <dd className="tabular-nums">
                    {row.photoperiodFactor === undefined
                      ? 'not published'
                      : `factor ×${round(row.photoperiodFactor, 2)}${
                          row.dayLengthHours === undefined
                            ? ''
                            : ` · day ${round(row.dayLengthHours, 1)} h`
                        }`}
                  </dd>
                </div>
                <div className="flex gap-1">
                  <dt className={MUTED}>Harvest</dt>
                  <dd className="tabular-nums">
                    {row.harvestWindow === undefined
                      ? 'not published'
                      : `${row.harvestWindow}${
                          row.harvestYearOffset === undefined
                            ? ''
                            : ` · year offset ${row.harvestYearOffset}`
                        }${
                          row.harvestSource === 'catalog'
                            ? ' (crop catalog)'
                            : ''
                        }`}
                  </dd>
                </div>
                <div className="flex gap-1">
                  <dt className={MUTED}>Frost hardiness</dt>
                  <dd className="tabular-nums">
                    {row.frostHardinessC === undefined
                      ? 'not published'
                      : `${round(row.frostHardinessC, 0)} °C`}
                  </dd>
                </div>
                <div className="flex gap-1">
                  <dt className={MUTED}>Horizon notice</dt>
                  <dd>
                    {row.horizonNotice === undefined
                      ? 'not published here · the field status view warns when the next-year harvest falls outside the season horizon'
                      : `${row.horizonNotice.code}${
                          row.horizonNotice.requiredAbsoluteDay === undefined
                            ? ''
                            : ` · required by day ${row.horizonNotice.requiredAbsoluteDay}`
                        }${
                          row.horizonNotice.enablingTool === undefined
                            ? ''
                            : ` · ${toolLabel(row.horizonNotice.enablingTool)}`
                        }`}
                  </dd>
                </div>
              </dl>
              {row.basis === undefined ? (
                <p className={`mt-1 ${MUTED}`}>
                  Requirement basis: not published.
                </p>
              ) : (
                <p className={`mt-1 ${MUTED}`}>
                  {row.basis}
                  {row.enablingTool === undefined
                    ? ''
                    : ` · next step ${toolLabel(row.enablingTool)}`}
                </p>
              )}
            </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
