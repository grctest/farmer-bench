import { useState } from 'react';
import { isDefined } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { explainCode } from '@/game/language';
import { fieldEntityLabel } from '@/game/entity-label';
import { GLOSSARY } from '@/game/glossary';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { toolLabel } from '@/game/tool-labels';
import {
  assetWatchRows,
  blockedAccessRows,
  capacityStatus,
  droughtBand,
  energySiteRows,
  irrigationPlanner,
  rightExpiryNotice,
  rightRenewal,
  sensorConfidence,
  stockWaterRows,
  type WaterSourceRow,
  waterServiceView,
  waterSourceOptions,
  waterSources,
  winterisation,
  winterisationChecklist,
  zoneFactors,
} from '@/game/water-plan';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { FieldConditionCard } from './field-stand-card';
import { IrrigationPassWizard } from './irrigation-pass-wizard';

// @lat: [[web-client#Web client#Components#Water desk]]
const WATER_KIND =
  /water|right|well|pond|ditch|culvert|lane|fence|gate|pump|generator|solar|wind|digester|energy|tile|drainage/i;
const WATER_TOOL =
  /water|irrigat|drain|fence|pump|generator|solar|wind|energy|winteris|tile|conservation|infra/i;
const WATER_RECORD = /water|well|pond|ditch|right|irrigat/i;
const INFRA_RECORD =
  /fence|gate|lane|culvert|structure|tile|drainage|road|bridge|pond|ditch/i;
const ENERGY_RECORD = /energy|solar|wind|generator|digester|pump|power/i;
const DRAINAGE_RECORD = /drain|tile|ditch|culvert|outlet/i;
const IRRIGATION_KEY = /irrigat|watered|water.?applied/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Labelled = { readonly label: string; readonly value: Scalar };

const HINT_GROUPS: readonly { label: string; pattern: RegExp }[] = [
  { label: 'Flow', pattern: /flow|gpm|cfs|rate|throughput|yield/i },
  { label: 'Capacity', pattern: /capacity|volume|acre.?feet|level|head/i },
  { label: 'Condition', pattern: /condition|health|inspect|repair|status/i },
  {
    label: 'Right / permit',
    pattern: /right|permit|licen[cs]e|allocation|priority|decree/i,
  },
  {
    label: 'Energy output',
    pattern: /output|kw|kwh|power|generat|solar|wind|volt/i,
  },
  { label: 'Fuel', pattern: /fuel|diesel|gas|propane|tank/i },
  {
    label: 'Winter status',
    pattern: /winter|frozen|freeze|frost|season|snow/i,
  },
  {
    label: 'Drainage',
    pattern: /drain|tile|runoff|outlet|culvert|water.?table/i,
  },
];

const DRAINAGE_KEYS =
  /tile|outlet|wet|waterway|pond|condition|blocked|control|blowout|inspect/i;

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function joinParts(parts: readonly (string | undefined)[]): string {
  return parts
    .filter((part): part is string => part !== undefined && part.length > 0)
    .join(' · ');
}

function sumPresent(
  values: readonly (number | undefined)[],
): number | undefined {
  let total = 0;
  let found = false;
  for (const value of values) {
    if (value === undefined) continue;
    total += value;
    found = true;
  }
  return found ? total : undefined;
}

function daysLeftVariant(
  daysLeft: number | undefined,
): 'secondary' | 'destructive' | 'outline' {
  if (daysLeft === undefined) return 'outline';
  if (daysLeft < 0) return 'destructive';
  if (daysLeft <= 30) return 'destructive';
  if (daysLeft <= 90) return 'secondary';
  return 'outline';
}

function RightExpiryBadge({
  expiryYear,
  yearIndex,
}: {
  readonly expiryYear?: number;
  readonly yearIndex: number;
}) {
  const notice = rightExpiryNotice(expiryYear, yearIndex);
  if (notice === undefined) return null;
  return (
    <Badge
      variant={
        notice.tone === 'expired'
          ? 'destructive'
          : notice.tone === 'due'
            ? 'secondary'
            : 'outline'
      }
    >
      {notice.label}
    </Badge>
  );
}

function statusVariant(
  status: string | undefined,
): 'secondary' | 'destructive' | 'outline' {
  if (status === undefined) return 'outline';
  if (/fail|down|clog|burst|off|expired|blocked/i.test(status)) {
    return 'destructive';
  }
  if (/ok|active|good|open|service|winterised/i.test(status))
    return 'secondary';
  return 'outline';
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    const rounded = Math.round(value * 100) / 100;
    return /pct|percent/i.test(key) ? `${rounded}%` : String(rounded);
  }
  return value;
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [
    `${base}_id`,
    `${base}Id`,
    'water_right_id',
    'structure_id',
    'machine_id',
  ];
  const key = candidates.find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function hintsFor(
  record: EntityRecordView | undefined,
  live: readonly RecordMetric[],
): Labelled[] {
  if (record === undefined) return [];
  const entries = new Map<string, Scalar>(Object.entries(record.fields ?? {}));
  for (const metric of live) {
    if (!entries.has(metric.label)) entries.set(metric.label, metric.value);
  }
  const hints: Labelled[] = [];
  for (const group of HINT_GROUPS) {
    const matches = [...entries.entries()]
      .filter(([key]) => group.pattern.test(key))
      .slice(0, 2);
    for (const [key, value] of matches) {
      const label =
        matches.length > 1 ? `${group.label} · ${titleCase(key)}` : group.label;
      hints.push({ label, value });
    }
  }
  return hints;
}

function FieldList({ entries }: { entries: readonly Labelled[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className={MUTED}>{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface RightLine {
  readonly id: string;
  readonly acres?: number;
  readonly expiryYear?: number;
  readonly limitMl?: number;
  readonly usedMl?: number;
  readonly remainingMl?: number;
  readonly sourceType?: string;
  readonly tariffCentsPerKwh?: number;
  readonly curtailmentPct?: number;
  readonly priorityYear?: number;
}

function waterRightLines(records: readonly EntityRecordView[]): RightLine[] {
  const lines = new Map<string, RightLine>();
  for (const record of records) {
    const fields = asRecord(record.fields);
    const limitMl =
      numberValue(fields['annualLimitMl']) ??
      numberValue(fields['allocationMl']);
    const usedMl = numberValue(fields['usedMl']);
    const acres = numberValue(fields['acres']);
    const expiryYear =
      numberValue(fields['expiresYearIndex']) ??
      numberValue(fields['expiryYear']);
    const sourceType =
      typeof fields['sourceType'] === 'string'
        ? fields['sourceType']
        : undefined;
    const tariffCentsPerKwh = numberValue(fields['energyCostCentsPerKwh']);
    const curtailmentPct = numberValue(fields['curtailmentPct']);
    const priorityYear = numberValue(fields['priorityYear']);
    const looksLikeRight =
      /right|permit|water|well/i.test(`${record.kind} ${record.id}`) ||
      limitMl !== undefined;
    if (
      !looksLikeRight ||
      (limitMl === undefined &&
        usedMl === undefined &&
        acres === undefined &&
        expiryYear === undefined &&
        sourceType === undefined)
    ) {
      continue;
    }
    const next: RightLine = {
      id: record.id,
      ...(acres === undefined ? {} : { acres }),
      ...(expiryYear === undefined ? {} : { expiryYear }),
      ...(limitMl === undefined ? {} : { limitMl }),
      ...(usedMl === undefined ? {} : { usedMl }),
      ...(sourceType === undefined ? {} : { sourceType }),
      ...(tariffCentsPerKwh === undefined ? {} : { tariffCentsPerKwh }),
      ...(curtailmentPct === undefined ? {} : { curtailmentPct }),
      ...(priorityYear === undefined ? {} : { priorityYear }),
      ...(limitMl === undefined
        ? {}
        : {
            remainingMl:
              Math.round(Math.max(0, limitMl - (usedMl ?? 0)) * 100) / 100,
          }),
    };
    const existing = lines.get(record.id);
    lines.set(
      record.id,
      existing === undefined ? next : { ...next, ...existing },
    );
  }
  return [...lines.values()];
}

/** Field a permit id belongs to: the engine names rights `WR-<fieldId>`. */
function fieldOfRight(rightId: string): string | undefined {
  const match = /^WR-(.+)$/.exec(rightId);
  return match?.[1];
}

/** Key name a tool declares for one of the supplied aliases, when present. */
function prefillKey(
  action: { readonly propertyKeys: readonly string[] } | undefined,
  aliases: readonly string[],
): string | undefined {
  return action?.propertyKeys.find((key) =>
    aliases.some((alias) => alias.toLowerCase() === key.toLowerCase()),
  );
}

function todayEnergy(
  records: readonly EntityRecordView[],
  day: number,
  yearIndex: number,
): { passes: number; kwh?: number; cents?: number } {
  let kwh = 0;
  let cents = 0;
  let passes = 0;
  let hasKwh = false;
  let hasCents = false;
  for (const record of records) {
    if (!/irrigat/i.test(`${record.kind} ${record.id}`)) continue;
    const fields = asRecord(record.fields);
    if (numberValue(fields['day']) !== day) continue;
    const eventYear = numberValue(fields['yearIndex']);
    if (eventYear !== undefined && eventYear !== yearIndex) continue;
    passes += 1;
    const energy = numberValue(fields['energyKwh']);
    if (energy !== undefined) {
      kwh += energy;
      hasKwh = true;
    }
    const cost = numberValue(fields['costCents']);
    if (cost !== undefined) {
      cents += cost;
      hasCents = true;
    }
  }
  return {
    passes,
    ...(hasKwh ? { kwh: Math.round(kwh * 100) / 100 } : {}),
    ...(hasCents ? { cents: Math.round(cents) } : {}),
  };
}

function sourceFacts(row: WaterSourceRow): Labelled[] {
  const entries: (Labelled | undefined)[] = [
    row.lpm === undefined ? undefined : { label: 'Flow (LPM)', value: row.lpm },
    row.annualMl === undefined
      ? undefined
      : { label: 'Annual limit (ML)', value: row.annualMl },
    row.centsPerKwh === undefined
      ? undefined
      : { label: 'Tariff (cents/kWh)', value: row.centsPerKwh },
    row.acres === undefined ? undefined : { label: 'Acres', value: row.acres },
    row.expiryYear === undefined
      ? undefined
      : { label: 'Expires year', value: row.expiryYear },
  ];
  return entries.filter(isDefined);
}

function drainageFacts(record: EntityRecordView): Labelled[] {
  return Object.entries(record.fields ?? {})
    .filter(([key]) => DRAINAGE_KEYS.test(key))
    .map(([label, value]) => ({ label, value }));
}

function sortedValues(
  rows: readonly WaterSourceRow[],
  key: 'centsPerKwh' | 'reliabilityPct',
): number[] {
  return rows
    .flatMap((row) => {
      const value = row[key];
      return value === undefined ? [] : [value];
    })
    .sort((left, right) => left - right);
}

export function WaterDesk({ context, actions, onOpenAction: open }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [guided, setGuided] = useState(false);

  const waterRecords = context.records.filter((r) => WATER_KIND.test(r.kind));
  const count = (pattern: RegExp) =>
    waterRecords.filter((record) => pattern.test(record.kind)).length;
  const fieldRows = context.fields.map(asRecord);
  const installTile = actions.find(
    (action) => action.toolName === 'install_tile',
  );
  const pendingLabs = fieldRows.flatMap((row) => {
    const pending = asRecord(row['pendingSoilTest']);
    const testId =
      typeof pending['testId'] === 'string' ? pending['testId'] : undefined;
    if (testId === undefined) return [];
    const rawId = row['id'] ?? row['fieldId'] ?? row['field_id'];
    const fieldId = typeof rawId === 'string' ? rawId : 'field';
    const displayName = row['displayName'];
    const fieldName =
      typeof displayName === 'string' && displayName.length > 0
        ? displayName
        : fieldEntityLabel({ fieldId });
    const days = numberValue(pending['daysUntilAvailable']);
    const availableDay = numberValue(pending['availableDay']);
    const zoneId =
      typeof pending['zoneId'] === 'string' ? pending['zoneId'] : undefined;
    return [
      {
        key: `${fieldId}:${testId}`,
        fieldName,
        testId,
        ...(days === undefined ? {} : { days }),
        ...(availableDay === undefined ? {} : { availableDay }),
        ...(zoneId === undefined ? {} : { zoneId }),
      },
    ];
  });
  const isIrrigated = (value: unknown): boolean => {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value > 0;
    if (typeof value !== 'string') return false;
    const numeric = Number(value);
    if (value.trim() !== '' && Number.isFinite(numeric)) return numeric > 0;
    return value.length > 0 && !/none|off|inactive|false/i.test(value);
  };
  const hasIrrigation = fieldRows.some((row) =>
    Object.keys(row).some((key) => IRRIGATION_KEY.test(key)),
  );
  const irrigatedCount = fieldRows.filter((row) =>
    Object.entries(row).some(
      ([key, value]) => IRRIGATION_KEY.test(key) && isIrrigated(value),
    ),
  ).length;

  const sourceRows = waterSources(context.records);
  const stockWater = stockWaterRows(context.herds);
  const engineSources = waterSourceOptions(context.fields);
  const serviceRows = waterServiceView(context.fields);
  const plannerRows = irrigationPlanner(context.fields);
  const season = capacityStatus(context.records);
  const fieldBudgets = context.fields.map((raw) =>
    asRecord(asRecord(raw)['waterBudget']),
  );
  const wellLpm = sumPresent(
    fieldBudgets.map((budget) => numberValue(budget['wellCapacityLpm'])),
  );
  const todayMl =
    wellLpm === undefined ? undefined : (wellLpm * 1440) / 1_000_000;
  const dailyAllowanceMl =
    season.limitMl === undefined ? undefined : season.limitMl / 365;
  const energy = todayEnergy(
    context.records,
    context.session.day,
    context.session.yearIndex,
  );
  const drought = droughtBand(context.fields);
  const winter = winterisation(context.records);
  const infrastructure = asRecord(context.desks?.infrastructure);
  const winterView = asRecord(infrastructure['winterisation']);
  const deadlineDay = numberValue(winterView['deadlineDay']);
  const dueCount = numberValue(winterView['dueCount']);
  const forecastMinC = numberValue(winterView['forecastMinC']);
  const burstCostCents = numberValue(winterView['burstCostEstimateCents']);
  const freezeRisk = winterView['freezeRiskTonight'] === true;
  const exposureBand =
    typeof winterView['exposureBand'] === 'string'
      ? winterView['exposureBand']
      : undefined;
  const projectedFields = Array.isArray(winterView['projectedFields'])
    ? winterView['projectedFields'].filter(
        (field): field is string => typeof field === 'string',
      )
    : undefined;
  const tonightMinC =
    context.weather.days.find((entry) => entry.offset === 0)?.tMinC ??
    context.weather.days[0]?.tMinC;
  const rights = waterRightLines(context.records);
  const renewals = rightRenewal(context.records);
  const buyRightAction = actions.find(
    (action) => action.toolName === 'buy_water_right',
  );
  const rightFieldKey = prefillKey(buyRightAction, ['fieldId', 'field_id']);
  const rightSourceKey = prefillKey(buyRightAction, [
    'sourceId',
    'source_id',
    'source',
  ]);
  const rightYearsKey = prefillKey(buyRightAction, ['years']);
  const buyRightPrefill = (
    fieldId: string | undefined,
    sourceType: string | undefined,
  ): Record<string, unknown> => {
    const source =
      sourceType === undefined
        ? undefined
        : engineSources.find(
            (option) =>
              option.sourceType.toLowerCase() === sourceType.toLowerCase(),
          );
    return {
      ...(fieldId === undefined || rightFieldKey === undefined
        ? {}
        : { [rightFieldKey]: fieldId }),
      ...(source === undefined || rightSourceKey === undefined
        ? {}
        : { [rightSourceKey]: source.id }),
      ...(rightYearsKey === undefined ? {} : { [rightYearsKey]: 1 }),
    };
  };
  const winterChecklist = winterisationChecklist(context.fields);
  const checklistDone = winterChecklist.rows.filter((row) => row.done).length;
  const zoneRows = zoneFactors(context.fields);
  const sensorRows = sensorConfidence(context.records);
  const infrastructureAssets = Array.isArray(infrastructure['assets'])
    ? infrastructure['assets'].map(asRecord)
    : [];
  const floodProtected = context.desks?.floodProtected;
  const floodIncidents = (context.desks?.incidents ?? []).filter(
    (incident) => incident.kind === 'flood' && incident.status !== 'contained',
  );
  const drainageAssets = infrastructureAssets.filter((asset) =>
    /ditch|culvert|drain|tile|outlet|entrance|lane/i.test(
      String(asset['kind'] ?? ''),
    ),
  );
  const drainageRecords = context.records.filter((record) =>
    DRAINAGE_RECORD.test(`${record.kind} ${record.id} ${record.label ?? ''}`),
  );
  const waterwayRows = fieldRows.flatMap((row, index) => {
    const id =
      typeof row['fieldId'] === 'string'
        ? row['fieldId']
        : typeof row['id'] === 'string'
          ? row['id']
          : `field-${index + 1}`;
    const fraction = numberValue(row['waterwayFraction']);
    const condition = numberValue(row['waterwayConditionPct']);
    return fraction === undefined && condition === undefined
      ? []
      : [{ id, fraction, condition }];
  });
  const assetWatch = assetWatchRows(infrastructure['assetWatch']);
  const blockedWatch = blockedAccessRows(assetWatch);
  const infrastructureAssetById = new Map(
    infrastructureAssets.flatMap((asset) =>
      typeof asset['id'] === 'string' ? ([[asset['id'], asset]] as const) : [],
    ),
  );
  const watchActionFor = (toolName: string | undefined) =>
    toolName === undefined
      ? undefined
      : actions.find(
          (action) => action.toolName === toolName && action.available,
        );
  const energySites = energySiteRows(context.records, context.session.yearIndex);
  const energyExport = asRecord(asRecord(context.desks?.sales)['energyExport']);
  const exportMeterKwh = numberValue(energyExport['exportMeterKwh']);
  const exportTariff = numberValue(energyExport['tariffCentsPerKwh']);
  const exportCreditCents = numberValue(energyExport['creditCents']);
  const exportSharePct = numberValue(energyExport['exportSharePct']);
  const digesterAnnualRevenueCents = numberValue(
    energyExport['digesterAnnualRevenueCents'],
  );
  const exportToolName =
    typeof energyExport['enablingTool'] === 'string'
      ? energyExport['enablingTool']
      : 'settle_power_export';
  const exportAction =
    watchActionFor('sell_power_export') ??
    watchActionFor('settle_power_export') ??
    watchActionFor(exportToolName);
  const gridSeam = asRecord(infrastructure['power']);
  const gridUp =
    typeof gridSeam['gridUp'] === 'boolean' ? gridSeam['gridUp'] : undefined;
  const autoTransfer =
    typeof gridSeam['autoTransfer'] === 'boolean'
      ? gridSeam['autoTransfer']
      : undefined;
  const pivotFields = context.fields.flatMap((raw) => {
    const record = asRecord(raw);
    const pct = numberValue(record['pivotUniformityPct']);
    const id =
      typeof record['id'] === 'string'
        ? record['id']
        : typeof record['fieldId'] === 'string'
          ? record['fieldId']
          : undefined;
    return pct === undefined || id === undefined ? [] : [{ id, pct }];
  });
  const pivotMachines = sourceRows.filter((row) => row.kind === 'pivot');
  const burstAction = actions.find(
    (action) =>
      /burst|repair/i.test(`${action.toolName} ${action.label}`) &&
      action.available,
  );
  const resumeAction = actions.find(
    (action) => action.toolName === 'resume_work_order',
  );
  const irrigateAction =
    actions.find(
      (action) => /irrigat/i.test(action.toolName) && action.available,
    ) ?? actions.find((action) => /irrigat/i.test(action.toolName));
  const tariffs = sortedValues(sourceRows, 'centsPerKwh');
  const reliabilities = sortedValues(sourceRows, 'reliabilityPct');
  const lowestTariff = tariffs[0];
  const bestReliability = reliabilities[reliabilities.length - 1];
  const hasCapacity =
    season.usedMl !== undefined ||
    season.limitMl !== undefined ||
    todayMl !== undefined ||
    energy.passes > 0;

  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of waterRecords) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;

  const recordFields = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints = hintsFor(selected, liveMetrics);
  const quickActions = actions
    .filter((action) =>
      WATER_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  const waterTerms = [
    'flood-window',
    'sandbagging',
    'ditch',
    'pump',
    'setback',
    'leaching',
    'runoff',
    'controlled-drainage',
    'water-stress',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Water desk</h2>
        <Button
          size="sm"
          variant={guided ? 'default' : 'outline'}
          aria-pressed={guided}
          onClick={() => setGuided((value) => !value)}
        >
          Guided irrigation
        </Button>
        <Badge variant="secondary">Water: {count(WATER_RECORD)}</Badge>
        <Badge variant="secondary">Infrastructure: {count(INFRA_RECORD)}</Badge>
        <Badge variant="secondary">Energy: {count(ENERGY_RECORD)}</Badge>
        <Badge variant="secondary">Sources: {sourceRows.length}</Badge>
        <Badge variant="secondary">Rights: {rights.length}</Badge>
        <Badge variant="secondary">Drainage: {drainageRecords.length}</Badge>
        {floodProtected === undefined && floodIncidents.length === 0 ? null : (
          <Badge
            variant={floodIncidents.length > 0 ? 'destructive' : 'outline'}
          >
            Flood risk:{' '}
            {floodIncidents.length > 0
              ? `${floodIncidents.length} open flood incident${floodIncidents.length === 1 ? '' : 's'}`
              : `${floodProtected?.machines ?? 0} machines · ${floodProtected?.structures ?? 0} structures protected`}
          </Badge>
        )}
        {hasIrrigation ? (
          <Badge variant="secondary">
            Irrigated / watered: {irrigatedCount} of {fieldRows.length}
          </Badge>
        ) : null}
      </div>

      {waterTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {waterTerms.map((term) => (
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

      <FieldConditionCard context={context} />

      {guided ? (
        <IrrigationPassWizard
          context={context}
          actions={actions}
          onOpenAction={open}
          onClose={() => setGuided(false)}
        />
      ) : null}

      {winter.burst ? (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
        >
          <p className="mr-auto">{winter.warning ?? 'Burst pipe flagged.'}</p>
          {burstAction === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => open(burstAction.id)}
            >
              {burstAction.label}
            </Button>
          )}
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-3">
            <CardTitle>Capacity</CardTitle>
            {season.usedPct === undefined ? null : (
              <MetricGauge
                label="Season water used"
                value={season.usedPct}
                tone={
                  season.usedPct >= 90
                    ? 'danger'
                    : season.usedPct >= 75
                      ? 'warning'
                      : 'default'
                }
              />
            )}
            {season.usedMl === undefined &&
            season.limitMl === undefined &&
            season.leftMl === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>
                {joinParts([
                  season.limitMl === undefined
                    ? undefined
                    : `Limit ${season.limitMl} ML`,
                  season.usedMl === undefined
                    ? undefined
                    : `Used ${season.usedMl} ML`,
                  season.leftMl === undefined
                    ? undefined
                    : `Left ${season.leftMl} ML`,
                ])}
              </p>
            )}
            {todayMl === undefined ? null : (
              <MetricGauge
                label="Today's well capacity"
                value={Math.round(todayMl * 100) / 100}
                max={
                  dailyAllowanceMl === undefined
                    ? Math.max(1, Math.round(todayMl * 100) / 100)
                    : Math.max(1, Math.round(dailyAllowanceMl * 100) / 100)
                }
                unit=" ML"
              />
            )}
            {wellLpm === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>
                {wellLpm.toLocaleString()} LPM · {(todayMl ?? 0).toFixed(2)}{' '}
                ML/day
                {dailyAllowanceMl === undefined
                  ? ''
                  : ` · daily share of season limit ${dailyAllowanceMl.toFixed(2)} ML`}
              </p>
            )}
            <p className={`text-xs ${MUTED}`}>
              {energy.passes === 0
                ? 'No irrigation logged today.'
                : `Today: ${energy.passes} pass${energy.passes === 1 ? '' : 'es'}${
                    energy.kwh === undefined ? '' : ` · ${energy.kwh} kWh`
                  }${energy.cents === undefined ? '' : ` · ${money(energy.cents)}`}`}
            </p>
            {drought.pctOfNormal === undefined ? null : (
              <MetricGauge
                label={`Drought · ${drought.label ?? drought.source ?? 'reported'}`}
                value={drought.pctOfNormal}
                tone={
                  drought.tone === 'muted' || drought.tone === 'success'
                    ? 'success'
                    : drought.tone
                }
              />
            )}
            {hasCapacity ? null : (
              <p className={`text-sm ${MUTED}`}>
                No capacity figures reported.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Sources</CardTitle>
            {sourceRows.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No well, river or pivot sources reported. A source appears once
                the engine publishes one; a water right can be bought for a
                field from the water actions.
              </p>
            ) : (
              <ul className="space-y-2">
                {sourceRows.map((row) => (
                  <li
                    key={row.id}
                    className="space-y-1 rounded border p-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{titleCase(row.kind)}</Badge>
                      <span>{row.label ?? row.id}</span>
                      <Badge
                        variant={statusVariant(row.status)}
                        className="ml-auto"
                      >
                        {row.status ?? 'status unknown'}
                      </Badge>
                    </div>
                    <FieldList entries={sourceFacts(row)} />
                    {row.reliabilityPct === undefined ? null : (
                      <>
                        <MetricGauge
                          label="Reliability"
                          value={row.reliabilityPct}
                          tone={
                            row.reliabilityPct < 50
                              ? 'danger'
                              : row.reliabilityPct < 75
                                ? 'warning'
                                : 'success'
                          }
                        />
                        <p className={`text-[11px] ${MUTED}`}>
                          Usually delivers in about{' '}
                          {Math.round(row.reliabilityPct)} of every 100 years.
                        </p>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Source comparison</CardTitle>
            {sourceRows.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                Nothing to compare yet.
              </p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Source
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Flow
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Reliability
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Tariff
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Limit
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sourceRows.map((row) => (
                      <tr key={row.id} className="border-b border-border/50">
                        <th scope="row" className="py-1 text-left font-normal">
                          <span>{row.label ?? row.id}</span>
                          <span className="ml-1 text-muted-foreground">
                            {row.kind}
                          </span>
                          {lowestTariff !== undefined &&
                          row.centsPerKwh === lowestTariff ? (
                            <Badge variant="secondary" className="ml-1">
                              Lowest tariff
                            </Badge>
                          ) : null}
                          {bestReliability !== undefined &&
                          row.reliabilityPct === bestReliability ? (
                            <Badge variant="outline" className="ml-1">
                              Most reliable
                            </Badge>
                          ) : null}
                        </th>
                        <td className="text-right">
                          {row.lpm === undefined ? '—' : `${row.lpm} LPM`}
                        </td>
                        <td className="text-right">
                          {row.reliabilityPct === undefined
                            ? '—'
                            : `${row.reliabilityPct}%`}
                        </td>
                        <td className="text-right">
                          {row.centsPerKwh === undefined
                            ? '—'
                            : `${row.centsPerKwh}¢`}
                        </td>
                        <td className="text-right">
                          {row.annualMl === undefined
                            ? '—'
                            : `${row.annualMl} ML`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {lowestTariff === undefined ? (
                  <p className={`mt-1 text-[11px] ${MUTED}`}>
                    No tariff reported, so no cheapest source is claimed.
                  </p>
                ) : null}
              </div>
            )}
            <div className="space-y-1 border-t pt-2">
              <p className={LABEL}>Engine source options · drought-adjusted</p>
              {engineSources.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>
                  Not published - no field reports catalog source options.
                </p>
              ) : (
                <div className="overflow-auto">
                  <table className="w-full text-xs tabular-nums">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th scope="col" className="py-1 font-medium">
                          Source
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Deliverable flow
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Tariff
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Reliability
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Drought factor
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {engineSources.map((option) => (
                        <tr
                          key={option.id}
                          className="border-b border-border/50"
                        >
                          <th
                            scope="row"
                            className="py-1 text-left font-normal"
                          >
                            <span className="font-mono">{option.id}</span>
                            <span className="ml-1 text-muted-foreground">
                              {option.sourceType}
                            </span>
                            {option.recommended === true ? (
                              <Badge variant="secondary" className="ml-1">
                                Recommended
                              </Badge>
                            ) : null}
                          </th>
                          <td className="text-right">
                            {option.reliableFlowLpm === undefined
                              ? 'Not published'
                              : `${option.reliableFlowLpm.toLocaleString()} LPM`}
                          </td>
                          <td className="text-right">
                            {option.costCentsPerMl === undefined
                              ? 'Not published'
                              : `${option.costCentsPerMl}¢/ML`}
                          </td>
                          <td className="text-right">
                            {option.reliabilityPct === undefined
                              ? 'Not published'
                              : `${option.reliabilityPct}%`}
                          </td>
                          <td className="text-right">
                            {option.availabilityFactor === undefined
                              ? 'Not published'
                              : `${Math.round(option.availabilityFactor * 100)}%`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className={`mt-1 text-[11px] ${MUTED}`}>
                    Flow is what the engine expects to deliver after the drought
                    cut; the tariff is per megalitre.
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Stock water &amp; freeze</CardTitle>
            {stockWater.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No herd water record reported. A trough appears here once the
                engine publishes a herd's water quality.
              </p>
            ) : (
              <ul className="space-y-1">
                {stockWater.map((row) => (
                  <li key={row.herdId} className="rounded border p-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono">{row.herdId}</span>
                      {row.head === undefined ? null : (
                        <span className={MUTED}>{row.head} head</span>
                      )}
                      <Badge
                        variant={
                          row.freezeState === 'unheated'
                            ? 'destructive'
                            : row.freezeState === 'heated'
                              ? 'secondary'
                              : 'outline'
                        }
                        className="ml-auto"
                      >
                        {row.freezeState === 'heated'
                          ? 'trough heated'
                          : row.freezeState === 'unheated'
                            ? 'trough can freeze'
                            : 'trough not reported'}
                      </Badge>
                    </div>
                    <dl className="mt-1 grid grid-cols-2 gap-x-3 tabular-nums">
                      <dt className={MUTED}>Water reserve</dt>
                      <dd className="text-right">
                        {row.waterReserveL === undefined
                          ? 'Not published'
                          : `${row.waterReserveL.toLocaleString()} L${
                              row.waterDaysRemaining === undefined
                                ? ''
                                : ` · ${row.waterDaysRemaining} day(s)`
                            }`}
                      </dd>
                      <dt className={MUTED}>Frozen share</dt>
                      <dd className="text-right">
                        {row.frozenShareText ?? 'Not published'}
                      </dd>
                      <dt className={MUTED}>Trough spaces</dt>
                      <dd className="text-right">
                        {row.troughSpaces === undefined
                          ? 'Not published'
                          : row.troughSpaces}
                      </dd>
                      <dt className={MUTED}>Flow</dt>
                      <dd className="text-right">
                        {row.flowLpm === undefined
                          ? 'Not published'
                          : `${row.flowLpm} L/min`}
                      </dd>
                    </dl>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {pendingLabs.length === 0 ? null : (
          <Card>
            <CardContent className="space-y-2">
              <CardTitle>Pending lab results</CardTitle>
              <p className={`text-[11px] ${MUTED}`}>
                Soil samples in the lab: the engine publishes the result day and
                the wait, not an estimate.
              </p>
              <ul className="space-y-1 text-xs">
                {pendingLabs.map((lab) => (
                  <li
                    key={lab.key}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    <span>{lab.fieldName}</span>
                    <span className={`font-mono ${MUTED}`}>{lab.testId}</span>
                    <span className="tabular-nums">
                      {lab.days === undefined
                        ? 'result day not published'
                        : lab.days === 0
                          ? 'result due today'
                          : `result in ${lab.days} day(s)`}
                    </span>
                    {lab.availableDay === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        day {lab.availableDay}
                      </span>
                    )}
                    {lab.zoneId === undefined ? null : (
                      <span className={MUTED}>zone {lab.zoneId}</span>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Water rights</CardTitle>
            {rights.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No water-right records reported. Buy a right for a field from
                the water actions; one right covers the whole field.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {rights.map((line) => (
                  <li key={line.id} className="space-y-1 rounded border p-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span>Right {line.id}</span>
                      {fieldOfRight(line.id) === undefined ? null : (
                        <span className={MUTED}>
                          serves{' '}
                          {fieldEntityLabel({ fieldId: fieldOfRight(line.id) ?? '' })}
                        </span>
                      )}
                      {line.sourceType === undefined ? null : (
                        <Badge variant="outline">
                          {titleCase(line.sourceType)}
                        </Badge>
                      )}
                      <RightExpiryBadge
                        expiryYear={line.expiryYear}
                        yearIndex={context.session.yearIndex}
                      />
                      <span className="ml-auto tabular-nums">
                        {line.remainingMl === undefined
                          ? 'remaining unknown'
                          : `${line.remainingMl} ML left`}
                      </span>
                    </div>
                    <p className={`text-[11px] ${MUTED}`}>
                      {joinParts([
                        line.acres === undefined
                          ? undefined
                          : `${line.acres} ac`,
                        line.expiryYear === undefined
                          ? undefined
                          : `expires year ${line.expiryYear}`,
                        line.limitMl === undefined
                          ? undefined
                          : `limit ${line.limitMl} ML`,
                        line.usedMl === undefined
                          ? undefined
                          : `used ${line.usedMl} ML`,
                        line.tariffCentsPerKwh === undefined
                          ? undefined
                          : `${line.tariffCentsPerKwh}¢/kWh`,
                        line.curtailmentPct === undefined
                          ? undefined
                          : `curtailed ${line.curtailmentPct}%`,
                        line.priorityYear === undefined
                          ? undefined
                          : `priority ${line.priorityYear}`,
                      ])}
                    </p>
                    {buyRightAction === undefined ? null : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!buyRightAction.available}
                          title={
                            buyRightAction.reason ?? buyRightAction.description
                          }
                          onClick={() =>
                            open(
                              buyRightAction.id,
                              buyRightPrefill(
                                fieldOfRight(line.id),
                                line.sourceType,
                              ),
                            )
                          }
                        >
                          Renew
                        </Button>
                        {buyRightAction.available === false &&
                        buyRightAction.reason !== undefined ? (
                          <p className={`text-[11px] ${MUTED}`}>
                            Renew is unavailable: {buyRightAction.reason}
                          </p>
                        ) : null}
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {rights.length === 0 ? null : (
              <p className={`text-[11px] ${MUTED}`}>
                Renew buys a fresh right for the field: the used ML carries
                over to the new right and the expiry restarts from this year.
                A right always covers the whole field, and the energy tariff
                comes from the catalog, so the form&apos;s acres and tariff are
                fixed.
              </p>
            )}
            {renewals.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No renewal details reported for any right.
              </p>
            ) : (
              <div className="overflow-auto border-t pt-2">
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Renewals · reported values only
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Right
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Acres
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Expires
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Days left
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Remaining
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Renewal fee
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {renewals.map((row) => (
                      <tr key={row.id} className="border-b border-border/50">
                        <th scope="row" className="py-1 text-left font-normal">
                          <span className="font-mono">
                            {row.rightId ?? row.id}
                          </span>
                          {row.rightId === undefined ? null : (
                            <span className="ml-1 text-muted-foreground">
                              {row.id}
                            </span>
                          )}
                        </th>
                        <td className="text-right">
                          {row.acres === undefined ? '—' : row.acres}
                        </td>
                        <td className="text-right">
                          {row.expiresYear === undefined &&
                          row.expiresDay === undefined
                            ? '—'
                            : joinParts([
                                row.expiresYear === undefined
                                  ? undefined
                                  : `yr ${row.expiresYear}`,
                                row.expiresDay === undefined
                                  ? undefined
                                  : `day ${row.expiresDay}`,
                              ])}
                        </td>
                        <td className="py-1 text-right">
                          {row.daysLeft === undefined ? (
                            'Not published'
                          ) : (
                            <Badge variant={daysLeftVariant(row.daysLeft)}>
                              {row.daysLeft < 0
                                ? `${Math.abs(row.daysLeft)} days overdue`
                                : `${row.daysLeft} days`}
                            </Badge>
                          )}
                        </td>
                        <td className="text-right">
                          {row.remainingMl === undefined
                            ? '—'
                            : `${row.remainingMl} ML`}
                        </td>
                        <td className="text-right">
                          {row.renewalFeeCents === undefined
                            ? 'Not published'
                            : money(row.renewalFeeCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {renewals.every((row) => row.daysLeft === undefined) ? (
                  <p className={`mt-1 text-[11px] ${MUTED}`}>
                    No expiry countdown reported.
                  </p>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Pivot panel</CardTitle>
            {pivotFields.length === 0 && pivotMachines.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No pivot reported.
              </p>
            ) : (
              <>
                {pivotFields.map((entry) => (
                  <div
                    key={entry.id}
                    className="space-y-1 rounded border p-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono">{entry.id}</span>
                      <Badge variant="outline" className="ml-auto">
                        {entry.pct < 70
                          ? 'clog risk'
                          : entry.pct < 85
                            ? 'uneven'
                            : 'good'}
                      </Badge>
                    </div>
                    <MetricGauge
                      label="Uniformity"
                      value={entry.pct}
                      tone={
                        entry.pct < 70
                          ? 'danger'
                          : entry.pct < 85
                            ? 'warning'
                            : 'success'
                      }
                    />
                  </div>
                ))}
                {pivotMachines.map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center gap-2 rounded border p-2 text-xs"
                  >
                    <span className="font-mono">{row.id}</span>
                    {row.lpm === undefined ? null : (
                      <span className={MUTED}>{row.lpm} LPM</span>
                    )}
                    <Badge
                      variant={statusVariant(row.status)}
                      className="ml-auto"
                    >
                      {row.status ?? 'status unknown'}
                    </Badge>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Frost watch &amp; winterisation</CardTitle>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {tonightMinC === undefined ? null : (
                <span>Tonight {tonightMinC} °C</span>
              )}
              {freezeRisk || (tonightMinC !== undefined && tonightMinC <= 0) ? (
                <Badge variant="destructive">freeze risk</Badge>
              ) : null}
              {forecastMinC === undefined ? null : (
                <span className={MUTED}>forecast {forecastMinC} °C</span>
              )}
              {exposureBand === undefined ? null : (
                <Badge variant="outline">exposure {exposureBand}</Badge>
              )}
              {deadlineDay === undefined ? null : (
                <span className="ml-auto tabular-nums">
                  Winterise by day {deadlineDay}
                  {deadlineDay - context.session.day >= 0
                    ? ` · ${deadlineDay - context.session.day} day${
                        deadlineDay - context.session.day === 1 ? '' : 's'
                      } left`
                    : ` · ${Math.abs(deadlineDay - context.session.day)} day${
                        Math.abs(deadlineDay - context.session.day) === 1
                          ? ''
                          : 's'
                      } past the deadline`}
                </span>
              )}
            </div>
            {dueCount === undefined ? null : (
              <p className={`text-xs ${MUTED}`}>
                {dueCount === 0
                  ? 'No system overdue.'
                  : `${dueCount} system${dueCount === 1 ? '' : 's'} not winterised.`}
              </p>
            )}
            {projectedFields === undefined ? null : (
              <p className={`text-[11px] ${MUTED}`}>
                {projectedFields.length === 0
                  ? 'No fields are projected for winterisation.'
                  : `Projected fields: ${projectedFields.join(', ')}`}
              </p>
            )}
            {winter.rows.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No frost or winterisation rows reported.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {winter.rows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-baseline gap-2 rounded border px-2 py-1"
                  >
                    <span>{row.label ?? row.id}</span>
                    {row.status === undefined ? null : (
                      <Badge variant={statusVariant(row.status)}>
                        {row.status}
                      </Badge>
                    )}
                    <span className="ml-auto tabular-nums text-muted-foreground">
                      {joinParts([
                        row.dueDay === undefined
                          ? undefined
                          : `due day ${row.dueDay}`,
                        row.daysLeft === undefined
                          ? undefined
                          : `${row.daysLeft} days left`,
                      ])}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {burstCostCents === undefined ? null : (
              <p className={`text-[11px] ${MUTED}`}>
                Burst repair estimate {money(burstCostCents)}
              </p>
            )}
            <div className="space-y-1 border-t pt-2">
              <div className="flex flex-wrap items-baseline gap-2 text-xs">
                <h4 className={LABEL}>Winterisation checklist</h4>
                {winterChecklist.rows.length === 0 ? null : (
                  <span className={`ml-auto ${MUTED}`}>
                    {checklistDone} of {winterChecklist.rows.length} done
                  </span>
                )}
              </div>
              {winterChecklist.rows.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>
                  No winterisation checklist reported.
                </p>
              ) : (
                <>
                  <MetricGauge
                    label="Winterisation done"
                    value={checklistDone}
                    max={winterChecklist.rows.length}
                    unit={`/${winterChecklist.rows.length}`}
                    tone={
                      checklistDone === winterChecklist.rows.length
                        ? 'success'
                        : 'warning'
                    }
                  />
                  <ul className="space-y-0.5 text-xs">
                    {winterChecklist.rows.map((row, index) => (
                      <li
                        key={`${row.id}-${row.item}-${index}`}
                        className="flex flex-wrap items-baseline gap-2 rounded border px-2 py-1"
                      >
                        <span>{fieldEntityLabel({ fieldId: row.id })}</span>
                        <span>{titleCase(row.item)}</span>
                        <Badge
                          variant={row.done ? 'secondary' : 'outline'}
                          className="ml-auto"
                        >
                          {row.done ? 'done' : 'not done'}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {winterChecklist.repairWindow === undefined ? null : (
                <p className={`text-[11px] ${MUTED}`}>
                  {joinParts([
                    winterChecklist.repairWindow.daysLeft === undefined
                      ? undefined
                      : `Repair window ${winterChecklist.repairWindow.daysLeft} days left`,
                    winterChecklist.repairWindow.burstCostCents === undefined
                      ? undefined
                      : `repair ${money(winterChecklist.repairWindow.burstCostCents)}`,
                  ])}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Energy &amp; export</CardTitle>
          <p className={`text-[11px] ${MUTED}`}>
            Energy sites settle once a year, and the export meter is the
            cash-out step. A value the engine has not published is marked, never
            estimated here.
          </p>
          {energySites.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              No energy installations reported. Convert a field from the Shop or
              the specialist energy tools.
            </p>
          ) : (
            <ul className="space-y-1">
              {energySites.map((site) => (
                <li
                  key={site.id}
                  className="space-y-1 rounded border p-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      {site.label ?? `${titleCase(site.technology ?? 'Energy')} site`}
                    </span>
                    <Badge variant="outline">
                      {site.technology ?? 'technology not published'}
                    </Badge>
                    {site.settledThisYear === undefined ? null : (
                      <Badge
                        variant={site.settledThisYear ? 'secondary' : 'outline'}
                      >
                        {site.settledThisYear
                          ? 'settled this year'
                          : 'not settled this year'}
                      </Badge>
                    )}
                    {site.fieldId === undefined ? null : (
                      <span className={MUTED}>
                        on {fieldEntityLabel({ fieldId: site.fieldId })}
                      </span>
                    )}
                  </div>
                  {site.conditionPct === undefined ? (
                    <p className={`text-[11px] ${MUTED}`}>
                      Structure condition: Not published - no matching structure
                      record.
                    </p>
                  ) : (
                    <MetricGauge
                      label="Structure condition"
                      value={site.conditionPct}
                      tone={
                        site.conditionPct < 40
                          ? 'danger'
                          : site.conditionPct < 70
                            ? 'warning'
                            : 'success'
                      }
                    />
                  )}
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 tabular-nums">
                    <dt className={MUTED}>Capacity</dt>
                    <dd className="text-right">
                      {site.capacityKw === undefined
                        ? 'Not published'
                        : `${site.capacityKw} kW`}
                    </dd>
                    <dt className={MUTED}>Performance ratio</dt>
                    <dd className="text-right">
                      {site.performanceRatio === undefined
                        ? 'Not published'
                        : `${Math.round(site.performanceRatio * 100) / 100} · ${
                            site.performanceRatio <= 1
                              ? `${Math.round(site.performanceRatio * 100)}% of the sun's energy after heat, wiring and inverter losses`
                              : 'engine value'
                          }`}
                    </dd>
                    <dt className={MUTED}>Today&apos;s sun</dt>
                    <dd className="text-right">
                      {site.solarMjToday === undefined
                        ? 'Not published'
                        : `${site.solarMjToday} MJ/m²`}
                    </dd>
                    {(() => {
                      const solarBand =
                        site.fieldId === undefined
                          ? undefined
                          : context.desks?.weather?.fieldOutlooks
                              ?.find((outlook) => outlook.fieldId === site.fieldId)
                              ?.forecast.band?.solarMj;
                      if (solarBand === undefined) return null;
                      return (
                        <>
                          <dt className={MUTED}>Sun forecast (80%)</dt>
                          <dd className="text-right tabular-nums">
                            {solarBand.p10}–{solarBand.p90} MJ/m² · p50{' '}
                            {solarBand.p50}
                          </dd>
                        </>
                      );
                    })()}
                    <dt className={MUTED}>Today&apos;s production</dt>
                    <dd className="text-right tabular-nums">
                      {site.todayKwh === undefined
                        ? 'Not published'
                        : `${site.todayKwh} kWh`}
                    </dd>
                    <dt className={MUTED}>Capital</dt>
                    <dd className="text-right">
                      {site.capitalCents === undefined
                        ? 'Not published'
                        : money(site.capitalCents)}
                    </dd>
                    <dt className={MUTED}>Annual revenue (engine)</dt>
                    <dd className="text-right">
                      {site.annualRevenueCents === undefined
                        ? 'Not published'
                        : money(site.annualRevenueCents)}
                    </dd>
                    <dt className={MUTED}>Simple payback</dt>
                    <dd className="text-right">
                      {site.capitalCents === undefined ||
                      site.annualRevenueCents === undefined ||
                      site.annualRevenueCents <= 0
                        ? 'Not published'
                        : `≈ ${(site.capitalCents / site.annualRevenueCents).toFixed(1)} years`}
                    </dd>
                    <dt className={MUTED}>Decommission liability</dt>
                    <dd className="text-right">
                      {site.decommissionLiabilityCents === undefined
                        ? 'Not published'
                        : money(site.decommissionLiabilityCents)}
                    </dd>
                    <dt className={MUTED}>Last settled kWh</dt>
                    <dd className="text-right">
                      {site.lastSettledKwhGenerated === undefined
                        ? 'Not published - no settlement yet'
                        : site.lastSettledKwhGenerated.toLocaleString()}
                    </dd>
                    <dt className={MUTED}>Last settled year</dt>
                    <dd className="text-right">
                      {site.lastSettledYearIndex === undefined
                        ? 'Not published'
                        : `year ${site.lastSettledYearIndex}`}
                    </dd>
                    <dt className={MUTED}>Settlement due</dt>
                    <dd className="text-right tabular-nums">
                      {site.settlementDueDay === undefined
                        ? 'Not published'
                        : `day ${site.settlementDueDay}`}
                    </dd>
                  </dl>
                </li>
              ))}
            </ul>
          )}
          <div className="space-y-1 border-t pt-2">
            <h4 className={LABEL}>Export meter</h4>
            {exportMeterKwh === undefined ? (
              <p className={`text-xs ${MUTED}`}>
                Not published - the market desk slice carries no metered export.
                The engine omits the slice when the meter reads zero or no
                export exists, so this is no reading, not a zero.
              </p>
            ) : (
              <>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs tabular-nums">
                  <dt className={MUTED}>Metered export</dt>
                  <dd className="text-right">
                    {exportMeterKwh.toLocaleString()} kWh
                  </dd>
                  <dt className={MUTED}>Tariff</dt>
                  <dd className="text-right">
                    {exportTariff === undefined
                      ? 'Not published'
                      : `${exportTariff}¢/kWh`}
                  </dd>
                  <dt className={MUTED}>Credit</dt>
                  <dd className="text-right">
                    {exportCreditCents === undefined
                      ? 'Not published'
                      : money(exportCreditCents)}
                  </dd>
                  <dt className={MUTED}>Export share</dt>
                  <dd className="text-right">
                    {exportSharePct === undefined
                      ? 'Not published'
                      : `${exportSharePct}% of generation`}
                  </dd>
                </dl>
                {gridUp !== false ? null : (
                  <p className="text-xs text-destructive">
                    Grid is down - settlement is refused until power returns. A
                    backup generator carries the farm load; it does not connect
                    the export meter to the grid.
                  </p>
                )}
                {exportAction === undefined ? (
                  <p className={`text-[11px] ${MUTED}`}>
                    No export settlement action is available in this phase.
                  </p>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-11"
                    onClick={() => open(exportAction.id)}
                  >
                    {exportCreditCents === undefined
                      ? 'Settle export'
                      : `Settle export · ${money(exportCreditCents)}`}
                  </Button>
                )}
                <p className={`text-[11px] ${MUTED}`}>
                  {exportSharePct === undefined
                    ? "The engine's export share and the exact quote are not published in this slice; the credit above is the engine's last published estimate."
                    : `The engine routes ${exportSharePct}% of generation to the grid; the credit above is the engine's last published estimate.`}
                </p>
              </>
            )}
          </div>
          <div className="space-y-1 border-t pt-2">
            <h4 className={LABEL}>Digester</h4>
            <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs tabular-nums">
              <dt className={MUTED}>Annual revenue (engine)</dt>
              <dd className="text-right">
                {digesterAnnualRevenueCents === undefined
                  ? 'Not published'
                  : money(digesterAnnualRevenueCents)}
              </dd>
              <dt className={MUTED}>Herd gate / capacity</dt>
              <dd className="text-right">Not published by this slice</dd>
              <dt className={MUTED}>Last settlement year</dt>
              <dd className="text-right">Not published by this slice</dd>
              <dt className={MUTED}>Digestate available</dt>
              <dd className="text-right">Not published by this slice</dd>
            </dl>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Irrigation planner</CardTitle>
          <p className={`text-[11px] ${MUTED}`}>
            One row per field, sorted by stage weight then driest soil. Days
            left in the window is not published; the suggested depth is the
            engine&apos;s sensor-informed advice, tagged by source.
          </p>
          {plannerRows.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No fields reported.
            </p>
          ) : (
            <div className="overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Field
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Stage
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Soil water
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Stress
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Advised
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Source · tariff
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Pass
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {plannerRows.map((row) => (
                    <tr key={row.fieldId} className="border-b border-border/50">
                      <th scope="row" className="py-1 text-left font-normal">
                        <span>{fieldEntityLabel({ fieldId: row.fieldId })}</span>
                      </th>
                      <td className="py-1">
                        {row.crop === undefined && row.stage === undefined
                          ? 'fallow'
                          : [row.crop, row.stage]
                              .filter(
                                (part): part is string => part !== undefined,
                              )
                              .join(' · ')}
                        {row.stageWeight === undefined ? null : (
                          <Badge
                            variant={
                              row.inPeakWindow === true
                                ? 'secondary'
                                : 'outline'
                            }
                            className="ml-1"
                          >
                            ×{row.stageWeight}
                            {row.inPeakWindow === true ? ' peak' : ''}
                          </Badge>
                        )}
                      </td>
                      <td className="py-1 text-right">
                        {row.soilWaterMm === undefined
                          ? 'Not published'
                          : `${row.soilWaterMm}${row.fieldCapacityMm === undefined ? '' : ` / ${row.fieldCapacityMm}`} mm`}
                      </td>
                      <td className="py-1 text-right">
                        {row.stressPct === undefined
                          ? 'Not published'
                          : `${row.stressPct}%`}
                      </td>
                      <td className="py-1 text-right">
                        {row.advisedMm === undefined ? (
                          'Not published'
                        ) : (
                          <>
                            {row.advisedMm} mm
                            <Badge
                              variant={
                                row.adviceSensorDerived === true
                                  ? 'secondary'
                                  : 'outline'
                              }
                              className="ml-1"
                              title={
                                row.adviceConfidencePct === undefined
                                  ? undefined
                                  : `confidence ${row.adviceConfidencePct}%`
                              }
                            >
                              {row.adviceSensorDerived === true
                                ? 'sensor'
                                : 'modelled'}
                            </Badge>
                          </>
                        )}
                      </td>
                      <td className="py-1 text-right">
                        {row.sourceKind === undefined
                          ? 'Not published'
                          : `${row.sourceKind} · ${row.sourceId ?? 'source'}`}
                        {row.tariffCentsPerMl === undefined
                          ? ''
                          : ` · ${row.tariffCentsPerMl}¢/ML`}
                        {row.serviceStatus === undefined
                          ? ''
                          : ` · ${row.serviceStatus}`}
                      </td>
                      <td className="py-1 text-right">
                        {irrigateAction === undefined ? (
                          <span className={MUTED}>Not offered</span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="min-h-11"
                            disabled={
                              irrigateAction.available !== true ||
                              row.nextRejectionCode !== undefined
                            }
                            title={
                              row.nextRejectionReason ??
                              irrigateAction.reason ??
                              irrigateAction.description
                            }
                            onClick={() =>
                              open(irrigateAction.id, {}, row.fieldId)
                            }
                          >
                            Irrigate
                          </Button>
                        )}
                        {irrigateAction !== undefined &&
                        (irrigateAction.available !== true ||
                          row.nextRejectionCode !== undefined) ? (
                          <p className="mt-1 max-w-40 text-[10px] text-muted-foreground">
                            {row.nextRejectionReason ??
                              irrigateAction.reason ??
                              'Irrigation is not available right now.'}
                          </p>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Water service</CardTitle>
          <p className={`text-[11px] ${MUTED}`}>
            The engine's own per-field readout: source, flow, tariff and the
            first refusal it would give a pass. Advisory only - the pass still
            settles in the engine. Drought severity is the cut the engine
            applies to deliverable flow; its cutoff is engine-owned and not
            republished here.
          </p>
          {serviceRows.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              Not published - no field reports a water service block.
            </p>
          ) : (
            <ul className="space-y-1 text-xs">
              {serviceRows.map((row) => (
                <li key={row.fieldId} className="space-y-1 rounded border p-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{fieldEntityLabel({ fieldId: row.fieldId })}</span>
                    <Badge variant="outline">{titleCase(row.kind)}</Badge>
                    <span className={MUTED}>{row.sourceId}</span>
                    <Badge
                      variant={
                        row.status === 'blocked'
                          ? 'destructive'
                          : row.status === 'curtailed'
                            ? 'secondary'
                            : 'outline'
                      }
                      className="ml-auto"
                    >
                      {row.status ?? 'status not published'}
                    </Badge>
                  </div>
                  <div className={`flex flex-wrap gap-x-3 gap-y-0.5 ${MUTED}`}>
                    <span>
                      Flow:{' '}
                      {row.flowPerHour === undefined
                        ? 'Not published'
                        : `${row.flowPerHour.toLocaleString()} L/h`}
                    </span>
                    {row.annualLimitMl === undefined &&
                    row.remainingMl === undefined &&
                    row.dailyCapacityMm === undefined ? null : (
                      <span>
                        Annual limit:{' '}
                        {row.annualLimitMl === undefined
                          ? 'Not published'
                          : `${row.annualLimitMl} ML`}
                        {row.remainingMl === undefined
                          ? ''
                          : ` · ${row.remainingMl} ML remaining`}
                        {row.dailyCapacityMm === undefined
                          ? ''
                          : ` · ${row.dailyCapacityMm} mm/day`}
                      </span>
                    )}
                    <span>
                      Tariff:{' '}
                      {row.tariffCentsPerUnit === undefined
                        ? 'Not published'
                        : `${row.tariffCentsPerUnit}¢/${row.tariffUnit ?? 'unit'}`}
                    </span>
                    <span>
                      Reliability:{' '}
                      {row.reliabilityPct === undefined
                        ? 'Not published'
                        : `${row.reliabilityPct}%`}
                    </span>
                    <span>
                      Curtailment:{' '}
                      {row.curtailmentRightPct === undefined
                        ? 'Not published'
                        : `${row.curtailmentRightPct}%${row.curtailmentAdvisoryRisk === undefined ? '' : ` · risk ${row.curtailmentAdvisoryRisk}`}`}
                    </span>
                    <span>
                      Drought severity:{' '}
                      {row.droughtSeverity === undefined
                        ? 'Not published'
                        : `${Math.round(row.droughtSeverity * 100)}% (${
                            row.droughtSeverity >= 0.5
                              ? 'severe'
                              : row.droughtSeverity >= 0.2
                                ? 'moderate'
                                : 'mild'
                          })`}
                    </span>
                    <span>
                      Expires:{' '}
                      {row.expiresYearIndex === undefined
                        ? 'no expiry reported'
                        : `year ${row.expiresYearIndex}`}
                    </span>
                  </div>
                  {row.nextRejectionCode === undefined ? null : (
                    <p className="text-destructive">
                      Next refusal: {explainCode(row.nextRejectionCode)} -{' '}
                      {row.nextRejectionReason ?? 'no reason published'}
                      {row.enablingTool === undefined
                        ? ''
                        : ` · next step: ${toolLabel(row.enablingTool)}`}
                    </p>
                  )}
                  {row.pivotUniformityPct === undefined ? null : (
                    <MetricGauge
                      label={`Pivot uniformity${row.pivotClogged === true ? ' · clog risk' : ''}`}
                      value={row.pivotUniformityPct}
                      tone={
                        row.pivotClogged === true
                          ? 'danger'
                          : row.pivotUniformityPct < 85
                            ? 'warning'
                            : 'success'
                      }
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Zone factors</CardTitle>
            {zoneRows.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No zone factors reported.
              </p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                    Per field · only reported values
                  </caption>
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Field
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Kc
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Stress
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Soil water
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Stage weight
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {zoneRows.map((row) => (
                      <tr
                        key={row.fieldId}
                        className="border-b border-border/50"
                      >
                        <th scope="row" className="py-1 text-left font-normal">
                          <span>{fieldEntityLabel({ fieldId: row.fieldId })}</span>
                        </th>
                        <td className="text-right">
                          {row.kc === undefined ? '—' : row.kc}
                        </td>
                        <td className="text-right">
                          {row.stressPct === undefined
                            ? '—'
                            : `${row.stressPct}%`}
                        </td>
                        <td className="text-right">
                          {row.soilWaterMm === undefined
                            ? '—'
                            : `${row.soilWaterMm} mm`}
                        </td>
                        <td className="text-right">
                          {row.stageWeightMm === undefined
                            ? '—'
                            : `${row.stageWeightMm} mm`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Sensor confidence</CardTitle>
            {sensorRows.length === 0 ? (
              <p className={`py-2 text-center text-sm ${MUTED}`}>
                No sensor confidence reported.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {sensorRows.map((row) => (
                  <li
                    key={row.sensorId}
                    className="space-y-1 rounded border p-2"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span>{row.label ?? `Sensor ${row.sensorId}`}</span>
                      {row.fieldId === undefined ? null : (
                        <span className={MUTED}>
                          on {fieldEntityLabel({ fieldId: row.fieldId })}
                        </span>
                      )}
                      {row.status === undefined ? null : (
                        <Badge
                          variant={statusVariant(row.status)}
                          className="ml-auto"
                        >
                          {row.status}
                        </Badge>
                      )}
                    </div>
                    {row.confidencePct === undefined ? null : (
                      <MetricGauge
                        label="Confidence"
                        value={row.confidencePct}
                        tone={
                          row.confidencePct < 50
                            ? 'danger'
                            : row.confidencePct < 75
                              ? 'warning'
                              : 'success'
                        }
                      />
                    )}
                    {row.confidencePct === undefined ? (
                      <p className={`text-[11px] ${MUTED}`}>
                        Confidence not reported.
                      </p>
                    ) : null}
                    {row.lastReadDay === undefined ? null : (
                      <p className={`text-[11px] ${MUTED}`}>
                        Last read day {row.lastReadDay}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <p className={`text-[11px] ${MUTED}`}>
              Sensor advice is an estimate, not truth; walk the field before a
              large pass.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Drainage</CardTitle>
          {fieldRows.length === 0 ? null : (
            <div className="space-y-1 overflow-auto">
              <p className={LABEL}>Per field · engine drainage facts</p>
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Field
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Pore space
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Ponded
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Tile
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Effective
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Retention
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Outlet
                    </th>
                    <th scope="col" className="py-1 text-right font-medium">
                      Traffic
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fieldRows.map((row, index) => {
                    const id =
                      typeof row['fieldId'] === 'string'
                        ? row['fieldId']
                        : typeof row['id'] === 'string'
                          ? row['id']
                          : `field-${index + 1}`;
                    const wfps = numberValue(row['waterFilledPoreSpace']);
                    const ponded = numberValue(row['pondDepthMm']);
                    const tileInstalled = row['tileInstalled'] === true;
                    const tileCondition = numberValue(row['tileConditionPct']);
                    const effective = numberValue(
                      row['effectiveDrainageMmPerDay'],
                    );
                    const outletBlocked = row['outletBlocked'] === true;
                    const outletControl =
                      typeof row['outletControl'] === 'string'
                        ? row['outletControl']
                        : undefined;
                    const retention = asRecord(row['drainageRetention']);
                    const retentionFraction = numberValue(
                      retention['fraction'],
                    );
                    const retentionBasis =
                      typeof retention['basis'] === 'string'
                        ? retention['basis']
                        : undefined;
                    const blowout = row['tileBlowout'] === true;
                    const blowoutDetail = asRecord(row['tileBlowoutDetail']);
                    const blowoutCause =
                      typeof blowoutDetail['cause'] === 'string'
                        ? blowoutDetail['cause']
                        : undefined;
                    const blowoutBefore = numberValue(
                      blowoutDetail['drainageCoefficientBeforeMmPerDay'],
                    );
                    const blowoutAfter = numberValue(
                      blowoutDetail['drainageCoefficientAfterMmPerDay'],
                    );
                    const blowoutWet = numberValue(
                      blowoutDetail['wetSpotFraction'],
                    );
                    const blowoutRepair = numberValue(
                      blowoutDetail['repairCostCents'],
                    );
                    const tilePreview = asRecord(row['tileInstallPreview']);
                    const tilePreviewCost = numberValue(tilePreview['costCents']);
                    const tilePreviewCapacity = numberValue(
                      tilePreview['drainageCoefficientMmPerDay'],
                    );
                    const trafficable =
                      typeof row['trafficable'] === 'boolean'
                        ? row['trafficable']
                        : undefined;
                    const trafficReason =
                      typeof row['trafficabilityReason'] === 'string'
                        ? row['trafficabilityReason']
                        : undefined;
                    return (
                      <tr key={id} className="border-b border-border/50">
                        <th scope="row" className="py-1 text-left font-normal">
                          <span>{fieldEntityLabel({ fieldId: id })}</span>
                          {blowout ? (
                            <Badge variant="destructive" className="ml-1">
                              tile blowout
                            </Badge>
                          ) : null}
                        </th>
                        <td className="py-1 text-right">
                          {wfps === undefined
                            ? 'Not published'
                            : `${Math.round(wfps * 100)}%`}
                        </td>
                        <td className="py-1 text-right">
                          {ponded === undefined
                            ? 'none'
                            : `${Math.round(ponded * 10) / 10} mm`}
                        </td>
                        <td className="py-1 text-right">
                          {tileInstalled ? (
                            `installed${tileCondition === undefined ? '' : ` · ${tileCondition}%`}`
                          ) : (
                            <span>
                              none
                              {tilePreviewCost === undefined ? null : (
                                <span
                                  className={`block text-[10px] ${MUTED}`}
                                >
                                  install ≈ {money(tilePreviewCost)}
                                  {tilePreviewCapacity === undefined
                                    ? ''
                                    : ` · ${tilePreviewCapacity} mm/day`}
                                </span>
                              )}
                              {installTile === undefined ? null : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="mt-0.5 min-h-11"
                                  disabled={!installTile.available}
                                  title={
                                    installTile.reason ?? installTile.description
                                  }
                                  onClick={() =>
                                    open(installTile.id, { field_id: id })
                                  }
                                >
                                  Install tile
                                </Button>
                              )}
                            </span>
                          )}
                          {blowoutCause === undefined ? null : (
                            <span className="block text-[10px] text-destructive">
                              {blowoutCause}
                              {blowoutBefore === undefined ||
                              blowoutAfter === undefined
                                ? ''
                                : `: ${blowoutBefore} → ${blowoutAfter} mm/day`}
                              {blowoutWet === undefined
                                ? ''
                                : ` · wet ${Math.round(blowoutWet * 100)}%`}
                              {blowoutRepair === undefined
                                ? ''
                                : ` · repair ${money(blowoutRepair)}`}
                            </span>
                          )}
                        </td>
                        <td className="py-1 text-right">
                          {!tileInstalled || effective === undefined
                            ? 'Not published'
                            : `${effective} mm/day`}
                        </td>
                        <td className="py-1 text-right">
                          {retentionFraction === undefined ? (
                            'Not published'
                          ) : (
                            <span>
                              {Math.round(retentionFraction * 100)}%
                              {retentionBasis === undefined ? null : (
                                <span
                                  className={`block text-[10px] ${MUTED}`}
                                >
                                  {retentionBasis}
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                        <td className="py-1 text-right">
                          {outletBlocked
                            ? 'blocked'
                            : outletControl === undefined
                              ? tileInstalled
                                ? 'open'
                                : 'none'
                              : titleCase(outletControl.replace(/[_-]+/g, ' '))}
                        </td>
                        <td className="py-1 text-right">
                          {trafficable === undefined ? (
                            'Not published'
                          ) : (
                            <span title={trafficReason}>
                              {trafficable ? 'trafficable' : 'not trafficable'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className={`text-[11px] ${MUTED}`}>
                Waterlogging band: Not published - the engine reports pore
                space, ponded depth and trafficability, not a dry/moist/
                waterlogged word. Retention is the share a controlled outlet
                holds back; its basis names the outlet mode and set day.
              </p>
              <p className={`text-[11px] ${MUTED}`}>
                Flood risk:{' '}
                {floodIncidents.length > 0
                  ? `${floodIncidents.length} open flood incident${floodIncidents.length === 1 ? '' : 's'} - see the Security desk for the response playbook`
                  : floodProtected === undefined
                    ? 'Not published by this observation'
                    : `${floodProtected.machines} machines and ${floodProtected.structures} structures are flood-protected`}
                . Low-spot elevations are Not published, so no low-spot brief is
                drawn here.
              </p>
              {waterwayRows.length === 0 ? null : (
                <p className={`text-[11px] ${MUTED}`}>
                  Waterways:{' '}
                  {waterwayRows
                    .map(
                      (row) =>
                        `${row.id}${
                          row.fraction === undefined
                            ? ''
                            : ` ${Math.round(row.fraction * 100)}% of field`
                        }${
                          row.condition === undefined
                            ? ''
                            : ` · condition ${Math.round(row.condition)}%`
                        }`,
                    )
                    .join(' · ')}
                  . A grassed waterway carries surface runoff; low condition
                  means less of it reaches the outlet without gullying.
                </p>
              )}
            </div>
          )}
          {drainageRecords.length === 0 && drainageAssets.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              No drainage records reported.
            </p>
          ) : (
            <>
              {drainageRecords.map((record) => (
                <div
                  key={`${record.kind}:${record.id}`}
                  className="space-y-1 rounded border p-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{titleCase(record.kind)}</Badge>
                    <span className="font-mono">{record.id}</span>
                    {asRecord(record.fields)['outletBlocked'] === true ? (
                      <Badge variant="destructive" className="ml-auto">
                        outlet blocked
                      </Badge>
                    ) : null}
                  </div>
                  <FieldList entries={drainageFacts(record)} />
                </div>
              ))}
              {drainageAssets.map((asset) => {
                const id =
                  typeof asset['id'] === 'string' ? asset['id'] : 'asset';
                const kind =
                  typeof asset['kind'] === 'string' ? asset['kind'] : 'asset';
                const condition = numberValue(asset['conditionPct']);
                const failed = asset['failed'] === true;
                const dueDay = numberValue(asset['dueDay']);
                const enablingTool =
                  typeof asset['enablingTool'] === 'string'
                    ? asset['enablingTool']
                    : assetWatch.find((row) => row.assetId === id)?.enablingTool;
                const action = watchActionFor(enablingTool);
                return (
                  <div
                    key={id}
                    className="space-y-1 rounded border p-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{titleCase(kind)}</Badge>
                      <span className="font-mono">{id}</span>
                      {failed ? (
                        <Badge variant="destructive" className="ml-auto">
                          failed
                        </Badge>
                      ) : dueDay === undefined ? null : (
                        <span className={`ml-auto ${MUTED}`}>
                          due day {dueDay}
                        </span>
                      )}
                    </div>
                    {condition === undefined ? null : (
                      <MetricGauge
                        label="Condition"
                        value={condition}
                        tone={
                          condition < 40
                            ? 'danger'
                            : condition < 70
                              ? 'warning'
                              : 'success'
                        }
                      />
                    )}
                    {failed && action !== undefined ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => open(action.id, { assetId: id })}
                      >
                        {action.label}
                      </Button>
                    ) : null}
                  </div>
                );
              })}
              {drainageAssets.length === 0 ? null : (
                <p className={`text-[11px] ${MUTED}`}>
                  Asset value and liens: Not published in this view; the
                  balance sheet carries booked infrastructure value.
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Infrastructure watch</CardTitle>
          <p className={`text-[11px] ${MUTED}`}>
            The engine's own watch list: condition, service state and the work
            each asset gates. A row appears here for every asset that can block
            work, not only drainage kinds.
          </p>
          {blockedWatch.length === 0 ? null : (
            <div
              role="alert"
              className="space-y-1 rounded border border-destructive/50 bg-destructive/10 p-2 text-xs"
            >
              {blockedWatch.map((row) => {
                const action = watchActionFor(row.enablingTool);
                return (
                  <div
                    key={row.assetId}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <Badge variant="destructive">blocked</Badge>
                    <span>
                      {row.affects.includes('field_access')
                        ? `Field access is blocked - ${row.kind} `
                        : row.affects.length === 0
                          ? `Out of service - ${row.kind} `
                          : `${row.affects.join(', ')} blocked - ${row.kind} `}
                      <span className="font-mono">{row.assetId}</span> has
                      failed.
                    </span>
                    {action === undefined ? (
                      <span className={MUTED}>
                        Repair is not available in this phase; choose another
                        field for work until it is.
                      </span>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            open(action.id, { assetId: row.assetId })
                          }
                        >
                          Repair {row.kind}
                        </Button>
                        <span className={MUTED}>
                          Or choose another field for work.
                        </span>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          {assetWatch.length === 0 ? (
            <p className={`py-2 text-center text-sm ${MUTED}`}>
              Not published - this observation carries no asset watch list.
            </p>
          ) : (
            <ul className="space-y-1">
              {assetWatch.map((row) => {
                const asset = infrastructureAssetById.get(row.assetId);
                const dueDay =
                  row.dueDay ??
                  (asset === undefined
                    ? undefined
                    : numberValue(asset['dueDay']));
                const action = watchActionFor(row.enablingTool);
                const daysUntil =
                  row.daysUntilDue ??
                  (dueDay === undefined
                    ? undefined
                    : dueDay - context.session.day);
                return (
                  <li
                    key={row.assetId}
                    className="flex flex-wrap items-center gap-2 rounded border p-2 text-xs"
                  >
                    <Badge variant="outline">{titleCase(row.kind)}</Badge>
                    <span className="font-mono">{row.assetId}</span>
                    <Badge
                      variant={
                        row.serviceState === 'blocked'
                          ? 'destructive'
                          : row.serviceState === 'degraded'
                            ? 'secondary'
                            : 'outline'
                      }
                    >
                      {row.serviceState}
                    </Badge>
                    <span className="tabular-nums">
                      condition {row.condition}%
                    </span>
                    {dueDay === undefined ? (
                      <span className={MUTED}>due day not published</span>
                    ) : (
                      <span className={`tabular-nums ${MUTED}`}>
                        due day {dueDay}
                        {daysUntil === undefined
                          ? ''
                          : daysUntil >= 0
                            ? ` · in ${daysUntil} days`
                            : ` · ${Math.abs(daysUntil)} days past due`}
                      </span>
                    )}
                    {row.affects.length === 0 ? null : (
                      <span className="flex flex-wrap gap-1">
                        {row.affects.map((affect) => (
                          <Badge key={affect} variant="secondary">
                            {affect === 'field_access'
                              ? 'Field access'
                              : titleCase(affect)}
                          </Badge>
                        ))}
                      </span>
                    )}
                    {row.affects.some((affect) =>
                      /irrigation|pump/i.test(affect),
                    ) ? (
                      <Badge
                        variant={
                          autoTransfer === false ? 'destructive' : 'outline'
                        }
                      >
                        {autoTransfer === true
                          ? 'transfer switch: backup reaches the farm'
                          : autoTransfer === false
                            ? 'transfer switch off: no backup path'
                            : 'transfer switch not published'}
                      </Badge>
                    ) : null}
                    {row.pausedWorkOrderIds.length === 0 ? null : (
                      <>
                        <span className={MUTED}>
                          holds{' '}
                          {row.pausedWorkOrderIds
                            .map((id) => {
                              const order = (
                                context.workOrders ?? []
                              ).find((entry) => entry.id === id);
                              if (order === undefined) return id;
                              return `${titleCase(order.operation)} on ${fieldEntityLabel({ fieldId: order.fieldId })}${
                                order.pausedReason == null
                                  ? ''
                                  : ` - ${order.pausedReason}`
                              }`;
                            })
                            .join('; ')}
                        </span>
                        {resumeAction === undefined ? null : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!resumeAction.available}
                            title={
                              resumeAction.reason ?? resumeAction.description
                            }
                            onClick={() =>
                              open(resumeAction.id, {
                                workOrderId: row.pausedWorkOrderIds[0],
                              })
                            }
                          >
                            Resume work
                          </Button>
                        )}
                      </>
                    )}
                    {action === undefined ? (
                      <span className={`ml-auto ${MUTED}`}>
                        {row.enablingTool === undefined
                          ? 'No action published'
                          : `${toolLabel(row.enablingTool)} is not available in this phase`}
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="ml-auto"
                        onClick={() =>
                          open(action.id, { assetId: row.assetId })
                        }
                      >
                        {action.label}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Water &amp; infrastructure records</CardTitle>
            <Input
              aria-label="Search water and infrastructure records"
              placeholder="Search water rights, wells, fences, pumps…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No water or infrastructure records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h3 className={LABEL}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={isActive(record)}
                            onClick={() => setSelected(record)}
                            className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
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
            <CardTitle>Record details</CardTitle>
            {selected === undefined ? (
              <p className={MUTED}>Select a record on the left.</p>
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
                <FieldList entries={recordFields} />
                <div>
                  <h4 className={LABEL}>Live status</h4>
                  {liveMetrics.length === 0 ? (
                    <p className={MUTED}>No live values for this record.</p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h4 className={LABEL}>Water &amp; infrastructure hints</h4>
                    <FieldList entries={hints} />
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-wrap gap-1.5">
          <CardTitle className="w-full">Quick actions</CardTitle>
          {quickActions.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              onClick={() => open(action.id, prefillFor(action, selected))}
            >
              {action.label}
            </Button>
          ))}
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No water or infrastructure actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
