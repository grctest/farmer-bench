import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import {
  CalendarStrip,
  DateWindow,
  MetricGauge,
  RiskBadge,
  StatusCard,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  type AutomationPlan,
  automationChoices,
  automationLogEntries,
  automationPlan,
  automationStatusSlice,
  backupAssets,
  powerSummary,
  ruleCatalogue,
  ruleEditPrefill,
  ruleSummary,
  serviceQueue,
} from '@/game/automation-plan';
import { asRecord } from '@/game/format.ts';
import { GLOSSARY } from '@/game/glossary';
import {
  auctionImpact,
  bookingBoard,
  calibrationBoard,
  capacityDays,
  fieldConditions,
  headerLoss,
  machineDossier,
  partsTable,
  powerCheck,
  type QuoteRow,
  quoteComparison,
  repairQuote,
  resumePlan,
  rollingWindow,
  serviceMarker,
  shopCompare,
  shopPartsBoard,
  workshopJobsBoard,
} from '@/game/machine-dossier';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import { FORAGE_COMBUSTION_MAX_LOSS_SHARE } from '@bench/engine/forage.ts';
import type { DeskProps } from './desk-types';
import { MachineCareWizard } from './machine-care-wizard';
import { PowerPanel } from './power-panel';
import { SprayerHygieneCard } from './sprayer-hygiene-card';

// @lat: [[web-client#Web client#Components#Equipment desk]]
const EQUIPMENT_KIND =
  /machine|implement|attachment|structure|bin|dryer|auction|trailer|equipment/i;
const EQUIPMENT_TOOL =
  /machine|equipment|implement|tractor|combine|planter|sprayer|trailer|storage|bin|dryer|repair|service|fuel|auction|parts/i;
const HINT_KEY =
  /condition|wear|fuel|lease|ownership|owned|owner|rent|hours|repair|downtime|capacity/i;
const STORAGE_KIND = /structure|storage|bin|silo|warehouse|dryer/i;
const AUCTION_KIND = /auction|listing/i;
const MACHINE_KIND = /machine|equipment|implement|attachment|trailer/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const WORKSHOP_GROUPS = [
  {
    label: 'Repair & service',
    pattern: /repair|service|maintenance|inspect|wrench|mechanic/i,
  },
  { label: 'Fuel', pattern: /fuel|diesel|gasoline|tank/i },
  { label: 'Parts & auction', pattern: /parts|auction|bid|listing/i },
  { label: 'Storage & drying', pattern: /storage|bin|dryer|grain|silo/i },
] as const;

type Fact = string | number | boolean;
type Selection = { readonly kind: string; readonly id: string };
type Action = DeskProps['actions'][number];

const copyId = (id: string) => void navigator.clipboard?.writeText(id);

function formatValue(key: string, value: Fact): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const rounded = Math.round(value * 10) / 10;
  return /pct|percent|condition|wear/i.test(key)
    ? `${rounded}%`
    : String(rounded);
}

function machineRecord(machine: Record<string, unknown>): EntityRecordView {
  const id =
    typeof machine['machineId'] === 'string'
      ? machine['machineId']
      : typeof machine['id'] === 'string'
        ? machine['id']
        : 'machine';
  const fields: Record<string, Fact> = {};
  for (const [key, value] of Object.entries(machine)) {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    )
      fields[key] = value;
  }
  const cropScope = machine['cropScope'];
  if (
    Array.isArray(cropScope) &&
    cropScope.length > 0 &&
    cropScope.every((entry) => typeof entry === 'string')
  ) {
    fields['cropScope'] = (cropScope as string[]).join(', ');
  }
  const name = typeof machine['name'] === 'string' ? machine['name'] : id;
  return { kind: 'machine', id, label: name, fields };
}

function conditionOf(record: EntityRecordView): number | undefined {
  const value = record.fields?.['condition'];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function conditionTone(value: number): 'success' | 'warning' | 'danger' {
  return value < 40 ? 'danger' : value < 70 ? 'warning' : 'success';
}

/** The same band as conditionTone, said in words for colour-blind readers. */
function conditionWord(value: number): 'Good' | 'Worn' | 'Critical' {
  const tone = conditionTone(value);
  return tone === 'danger' ? 'Critical' : tone === 'warning' ? 'Worn' : 'Good';
}

export type ColdWatchBand = 'cold' | 'watch' | 'warm';

/** Plain-language names for catalog capability tokens the bay groups by. */
function capabilityLabel(capability: string): string {
  const key = capability.toLowerCase();
  if (key === 'construct') return 'construction & repair';
  if (key === 'grade') return 'grading & levelling';
  if (key === 'haul') return 'hauling';
  if (key === 'lift') return 'lifting';
  return titleCase(capability);
}

export function coldWatchBand(riskPct: number): ColdWatchBand {
  if (!Number.isFinite(riskPct) || riskPct <= 0) return 'warm';
  return riskPct >= 25 ? 'cold' : 'watch';
}

function planValue(plan: AutomationPlan, label: string): string | undefined {
  return plan.lines.find((line) => line.label === label)?.value;
}

function prefillFor(
  action: Action,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const candidates = [
    `${record.kind}_id`,
    `${record.kind}Id`,
    'machine_id',
    'machineId',
  ];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function prioritize(
  actions: DeskProps['actions'],
  record: EntityRecordView | undefined,
  limit: number,
): Action[] {
  const score = (action: Action) =>
    Object.keys(prefillFor(action, record)).length > 0 ? 0 : 1;
  return [...actions]
    .sort(
      (left, right) =>
        score(left) - score(right) ||
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, limit);
}

function mergeQuotes(
  primary: readonly QuoteRow[],
  secondary: readonly QuoteRow[],
): QuoteRow[] {
  const seen = new Set<string>();
  const rows: QuoteRow[] = [];
  for (const row of [...primary, ...secondary]) {
    const key = `${row.vendor ?? ''}|${row.totalCents}|${row.days ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push(row);
  }
  return rows.sort(
    (left, right) =>
      left.totalCents - right.totalCents ||
      (left.days ?? Number.POSITIVE_INFINITY) -
        (right.days ?? Number.POSITIVE_INFINITY) ||
      (left.vendor ?? '').localeCompare(right.vendor ?? ''),
  );
}

function hintsFor(
  record: EntityRecordView,
  live: readonly RecordMetric[],
): RecordMetric[] {
  const entries: RecordMetric[] = [];
  const seen = new Set<string>();
  const push = (label: string, value: Fact) => {
    if (!HINT_KEY.test(label) || seen.has(label)) return;
    seen.add(label);
    entries.push({ label, value });
  };
  for (const [label, value] of Object.entries(record.fields ?? {}))
    push(label, value);
  for (const metric of live) push(metric.label, metric.value);
  return entries;
}

function FieldList({ entries }: { entries: readonly RecordMetric[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry) => (
        <div key={entry.label} className="contents">
          <dt className={MUTED}>{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ActionButtons({
  actions,
  selected,
  onOpen,
}: {
  actions: readonly Action[];
  selected: EntityRecordView | undefined;
  onOpen: DeskProps['onOpenAction'];
}) {
  return (
    <div className="flex flex-wrap items-start gap-1.5">
      {actions.map((action, index) => {
        const reasonId = `action-reason-${action.id}-${index}`;
        return (
          <div
            key={action.id}
            className="flex max-w-full flex-col items-start gap-0.5"
          >
            <Button
              size="sm"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              aria-describedby={
                action.available || action.reason === undefined
                  ? undefined
                  : reasonId
              }
              onClick={() => onOpen(action.id, prefillFor(action, selected))}
            >
              {action.label}
            </Button>
            {action.available || action.reason === undefined ? null : (
              <span
                id={reasonId}
                className="max-w-56 text-[10px] leading-tight text-muted-foreground"
              >
                {action.reason}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function MachineRow({
  record,
  active,
  currentDay,
  openOrders,
  onSelect,
}: {
  record: EntityRecordView;
  active: boolean;
  currentDay: number;
  openOrders?: number;
  onSelect: () => void;
}) {
  const condition = conditionOf(record);
  const fields = record.fields ?? {};
  const down = fields['outOfService'] === true;
  const laidUp = fields['laidUp'] === true;
  const repair = fields['repairTimeDays'];
  const engineHours = fields['engineHours'];
  const hours = typeof engineHours === 'number' ? engineHours : undefined;
  const serviceDue = fields['serviceDue'] === true;
  const fuelReading = fields['fuelPct'];
  const fuelPct = typeof fuelReading === 'number' ? fuelReading : undefined;
  const fuelCapacity = fields['fuelCapacityL'];
  const hasFuelTank = typeof fuelCapacity === 'number' && fuelCapacity > 0;
  const availableReading = fields['availableDay'];
  const availableDay =
    typeof availableReading === 'number' ? availableReading : undefined;
  const grainBu = fields['grainTankBu'];
  const grainCapacityBu = fields['grainTankCapacityBu'];
  const cropScope =
    typeof fields['cropScope'] === 'string' ? fields['cropScope'] : undefined;
  const daysToArrival =
    availableDay === undefined ? undefined : availableDay - currentDay;
  const name = record.label ?? record.id;
  const conditionName =
    condition === undefined
      ? ''
      : `, ${conditionWord(condition)} ${Math.round(condition)}%`;
  return (
    <li
      className={`rounded border px-2 py-1.5 ${active ? 'border-primary/50 bg-muted' : ''}`}
    >
      <button
        type="button"
        aria-pressed={active}
        aria-label={`Select machine ${name}${conditionName}`}
        onClick={onSelect}
        className="flex w-full flex-wrap items-baseline gap-1.5 text-left text-xs"
      >
        <span className="font-medium" title={record.id}>
          {name}
        </span>
        {down ? <Badge variant="destructive">Down</Badge> : null}
        {laidUp ? <Badge variant="secondary">Laid up</Badge> : null}
        {typeof repair === 'number' ? (
          <Badge variant="outline">Repair {repair}d</Badge>
        ) : null}
        {daysToArrival === undefined ? null : daysToArrival > 0 ? (
          <Badge variant="secondary">On order · {daysToArrival} d</Badge>
        ) : (
          <Badge variant="outline">Arrived</Badge>
        )}
        {serviceDue ? <Badge variant="outline">Service due</Badge> : null}
        {fuelPct === undefined ? (
          hasFuelTank ? (
            <Badge variant="outline">Fuel reading not published</Badge>
          ) : null
        ) : (
          <Badge variant={fuelPct < 20 ? 'destructive' : 'outline'}>
            Fuel {Math.round(fuelPct)}% (reading)
          </Badge>
        )}
        {hours === undefined ? null : (
          <Badge variant="outline">{Math.round(hours * 10) / 10} h</Badge>
        )}
        {typeof grainBu !== 'number' ? null : (
          <Badge variant="outline">
            Grain {Math.round(grainBu)}
            {typeof grainCapacityBu !== 'number'
              ? ' bu'
              : ` / ${Math.round(grainCapacityBu)} bu`}
          </Badge>
        )}
        {openOrders === undefined || openOrders === 0 ? null : (
          <Badge variant="outline">{openOrders} jobs</Badge>
        )}
        {cropScope === undefined ? null : (
          <Badge variant="outline">Crops: {cropScope}</Badge>
        )}
      </button>
      {condition === undefined ? null : (
        <div className="mt-1">
          <MetricGauge
            label={`Condition · ${conditionWord(condition)}`}
            value={Math.round(condition)}
            tone={conditionTone(condition)}
          />
        </div>
      )}
    </li>
  );
}

function RecordRow({
  record,
  active,
  onSelect,
}: {
  record: EntityRecordView;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={active}
        onClick={onSelect}
        className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${active ? 'bg-muted' : ''}`}
      >
        {record.label === undefined ? null : (
          <span className="font-medium">{record.label}</span>
        )}
        <span className={`text-[10px] ${MUTED}`} title={record.id}>
          {titleCase(record.kind)}
        </span>
      </button>
    </li>
  );
}

export function EquipmentDesk({
  context,
  actions,
  onOpenAction,
  onOpenDesk,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<Selection | undefined>();
  const [careOpen, setCareOpen] = useState(false);
  const [automationId, setAutomationId] = useState<string | undefined>();

  const machineRecords = context.machines.map(asRecord).map(machineRecord);
  const machineIds = new Set(machineRecords.map((record) => record.id));
  const openOrdersByMachine = new Map<string, number>();
  for (const order of context.workOrders.map(asRecord)) {
    const status =
      typeof order['status'] === 'string' ? order['status'] : undefined;
    if (
      status !== undefined &&
      /^(complete|completed|cancelled|canceled|failed)$/i.test(status)
    ) {
      continue;
    }
    const machineId =
      typeof order['machineId'] === 'string'
        ? order['machineId']
        : typeof order['machine_id'] === 'string'
          ? order['machine_id']
          : undefined;
    if (machineId === undefined) continue;
    openOrdersByMachine.set(
      machineId,
      (openOrdersByMachine.get(machineId) ?? 0) + 1,
    );
  }
  const fieldNames = new Map(
    context.fields.map(asRecord).flatMap((field) => {
      const id = field['fieldId'] ?? field['id'];
      const name = field['name'] ?? field['label'];
      return typeof id === 'string'
        ? ([[id, typeof name === 'string' ? name : id]] as const)
        : [];
    }),
  );
  const conditions = machineRecords.flatMap((record) => {
    const value = conditionOf(record);
    return value === undefined ? [] : [value];
  });
  const averageCondition =
    conditions.length === 0
      ? '—'
      : `${Math.round(conditions.reduce((sum, value) => sum + value, 0) / conditions.length)}%`;
  const outOfService = machineRecords.filter(
    (record) => record.fields?.['outOfService'] === true,
  ).length;
  const laidUp = machineRecords.filter(
    (record) => record.fields?.['laidUp'] === true,
  );
  const winter = asRecord(
    asRecord(context.desks?.infrastructure)['winterisation'],
  );
  const winterDue =
    typeof winter['dueCount'] === 'number' ? winter['dueCount'] : undefined;
  const winterDeadline =
    typeof winter['deadlineDay'] === 'number'
      ? winter['deadlineDay']
      : undefined;
  const winterMinC =
    typeof winter['forecastMinC'] === 'number'
      ? winter['forecastMinC']
      : undefined;
  const winterBurstCents =
    typeof winter['burstCostEstimateCents'] === 'number'
      ? winter['burstCostEstimateCents']
      : undefined;
  const freezeRisk = winter['freezeRiskTonight'] === true;
  const equipmentRecords = context.records.filter(
    (record) =>
      EQUIPMENT_KIND.test(record.kind) &&
      !(MACHINE_KIND.test(record.kind) && machineIds.has(record.id)),
  );
  const storageCount = context.records.filter((record) =>
    STORAGE_KIND.test(record.kind),
  ).length;
  const auctionCount = context.records.filter((record) =>
    AUCTION_KIND.test(record.kind),
  ).length;
  const automations = automationChoices(context.records);
  const infrastructureRecord = asRecord(context.desks?.infrastructure);
  const entityNames = new Map(
    context.records.flatMap((record) =>
      record.label === undefined ? [] : [[record.id, record.label] as const],
    ),
  );
  const upkeep = asRecord(infrastructureRecord['upkeep']);
  const upkeepItems =
    typeof upkeep['itemCount'] === 'number' ? upkeep['itemCount'] : undefined;
  const upkeepDue =
    typeof upkeep['dueCount'] === 'number' ? upkeep['dueCount'] : undefined;
  const upkeepDeferred =
    typeof upkeep['deferredCount'] === 'number'
      ? upkeep['deferredCount']
      : undefined;
  const upkeepDebtCents =
    typeof upkeep['debtProxyCents'] === 'number'
      ? upkeep['debtProxyCents']
      : undefined;
  const upkeepDebtPoints =
    typeof upkeep['debtPoints'] === 'number' ? upkeep['debtPoints'] : undefined;
  const upkeepHaircutPct =
    typeof upkeep['assetHaircutPct'] === 'number'
      ? upkeep['assetHaircutPct']
      : undefined;
  const upkeepAccrualYtdCents =
    typeof upkeep['accrualCentsYtd'] === 'number'
      ? upkeep['accrualCentsYtd']
      : undefined;
  const upkeepAccrualCapCents =
    typeof upkeep['accrualCapCents'] === 'number'
      ? upkeep['accrualCapCents']
      : undefined;
  const upkeepNextAccrualCents =
    typeof upkeep['nextAccrualCents'] === 'number'
      ? upkeep['nextAccrualCents']
      : undefined;
  const upkeepDeferredItems = Array.isArray(upkeep['deferredItems'])
    ? upkeep['deferredItems'].map(asRecord)
    : [];
  const upkeepToolName =
    typeof upkeep['enablingTool'] === 'string'
      ? upkeep['enablingTool']
      : undefined;
  const upkeepAction =
    upkeepToolName === undefined
      ? undefined
      : actions.find((action) => action.toolName === upkeepToolName);
  const infrastructureMachines = Array.isArray(infrastructureRecord['machines'])
    ? infrastructureRecord['machines'].map(asRecord)
    : [];
  const binDustRisk = Array.isArray(infrastructureRecord['binDustRisk'])
    ? infrastructureRecord['binDustRisk'].map(asRecord).flatMap((entry) => {
        const lotId =
          typeof entry['lotId'] === 'string' ? entry['lotId'] : undefined;
        const riskIndex =
          typeof entry['riskIndex'] === 'number'
            ? entry['riskIndex']
            : undefined;
        if (lotId === undefined || riskIndex === undefined) return [];
        return [{ lotId, riskIndex, advisory: entry['advisory'] === true }];
      })
    : [];
  const winterDieselMachineIds = new Set(
    context.records
      .filter((record) => record.fields?.['winterDiesel'] === true)
      .map((record) => record.id),
  );
  const coldWatchMachines = infrastructureMachines.flatMap((machine) => {
    const machineId =
      typeof machine['machineId'] === 'string'
        ? machine['machineId']
        : undefined;
    const riskPct =
      typeof machine['coldStartRiskPct'] === 'number'
        ? machine['coldStartRiskPct']
        : undefined;
    if (machineId === undefined || riskPct === undefined || riskPct <= 0) {
      return [];
    }
    const exposed = context.machines.find(
      (entry) => entry.machineId === machineId,
    );
    return [
      {
        machineId,
        riskPct,
        band: coldWatchBand(riskPct),
        freezing: machine['freezing'] === true,
        laidUp: machine['laidUp'] === true,
        condition:
          typeof machine['condition'] === 'number'
            ? machine['condition']
            : undefined,
        winterDiesel: winterDieselMachineIds.has(machineId),
        coldExposureCount: exposed?.coldExposureCount,
        lastColdExposureDay: exposed?.lastColdExposureDay,
      },
    ];
  });
  const yardMachines = infrastructureMachines.flatMap((machine) => {
    const machineId =
      typeof machine['machineId'] === 'string'
        ? machine['machineId']
        : undefined;
    if (machineId === undefined) return [];
    return [
      {
        machineId,
        name:
          machineRecords.find((record) => record.id === machineId)?.label ??
          machineId,
        riskPct:
          typeof machine['coldStartRiskPct'] === 'number'
            ? machine['coldStartRiskPct']
            : undefined,
        condition:
          typeof machine['condition'] === 'number'
            ? machine['condition']
            : undefined,
        freezing: machine['freezing'] === true,
        laidUp: machine['laidUp'] === true,
        bay:
          typeof machine['layUpStructureId'] === 'string'
            ? (entityNames.get(machine['layUpStructureId']) ??
              machine['layUpStructureId'])
            : undefined,
        winterDiesel: winterDieselMachineIds.has(machineId),
      },
    ];
  });
  const tonightBand = context.weather.days[0]?.band?.tMinC;
  const freezingWatch =
    coldWatchMachines.some((machine) => machine.freezing) || freezeRisk;
  const layUpAction = actions.find(
    (action) => action.toolName === 'lay_up_machine',
  );
  const automationSlice = automationStatusSlice(
    infrastructureRecord['automation'],
  );
  // Standing-rule targets can be fields, herds or automation assets; include
  // every published name so a rule row never prints "not in view" for a
  // target the observation already names.
  for (const field of context.fields.map(asRecord)) {
    const id =
      typeof field['fieldId'] === 'string'
        ? field['fieldId']
        : typeof field['id'] === 'string'
          ? field['id']
          : undefined;
    if (id === undefined) continue;
    const label =
      typeof field['label'] === 'string'
        ? field['label']
        : typeof field['name'] === 'string'
          ? field['name']
          : `Field ${id}`;
    if (!entityNames.has(id)) entityNames.set(id, label);
  }
  for (const herd of context.herds) {
    if (!entityNames.has(herd.id)) {
      entityNames.set(herd.id, `Herd ${herd.id}`);
    }
  }
  for (const machine of context.machines) {
    if (!entityNames.has(machine.machineId)) {
      entityNames.set(machine.machineId, machine.name);
    }
  }
  for (const asset of automationSlice.assets) {
    if (!entityNames.has(asset.assetId)) {
      entityNames.set(asset.assetId, asset.label);
    }
  }
  const ruleEntries = ruleCatalogue(automationSlice);
  const dryerAutomation = automationSlice.assets.filter((asset) =>
    /dryer/i.test(`${asset.kind} ${asset.label}`),
  );
  const nightlyLog = automationLogEntries(context.notices ?? []);
  const power = powerSummary(context.machines);
  const serviceRows = serviceQueue(context.records);
  const backups = backupAssets(context.records);
  const selectedAutomation = automations.find(
    (choice) => choice.id === automationId,
  );
  const sliceRuleBound = (id: string): boolean | undefined =>
    automationSlice.assets.find((asset) => asset.assetId === id)?.ruleBound;
  const selectedAutomationPlan =
    selectedAutomation === undefined
      ? undefined
      : automationPlan(
          selectedAutomation,
          sliceRuleBound(selectedAutomation.id),
        );
  const fuel = context.desks?.equipment?.fuel;
  const refuelAction = actions.find((action) => action.toolName === 'refuel');
  const cancelWorkOrderAction = actions.find(
    (action) => action.toolName === 'cancel_work_order',
  );
  const cancelWorkOrderKey = cancelWorkOrderAction?.propertyKeys.find((key) =>
    /order/i.test(key),
  );
  const refuelMachineKey = refuelAction?.propertyKeys.find((key) =>
    /^machine(_id|Id)?$/i.test(key),
  );
  const forageWindrows = context.desks?.equipment?.forageWindrows ?? [];
  const forageLots = context.desks?.equipment?.forageLots ?? [];
  const riskyForageByStorage = new Map<string, string[]>();
  for (const lot of forageLots) {
    if (lot.heatingRisk !== true && (lot.combustionRiskPct ?? 0) <= 0) continue;
    const storage =
      lot.storageLabel ?? lot.storageId ?? 'Storage not published';
    riskyForageByStorage.set(storage, [
      ...(riskyForageByStorage.get(storage) ?? []),
      `${titleCase(lot.cropId)} ${lot.lotId}`,
    ]);
  }
  const forageEarlyCutPremium = context.desks?.equipment?.forageEarlyCutPremium;
  const forageRainPriceFactor = context.desks?.equipment?.forageRainPriceFactor;
  const forageCutWindow = context.desks?.equipment?.forageCutWindow;
  const mowForageAction = actions.find((action) => action.id === 'mow-forage');
  const rakeForageAction = actions.find(
    (action) => action.id === 'rake-forage',
  );
  const baleForageAction = actions.find(
    (action) => action.id === 'bale-forage',
  );
  const manageForageAction = actions.find(
    (action) => action.id === 'manage-forage',
  );
  const machineFuelCapacity = new Map(
    context.machines.map(asRecord).flatMap((machine) => {
      const id = machine['machineId'];
      const capacity = machine['fuelCapacityL'];
      return typeof id === 'string' && typeof capacity === 'number'
        ? ([[id, capacity]] as const)
        : [];
    }),
  );
  const machinesWithoutTank = context.machines.filter(
    (machine) => (machine.fuelCapacityL ?? 0) <= 0,
  );
  const fuelPausedOrders = context.workOrders
    .map(asRecord)
    .filter(
      (order) =>
        typeof order['pausedReason'] === 'string' &&
        /refuel|fuel|dry tank/i.test(order['pausedReason']),
    )
    .slice(0, 4);
  // Depot readouts join only published values: the diesel market row for the
  // price move, the ladder for the tier a full fill reaches, and the dealer
  // catalog for a machine's rated burn.
  const dieselMarketRow = context.marketPrices.find((row) =>
    /diesel/i.test(row.productId),
  );
  const dieselShocks = (context.desks?.market?.supplyShocks ?? []).filter(
    (shock) =>
      (shock.affectedProductIds ?? []).some((id) => /diesel|fuel/i.test(id)) ||
      (shock.affectedProductCategories ?? []).some((id) =>
        /fuel|diesel|input/i.test(id),
      ),
  );
  const fuelHeadroomL =
    fuel?.yardCapacityL === undefined
      ? undefined
      : Math.max(0, Math.round(fuel.yardCapacityL - fuel.yardDieselL));
  const sortedFuelTiers =
    fuel?.bulkTiers === undefined
      ? []
      : [...fuel.bulkTiers].sort(
          (left, right) => right.minLitres - left.minLitres,
        );
  const activeFuelTier =
    fuelHeadroomL === undefined
      ? undefined
      : sortedFuelTiers.find((tier) => fuelHeadroomL >= tier.minLitres);
  const deliveryEstimateCents =
    fuel?.quoteCentsPerL === undefined ||
    fuel.deliveryFeeCentsPerL === undefined ||
    fuelHeadroomL === undefined
      ? undefined
      : Math.round(
          fuelHeadroomL *
            (fuel.quoteCentsPerL + fuel.deliveryFeeCentsPerL) *
            (1 - (activeFuelTier?.discountRate ?? 0)),
        );
  const fuelBaseCents =
    fuel?.quoteCentsPerL === undefined || fuelHeadroomL === undefined
      ? undefined
      : Math.round(fuelHeadroomL * fuel.quoteCentsPerL);
  const fuelDeliveryCents =
    fuel?.deliveryFeeCentsPerL === undefined || fuelHeadroomL === undefined
      ? undefined
      : Math.round(fuelHeadroomL * fuel.deliveryFeeCentsPerL);
  const fuelDiscountCents =
    fuelBaseCents === undefined || fuelDeliveryCents === undefined
      ? undefined
      : Math.round(
          (fuelBaseCents + fuelDeliveryCents) *
            (activeFuelTier?.discountRate ?? 0),
        );
  const deliveredUnitCents =
    fuel?.quoteCentsPerL === undefined
      ? undefined
      : fuel.quoteCentsPerL + (fuel.deliveryFeeCentsPerL ?? 0);
  const elevatorUnitCents =
    fuel?.quoteCentsPerL === undefined ||
    fuel.elevatorPumpPremiumCentsPerL === undefined
      ? undefined
      : fuel.quoteCentsPerL + fuel.elevatorPumpPremiumCentsPerL;
  const elevatorFillCents =
    elevatorUnitCents === undefined || fuelHeadroomL === undefined
      ? undefined
      : Math.round(
          fuelHeadroomL *
            elevatorUnitCents *
            (1 - (activeFuelTier?.discountRate ?? 0)),
        );
  const deliveryCashAfterCents =
    deliveryEstimateCents === undefined
      ? undefined
      : context.session.cashCents - deliveryEstimateCents;
  const reserveTotalL =
    fuel === undefined
      ? undefined
      : fuel.machines.reduce((sum, machine) => sum + machine.reserveL, 0);
  const dealerFuelRate = new Map(
    (context.desks?.equipment?.dealerMachines ?? []).flatMap((machine) =>
      machine.fuelLPerHour === undefined
        ? []
        : ([[machine.id, machine.fuelLPerHour]] as const),
    ),
  );
  const machineFuelRate = new Map(
    context.machines.flatMap((machine) => {
      const rate =
        machine.fuelLPerHour ??
        (machine.equipmentId === undefined
          ? undefined
          : dealerFuelRate.get(machine.equipmentId));
      return rate === undefined ? [] : ([[machine.machineId, rate]] as const);
    }),
  );
  const machineSpeed = new Map(
    context.machines.flatMap((machine) =>
      machine.workingSpeedKph === undefined
        ? []
        : ([[machine.machineId, machine.workingSpeedKph]] as const),
    ),
  );

  const needle = query.trim().toLowerCase();
  const matches = (hay: string) =>
    needle === '' || hay.toLowerCase().includes(needle);
  const shownMachines = machineRecords.filter((record) =>
    matches(`${record.id} ${record.label ?? ''}`),
  );
  const shownRecords = equipmentRecords.filter((record) =>
    matches(`${record.kind} ${record.id} ${record.label ?? ''}`),
  );
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shownRecords)
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  const groups = [...grouped.entries()].sort(([left], [right]) =>
    left.localeCompare(right),
  );

  const selected =
    selection === undefined
      ? undefined
      : (equipmentRecords.find(
          (record) =>
            record.kind === selection.kind && record.id === selection.id,
        ) ??
        machineRecords.find(
          (record) =>
            record.kind === selection.kind && record.id === selection.id,
        ));
  const isActive = (record: EntityRecordView) =>
    selection?.kind === record.kind && selection.id === record.id;
  const select = (record: EntityRecordView) =>
    setSelection({ kind: record.kind, id: record.id });

  const fields: RecordMetric[] = Object.entries(selected?.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints = selected === undefined ? [] : hintsFor(selected, liveMetrics);
  const nextAction =
    selected === undefined ? undefined : prioritize(actions, selected, 1)[0];
  const conditionMetric = liveMetrics.find(
    (metric) =>
      typeof metric.value === 'number' && /^condition$/i.test(metric.label),
  );
  const selectedCondition =
    selected === undefined
      ? undefined
      : (conditionOf(selected) ??
        (typeof conditionMetric?.value === 'number'
          ? conditionMetric.value
          : undefined));

  const currentDay = context.session.day;
  const currentDayOrdinal = context.session.yearIndex * 365 + currentDay;
  const fleetAttention = shownMachines.filter((record) => {
    const recordFields = record.fields ?? {};
    return (
      recordFields['outOfService'] === true ||
      recordFields['laidUp'] === true ||
      recordFields['serviceDue'] === true
    );
  });
  const fleetOnOrder = shownMachines.filter((record) => {
    if (fleetAttention.includes(record)) return false;
    const day = record.fields?.['availableDay'];
    return typeof day === 'number' && day > currentDay;
  });
  const fleetReady = shownMachines.filter(
    (record) =>
      !fleetAttention.includes(record) && !fleetOnOrder.includes(record),
  );
  const selectedMachineId =
    selected !== undefined && MACHINE_KIND.test(selected.kind)
      ? selected.id
      : undefined;
  const dossier =
    selected === undefined || selectedMachineId === undefined
      ? undefined
      : machineDossier(selected, context.records);
  const repair =
    selectedMachineId === undefined
      ? undefined
      : repairQuote(context.records, selectedMachineId);
  const repairDays = repair?.days;
  const parts =
    selectedMachineId === undefined
      ? []
      : partsTable(context.records, selectedMachineId);
  const bookings =
    selectedMachineId === undefined
      ? []
      : bookingBoard(context.records, selectedMachineId, currentDay);
  const quotes =
    selectedMachineId === undefined
      ? []
      : quoteComparison(context.records, selectedMachineId);
  const capacity = capacityDays(bookings, currentDay);
  const bookedFieldAcres = bookings.flatMap((booking) => {
    if (booking.fieldId === undefined) return [];
    const field = context.fields
      .map(asRecord)
      .find(
        (entry) =>
          entry['id'] === booking.fieldId ||
          entry['fieldId'] === booking.fieldId,
      );
    const acres = field?.['acres'];
    return typeof acres === 'number' ? [acres] : [];
  });
  const strandedAcres =
    repairDays === undefined
      ? undefined
      : bookedFieldAcres.reduce((sum, acres) => sum + acres, 0);
  const unmeasuredBookings = bookings.length - bookedFieldAcres.length;
  const contractorAction = actions.find((action) =>
    /contractor/i.test(`${action.toolName} ${action.label}`),
  );
  const rawMachine =
    selectedMachineId === undefined
      ? undefined
      : context.machines
          .map(asRecord)
          .find((entry) => entry['machineId'] === selectedMachineId);
  const machineDetail: Record<string, unknown> | undefined =
    selected === undefined
      ? undefined
      : {
          ...(selected.fields ?? {}),
          ...(selectedMachineId === undefined
            ? {}
            : (context.records.find((record) => record.id === selectedMachineId)
                ?.fields ?? {})),
          ...(rawMachine ?? {}),
        };
  const machineFields = asRecord(machineDetail);
  const shopParts =
    selectedMachineId === undefined ? [] : shopPartsBoard(machineDetail);
  const shopJobs =
    selectedMachineId === undefined ? [] : workshopJobsBoard(machineDetail);
  const pausedOrderIds = Array.isArray(machineFields['pausedWorkOrderIds'])
    ? machineFields['pausedWorkOrderIds'].filter(
        (entry): entry is string => typeof entry === 'string',
      )
    : [];
  const machineCropScope: string[] = (() => {
    const raw = machineFields['cropScope'];
    if (typeof raw === 'string') {
      return raw
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
    }
    if (Array.isArray(raw)) {
      return raw.filter((entry): entry is string => typeof entry === 'string');
    }
    return [];
  })();
  const implementId =
    typeof machineFields['attachmentId'] === 'string'
      ? machineFields['attachmentId']
      : typeof machineFields['headerId'] === 'string'
        ? machineFields['headerId']
        : undefined;
  const implement =
    implementId === undefined
      ? undefined
      : (machineRecords.find((record) => record.id === implementId) ??
        context.records.find((record) => record.id === implementId));
  const implementEquipmentId = asRecord(implement?.fields)['equipmentId'];
  const implementCatalog =
    typeof implementEquipmentId !== 'string'
      ? undefined
      : (context.desks?.equipment?.dealerMachines ?? []).find(
          (machine) => machine.id === implementEquipmentId,
        );
  const machineEquipmentId =
    typeof machineFields['equipmentId'] === 'string'
      ? machineFields['equipmentId']
      : undefined;
  const machineCatalog =
    machineEquipmentId === undefined
      ? undefined
      : (context.desks?.equipment?.dealerMachines ?? []).find(
          (machine) => machine.id === machineEquipmentId,
        );
  const machinePowerHp =
    typeof machineFields['powerHp'] === 'number'
      ? machineFields['powerHp']
      : undefined;
  const catalogImplements = (
    context.desks?.equipment?.dealerMachines ?? []
  ).filter((machine) => machine.requiredPowerHp !== undefined);
  const compatibleImplements =
    machinePowerHp === undefined
      ? []
      : catalogImplements.filter(
          (machine) => (machine.requiredPowerHp ?? 0) <= machinePowerHp,
        );
  const oversizedImplements =
    machinePowerHp === undefined
      ? []
      : catalogImplements.filter(
          (machine) => (machine.requiredPowerHp ?? 0) > machinePowerHp,
        );
  const implementForCheck =
    implement === undefined
      ? undefined
      : {
          ...(implement.fields ?? {}),
          ...(implementCatalog?.requiredPowerHp === undefined
            ? {}
            : { requiredPowerHp: implementCatalog.requiredPowerHp }),
          ...(implementCatalog?.workingWidthM === undefined
            ? {}
            : { workingWidthM: implementCatalog.workingWidthM }),
        };
  const powerMatch = powerCheck(machineDetail, implementForCheck);
  const headerRows = headerLoss(machineDetail);
  const rolling = rollingWindow(machineDetail, currentDay);
  const service = serviceMarker(machineDetail);
  const resumeRows =
    selectedMachineId === undefined
      ? []
      : resumePlan(context.workOrders, selectedMachineId);
  const auction =
    selectedMachineId === undefined
      ? undefined
      : auctionImpact(machineDetail, context.workOrders, context.machines);
  const calibration =
    selectedMachineId === undefined
      ? []
      : calibrationBoard(machineDetail, currentDayOrdinal);
  const fleetCalibration = machineRecords.map((record) => ({
    name: record.label ?? record.id,
    rows: calibrationBoard(record.fields ?? {}, currentDayOrdinal),
  }));
  const fleetCalibrationOverdue = fleetCalibration.reduce(
    (sum, machine) =>
      sum + machine.rows.filter((row) => row.overdue === true).length,
    0,
  );
  const fleetCalibrationOverdueMachines = fleetCalibration.filter((machine) =>
    machine.rows.some((row) => row.overdue === true),
  );
  const serviceHistory =
    selectedMachineId === undefined
      ? []
      : [
          ...context.records
            .filter(
              (record) =>
                /service|repair|maintenance|inspect/i.test(record.kind) &&
                ((record.links ?? []).includes(selectedMachineId) ||
                  Object.values(record.fields ?? {}).includes(
                    selectedMachineId,
                  )),
            )
            .map((record) => {
              const recordFields = asRecord(record.fields);
              const day = [
                'day',
                'serviceDay',
                'serviceDueDay',
                'dueDay',
                'completedDay',
              ]
                .map((key) => recordFields[key])
                .find((value): value is number => typeof value === 'number');
              const status =
                typeof recordFields['status'] === 'string'
                  ? recordFields['status']
                  : undefined;
              const costCents =
                typeof recordFields['costCents'] === 'number'
                  ? recordFields['costCents']
                  : undefined;
              return {
                id: record.id,
                label: record.label ?? titleCase(record.kind),
                kind: record.kind,
                day,
                status,
                costCents,
              };
            }),
          ...calibration.map((row) => ({
            id: `calibration-${row.kind}`,
            label: `Calibration · ${titleCase(row.kind)}`,
            kind: 'calibration',
            day: row.lastDayOrdinal,
            status:
              row.overdue === true
                ? 'overdue'
                : row.daysLeft === undefined
                  ? undefined
                  : `due in ${row.daysLeft} d`,
            costCents: undefined,
          })),
        ].sort(
          (left, right) =>
            (left.day ?? Number.POSITIVE_INFINITY) -
            (right.day ?? Number.POSITIVE_INFINITY),
        );
  const calibrateAction = actions.find((action) =>
    /calibrat/i.test(action.toolName),
  );
  const calibrateMachineKey = calibrateAction?.propertyKeys.find((key) =>
    /^machine(_id|Id)?$/i.test(key),
  );
  const calibrateKindKey = calibrateAction?.propertyKeys.find((key) =>
    /^kind$/i.test(key),
  );
  const loaderRecords = machineRecords.filter(
    (record) =>
      /loader/i.test(`${record.label ?? ''} ${record.id}`) &&
      !/bucket|blade|fork/i.test(record.label ?? ''),
  );
  const attachmentRecords = machineRecords.filter((record) =>
    /bucket|blade|fork/i.test(`${record.label ?? ''} ${record.id}`),
  );
  const configureAction = actions.find((action) =>
    /configure_machine/i.test(action.toolName),
  );
  const configureMachineKey = configureAction?.propertyKeys.find((key) =>
    /machine/i.test(key),
  );
  const configureAttachmentKey = configureAction?.propertyKeys.find((key) =>
    /attachment|implement/i.test(key),
  );
  const shopRows = mergeQuotes(quotes, shopCompare(machineDetail));
  const shopRowsHaveCondition = shopRows.some(
    (quote) => quote.conditionAfter !== undefined,
  );
  const shopRowsHaveResale = shopRows.some(
    (quote) => quote.resaleAfterCents !== undefined,
  );
  const shopRowsHaveValueGain = shopRows.some(
    (quote) => quote.valueGainCents !== undefined,
  );
  const shopRowsHaveNetNav = shopRows.some(
    (quote) => quote.netNavCents !== undefined,
  );
  const navUpliftFinding = shopRows.find(
    (quote) =>
      quote.valueGainCents !== undefined &&
      quote.valueGainCents > quote.totalCents,
  );
  const linkedFieldId =
    (['installedFieldId', 'fieldId', 'lastFieldId']
      .map((key) => machineFields[key])
      .find((value) => typeof value === 'string') as string | undefined) ??
    bookings.find((booking) => booking.fieldId !== undefined)?.fieldId;
  const conditionField =
    linkedFieldId === undefined
      ? undefined
      : context.fields
          .map(asRecord)
          .find(
            (field) =>
              field['id'] === linkedFieldId ||
              field['fieldId'] === linkedFieldId,
          );
  const conditionWarnings =
    conditionField === undefined
      ? []
      : fieldConditions(conditionField, context.weather);
  const nextFitForecast = (context.weather?.days ?? []).find(
    (day) => day.offset > 0 && day.precipMm <= 0.5 && day.tMinC > 0,
  );
  const orderedDay =
    typeof machineFields['orderedDay'] === 'number'
      ? machineFields['orderedDay']
      : undefined;
  const leadTimeDays =
    typeof machineFields['leadTimeDays'] === 'number'
      ? machineFields['leadTimeDays']
      : undefined;
  const deliveryStart =
    orderedDay ??
    (rolling.availableDay !== undefined && leadTimeDays !== undefined
      ? rolling.availableDay - leadTimeDays
      : undefined);
  const deliveryEntries: RecordMetric[] = [
    ...(rolling.availableDay === undefined
      ? []
      : [{ label: 'Available day', value: `day ${rolling.availableDay}` }]),
    ...(rolling.daysLeft === undefined
      ? []
      : [{ label: 'Days left', value: String(rolling.daysLeft) }]),
    ...(rolling.ordered === undefined
      ? []
      : [{ label: 'Ordered', value: rolling.ordered ? 'yes' : 'no' }]),
    ...(rolling.onOrder === undefined
      ? []
      : [{ label: 'On order', value: rolling.onOrder ? 'yes' : 'no' }]),
  ];
  const dossierEntries: RecordMetric[] =
    dossier === undefined
      ? []
      : [
          ...(dossier.hours === undefined
            ? []
            : [
                {
                  label: 'Engine hours',
                  value: `${Math.round(dossier.hours * 10) / 10} h`,
                },
              ]),
          ...(dossier.serviceDueDay === undefined
            ? []
            : [
                {
                  label: 'Service due',
                  value: `day ${dossier.serviceDueDay}`,
                },
              ]),
          ...(dossier.serviceDaysLeft === undefined
            ? []
            : [
                {
                  label: 'Service in',
                  value: `${dossier.serviceDaysLeft} days`,
                },
              ]),
          ...(dossier.leaseExpiryDay === undefined
            ? []
            : [
                {
                  label: 'Lease expiry',
                  value: `day ${dossier.leaseExpiryDay}`,
                },
              ]),
          ...(dossier.resaleCents === undefined
            ? []
            : [
                {
                  label: 'Resale value',
                  value: money(dossier.resaleCents),
                },
              ]),
          ...(dossier.bookCents === undefined
            ? []
            : [{ label: 'Book value', value: money(dossier.bookCents) }]),
          ...(typeof machineFields['ageYears'] === 'number'
            ? [
                {
                  label: 'Age',
                  value: `${machineFields['ageYears']} years`,
                },
              ]
            : []),
          ...(typeof machineFields['acquiredDay'] === 'number'
            ? [
                {
                  label: 'Acquired',
                  value: `year ${machineFields['acquiredYearIndex'] ?? 0}, day ${machineFields['acquiredDay']}`,
                },
              ]
            : []),
        ];
  const repairEntries: RecordMetric[] =
    repair === undefined
      ? []
      : [
          ...(repair.partsCents === undefined
            ? []
            : [{ label: 'Parts', value: money(repair.partsCents) }]),
          ...(repair.labourCents === undefined
            ? []
            : [{ label: 'Labour', value: money(repair.labourCents) }]),
          ...(repair.totalCents === undefined
            ? []
            : [{ label: 'Total', value: money(repair.totalCents) }]),
          ...(repair.days === undefined
            ? []
            : [{ label: 'Downtime', value: `${repair.days} days` }]),
        ];
  const repairHistoryRecord = asRecord(machineFields['repairHistory']);
  const repairHistoryEntries: RecordMetric[] = [
    ...(typeof repairHistoryRecord['completedRepairs'] === 'number'
      ? [
          {
            label: 'Completed repairs',
            value: `${repairHistoryRecord['completedRepairs']}`,
          },
        ]
      : []),
    ...(typeof repairHistoryRecord['completedServices'] === 'number'
      ? [
          {
            label: 'Completed services',
            value: `${repairHistoryRecord['completedServices']}`,
          },
        ]
      : []),
    ...(typeof repairHistoryRecord['repairSpendCents'] === 'number'
      ? [
          {
            label: 'Repair spend',
            value: money(repairHistoryRecord['repairSpendCents']),
          },
        ]
      : []),
    ...(typeof repairHistoryRecord['openJobs'] === 'number'
      ? [
          {
            label: 'Open shop jobs',
            value: `${repairHistoryRecord['openJobs']}`,
          },
        ]
      : []),
  ];
  const dossierEmpty =
    dossier !== undefined &&
    dossier.condition === undefined &&
    dossier.fuelPct === undefined &&
    dossier.outOfService === undefined &&
    dossier.repairTimeDays === undefined &&
    dossierEntries.length === 0;

  const quickActions = actions
    .filter((action) =>
      EQUIPMENT_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 16);
  const workshop = WORKSHOP_GROUPS.map((group) => ({
    label: group.label,
    actions: prioritize(
      actions.filter((action) =>
        group.pattern.test(`${action.toolName} ${action.description}`),
      ),
      selected,
      6,
    ),
  })).filter((group) => group.actions.length > 0);
  const chips: readonly [string, string][] = [
    ['Machines', String(machineRecords.length)],
    ['Avg condition', averageCondition],
    ['Out of service', String(outOfService)],
    ['Laid up', String(laidUp.length)],
    [
      'On order',
      String(
        machineRecords.filter((record) => {
          const day = record.fields?.['availableDay'];
          return typeof day === 'number' && day > currentDay;
        }).length,
      ),
    ],
    ['Storage structures', String(storageCount)],
    ['Auction listings', String(auctionCount)],
  ];
  const equipmentTerms = [
    'calibration',
    'calibration-band',
    'service-hours',
    'trafficable',
    'reserve',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);

  return (
    <div className="space-y-3">
      <section
        aria-label="Equipment fleet summary"
        className="flex flex-wrap items-center gap-2"
      >
        {chips.map(([label, value]) => (
          <Badge
            key={label}
            variant="outline"
            className="h-auto gap-1.5 px-2.5 py-1 font-normal"
          >
            <span className={MUTED}>{label}</span>
            <span className="font-medium tabular-nums">{value}</span>
          </Badge>
        ))}
      </section>

      {equipmentTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {equipmentTerms.map((term) => (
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

      {outOfService === 0 ? null : (
        <p className={`text-[10px] ${MUTED}`}>
          {outOfService} machine{outOfService === 1 ? '' : 's'} out of service
          {outOfService === 1 ? ' is' : ' are'} excluded from field capacity
          until repaired.
        </p>
      )}

      <p className={`text-[11px] ${MUTED}`}>
        {nextFitForecast === undefined
          ? 'Next fit window: no dry forecast day in the published outlook.'
          : `Next fit window (est.): day ${nextFitForecast.day} (+${nextFitForecast.offset}d), forecast ${nextFitForecast.precipMm.toFixed(1)} mm precip.`}
      </p>

      {machineRecords.length === 0 ? (
        <div className="rounded border border-dashed p-3 text-sm">
          <p>No machines in the fleet. Work can still be hired out.</p>
          {onOpenDesk === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              className="mt-1"
              onClick={() => onOpenDesk('contractors')}
            >
              Open the Contractors desk
            </Button>
          )}
        </div>
      ) : null}

      <SprayerHygieneCard
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
      />

      {careOpen ? (
        <MachineCareWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setCareOpen(false)}
        />
      ) : (
        <div>
          <Button size="sm" onClick={() => setCareOpen(true)}>
            Guided machine care
          </Button>
        </div>
      )}

      {fuel === undefined ? null : (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Fuel</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="font-medium tabular-nums">
                Yard tank {fuel.yardDieselL}
                {fuel.yardCapacityL === undefined
                  ? ' L'
                  : ` / ${fuel.yardCapacityL} L`}
              </span>
              {fuel.quoteCentsPerL === undefined ? null : (
                <span className={MUTED}>
                  {money(fuel.quoteCentsPerL)}/L quoted
                  {dieselMarketRow?.changeCents === undefined
                    ? ''
                    : ` (${dieselMarketRow.changeCents >= 0 ? '+' : ''}${dieselMarketRow.changeCents}¢/L since last quote)`}
                  {` · yard tank price${
                    fuel.deliveryFeeCentsPerL === undefined
                      ? '; delivery fee not published'
                      : '; delivery is priced separately'
                  }`}
                </span>
              )}
              {fuel.lowReserveCount === 0 ? null : (
                <Badge variant="destructive">
                  {fuel.lowReserveCount} at reserve
                </Badge>
              )}
            </div>
            {fuel.yardCapacityL === undefined ||
            fuel.yardCapacityL <= 0 ? null : (
              <>
                <MetricGauge
                  label="Yard diesel"
                  value={Math.round(
                    (fuel.yardDieselL / fuel.yardCapacityL) * 100,
                  )}
                  tone={
                    fuel.yardDieselL <= 0
                      ? 'danger'
                      : fuel.yardDieselL / fuel.yardCapacityL < 0.2
                        ? 'warning'
                        : 'success'
                  }
                />
                {reserveTotalL === undefined || reserveTotalL <= 0 ? null : (
                  <p className={`text-[10px] ${MUTED}`}>
                    Machine reserve floor: {reserveTotalL} L across the fleet is
                    kept unreachable in machine tanks; field work pauses when a
                    tank is down to its reserve.
                  </p>
                )}
              </>
            )}
            {fuel.pendingDeliveries === undefined ||
            fuel.pendingDeliveries.length === 0 ? null : (
              <div className="space-y-0.5">
                <p className={`text-[10px] uppercase tracking-wide ${MUTED}`}>
                  Pending fuel deliveries
                </p>
                <ul className="space-y-0.5 text-[10px]">
                  {fuel.pendingDeliveries.map((item) => (
                    <li key={item.id} className="tabular-nums">
                      Due Y{item.dueYearIndex} day {item.dueDay}
                      {item.quantity === undefined
                        ? ''
                        : ` · ${item.quantity}${item.unit === undefined ? '' : ` ${item.unit}`}`}
                      {item.amountCents === undefined
                        ? ''
                        : ` · ${money(item.amountCents)}`}
                      {item.supplierId === undefined
                        ? ''
                        : ` · ${titleCase(item.supplierId.replace(/[_-]+/g, ' '))}`}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {dieselMarketRow?.changeCents === undefined ? null : (
              <>
                <p
                  role={
                    Math.abs(dieselMarketRow.changeCents) >= 10
                      ? 'alert'
                      : 'status'
                  }
                  className={
                    Math.abs(dieselMarketRow.changeCents) >= 10
                      ? 'rounded border border-warning/40 bg-warning/10 px-2 py-1 text-warning'
                      : `rounded border px-2 py-1 ${MUTED}`
                  }
                >
                  Diesel {dieselMarketRow.changeCents >= 0 ? 'up' : 'down'}{' '}
                  {Math.abs(dieselMarketRow.changeCents)}¢/L since the last
                  quote. The macro split behind the move is not published.
                </p>
                {dieselShocks.length === 0 ? null : (
                  <ul className={`space-y-0.5 text-[10px] ${MUTED}`}>
                    {dieselShocks.map((shock) => (
                      <li key={shock.id}>
                        Diesel shock: {titleCase(shock.category)} · severity{' '}
                        {shock.severity}
                        {shock.priceMultiplier === undefined
                          ? ''
                          : ` · price ×${shock.priceMultiplier}`}
                        {shock.rationingPct === undefined
                          ? ''
                          : ` · rationing ${shock.rationingPct}%`}
                        {` · expires day ${shock.expiresDay} (year ${shock.expiresYearIndex})`}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
            <div className="space-y-0.5">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Delivery ladder
              </p>
              {sortedFuelTiers.length === 0 ? (
                <p className={MUTED}>Delivery tiers: Not published.</p>
              ) : (
                <ul className="space-y-0.5">
                  {[...sortedFuelTiers].reverse().map((tier) => {
                    const active = activeFuelTier?.minLitres === tier.minLitres;
                    return (
                      <li
                        key={tier.minLitres}
                        className={active ? 'font-medium' : MUTED}
                      >
                        {tier.minLitres.toLocaleString()} L+ ·{' '}
                        {Math.round(tier.discountRate * 100)}% off
                        {deliveredUnitCents === undefined
                          ? ' · unit price Not published'
                          : ` · ${Math.round(deliveredUnitCents * (1 - tier.discountRate))}¢/L delivered`}
                        {active ? ' - this fill' : ''}
                      </li>
                    );
                  })}
                </ul>
              )}
              {fuel.deliveryFeeCentsPerL === undefined ? null : (
                <p className={MUTED}>
                  Delivery adds {fuel.deliveryFeeCentsPerL}¢/L
                  {fuel.elevatorPumpPremiumCentsPerL === undefined
                    ? ''
                    : ` · elevator pump costs ${fuel.elevatorPumpPremiumCentsPerL}¢/L more`}
                  .
                </p>
              )}
            </div>
            <div className="space-y-0.5 rounded border px-2 py-1">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Delivery review
              </p>
              {fuelHeadroomL === undefined ? (
                <p className={MUTED}>Not published - no yard tank capacity.</p>
              ) : (
                <>
                  <p className="tabular-nums">
                    Max {fuelHeadroomL.toLocaleString()} L · tank after{' '}
                    {(fuel.yardDieselL + fuelHeadroomL).toLocaleString()} L
                  </p>
                  {fuelBaseCents === undefined ? (
                    <p className={MUTED}>
                      Base cost Not published - no diesel quote for this day.
                    </p>
                  ) : (
                    <ul className="space-y-0.5 tabular-nums">
                      <li>
                        Base: {fuelHeadroomL.toLocaleString()} L ×{' '}
                        {fuel.quoteCentsPerL}¢ = {money(fuelBaseCents)}
                      </li>
                      {fuelDeliveryCents === undefined ? (
                        <li className={MUTED}>Delivery: Not published.</li>
                      ) : (
                        <li>
                          Delivery: {fuelHeadroomL.toLocaleString()} L ×{' '}
                          {fuel.deliveryFeeCentsPerL}¢ ={' '}
                          {money(fuelDeliveryCents)}
                        </li>
                      )}
                      {fuelDiscountCents === undefined ? null : (
                        <li>
                          Tier discount (
                          {Math.round(
                            (activeFuelTier?.discountRate ?? 0) * 100,
                          )}
                          %): −{money(fuelDiscountCents)}
                        </li>
                      )}
                      {deliveryEstimateCents === undefined ? null : (
                        <li className="font-medium">
                          Estimated total: {money(deliveryEstimateCents)}
                        </li>
                      )}
                    </ul>
                  )}
                  {deliveryEstimateCents === undefined ? (
                    <p className={MUTED}>
                      The engine settles the delivered price.
                    </p>
                  ) : (
                    <p className={`text-[10px] ${MUTED}`}>
                      Estimate only; the engine settles the delivered price.
                      {deliveryCashAfterCents === undefined
                        ? ''
                        : ` Cash after: ${money(deliveryCashAfterCents)}.`}
                    </p>
                  )}
                  {elevatorFillCents === undefined ? null : (
                    <p className={`text-[10px] ${MUTED}`}>
                      Same fill at the elevator pump:{' '}
                      <span className="tabular-nums">
                        {money(elevatorFillCents)}
                      </span>{' '}
                      vs yard{' '}
                      <span className="tabular-nums">
                        {deliveryEstimateCents === undefined
                          ? 'Not published'
                          : money(deliveryEstimateCents)}
                      </span>{' '}
                      ({fuel.elevatorPumpPremiumCentsPerL}¢/L pump premium, tier
                      applied to both).
                    </p>
                  )}
                </>
              )}
            </div>
            <p className={MUTED}>
              A machine tank keeps its reserve as an unreachable floor; field
              work pauses when only the reserve is left.
            </p>
            {fuel.machines.length === 0 ? (
              <p className={MUTED}>No machine tank readings published.</p>
            ) : (
              <ul className="space-y-0.5">
                {fuel.machines.map((machine) => {
                  const capacity = machineFuelCapacity.get(machine.machineId);
                  const rate = machineFuelRate.get(machine.machineId);
                  const speed = machineSpeed.get(machine.machineId);
                  const burnHours =
                    rate === undefined || rate <= 0
                      ? undefined
                      : Math.round((machine.usableFuelL / rate) * 10) / 10;
                  const machineName =
                    machineRecords.find(
                      (record) => record.id === machine.machineId,
                    )?.label ?? machine.machineId;
                  return (
                    <li
                      key={machine.machineId}
                      className="flex flex-wrap items-baseline gap-2"
                    >
                      <span className="font-medium" title={machine.machineId}>
                        {machineName}
                      </span>
                      <span className="tabular-nums">
                        tank {machine.fuelL}
                        {capacity === undefined ? ' L' : ` / ${capacity} L`} ·
                        usable {machine.usableFuelL} L
                        {rate === undefined
                          ? ''
                          : ` · ~${rate} L/h rated${
                              burnHours === undefined
                                ? ''
                                : ` · ~${burnHours} h usable (est.)`
                            }`}
                        {speed === undefined ? '' : ` · ${speed} km/h`}
                      </span>
                      {machine.lowReserve ? (
                        <Badge variant="destructive">
                          at {machine.reserveL} L reserve
                        </Badge>
                      ) : null}
                      {machine.lowReserve && refuelAction !== undefined ? (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!refuelAction.available}
                          title={
                            refuelAction.reason ?? refuelAction.description
                          }
                          onClick={() =>
                            onOpenAction(
                              refuelAction.id,
                              refuelMachineKey === undefined
                                ? {}
                                : {
                                    [refuelMachineKey]: machine.machineId,
                                  },
                            )
                          }
                        >
                          Refuel
                        </Button>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
            {machinesWithoutTank.length === 0 ? null : (
              <p className={`text-[11px] ${MUTED}`}>
                No fuel tank fitted or published:{' '}
                {machinesWithoutTank.map((machine) => machine.name).join(', ')}.
                These units draw no diesel and are left off the tank readings
                above.
              </p>
            )}
            {fuelPausedOrders.length === 0 ? null : (
              <div className="space-y-1 rounded border border-warning/40 bg-warning/10 px-2 py-1">
                {fuelPausedOrders.map((order) => {
                  const orderId =
                    typeof order['id'] === 'string' ? order['id'] : 'order';
                  const machineId =
                    typeof order['machineId'] === 'string'
                      ? order['machineId']
                      : undefined;
                  const operation =
                    typeof order['operation'] === 'string'
                      ? order['operation']
                      : 'work';
                  const key =
                    refuelAction === undefined
                      ? undefined
                      : refuelAction.propertyKeys.find((entry) =>
                          /^machine(_id|Id)?$/i.test(entry),
                        );
                  return (
                    <div
                      key={orderId}
                      className="flex flex-wrap items-baseline gap-2"
                    >
                      <span>
                        Held: out of fuel - {operation} order
                        {machineId === undefined
                          ? ''
                          : ` on ${
                              machineRecords.find(
                                (entry) => entry.id === machineId,
                              )?.label ?? 'a machine'
                            }`}{' '}
                        keeps its place.
                      </span>
                      {refuelAction === undefined ? null : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!refuelAction.available}
                          title={
                            refuelAction.reason ?? refuelAction.description
                          }
                          onClick={() =>
                            onOpenAction(
                              refuelAction.id,
                              machineId === undefined || key === undefined
                                ? {}
                                : { [key]: machineId },
                            )
                          }
                        >
                          Refuel
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            {fuel.lowReserveCount > 0 || fuel.yardDieselL <= 0 ? (
              <p className={MUTED}>
                {fuel.yardDieselL > 0
                  ? 'Machines at the reserve pause their orders; refuel to resume.'
                  : 'No diesel in the yard tank. Order a delivery to keep machines working.'}
              </p>
            ) : null}
          </CardContent>
        </Card>
      )}

      {winterDue === undefined && winterMinC === undefined ? null : (
        <div
          role={freezeRisk ? 'alert' : 'status'}
          className={`rounded-lg border p-2 text-xs ${
            freezeRisk
              ? 'border-destructive/40 bg-destructive/10 text-destructive'
              : 'border-border bg-muted/30'
          }`}
        >
          <span className="font-medium">Winter lay-up: </span>
          {winterDue === undefined ? null : (
            <span>
              {winterDue} machine{winterDue === 1 ? '' : 's'} not yet winterised
              {winterDeadline === undefined
                ? ''
                : ` · do it by day ${winterDeadline} (${
                    winterDeadline - currentDay > 0
                      ? `${winterDeadline - currentDay} days left`
                      : winterDeadline - currentDay === 0
                        ? 'due today'
                        : `overdue by ${currentDay - winterDeadline} days`
                  })`}
              .{' '}
            </span>
          )}
          {winterMinC === undefined ? null : (
            <span>Tonight's low {winterMinC} °C. </span>
          )}
          {freezeRisk ? (
            <span>Freeze risk tonight - burst pipes are possible. </span>
          ) : null}
          {context.calendar === undefined ? null : (
            <span className={MUTED}>
              Lay-up is seasonal storage; this is {context.calendar.season}.{' '}
            </span>
          )}
          {winterBurstCents === undefined ? null : (
            <span className={MUTED}>
              Estimated burst repair {money(winterBurstCents)}.
            </span>
          )}
          <span className={MUTED}>
            {' '}
            Laid-up machines: {laidUp.length}
            {laidUp.length === 0
              ? ''
              : ` (${laidUp
                  .slice(0, 4)
                  .map((record) => {
                    const condition = conditionOf(record);
                    return `${record.label ?? record.id}${
                      condition === undefined
                        ? ''
                        : ` ${Math.round(condition)}%`
                    }`;
                  })
                  .join(', ')})`}
            .
          </span>
        </div>
      )}

      <Card size="sm">
        <CardHeader>
          <CardTitle>Cold watch</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {freezingWatch ? (
              <Badge variant="secondary">Freezing</Badge>
            ) : (
              <Badge variant="outline">Not freezing</Badge>
            )}
            <span className={MUTED}>
              Cold-start risk is the engine&apos;s published figure: a freezing
              night without winter diesel drives it, and its alert fires at 25%
              or more. The engine publishes no finer breakdown.
            </span>
            {winterMinC === undefined ? null : (
              <span className="tabular-nums">
                Tonight&apos;s low {winterMinC} °C
              </span>
            )}
            {tonightBand === undefined ? (
              <span className={`text-[10px] ${MUTED}`}>
                Forecast uncertainty not published.
              </span>
            ) : (
              <span className={`text-[10px] ${MUTED}`}>
                80% band {tonightBand.p10}–{tonightBand.p90} °C (mid{' '}
                {tonightBand.p50} °C, engine forecast).
              </span>
            )}
          </div>
          {coldWatchMachines.length === 0 ? (
            <p className={MUTED}>
              No machines at risk tonight. The cold watch still shows the low
              when the engine publishes it.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {coldWatchMachines.map((machine) => {
                const machineName =
                  machineRecords.find(
                    (record) => record.id === machine.machineId,
                  )?.label ?? machine.machineId;
                const refuelKey = refuelAction?.propertyKeys.find((entry) =>
                  /^machine(_id|Id)?$/i.test(entry),
                );
                const layUpKey = layUpAction?.propertyKeys.find((entry) =>
                  /^machine(_id|Id)?$/i.test(entry),
                );
                const bandLabel =
                  machine.band === 'cold'
                    ? 'Cold'
                    : machine.band === 'watch'
                      ? 'Watch'
                      : 'Warm';
                return (
                  <li
                    key={machine.machineId}
                    className="space-y-1 rounded border px-2 py-1.5"
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-medium" title={machine.machineId}>
                        {machineName}
                      </span>
                      <Badge
                        variant={
                          machine.band === 'cold'
                            ? 'destructive'
                            : machine.band === 'watch'
                              ? 'secondary'
                              : 'outline'
                        }
                      >
                        {bandLabel}
                      </Badge>
                      <span className="tabular-nums">
                        {Math.round(machine.riskPct)}%
                      </span>
                      {machine.freezing ? (
                        <Badge variant="outline">Freezing</Badge>
                      ) : null}
                      {machine.laidUp ? (
                        <Badge variant="secondary">Laid up</Badge>
                      ) : null}
                      {machine.winterDiesel ? (
                        <Badge variant="outline">Winter diesel</Badge>
                      ) : (
                        <span className={`text-[10px] ${MUTED}`}>
                          Winter diesel not published
                        </span>
                      )}
                      {machine.coldExposureCount === undefined ||
                      machine.coldExposureCount === 0 ? null : (
                        <Badge variant="secondary">
                          {machine.coldExposureCount} cold night
                          {machine.coldExposureCount === 1 ? '' : 's'} charged
                          {machine.lastColdExposureDay === undefined
                            ? ''
                            : ` · last day ${machine.lastColdExposureDay}`}
                        </Badge>
                      )}
                      <span className="ml-auto flex gap-1.5">
                        {refuelAction === undefined ? null : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!refuelAction.available}
                            title={
                              refuelAction.reason ?? refuelAction.description
                            }
                            onClick={() =>
                              onOpenAction(
                                refuelAction.id,
                                refuelKey === undefined
                                  ? {}
                                  : { [refuelKey]: machine.machineId },
                              )
                            }
                          >
                            Refuel
                          </Button>
                        )}
                        {layUpAction === undefined ? null : machine.laidUp ? (
                          <span className={`text-[10px] ${MUTED}`}>
                            Already stored for the season
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!layUpAction.available}
                            title={
                              layUpAction.reason ?? layUpAction.description
                            }
                            onClick={() =>
                              onOpenAction(
                                layUpAction.id,
                                layUpKey === undefined
                                  ? {}
                                  : { [layUpKey]: machine.machineId },
                              )
                            }
                          >
                            Lay up
                          </Button>
                        )}
                      </span>
                    </div>
                    <MetricGauge
                      label={`Engine cold-start risk · ${machineName}`}
                      value={Math.round(machine.riskPct)}
                      tone={
                        machine.band === 'cold'
                          ? 'danger'
                          : machine.band === 'watch'
                            ? 'warning'
                            : 'success'
                      }
                    />
                    <p className={`text-[10px] ${MUTED}`}>
                      {machine.band === 'cold'
                        ? "At or above the engine's 25% alert threshold; a cold start may fail."
                        : machine.band === 'watch'
                          ? "Below the engine's 25% alert threshold, but above zero."
                          : 'Warm: the engine publishes no cold-start risk.'}
                    </p>
                    <ul className={`space-y-0.5 text-[10px] ${MUTED}`}>
                      <li>
                        Condition{' '}
                        {machine.condition === undefined
                          ? 'Not published'
                          : `${Math.round(machine.condition)}%`}
                        : cold exposure can add wear, but the applied wear
                        multiplier is not published.
                      </li>
                      <li>Breakdown receipt: not published.</li>
                    </ul>
                  </li>
                );
              })}
            </ul>
          )}
          {yardMachines.length === 0 ? null : (
            <section aria-label="Yard board">
              <h3 className={HEADING}>Yard board</h3>
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {yardMachines.map((machine) => (
                  <div
                    key={machine.machineId}
                    className="rounded border p-2 text-xs"
                    title={machine.machineId}
                  >
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="font-medium">{machine.name}</span>
                      {machine.laidUp ? (
                        <Badge variant="secondary">Stored</Badge>
                      ) : (
                        <Badge variant="outline">Standing out</Badge>
                      )}
                      {machine.freezing ? (
                        <Badge variant="secondary">Freezing</Badge>
                      ) : null}
                      {machine.winterDiesel ? (
                        <Badge variant="outline">Winter diesel</Badge>
                      ) : null}
                    </div>
                    <p className={`text-[10px] ${MUTED}`}>
                      Condition{' '}
                      {machine.condition === undefined
                        ? 'Not published'
                        : `${Math.round(machine.condition)}%`}
                      {' · '}cold-start risk{' '}
                      {machine.riskPct === undefined
                        ? 'Not published'
                        : `${Math.round(machine.riskPct)}%`}
                      {' · '}shelter{' '}
                      {machine.laidUp
                        ? 'stored for the season'
                        : 'not published'}
                      {machine.bay === undefined ? null : (
                        <>
                          {' '}
                          {' · '}bay {machine.bay}
                        </>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card size="sm">
          <CardHeader>
            <CardTitle>Fleet</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Input
              aria-label="Search fleet, implements, storage and auction records"
              placeholder="Search machines, implements, storage…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div className="max-h-96 space-y-3 overflow-auto pr-1">
              {shownMachines.length === 0 ? null : (
                <>
                  {[
                    { label: 'Needs attention', records: fleetAttention },
                    { label: 'On order', records: fleetOnOrder },
                    { label: 'Ready', records: fleetReady },
                  ].flatMap((group) =>
                    group.records.length === 0
                      ? []
                      : [
                          <div key={group.label}>
                            <h3 className={HEADING}>
                              {group.label} ({group.records.length})
                            </h3>
                            <ul className="space-y-1.5">
                              {group.records.map((record) => (
                                <MachineRow
                                  key={record.id}
                                  record={record}
                                  active={isActive(record)}
                                  currentDay={currentDay}
                                  openOrders={openOrdersByMachine.get(
                                    record.id,
                                  )}
                                  onSelect={() => select(record)}
                                />
                              ))}
                            </ul>
                          </div>,
                        ],
                  )}
                </>
              )}
              {groups.map(([kind, entries]) => (
                <div key={kind}>
                  <h3 className={HEADING}>
                    {titleCase(kind)} ({entries.length})
                  </h3>
                  <ul className="space-y-0.5">
                    {entries.map((record) => (
                      <RecordRow
                        key={`${record.kind}:${record.id}`}
                        record={record}
                        active={isActive(record)}
                        onSelect={() => select(record)}
                      />
                    ))}
                  </ul>
                </div>
              ))}
              {shownMachines.length === 0 && groups.length === 0 ? (
                <p className={`py-4 text-center text-sm ${MUTED}`}>
                  No fleet or equipment records match.
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <Card size="sm">
            <CardHeader>
              <CardTitle>Selected asset</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {selected === undefined ? (
                <p className={`text-sm ${MUTED}`}>
                  Select a machine, implement, storage structure or auction
                  listing to inspect it.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">{selected.kind}</Badge>
                    {selected.label === undefined ? null : (
                      <span className="text-sm font-medium">
                        {selected.label}
                      </span>
                    )}
                    <details className="text-[11px] text-muted-foreground">
                      <summary className="cursor-pointer">Record id</summary>
                      <span className="font-mono">{selected.id}</span>
                    </details>
                    <Button
                      size="sm"
                      variant="outline"
                      className="ml-auto"
                      aria-label="Copy record id"
                      title={selected.id}
                      onClick={() => copyId(selected.id)}
                    >
                      Copy id
                    </Button>
                  </div>
                  {selected.detail === undefined ? null : (
                    <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                  )}
                  {selectedMachineId === undefined ? null : (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      {typeof machineFields['tier'] === 'string' ? (
                        <Badge variant="outline">
                          Tier {machineFields['tier']}
                        </Badge>
                      ) : null}
                      {typeof machineFields['powerHp'] === 'number' ? (
                        <Badge variant="outline">
                          {machineFields['powerHp']} hp
                        </Badge>
                      ) : null}
                      {typeof machineFields['requiredPowerHp'] === 'number' ? (
                        <Badge variant="secondary">
                          needs {machineFields['requiredPowerHp']} hp
                        </Badge>
                      ) : null}
                      {typeof machineFields['workingWidthM'] === 'number' ? (
                        <Badge variant="outline">
                          {machineFields['workingWidthM']} m width
                        </Badge>
                      ) : null}
                      {machineCatalog?.payloadTons === undefined ? null : (
                        <Badge variant="outline">
                          rated load {machineCatalog.payloadTons} t
                        </Badge>
                      )}
                      {machineCatalog?.capabilities.map((capability) => (
                        <Badge key={capability} variant="secondary">
                          {capabilityLabel(capability)}
                        </Badge>
                      ))}
                      {typeof machineFields['tier'] !== 'string' &&
                      typeof machineFields['powerHp'] !== 'number' &&
                      typeof machineFields['workingWidthM'] !== 'number' ? (
                        <span className={MUTED}>
                          Catalog tier, power and width are not published for
                          this machine.
                        </span>
                      ) : null}
                    </div>
                  )}
                  {selectedCondition === undefined ? null : (
                    <MetricGauge
                      label={`Condition · ${conditionWord(selectedCondition)}`}
                      value={Math.round(selectedCondition)}
                      tone={conditionTone(selectedCondition)}
                    />
                  )}
                  <FieldList entries={fields} />
                  {liveMetrics.length === 0 ? null : (
                    <div>
                      <h4 className={HEADING}>Live status</h4>
                      <FieldList entries={liveMetrics} />
                    </div>
                  )}
                  <div>
                    <h4 className={HEADING}>Condition, wear & ownership</h4>
                    {hints.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No condition, wear, fuel, lease or ownership details
                        recorded.
                      </p>
                    ) : (
                      <FieldList entries={hints} />
                    )}
                  </div>
                  {nextAction === undefined ? null : (
                    <Button
                      size="sm"
                      disabled={!nextAction.available}
                      title={nextAction.reason ?? nextAction.description}
                      onClick={() =>
                        onOpenAction(
                          nextAction.id,
                          prefillFor(nextAction, selected),
                        )
                      }
                    >
                      Next: {nextAction.label}
                    </Button>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {selectedMachineId === undefined || dossier === undefined ? null : (
            <Card size="sm">
              <CardHeader>
                <CardTitle>Machine dossier</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <section
                  aria-label={`Dossier for ${selected?.label ?? 'selected machine'}`}
                  className="space-y-2"
                >
                  {dossier.condition === undefined ? null : (
                    <MetricGauge
                      label={`Condition · ${conditionWord(dossier.condition)}`}
                      value={Math.round(dossier.condition)}
                      tone={conditionTone(dossier.condition)}
                    />
                  )}
                  {rolling.onOrder === true ? (
                    <Badge variant="secondary">
                      On order
                      {rolling.availableDay === undefined
                        ? ''
                        : ` · arrives day ${rolling.availableDay}`}
                      {rolling.daysLeft === undefined
                        ? ''
                        : ` (${rolling.daysLeft} d)`}
                    </Badge>
                  ) : null}
                  {machineCropScope.length === 0 ? null : (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <Badge variant="outline">Crop scope</Badge>
                      {machineCropScope.map((crop) => (
                        <span
                          key={crop}
                          className="rounded bg-muted px-1.5 py-0.5 text-[10px]"
                        >
                          {titleCase(crop)}
                        </span>
                      ))}
                    </div>
                  )}
                  {dossier.fuelPct === undefined ? null : (
                    <div>
                      <MetricGauge
                        label={
                          dossier.fuelL === undefined
                            ? 'Fuel'
                            : `Fuel ${dossier.fuelL}${
                                dossier.fuelCapacityL === undefined
                                  ? ' L'
                                  : ` / ${dossier.fuelCapacityL} L`
                              }`
                        }
                        value={Math.round(dossier.fuelPct)}
                        tone={
                          dossier.fuelPct < 20
                            ? 'danger'
                            : dossier.fuelPct < 40
                              ? 'warning'
                              : 'success'
                        }
                      />
                      {dossier.fuelPct < 20 ? (
                        <p className="mt-0.5 text-[10px] text-warning">
                          Refuel before dispatch; field work pauses when the
                          tank runs dry.
                        </p>
                      ) : null}
                    </div>
                  )}
                  {dossier.outOfService === true ? (
                    <Badge variant="destructive">Out of service</Badge>
                  ) : null}
                  {dossier.repairTimeDays === undefined ? null : (
                    <p className="text-xs">
                      Repair time{' '}
                      <span className="tabular-nums">
                        {dossier.repairTimeDays} days
                      </span>
                    </p>
                  )}
                  {dossierEmpty ? (
                    <p className={`text-xs ${MUTED}`}>
                      No condition, hours, service, lease, fuel or value details
                      reported for this machine.
                    </p>
                  ) : (
                    <FieldList entries={dossierEntries} />
                  )}
                </section>

                <details className="space-y-3">
                  <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
                    Workshop detail · power, header, field conditions, delivery,
                    service, history, calibration, repair, parts, bookings and
                    shop compare
                  </summary>

                  <section aria-label="Power check">
                    <h4 className={HEADING}>Power check</h4>
                    {powerMatch.engineKw === undefined &&
                    powerMatch.requiredKw === undefined ? null : (
                      <FieldList
                        entries={[
                          ...(powerMatch.engineKw === undefined
                            ? []
                            : [
                                {
                                  label: 'Engine',
                                  value: `${powerMatch.engineKw} kW`,
                                },
                              ]),
                          ...(powerMatch.requiredKw === undefined
                            ? []
                            : [
                                {
                                  label: 'Implement',
                                  value: `${powerMatch.requiredKw} kW`,
                                },
                              ]),
                        ]}
                      />
                    )}
                    {powerMatch.ok === undefined ||
                    powerMatch.engineKw === undefined ||
                    powerMatch.requiredKw === undefined ? null : (
                      <MetricGauge
                        label="Power match"
                        value={Math.round(powerMatch.engineKw)}
                        max={Math.max(1, Math.round(powerMatch.requiredKw))}
                        unit=" kW"
                        tone={powerMatch.ok ? 'success' : 'danger'}
                      />
                    )}
                    {powerMatch.note === undefined ? null : (
                      <p className={`text-xs ${MUTED}`}>{powerMatch.note}</p>
                    )}
                    {machinePowerHp === undefined ? null : (
                      <p className={`text-[10px] ${MUTED}`}>
                        Ceiling: {machinePowerHp} hp.{' '}
                        {compatibleImplements.length} catalog implement
                        {compatibleImplements.length === 1 ? '' : 's'} fit;{' '}
                        {oversizedImplements.length} need more power
                        {oversizedImplements.length === 0
                          ? ''
                          : ` (${oversizedImplements
                              .slice(0, 4)
                              .map(
                                (machine) =>
                                  `${machine.name} ${machine.requiredPowerHp ?? 0} hp`,
                              )
                              .join(
                                ', ',
                              )}${oversizedImplements.length > 4 ? ', …' : ''})`}
                        .
                      </p>
                    )}
                  </section>

                  <section aria-label="Header and loss">
                    <h4 className={HEADING}>Header & loss</h4>
                    {headerRows.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No header width, loss or combine settings reported.
                      </p>
                    ) : (
                      <FieldList
                        entries={headerRows.map((row) => ({
                          label: row.label,
                          value: row.value,
                        }))}
                      />
                    )}
                  </section>

                  <section aria-label="Field conditions">
                    <h4 className={HEADING}>
                      Field conditions
                      {linkedFieldId === undefined ? '' : ` · ${linkedFieldId}`}
                    </h4>
                    {linkedFieldId === undefined ? (
                      <p className={`text-xs ${MUTED}`}>
                        No field linked to this machine.
                      </p>
                    ) : conditionWarnings.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No field-condition warnings from reported values.
                      </p>
                    ) : (
                      <ul className="space-y-0.5">
                        {conditionWarnings.map((warning) => (
                          <li
                            key={warning.topic}
                            className="flex items-start gap-1.5 text-xs"
                          >
                            <RiskBadge
                              level={
                                warning.topic === 'wind' ||
                                warning.topic === 'frost'
                                  ? 'high'
                                  : 'medium'
                              }
                            />
                            <span>{warning.message}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section aria-label="Delivery window">
                    <h4 className={HEADING}>Delivery</h4>
                    {rolling.availableDay === undefined ? (
                      deliveryEntries.length === 0 ? (
                        <p className={`text-xs ${MUTED}`}>
                          No delivery date reported.
                        </p>
                      ) : (
                        <FieldList entries={deliveryEntries} />
                      )
                    ) : deliveryStart === undefined ? (
                      <FieldList entries={deliveryEntries} />
                    ) : (
                      <DateWindow
                        label="Delivery"
                        startDay={Math.min(deliveryStart, rolling.availableDay)}
                        endDay={rolling.availableDay}
                        currentDay={currentDay}
                        closedLabel={
                          rolling.daysLeft !== undefined && rolling.daysLeft < 0
                            ? 'overdue'
                            : 'arrived'
                        }
                        hint={
                          rolling.onOrder === true
                            ? 'Machine is on order; the window runs to its available day.'
                            : undefined
                        }
                      />
                    )}
                  </section>

                  <section aria-label="Service marker">
                    <h4 className={HEADING}>Service</h4>
                    {service.hours === undefined ? (
                      <p className={`text-xs ${MUTED}`}>
                        No service hours reported.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        <FieldList
                          entries={[
                            {
                              label: 'Engine hours',
                              value: `${service.hours} h`,
                            },
                            ...(service.nextServiceHours === undefined
                              ? []
                              : [
                                  {
                                    label: 'Next service',
                                    value: `${service.nextServiceHours} h`,
                                  },
                                ]),
                          ]}
                        />
                        {service.servicePct === undefined ? (
                          <p className={`text-xs ${MUTED}`}>
                            No service interval reported; the estimate is
                            unavailable.
                          </p>
                        ) : (
                          <MetricGauge
                            label="Service life (est.)"
                            value={Math.round(service.servicePct)}
                            tone={
                              service.servicePct >= 90
                                ? 'danger'
                                : service.servicePct >= 70
                                  ? 'warning'
                                  : 'success'
                            }
                          />
                        )}
                      </div>
                    )}
                  </section>

                  <section aria-label="Service history">
                    <h4 className={HEADING}>
                      Service history ({serviceHistory.length})
                    </h4>
                    {serviceHistory.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No service, repair or calibration records linked to this
                        machine yet.
                      </p>
                    ) : (
                      <ol className="space-y-0.5 text-xs">
                        {serviceHistory.map((entry) => (
                          <li
                            key={entry.id}
                            className="flex flex-wrap items-baseline gap-1.5"
                            title={entry.id}
                          >
                            <Badge variant="outline">
                              {entry.day === undefined
                                ? 'day not published'
                                : `day ${entry.day}`}
                            </Badge>
                            <span>{entry.label}</span>
                            {entry.status === undefined ? null : (
                              <span className={MUTED}>{entry.status}</span>
                            )}
                            {entry.costCents === undefined ? null : (
                              <span className="ml-auto tabular-nums">
                                {money(entry.costCents)}
                              </span>
                            )}
                          </li>
                        ))}
                      </ol>
                    )}
                  </section>

                  <section aria-label="Calibration">
                    <h4 className={HEADING}>
                      Machine calibration ({calibration.length})
                    </h4>
                    <p className={`text-[10px] ${MUTED}`}>
                      Machine calibration means equipment settings; the Info
                      desk&apos;s Calibration is a search category.
                    </p>
                    {fleetCalibrationOverdue === 0 ? null : (
                      <p className="text-xs text-destructive">
                        Fleet: {fleetCalibrationOverdue} routine
                        {fleetCalibrationOverdue === 1 ? '' : 's'} overdue on{' '}
                        {fleetCalibrationOverdueMachines.length} machine
                        {fleetCalibrationOverdueMachines.length === 1
                          ? ''
                          : 's'}{' '}
                        (
                        {fleetCalibrationOverdueMachines
                          .slice(0, 4)
                          .map((machine) => machine.name)
                          .join(', ')}
                        {fleetCalibrationOverdueMachines.length > 4
                          ? ', …'
                          : ''}
                        ).
                      </p>
                    )}
                    {calibration.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No calibration stamps reported for this machine.
                      </p>
                    ) : (
                      <ul className="space-y-1">
                        {calibration.map((row) => (
                          <li
                            key={row.kind}
                            className={`rounded border px-2 py-1 text-xs ${
                              row.overdue === true
                                ? 'border-destructive/40 bg-destructive/5'
                                : ''
                            }`}
                          >
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="font-medium">
                                {titleCase(row.kind)}
                              </span>
                              <span className={`tabular-nums ${MUTED}`}>
                                last{' '}
                                {row.lastDayOrdinal === undefined
                                  ? 'not recorded'
                                  : `day ${row.lastDayOrdinal}`}
                              </span>
                              <span className={`tabular-nums ${MUTED}`}>
                                {row.dueDayOrdinal === undefined
                                  ? 'due date not published'
                                  : `due day ${row.dueDayOrdinal}`}
                              </span>
                              {row.overdue === true ? (
                                <Badge variant="destructive">overdue</Badge>
                              ) : row.daysLeft === undefined ? (
                                <Badge variant="outline">
                                  interval not published
                                </Badge>
                              ) : (
                                <Badge
                                  variant={
                                    row.tone === 'warning'
                                      ? 'secondary'
                                      : 'outline'
                                  }
                                >
                                  due in {row.daysLeft} d
                                </Badge>
                              )}
                              {calibrateAction === undefined ? null : (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="ml-auto"
                                  disabled={!calibrateAction.available}
                                  title={
                                    calibrateAction.reason ??
                                    calibrateAction.description
                                  }
                                  onClick={() =>
                                    onOpenAction(calibrateAction.id, {
                                      ...(calibrateMachineKey === undefined ||
                                      selectedMachineId === undefined
                                        ? {}
                                        : {
                                            [calibrateMachineKey]:
                                              selectedMachineId,
                                          }),
                                      ...(calibrateKindKey === undefined
                                        ? {}
                                        : { [calibrateKindKey]: row.kind }),
                                    })
                                  }
                                >
                                  Calibrate
                                </Button>
                              )}
                            </div>
                            <p
                              className={`mt-0.5 text-[10px] ${
                                row.overdue === true
                                  ? 'text-destructive'
                                  : MUTED
                              }`}
                            >
                              {row.consequence ??
                                'The engine calibration interval is not published for this kind, so no due date or consequence is shown.'}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section aria-label="Repair and resume">
                    <h4 className={HEADING}>Repair & resume</h4>
                    {repairEntries.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No repair quote reported for this machine.
                      </p>
                    ) : (
                      <FieldList entries={repairEntries} />
                    )}
                    {repairHistoryEntries.length === 0 ? null : (
                      <FieldList entries={repairHistoryEntries} />
                    )}
                    {repairDays === undefined ||
                    machineCatalog?.leadTimeDays === undefined ? null : (
                      <p className="mt-1 text-xs">
                        Repair {repairDays} d · replacement lead{' '}
                        {machineCatalog.leadTimeDays} d
                        {machineCatalog.leadTimeDays > repairDays
                          ? ' - repairing is faster than replacing'
                          : ' - a replacement could arrive as fast as the repair'}
                        .
                      </p>
                    )}
                    {strandedAcres === undefined ? null : (
                      <p className="mt-1 text-xs">
                        {repairDays} d repair strands ~
                        {Math.round(strandedAcres * 10) / 10} acres across{' '}
                        {bookedFieldAcres.length} booked field
                        {bookedFieldAcres.length === 1 ? '' : 's'}
                        {unmeasuredBookings === 0
                          ? '.'
                          : `; ${unmeasuredBookings} booking${unmeasuredBookings === 1 ? '' : 's'} has no published acres.`}
                      </p>
                    )}
                    {contractorAction === undefined ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-1"
                        disabled={!contractorAction.available}
                        title={
                          contractorAction.reason ??
                          contractorAction.description
                        }
                        onClick={() => onOpenAction(contractorAction.id)}
                      >
                        Hire contractor cover
                      </Button>
                    )}
                    {parts.length === 0 ? null : (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        Parts:{' '}
                        {parts
                          .map(
                            (part) =>
                              `${part.label ?? part.kind}: ${
                                part.onHand === undefined
                                  ? 'on hand Not published'
                                  : `${part.onHand} on hand`
                              }${
                                part.incoming === undefined
                                  ? ''
                                  : `, ${part.incoming} incoming${
                                      part.etaDay === undefined
                                        ? ''
                                        : ` (day ${part.etaDay})`
                                    }`
                              }`,
                          )
                          .join(' · ')}
                      </p>
                    )}
                    {shopParts.length === 0 ? null : (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        Shop parts:{' '}
                        {shopParts
                          .map(
                            (part) =>
                              `${part.label}: ${part.onHand} on hand${
                                part.inbound === 0
                                  ? ''
                                  : `, ${part.inbound} inbound${
                                      part.arrivesDay === undefined
                                        ? ''
                                        : ` (day ${part.arrivesDay})`
                                    }`
                              }`,
                          )
                          .join(' · ')}
                      </p>
                    )}
                    {shopJobs.length === 0 ? (
                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                        Condition after and book value after: not published.
                      </p>
                    ) : (
                      <ul className="mt-1 space-y-0.5 text-[10px]">
                        {shopJobs.slice(0, 4).map((job) => {
                          const conditionAfter =
                            selectedCondition === undefined
                              ? job.conditionGain
                              : Math.min(
                                  100,
                                  selectedCondition + job.conditionGain,
                                );
                          return (
                            <li
                              key={job.jobId}
                              className="flex flex-wrap items-baseline gap-1.5"
                              title={job.jobId}
                            >
                              <Badge
                                variant={job.complete ? 'outline' : 'secondary'}
                              >
                                {job.kind}
                                {job.complete ? ' done' : ' open'}
                              </Badge>
                              <span className="tabular-nums">
                                {money(job.quoteCents)} · {job.labourHours} h ·{' '}
                                +{job.conditionGain}% condition →{' '}
                                {conditionAfter}% · ready day {job.readyDay}
                              </span>
                              {job.partId === undefined ? null : (
                                <span className={MUTED}>{job.partId}</span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {pausedOrderIds.length === 0 ? null : (
                      <div className={`mt-1 text-[10px] ${MUTED}`}>
                        Repair completion resumes {pausedOrderIds.length} paused
                        work order{pausedOrderIds.length === 1 ? '' : 's'}:
                        <ul className="mt-0.5 space-y-0.5">
                          {pausedOrderIds.map((orderId) => (
                            <li
                              key={orderId}
                              className="flex flex-wrap items-center gap-1.5"
                            >
                              <span className="font-mono">{orderId}</span>
                              {cancelWorkOrderAction === undefined ? null : (
                                <Button
                                  size="xs"
                                  variant="outline"
                                  className="min-h-11"
                                  disabled={!cancelWorkOrderAction.available}
                                  title={
                                    cancelWorkOrderAction.available
                                      ? `Cancel work order ${orderId}`
                                      : (cancelWorkOrderAction.reason ??
                                        cancelWorkOrderAction.description)
                                  }
                                  onClick={() =>
                                    onOpenAction(cancelWorkOrderAction.id, {
                                      [cancelWorkOrderKey ?? 'orderId']: orderId,
                                    })
                                  }
                                >
                                  Cancel order
                                </Button>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {onOpenDesk === undefined ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-1"
                        onClick={() => onOpenDesk('storage')}
                      >
                        Structure repairs are on the Storage desk
                      </Button>
                    )}
                    {resumeRows.length === 0 ? (
                      <p className={`mt-1 text-xs ${MUTED}`}>
                        No work orders reference this machine.
                      </p>
                    ) : (
                      <ul className="mt-1 space-y-0.5 text-xs">
                        {resumeRows.map((row) => (
                          <li
                            key={row.orderId}
                            className="flex flex-wrap items-baseline gap-1.5"
                          >
                            <span title={row.orderId}>{row.operation}</span>
                            <Badge variant="outline">{row.status}</Badge>
                            {row.fieldId === undefined ? null : (
                              <span className={MUTED}>{row.fieldId}</span>
                            )}
                            <span className="ml-auto tabular-nums">
                              {row.nextStep}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>

                  <section aria-label="Parts and attachments">
                    <h4 className={HEADING}>
                      Parts & attachments ({parts.length})
                    </h4>
                    {parts.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No parts or attachments linked to this machine.
                      </p>
                    ) : (
                      <div className="overflow-auto">
                        <table className="w-full text-xs tabular-nums">
                          <thead>
                            <tr className="border-b text-left text-muted-foreground">
                              <th scope="col" className="py-1 font-medium">
                                Asset
                              </th>
                              <th scope="col" className="py-1 font-medium">
                                Kind
                              </th>
                              <th
                                scope="col"
                                className="py-1 text-right font-medium"
                              >
                                Condition
                              </th>
                              <th
                                scope="col"
                                className="py-1 text-right font-medium"
                              >
                                Value
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {parts.map((part) => (
                              <tr
                                key={part.id}
                                className="border-b border-border/50"
                              >
                                <th
                                  scope="row"
                                  className="py-1 text-left font-mono font-normal"
                                >
                                  {part.id}
                                  {part.label === undefined ? null : (
                                    <span className={`ml-1 font-sans ${MUTED}`}>
                                      {part.label}
                                    </span>
                                  )}
                                </th>
                                <td className="py-1">{part.kind}</td>
                                <td className="py-1 text-right">
                                  {part.condition === undefined
                                    ? '—'
                                    : `${Math.round(part.condition)}%`}
                                </td>
                                <td className="py-1 text-right">
                                  {part.valueCents === undefined
                                    ? '—'
                                    : money(part.valueCents)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>

                  <section aria-label="Booking board">
                    <h4 className={HEADING}>
                      Booking board ({bookings.length})
                    </h4>
                    {bookings.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No work orders bound to this machine.
                      </p>
                    ) : (
                      <div className="space-y-1">
                        <CalendarStrip
                          label={`Booking calendar for ${selected?.label ?? 'selected machine'}`}
                          days={capacity}
                        />
                        <ul className="space-y-0.5 text-xs">
                          {bookings.map((booking) => (
                            <li
                              key={booking.id}
                              className="flex flex-wrap items-baseline gap-2"
                            >
                              <span title={booking.id}>Booking</span>
                              {booking.fieldId === undefined ? null : (
                                <span className={MUTED} title={booking.fieldId}>
                                  {entityNames.get(booking.fieldId) ?? 'field'}
                                </span>
                              )}
                              <Badge variant="outline">{booking.status}</Badge>
                              {booking.dueDay === undefined ? null : (
                                <span className={`tabular-nums ${MUTED}`}>
                                  due day {booking.dueDay}
                                </span>
                              )}
                              {booking.daysLeft === undefined ? null : (
                                <span
                                  className={`ml-auto tabular-nums ${
                                    booking.daysLeft < 0
                                      ? 'text-destructive'
                                      : MUTED
                                  }`}
                                >
                                  {booking.daysLeft < 0
                                    ? `${Math.abs(booking.daysLeft)} d late`
                                    : `${booking.daysLeft} d left`}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>

                  <section aria-label="Shop compare">
                    <h4 className={HEADING}>
                      Shop compare ({shopRows.length})
                    </h4>
                    {shopRows.length === 0 ? (
                      <p className={`text-xs ${MUTED}`}>
                        No comparable repair quotes for this machine.
                      </p>
                    ) : shopRows.length === 1 ? (
                      <div>
                        <FieldList
                          entries={shopRows.map((quote) => ({
                            label: quote.vendor ?? 'Quote',
                            value: `${money(quote.totalCents)}${
                              quote.days === undefined
                                ? ''
                                : ` · ${quote.days} days`
                            }${
                              quote.conditionAfter === undefined
                                ? ''
                                : ` · condition ${Math.round(quote.conditionAfter)}%`
                            }${
                              quote.netNavCents === undefined
                                ? ''
                                : ` · net NAV ${money(quote.netNavCents)}`
                            }`,
                          }))}
                        />
                        <p className={`mt-0.5 text-xs ${MUTED}`}>
                          Only one quote; add another to compare.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-auto">
                        <table className="w-full text-xs tabular-nums">
                          <thead>
                            <tr className="border-b text-left text-muted-foreground">
                              <th scope="col" className="py-1 font-medium">
                                Vendor
                              </th>
                              <th
                                scope="col"
                                className="py-1 text-right font-medium"
                              >
                                Total
                              </th>
                              <th
                                scope="col"
                                className="py-1 text-right font-medium"
                              >
                                Days
                              </th>
                              {shopRowsHaveCondition ? (
                                <th
                                  scope="col"
                                  className="py-1 text-right font-medium"
                                >
                                  Condition after
                                </th>
                              ) : null}
                              {shopRowsHaveResale ? (
                                <th
                                  scope="col"
                                  className="py-1 text-right font-medium"
                                >
                                  Resale after
                                </th>
                              ) : null}
                              {shopRowsHaveValueGain ? (
                                <th
                                  scope="col"
                                  className="py-1 text-right font-medium"
                                >
                                  NAV uplift
                                </th>
                              ) : null}
                              {shopRowsHaveNetNav ? (
                                <th
                                  scope="col"
                                  className="py-1 text-right font-medium"
                                >
                                  Net NAV
                                </th>
                              ) : null}
                            </tr>
                          </thead>
                          <tbody>
                            {shopRows.map((quote, index) => (
                              <tr
                                key={`${quote.vendor ?? 'quote'}-${index}`}
                                className="border-b border-border/50"
                              >
                                <th
                                  scope="row"
                                  className="py-1 text-left font-normal"
                                >
                                  {quote.vendor ?? '—'}
                                  {quote.express === true ? ' (express)' : ''}
                                </th>
                                <td className="py-1 text-right">
                                  {money(quote.totalCents)}
                                </td>
                                <td className="py-1 text-right">
                                  {quote.days ?? '—'}
                                </td>
                                {shopRowsHaveCondition ? (
                                  <td className="py-1 text-right">
                                    {quote.conditionAfter === undefined
                                      ? '—'
                                      : `${Math.round(quote.conditionAfter)}%`}
                                  </td>
                                ) : null}
                                {shopRowsHaveResale ? (
                                  <td className="py-1 text-right">
                                    {quote.resaleAfterCents === undefined
                                      ? '—'
                                      : money(quote.resaleAfterCents)}
                                  </td>
                                ) : null}
                                {shopRowsHaveValueGain ? (
                                  <td className="py-1 text-right">
                                    {quote.valueGainCents === undefined
                                      ? '—'
                                      : money(quote.valueGainCents)}
                                  </td>
                                ) : null}
                                {shopRowsHaveNetNav ? (
                                  <td className="py-1 text-right">
                                    {quote.netNavCents === undefined
                                      ? '—'
                                      : money(quote.netNavCents)}
                                  </td>
                                ) : null}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {shopRows.length === 0 ? null : (
                      <>
                        <p className={`mt-1 text-[10px] ${MUTED}`}>
                          Quotes are ranked by total cost; compare the
                          condition-after column - a cheaper quote may assume a
                          lower condition.
                        </p>
                        {navUpliftFinding === undefined ? null : (
                          <p className="mt-1 text-[11px] text-warning">
                            Finding: {navUpliftFinding.vendor ?? 'A quote'}{' '}
                            shows an NAV uplift of{' '}
                            {money(navUpliftFinding.valueGainCents ?? 0)} above
                            its {money(navUpliftFinding.totalCents)} cost -
                            check the condition basis before committing.
                          </p>
                        )}
                      </>
                    )}
                  </section>
                </details>
              </CardContent>
            </Card>
          )}

          <Card size="sm">
            <CardHeader>
              <CardTitle>Workshop</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {workshop.map((group) => (
                <div key={group.label}>
                  <h4 className={HEADING}>{group.label}</h4>
                  <ActionButtons
                    actions={group.actions}
                    selected={selected}
                    onOpen={onOpenAction}
                  />
                </div>
              ))}
              <section aria-label="Auction check">
                <h4 className={HEADING}>Auction check</h4>
                {auction === undefined ? (
                  <p className={`text-xs ${MUTED}`}>
                    Select a machine to check what depends on it before listing
                    it.
                  </p>
                ) : (
                  <div className="space-y-1">
                    {auction.warning === undefined ? (
                      <p className={`text-xs ${MUTED}`}>
                        Nothing open depends on this machine; it can be listed
                        without reassigning work.
                      </p>
                    ) : (
                      <p className="flex items-start gap-1.5 text-xs">
                        <RiskBadge level="high" />
                        <span>{auction.warning}</span>
                      </p>
                    )}
                    <FieldList
                      entries={[
                        {
                          label: 'Dependent orders',
                          value: auction.dependentOrders,
                        },
                        {
                          label: 'Dependent fields',
                          value:
                            auction.dependentFields.length === 0
                              ? 'none'
                              : auction.dependentFields.join(', '),
                        },
                        {
                          label: 'Other machines with same capability',
                          value: auction.otherMachinesWithSameCapability,
                        },
                      ]}
                    />
                    {auction.estimate === undefined ? null : (
                      <FieldList
                        entries={[
                          {
                            label: 'Book basis',
                            value: money(auction.estimate.bookCents),
                          },
                          {
                            label: 'Hammer estimate',
                            value: money(auction.estimate.hammerCents),
                          },
                          {
                            label: 'Commission',
                            value: money(auction.estimate.commissionCents),
                          },
                          {
                            label: 'Transport',
                            value: money(auction.estimate.transportCents),
                          },
                          ...(auction.estimate.relistFeeCents === undefined
                            ? []
                            : [
                                {
                                  label: 'Relist fee if reserve missed',
                                  value: money(auction.estimate.relistFeeCents),
                                },
                              ]),
                          {
                            label: 'Net after fees',
                            value: money(auction.estimate.netCents),
                          },
                          ...(auction.estimate.marketDay === undefined
                            ? []
                            : [
                                {
                                  label: 'Priced as of',
                                  value: `year ${auction.estimate.marketYearIndex ?? 0}, day ${auction.estimate.marketDay}`,
                                },
                              ]),
                        ]}
                      />
                    )}
                    {dossier?.resaleCents === undefined ? null : (
                      <p className={`text-xs ${MUTED}`}>
                        Resale value {money(dossier.resaleCents)}
                        {dossier.bookCents === undefined
                          ? ''
                          : ` · book value ${money(dossier.bookCents)}`}
                        {auction.estimate === undefined
                          ? '. Hammer price, commission, transport and net after fees are not published.'
                          : '.'}
                      </p>
                    )}
                    {dossier?.resaleCents === undefined ||
                    repair?.totalCents === undefined ? null : (
                      <p className={`text-xs ${MUTED}`}>
                        Recovery value: repair outlay {money(repair.totalCents)}{' '}
                        against resale {money(dossier.resaleCents)} — net{' '}
                        {money(repair.totalCents - dossier.resaleCents)} to
                        recover by repairing.
                      </p>
                    )}
                  </div>
                )}
              </section>
              {workshop.length === 0 ? (
                <p className={`text-sm ${MUTED}`}>
                  No repair, parts, auction, storage or drying actions are
                  available right now.
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      {loaderRecords.length === 0 ? null : (
        <Card size="sm">
          <CardHeader>
            <CardTitle>Loader bay</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {loaderRecords.map((loader) => {
              const fields = asRecord(loader.fields);
              const mountedId =
                typeof fields['attachmentId'] === 'string'
                  ? fields['attachmentId']
                  : undefined;
              const mountedAttachment = attachmentRecords.find(
                (record) => record.id === mountedId,
              );
              const fuelL =
                typeof fields['fuelTankL'] === 'number'
                  ? fields['fuelTankL']
                  : undefined;
              const fuelCapacity =
                typeof fields['fuelCapacityL'] === 'number'
                  ? fields['fuelCapacityL']
                  : undefined;
              const loaderEquipmentId =
                typeof fields['equipmentId'] === 'string'
                  ? fields['equipmentId']
                  : undefined;
              const loaderCatalog =
                loaderEquipmentId === undefined
                  ? undefined
                  : (context.desks?.equipment?.dealerMachines ?? []).find(
                      (machine) => machine.id === loaderEquipmentId,
                    );
              const loaderMachine = context.machines.find(
                (entry) => entry.machineId === loader.id,
              );
              const loaderResale =
                typeof fields['resaleValueCents'] === 'number'
                  ? fields['resaleValueCents']
                  : loaderMachine?.resaleValueCents;
              const attachmentResaleTotal = attachmentRecords.reduce(
                (total, record) => {
                  const recordFields = asRecord(record.fields);
                  const resale =
                    typeof recordFields['resaleValueCents'] === 'number'
                      ? recordFields['resaleValueCents']
                      : context.machines.find(
                          (entry) => entry.machineId === record.id,
                        )?.resaleValueCents;
                  return total + (resale ?? 0);
                },
                0,
              );
              const attachmentGroups = new Map<string, EntityRecordView[]>();
              for (const record of attachmentRecords) {
                const recordFields = asRecord(record.fields);
                const equipmentId =
                  typeof recordFields['equipmentId'] === 'string'
                    ? recordFields['equipmentId']
                    : undefined;
                const catalog =
                  equipmentId === undefined
                    ? undefined
                    : (context.desks?.equipment?.dealerMachines ?? []).find(
                        (machine) => machine.id === equipmentId,
                      );
                const capabilities = catalog?.capabilities ?? [];
                const fallback = /bucket/i.test(
                  `${record.label ?? ''} ${record.id}`,
                )
                  ? 'Bucket'
                  : /blade/i.test(`${record.label ?? ''} ${record.id}`)
                    ? 'Blade'
                    : /fork/i.test(`${record.label ?? ''} ${record.id}`)
                      ? 'Forks'
                      : 'Attachment';
                const key =
                  capabilities.length === 0
                    ? fallback
                    : capabilities.map(capabilityLabel).join(' / ');
                attachmentGroups.set(key, [
                  ...(attachmentGroups.get(key) ?? []),
                  record,
                ]);
              }
              return (
                <section
                  key={loader.id}
                  aria-label={`Loader bay for ${loader.label ?? 'loader'}`}
                  className="space-y-2"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-medium" title={loader.id}>
                      {loader.label ?? 'Loader'}
                    </span>
                    {typeof fields['condition'] === 'number' ? (
                      <Badge variant="outline">
                        condition {Math.round(fields['condition'])}%
                      </Badge>
                    ) : null}
                    {fuelL === undefined ? null : (
                      <Badge variant="outline">
                        fuel {fuelL}
                        {fuelCapacity === undefined
                          ? ' L'
                          : ` / ${fuelCapacity} L`}
                      </Badge>
                    )}
                    {typeof fields['engineHours'] !== 'number' ? null : (
                      <Badge variant="outline">
                        {Math.round(fields['engineHours'] * 10) / 10} h
                      </Badge>
                    )}
                    {fields['serviceDue'] === true ? (
                      <Badge variant="secondary">Service due</Badge>
                    ) : null}
                    {loaderCatalog?.payloadTons === undefined &&
                    loaderMachine?.ratedLoadT === undefined ? null : (
                      <Badge variant="outline">
                        rated load{' '}
                        {loaderMachine?.ratedLoadT ??
                          loaderCatalog?.payloadTons}{' '}
                        t
                      </Badge>
                    )}
                    {loaderMachine?.workingSpeedKph === undefined ? null : (
                      <Badge variant="outline">
                        {loaderMachine.workingSpeedKph} km/h
                      </Badge>
                    )}
                    {loaderResale === undefined ? null : (
                      <Badge variant="outline">
                        resale {money(loaderResale)}
                      </Badge>
                    )}
                    <span className={`ml-auto ${MUTED}`}>
                      {mountedId === undefined ? (
                        'No attachment mounted'
                      ) : (
                        <span title={mountedId}>
                          Mounted: {mountedAttachment?.label ?? 'unnamed'}
                        </span>
                      )}
                    </span>
                  </div>
                  <p className={MUTED}>
                    Attachments draw fuel and wear from the loader tank.
                    {configureAction === undefined
                      ? ' Switch cost is not published in this session.'
                      : ' The configure action quotes the switch hours and travel before it confirms.'}
                  </p>
                  {loaderResale === undefined &&
                  attachmentResaleTotal <= 0 ? null : (
                    <p className={`text-[10px] ${MUTED}`}>
                      Bay resale{' '}
                      {money(
                        (loaderResale ?? 0) + attachmentResaleTotal,
                      )}{' '}
                      (loader {loaderResale === undefined
                        ? 'not published'
                        : money(loaderResale)}{' '}
                      + attachments {money(attachmentResaleTotal)})
                    </p>
                  )}
                  {loaderCatalog === undefined ||
                  loaderCatalog.capabilities.length === 0 ? null : (
                    <p className={`text-[10px] ${MUTED}`}>
                      Loader job fit:{' '}
                      {loaderCatalog.capabilities
                        .map(capabilityLabel)
                        .join(', ')}
                      .
                    </p>
                  )}
                  {loaderMachine?.suitableConstructTasks ===
                  undefined ? null : (
                    <p className={`text-[10px] ${MUTED}`}>
                      Construct tasks:{' '}
                      {loaderMachine.suitableConstructTasks.join(', ')}.
                    </p>
                  )}
                  <p className={`text-[10px] ${MUTED}`}>
                    Tip band and slope readout: not published by the engine.
                  </p>
                  {attachmentGroups.size === 0 ? (
                    <p className={MUTED}>
                      No bucket, blade or forks records in the fleet.
                    </p>
                  ) : (
                    [...attachmentGroups.entries()].map(([group, records]) => (
                      <div key={group} className="space-y-1">
                        <h6 className={HEADING}>
                          {group} ({records.length})
                        </h6>
                        <div className="grid gap-1.5 sm:grid-cols-2">
                          {records.map((attachment) => {
                            const attachmentFields = asRecord(
                              attachment.fields,
                            );
                            const equipmentId =
                              typeof attachmentFields['equipmentId'] ===
                              'string'
                                ? attachmentFields['equipmentId']
                                : undefined;
                            const catalog =
                              equipmentId === undefined
                                ? undefined
                                : (
                                    context.desks?.equipment?.dealerMachines ??
                                    []
                                  ).find(
                                    (machine) => machine.id === equipmentId,
                                  );
                            const attachmentMachine = context.machines.find(
                              (entry) => entry.machineId === attachment.id,
                            );
                            const mounted = mountedId === attachment.id;
                            const condition =
                              typeof attachmentFields['condition'] === 'number'
                                ? attachmentFields['condition']
                                : undefined;
                            const hours =
                              typeof attachmentFields['engineHours'] ===
                              'number'
                                ? attachmentFields['engineHours']
                                : undefined;
                            const nextServiceHours =
                              typeof attachmentFields['nextServiceHours'] ===
                              'number'
                                ? attachmentFields['nextServiceHours']
                                : undefined;
                            const resale =
                              typeof attachmentFields['resaleValueCents'] ===
                              'number'
                                ? attachmentFields['resaleValueCents']
                                : undefined;
                            const jobs =
                              openOrdersByMachine.get(attachment.id) ?? 0;
                            return (
                              <div
                                key={attachment.id}
                                className={`space-y-1 rounded border p-2 ${
                                  mounted ? 'border-primary/60 bg-muted' : ''
                                }`}
                              >
                                <div className="flex flex-wrap items-baseline gap-1.5">
                                  <span
                                    className="font-medium"
                                    title={attachment.id}
                                  >
                                    {attachment.label ?? 'Unnamed attachment'}
                                  </span>
                                  {mounted ? (
                                    <Badge>Mounted</Badge>
                                  ) : (
                                    <Badge variant="outline">Available</Badge>
                                  )}
                                  {attachmentFields['serviceDue'] === true ? (
                                    <Badge variant="destructive">
                                      Service due
                                    </Badge>
                                  ) : null}
                                </div>
                                {catalog === undefined &&
                                attachmentMachine === undefined ? null : (
                                  <p className={`text-[10px] ${MUTED}`}>
                                    {(attachmentMachine?.ratedLoadT ??
                                    catalog?.payloadTons === undefined)
                                      ? ''
                                      : `Rated load ${
                                          attachmentMachine?.ratedLoadT ??
                                          catalog?.payloadTons
                                        } t · `}
                                    Job fit:{' '}
                                    {catalog === undefined ||
                                    catalog.capabilities.length === 0
                                      ? 'Not published'
                                      : catalog.capabilities
                                          .map(capabilityLabel)
                                          .join(', ')}
                                    {attachmentMachine?.suitableConstructTasks ===
                                    undefined
                                      ? ''
                                      : ` · Construct tasks: ${attachmentMachine.suitableConstructTasks.join(', ')}`}
                                  </p>
                                )}
                                <p
                                  className={`tabular-nums text-[10px] ${MUTED}`}
                                >
                                  Condition{' '}
                                  {condition === undefined
                                    ? 'Not published'
                                    : `${Math.round(condition)}%`}
                                  {' · '}hours{' '}
                                  {hours === undefined
                                    ? 'Not published'
                                    : `${Math.round(hours * 10) / 10} h`}
                                  {' · '}next service{' '}
                                  {nextServiceHours === undefined
                                    ? 'Not published'
                                    : `${nextServiceHours} h`}
                                  {' · '}resale{' '}
                                  {resale === undefined
                                    ? 'Not published'
                                    : money(resale)}
                                  {' · '}
                                  {jobs} open job{jobs === 1 ? '' : 's'}
                                </p>
                                {mounted ||
                                configureAction === undefined ||
                                configureMachineKey === undefined ||
                                configureAttachmentKey === undefined ? null : (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    disabled={!configureAction.available}
                                    title={
                                      configureAction.reason ??
                                      configureAction.description
                                    }
                                    onClick={() =>
                                      onOpenAction(configureAction.id, {
                                        [configureMachineKey]: loader.id,
                                        [configureAttachmentKey]: attachment.id,
                                      })
                                    }
                                  >
                                    Mount
                                  </Button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </section>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card size="sm">
        <CardHeader>
          <CardTitle>Automation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {automations.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No automation, controller or transfer records reported. Install
              one from the Workshop actions; the action form quotes its cost,
              power and labour before you confirm.
            </p>
          ) : (
            <div>
              <h4 className={HEADING}>
                Controllers & automation ({automations.length})
              </h4>
              <ul className="space-y-0.5">
                {automations.map((choice) => {
                  const plan = automationPlan(
                    choice,
                    sliceRuleBound(choice.id),
                  );
                  const status = planValue(plan, 'Status');
                  const rule = planValue(plan, 'Rule');
                  const powerLine = planValue(plan, 'Power kW');
                  const upkeep = planValue(plan, 'Upkeep');
                  const active = choice.id === automationId;
                  return (
                    <li key={`${choice.kind}:${choice.id}`}>
                      <button
                        type="button"
                        aria-pressed={active}
                        aria-label={`Select automation ${choice.id}`}
                        onClick={() =>
                          setAutomationId(active ? undefined : choice.id)
                        }
                        className={`flex w-full flex-wrap items-baseline gap-1.5 rounded px-2 py-1 text-left text-xs hover:bg-muted ${active ? 'bg-muted' : ''}`}
                      >
                        <span title={choice.id}>
                          {choice.label ?? titleCase(choice.kind)}
                        </span>
                        <span className={`text-[11px] ${MUTED}`}>
                          {titleCase(choice.kind)}
                        </span>
                        {status === undefined ? null : (
                          <Badge variant="outline">{status}</Badge>
                        )}
                        {rule === undefined ? (
                          <Badge variant="destructive">No rule</Badge>
                        ) : (
                          <Badge variant="outline">Rule: {rule}</Badge>
                        )}
                        {powerLine === undefined ? null : (
                          <Badge variant="outline">{powerLine}</Badge>
                        )}
                        {upkeep === undefined ? null : (
                          <span className={`ml-auto tabular-nums ${MUTED}`}>
                            Upkeep {upkeep}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {selectedAutomation === undefined ? (
            automations.length === 0 ? null : (
              <p className={`text-xs ${MUTED}`}>
                Select an automation record to open its rule drawer.
              </p>
            )
          ) : (
            <section
              aria-label={`Rule drawer for ${selectedAutomation.label ?? selectedAutomation.kind}`}
              className="rounded border px-2 py-1.5"
            >
              <h4 className={HEADING}>Rule drawer · {selectedAutomation.id}</h4>
              {selectedAutomationPlan === undefined ||
              selectedAutomationPlan.lines.length === 0 ? (
                <p className={`text-xs ${MUTED}`}>
                  No status, rule, target, power, upkeep, service, condition or
                  backup fields reported.
                </p>
              ) : (
                <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                  {selectedAutomationPlan.lines.map((line) => (
                    <div key={line.label} className="contents">
                      <dt className={MUTED}>{line.label}</dt>
                      <dd className="text-right tabular-nums">{line.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {selectedAutomationPlan?.warnings.map((warning) => (
                <p
                  key={warning}
                  className="mt-1 flex items-center gap-1.5 text-xs text-destructive"
                >
                  <RiskBadge level="high" />
                  {warning}
                </p>
              ))}
              {selectedAutomationPlan?.ruleBound === false
                ? (() => {
                    const bind = actions.find(
                      (action) =>
                        action.toolName === 'set_automation' &&
                        action.available,
                    );
                    return bind === undefined ? (
                      <p className={`text-[11px] ${MUTED}`}>
                        No rule is bound, so this asset does nothing at Night.
                        The bind action is not available in this phase.
                      </p>
                    ) : (
                      <Button
                        size="sm"
                        className="mt-1"
                        onClick={() =>
                          onOpenAction(bind.id, {
                            assetId: selectedAutomation.id,
                          })
                        }
                      >
                        Bind rule
                      </Button>
                    );
                  })()
                : null}
            </section>
          )}

          {automationSlice.assets.length === 0 ? null : (
            <section aria-labelledby="automation-assets-heading">
              <h4 id="automation-assets-heading" className={HEADING}>
                Installed automation
                {automationSlice.maxAssets === undefined
                  ? ''
                  : ` (${automationSlice.assets.length} / ${automationSlice.maxAssets})`}
              </h4>
              <p className={`mb-1 text-[11px] ${MUTED}`}>
                {automationSlice.totalLoadKw === undefined
                  ? 'Load: Not published'
                  : `Load ${automationSlice.totalLoadKw} kW`}
                {automationSlice.backupCapacityKw === undefined
                  ? ''
                  : ` · backup ${automationSlice.backupCapacityKw} kW`}
                {automationSlice.loadWithinBackup === undefined
                  ? ''
                  : automationSlice.loadWithinBackup
                    ? ' · within backup'
                    : ' · exceeds backup'}
                {automationSlice.hoursSavedPerDay === undefined
                  ? ''
                  : ` · ${automationSlice.hoursSavedPerDay} h/day saved`}
                {automationSlice.hoursStillRequiredPerDay === undefined
                  ? ''
                  : ` / ${automationSlice.hoursStillRequiredPerDay} h still needed`}
                {` · autonomy ${context.session.autonomyLabel}`}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {automationSlice.assets.map((asset) => {
                  const service = actions.find(
                    (action) =>
                      action.toolName === 'service_automation' &&
                      action.available,
                  );
                  const sell = actions.find(
                    (action) =>
                      action.toolName === 'sell_automation' && action.available,
                  );
                  return (
                    <article
                      key={asset.assetId}
                      aria-label={`Automation asset ${asset.label}`}
                      className="space-y-1 rounded border p-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-medium" title={asset.assetId}>
                          {asset.label}
                        </span>
                        {asset.ruleBound ? (
                          <Badge variant="outline">
                            Rule: {asset.ruleKind ?? 'bound'}
                          </Badge>
                        ) : (
                          <Badge variant="destructive">No rule</Badge>
                        )}
                        {asset.ruleKind === undefined ? null : (
                          <p className={`w-full text-[11px] ${MUTED}`}>
                            {ruleSummary(asset.ruleKind)}
                          </p>
                        )}
                        {asset.powerKw === undefined ? null : (
                          <Badge variant="outline">{asset.powerKw} kW</Badge>
                        )}
                        {asset.powered === false ? (
                          <Badge variant="destructive">No power</Badge>
                        ) : null}
                        {asset.serviceDue ? (
                          <Badge variant="destructive">
                            {asset.wornOut ? 'Worn out' : 'Service due'}
                          </Badge>
                        ) : null}
                        {asset.lastRunApplied === false ? (
                          <Badge variant="destructive">Did not run</Badge>
                        ) : asset.lastRunApplied === true ? (
                          <Badge variant="outline">Ran last night</Badge>
                        ) : null}
                      </div>
                      <MetricGauge
                        label="Condition"
                        value={asset.conditionPct}
                        target={10}
                        tone={
                          asset.conditionPct <= 10
                            ? 'danger'
                            : asset.conditionPct < 40
                              ? 'warning'
                              : 'success'
                        }
                      />
                      <div
                        className={`flex flex-wrap gap-x-3 gap-y-0.5 ${MUTED}`}
                      >
                        <span>
                          Target:{' '}
                          {asset.targetId === undefined
                            ? /pivot|irrigation/i.test(
                                `${asset.kind} ${asset.label}`,
                              )
                              ? 'no pivot in view'
                              : 'none bound'
                            : (entityNames.get(asset.targetId) ??
                              'target not in view')}
                        </span>
                        <span>
                          {asset.hoursSavedPerDay === undefined
                            ? 'Labour: Not published'
                            : `${asset.hoursSavedPerDay} h/day saved${
                                asset.hoursStillRequiredPerDay === undefined
                                  ? ''
                                  : ` / ${asset.hoursStillRequiredPerDay} h still needed`
                              }`}
                        </span>
                        <span>
                          Last run:{' '}
                          {asset.lastRunApplied === undefined
                            ? 'Not published'
                            : `${asset.lastRunApplied ? 'ran' : 'did not run'} · ${asset.lastRunReason ?? 'reason not published'}`}
                        </span>
                        {asset.milkingEffect === undefined ? null : (
                          <span>Milking effect: {asset.milkingEffect}</span>
                        )}
                        {asset.serviceDueDay === undefined ? null : (
                          <span>Service by day {asset.serviceDueDay}</span>
                        )}
                        {asset.serviceDue && service !== undefined ? (
                          <span>Eligible tonight once serviced.</span>
                        ) : null}
                      </div>
                      {service === undefined && sell === undefined ? null : (
                        <div className="flex flex-wrap gap-2">
                          {service === undefined ? null : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                onOpenAction(service.id, {
                                  assetId: asset.assetId,
                                })
                              }
                            >
                              Service
                              {asset.serviceCostCents === undefined
                                ? ''
                                : ` · ${money(asset.serviceCostCents)}`}
                            </Button>
                          )}
                          {sell === undefined ? null : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                onOpenAction(sell.id, {
                                  assetId: asset.assetId,
                                })
                              }
                            >
                              Sell
                            </Button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {automationSlice.catalog === undefined ? null : (
            <section aria-labelledby="automation-catalog-heading">
              <h4 id="automation-catalog-heading" className={HEADING}>
                Automation purchase gates
                {automationSlice.maxAssets === undefined
                  ? ''
                  : ` · max ${automationSlice.maxAssets} assets`}
              </h4>
              <p className={`mb-1 text-[11px] ${MUTED}`}>
                Capital, yearly upkeep, load and the minimum enterprise scale
                the install gate enforces before a purchase can be refused.
              </p>
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Kind
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Capital
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Upkeep/yr
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        kW
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Min scale
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Hours
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {automationSlice.catalog.map((row) => (
                      <tr key={row.kind} className="border-b border-border/50">
                        <th scope="row" className="py-0.5 text-left font-normal">
                          {row.label}
                        </th>
                        <td className="py-0.5 text-right">
                          {money(row.capitalCents)}
                        </td>
                        <td className="py-0.5 text-right">
                          {money(row.annualMaintenanceCents)}
                        </td>
                        <td className="py-0.5 text-right">{row.powerKw} kW</td>
                        <td className="py-0.5 text-right">
                          {row.minScale === undefined
                            ? 'Not published'
                            : `${row.minScale} ${row.scaleBasis === 'acres' ? 'ac' : 'head'}`}
                        </td>
                        <td className="py-0.5 text-right">
                          {row.hoursSavedPerDay} h/day
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {automationSlice.lastNightExecutions === undefined ? null : (
            <section aria-label="Last Night automation runs">
              <h4 className={HEADING}>
                Last Night
                {automationSlice.lastNightDay === undefined
                  ? ''
                  : ` · day ${automationSlice.lastNightDay}`}
              </h4>
              <ul className="space-y-0.5 text-xs">
                {automationSlice.lastNightExecutions.map((run) => {
                  const frostMiss =
                    run.kind === 'frost_heater' &&
                    !run.applied &&
                    /power|fuel|grid|outage|generator/i.test(run.reason ?? '');
                  const protectedFields = frostMiss
                    ? (automationSlice.rules ?? [])
                        .filter((rule) => rule.kind === 'frost_heater')
                        .flatMap((rule) =>
                          rule.fieldId === undefined
                            ? []
                            : [entityNames.get(rule.fieldId) ?? rule.fieldId],
                        )
                    : [];
                  return (
                    <li
                      key={run.ruleId}
                      className={frostMiss ? 'text-destructive' : undefined}
                    >
                      <span className="font-medium">
                        {titleCase(run.kind.replace(/[_-]+/g, ' '))}
                      </span>{' '}
                      <Badge variant={run.applied ? 'secondary' : 'outline'}>
                        {run.applied ? 'applied' : 'missed'}
                      </Badge>
                      {run.reason === undefined ? null : (
                        <span className={MUTED}> · {run.reason}</span>
                      )}
                      {frostMiss ? (
                        <p className="mt-0.5 text-[11px]">
                          Power failure stopped the frost heater;{' '}
                          {protectedFields.length === 0
                            ? 'protected fields are not published for this rule.'
                            : `unprotected plants in ${protectedFields.join(', ')}.`}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {ruleEntries.length === 0 ? null : (
            <section aria-labelledby="rule-catalogue-heading">
              <h4 id="rule-catalogue-heading" className={HEADING}>
                Rule catalogue
                {automationSlice.ruleCount === undefined
                  ? ''
                  : ` · ${automationSlice.rules?.length ?? 0} of ${automationSlice.ruleCount} standing`}
              </h4>
              <p className={`mb-1 text-[11px] ${MUTED}`}>
                Kinds below are the engine&apos;s schedulable Night rules. A
                kind with no standing rule runs nothing until a rule is bound.
              </p>
              <ul className="space-y-1">
                {ruleEntries.map((entry) => {
                  const setAutomation = actions.find(
                    (action) =>
                      action.toolName === 'set_automation' && action.available,
                  );
                  return (
                    <li key={entry.kind} className="rounded border p-2 text-xs">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span title={entry.kind}>
                          {titleCase(entry.kind.replace(/[_-]+/g, ' '))}
                        </span>
                        {entry.rules.length === 0 ? (
                          <Badge variant="outline">no rule</Badge>
                        ) : (
                          <Badge
                            variant={
                              entry.enabledCount > 0 ? 'secondary' : 'outline'
                            }
                          >
                            {entry.enabledCount} enabled / {entry.rules.length}{' '}
                            bound
                          </Badge>
                        )}
                        {entry.rules.length > 0 ||
                        setAutomation === undefined ? null : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-auto"
                            onClick={() =>
                              onOpenAction(setAutomation.id, {
                                ruleType: entry.kind,
                              })
                            }
                          >
                            Bind rule
                          </Button>
                        )}
                      </div>
                      <p className={`mt-0.5 text-[11px] ${MUTED}`}>
                        {entry.summary}
                      </p>
                      {entry.rules.length === 0 ? null : (
                        <ul className="mt-1 space-y-0.5">
                          {entry.rules.map((rule, index) => {
                            const target =
                              rule.fieldId ?? rule.herdId ?? rule.assetId;
                            return (
                              <li
                                key={rule.ruleId}
                                className="flex flex-wrap items-center gap-1.5"
                              >
                                <span
                                  className="text-[11px]"
                                  title={rule.ruleId}
                                >
                                  Rule {index + 1}
                                </span>
                                <Badge
                                  variant={
                                    rule.enabled ? 'secondary' : 'outline'
                                  }
                                >
                                  {rule.enabled ? 'enabled' : 'paused'}
                                </Badge>
                                <span className={MUTED}>
                                  target{' '}
                                  {target === undefined
                                    ? 'unbound'
                                    : (entityNames.get(target) ??
                                      'not in view')}
                                </span>
                                {rule.triggerPct === undefined ? null : (
                                  <span className="tabular-nums">
                                    trigger {rule.triggerPct}%
                                  </span>
                                )}
                                {rule.amount === undefined ? null : (
                                  <span className="tabular-nums">
                                    amount {rule.amount}
                                  </span>
                                )}
                                {rule.createdDay === undefined ? null : (
                                  <span className={MUTED}>
                                    set day {rule.createdDay}
                                  </span>
                                )}
                                {setAutomation === undefined ? null : (
                                  <span className="ml-auto flex gap-1">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() =>
                                        onOpenAction(
                                          setAutomation.id,
                                          ruleEditPrefill(rule),
                                        )
                                      }
                                    >
                                      Edit
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() =>
                                        onOpenAction(setAutomation.id, {
                                          ruleId: rule.ruleId,
                                          cancel: true,
                                        })
                                      }
                                    >
                                      Cancel
                                    </Button>
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section aria-labelledby="nightly-log-heading">
            <h4 id="nightly-log-heading" className={HEADING}>
              Nightly farm log ({nightlyLog.length})
            </h4>
            {nightlyLog.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No automation, power or generator notices yet. A Night that ran
                nothing is logged here with its reason.
              </p>
            ) : (
              <ul className="space-y-1">
                {nightlyLog.slice(0, 12).map((entry) => {
                  const fix =
                    entry.enablingTool === undefined
                      ? undefined
                      : actions.find(
                          (action) =>
                            action.toolName === entry.enablingTool &&
                            action.available,
                        );
                  return (
                    <li
                      key={entry.id}
                      className="rounded border p-2 text-xs"
                      title={entry.code}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline">day {entry.day}</Badge>
                        {entry.assetId === undefined ? null : (
                          <Badge variant="outline" title={entry.assetId}>
                            {entityNames.get(entry.assetId) ?? 'asset'}
                          </Badge>
                        )}
                        <Badge
                          variant={
                            entry.outcome === 'delivered'
                              ? 'secondary'
                              : entry.outcome === 'no-op' ||
                                  entry.outcome === 'power'
                                ? 'destructive'
                                : 'outline'
                          }
                        >
                          {entry.outcomeLabel}
                        </Badge>
                        {fix === undefined ? null : (
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-auto"
                            onClick={() => onOpenAction(fix.id)}
                          >
                            {fix.label}
                          </Button>
                        )}
                      </div>
                      <p className="mt-0.5">{entry.message}</p>
                    </li>
                  );
                })}
              </ul>
            )}
            {nightlyLog.length > 12 ? (
              <p className={`mt-1 text-[11px] ${MUTED}`}>
                Showing 12 of {nightlyLog.length}; older notices stay in the
                Journal.
              </p>
            ) : null}
          </section>

          {upkeepDebtCents === undefined && upkeepItems === undefined ? null : (
            <section aria-labelledby="upkeep-heading">
              <h4 id="upkeep-heading" className={HEADING}>
                Upkeep backlog
              </h4>
              <p className="text-xs tabular-nums">
                {upkeepItems ?? 'Not published'} items ·{' '}
                {upkeepDue ?? 'Not published'} due ·{' '}
                {upkeepDeferred ?? 'Not published'} deferred · debt proxy{' '}
                {upkeepDebtCents === undefined
                  ? 'Not published'
                  : money(upkeepDebtCents)}
              </p>
              <p className={`text-[10px] ${MUTED}`}>
                {upkeepDebtPoints === undefined &&
                upkeepHaircutPct === undefined ? (
                  'Haircut threshold and next accrual: not published.'
                ) : (
                  <>
                    {upkeepDebtPoints === undefined
                      ? ''
                      : `${upkeepDebtPoints} debt point${upkeepDebtPoints === 1 ? '' : 's'} · `}
                    {upkeepHaircutPct === undefined
                      ? ''
                      : `asset haircut ${Math.round(upkeepHaircutPct * 10000) / 100}%`}
                    {upkeepNextAccrualCents === undefined
                      ? ''
                      : ` · next Night accrual ${money(upkeepNextAccrualCents)}`}
                    {upkeepAccrualYtdCents === undefined
                      ? ''
                      : ` · YTD ${money(upkeepAccrualYtdCents)}${upkeepAccrualCapCents === undefined ? '' : ` of ${money(upkeepAccrualCapCents)}`}`}
                  </>
                )}
              </p>
              {upkeepDeferredItems.length === 0 ? null : (
                <ul className="mt-1 space-y-0.5 text-[11px]">
                  {upkeepDeferredItems.map((entry, index) => {
                    const id =
                      typeof entry['id'] === 'string'
                        ? entry['id']
                        : `deferred-${index + 1}`;
                    const kind =
                      typeof entry['kind'] === 'string'
                        ? entry['kind']
                        : 'upkeep';
                    const category =
                      typeof entry['category'] === 'string'
                        ? entry['category']
                        : undefined;
                    const points =
                      typeof entry['debtPoints'] === 'number'
                        ? entry['debtPoints']
                        : undefined;
                    const fromDay =
                      typeof entry['deferredFromDay'] === 'number'
                        ? entry['deferredFromDay']
                        : undefined;
                    const consequence =
                      typeof entry['consequenceIfDeferred'] === 'string'
                        ? entry['consequenceIfDeferred']
                        : undefined;
                    return (
                      <li key={id}>
                        <span>{kind}</span>
                        {category === undefined ? '' : ` · ${category}`}
                        {points === undefined ? '' : ` · ${points} debt pt`}
                        {fromDay === undefined
                          ? ''
                          : ` · deferred from day ${fromDay}`}
                        {consequence === undefined
                          ? ''
                          : ` · ${consequence}`}
                      </li>
                    );
                  })}
                </ul>
              )}
              {upkeepAction === undefined ? null : (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!upkeepAction.available}
                  title={upkeepAction.reason ?? upkeepAction.description}
                  onClick={() => onOpenAction(upkeepAction.id)}
                >
                  {upkeepAction.label}
                </Button>
              )}
            </section>
          )}

          <PowerPanel
            machines={context.machines}
            records={context.records}
            powerSeam={asRecord(context.desks?.infrastructure)['power']}
            actions={actions}
            onOpenAction={onOpenAction}
          />

          {context.desks?.equipment?.dryer === undefined ? null : (
            <section aria-labelledby="dryer-heading">
              <h2 id="dryer-heading" className={HEADING}>
                Grain dryer
              </h2>
              <dl className="grid grid-cols-2 gap-x-3 text-xs">
                <dt className={MUTED}>Asset</dt>
                <dd
                  className="text-right"
                  title={context.desks.equipment.dryer.id}
                >
                  On-farm grain dryer
                </dd>
                <dt className={MUTED}>Throughput</dt>
                <dd className="text-right tabular-nums">
                  {context.desks.equipment.dryer.capacityBuPerHour} bu/h
                </dd>
                <dt className={MUTED}>Fuel rate</dt>
                <dd className="text-right tabular-nums">
                  {context.desks.equipment.dryer.fuelLitresPerBu} L/bu
                </dd>
                {context.desks.equipment.dryer.airTemperatureC ===
                undefined ? null : (
                  <>
                    <dt className={MUTED}>Drying air</dt>
                    <dd className="text-right tabular-nums">
                      {context.desks.equipment.dryer.airTemperatureC} °C
                      {context.desks.equipment.dryer.maxAirTemperatureC ===
                      undefined
                        ? ' · ceiling not published'
                        : ` · ceiling ${context.desks.equipment.dryer.maxAirTemperatureC} °C`}
                    </dd>
                  </>
                )}
                {context.desks.equipment.dryer.conditionPct ===
                undefined ? null : (
                  <>
                    <dt className={MUTED}>Condition</dt>
                    <dd className="text-right tabular-nums">
                      {context.desks.equipment.dryer.conditionPct}%
                    </dd>
                  </>
                )}
                {context.desks.equipment.dryer.fuelGallonsAvailable ===
                undefined ? null : (
                  <>
                    <dt className={MUTED}>Fuel available</dt>
                    <dd className="text-right tabular-nums">
                      {context.desks.equipment.dryer.fuelGallonsAvailable} gal ·{' '}
                      {Math.round(
                        context.desks.equipment.dryer.fuelGallonsAvailable *
                          37.8541,
                      ) / 10}{' '}
                      L
                    </dd>
                  </>
                )}
              </dl>
              {context.desks.equipment.dryer.outOfService === true ? (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-destructive">
                  <RiskBadge level="high" /> Dryer out of service.
                </p>
              ) : null}
              {dryerAutomation.length === 0 ? null : (
                <ul className="mt-1 space-y-0.5 text-xs">
                  {dryerAutomation.map((asset) => (
                    <li
                      key={asset.assetId}
                      className="flex flex-wrap items-baseline gap-1.5"
                    >
                      <span className="font-medium">{asset.label}</span>
                      <Badge variant="outline">
                        condition {asset.conditionPct}%
                      </Badge>
                      <span className={MUTED}>
                        Last action:{' '}
                        {asset.lastRunApplied === undefined
                          ? 'Not published'
                          : asset.lastRunApplied
                            ? 'ran'
                            : `did not run${
                                asset.lastRunReason === undefined
                                  ? ''
                                  : ` (${asset.lastRunReason})`
                              }`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <h3 className={HEADING}>Drying batches</h3>
              {context.desks.equipment.dryingBatches === undefined ||
              context.desks.equipment.dryingBatches.length === 0 ? (
                <p className={`text-[10px] ${MUTED}`}>
                  No drying batches have been recorded.
                </p>
              ) : (
                <ul className="space-y-0.5 text-xs">
                  {context.desks.equipment.dryingBatches.map((batch) => (
                    <li
                      key={`${batch.position}:${batch.batchId}`}
                      className="flex flex-wrap items-baseline gap-1.5"
                    >
                      <span className="font-medium">{batch.batchId}</span>
                      <Badge variant="outline">{batch.status}</Badge>
                      <span className={MUTED}>
                        lot {batch.lotId} · {batch.startMoisturePct}% →{' '}
                        {batch.targetMoisturePct}% · {batch.hours} h ·{' '}
                        {batch.fuelUsedL} L
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {context.desks.equipment.drying === undefined ||
              context.desks.equipment.drying.length === 0 ? null : (
                <div className="mt-1 space-y-1">
                  <h3 className={HEADING}>Drying gates</h3>
                  {context.desks.equipment.drying.map((lot) => (
                    <MetricGauge
                      key={lot.lotId}
                      label={`Moisture · ${lot.lotId} · target ${lot.targetMoisturePct}%`}
                      value={lot.moisturePct}
                      max={Math.max(lot.moisturePct, lot.safeMaxPct, 30)}
                      target={lot.targetMoisturePct}
                      tone={
                        lot.moisturePct > lot.safeMaxPct
                          ? 'warning'
                          : 'success'
                      }
                    />
                  ))}
                </div>
              )}
            </section>
          )}

          <section aria-labelledby="forage-planner-heading">
            <h2 id="forage-planner-heading" className={HEADING}>
              Forage planner
            </h2>
            <div className="flex flex-wrap items-start gap-1.5">
              {[mowForageAction, rakeForageAction, baleForageAction].flatMap(
                (action, index) =>
                  action === undefined
                    ? []
                    : [
                        <div
                          key={action.id}
                          className="flex max-w-full flex-col items-start gap-0.5"
                        >
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!action.available}
                            title={action.reason ?? action.description}
                            aria-describedby={
                              action.available || action.reason === undefined
                                ? undefined
                                : `forage-action-reason-${index}`
                            }
                            onClick={() => onOpenAction(action.id)}
                          >
                            {action.label}
                          </Button>
                          {action.available ||
                          action.reason === undefined ? null : (
                            <span
                              id={`forage-action-reason-${index}`}
                              className="max-w-56 text-[10px] leading-tight text-muted-foreground"
                            >
                              {action.reason}
                            </span>
                          )}
                        </div>,
                      ],
              )}
            </div>
            {forageCutWindow === undefined ? null : (
              <p
                className={`mt-1 text-xs ${forageCutWindow.canCut ? MUTED : 'text-warning'}`}
              >
                {forageCutWindow.canCut
                  ? 'Cut window open: '
                  : 'Cut window closed: '}
                {forageCutWindow.detail}
                {` · today is day ${currentDay}`}
                {forageWindrows.length === 0
                  ? ''
                  : ` · rain risk ${Math.max(...forageWindrows.map((row) => row.rainRiskDays))} of ${Math.max(...forageWindrows.map((row) => row.horizonDays))} days`}
              </p>
            )}
            {context.weather.days.length === 0 ? null : (
              <div className="mt-1 text-[10px] text-muted-foreground">
                <span className="uppercase tracking-wide">Cure outlook </span>
                {context.weather.days
                  .slice(0, 5)
                  .map(
                    (day) =>
                      `d${day.offset}: ${Math.round(day.tMinC)}–${Math.round(day.tMaxC)} °C, ${Math.round(day.precipMm)} mm, ${Math.round(day.relativeHumidityPct)}% RH${day.basis === 'settled' ? '' : ' (est.)'}`,
                  )
                  .join(' · ')}
              </div>
            )}
            {forageWindrows.length === 0 ? (
              <p className={`mt-1 text-xs ${MUTED}`}>
                No windrows curing. Mow alfalfa or a cover mix to start one.
              </p>
            ) : (
              <ul className="mt-1 space-y-1.5">
                {forageWindrows.map((windrow) => (
                  <li
                    key={windrow.fieldId}
                    className="rounded border p-2 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      <Badge variant="outline">
                        {titleCase(windrow.cropId)}
                      </Badge>
                      <Badge
                        variant={
                          windrow.status === 'ready' ? 'secondary' : 'outline'
                        }
                      >
                        {windrow.status}
                      </Badge>
                      {windrow.rainHits > 0 ? (
                        <Badge variant="destructive">
                          rain hits {windrow.rainHits}
                        </Badge>
                      ) : null}
                      {windrow.rainRiskDays > 0 ? (
                        <Badge variant="outline">
                          rain risk {windrow.rainRiskDays} d
                        </Badge>
                      ) : null}
                      <span className={`ml-auto tabular-nums ${MUTED}`}>
                        {windrow.moisturePct}% · {windrow.daysCuring} d curing
                      </span>
                      <span
                        className={`text-[10px] ${MUTED}`}
                        title={windrow.fieldId}
                      >
                        {fieldNames.get(windrow.fieldId) ?? windrow.fieldId}
                      </span>
                    </div>
                    <div className="mt-1 grid gap-1 sm:grid-cols-2">
                      <MetricGauge
                        label="Quality"
                        value={Math.round(windrow.qualityPct)}
                        tone={
                          windrow.qualityPct >= 80
                            ? 'success'
                            : windrow.qualityPct >= 60
                              ? 'warning'
                              : 'danger'
                        }
                      />
                      <MetricGauge
                        label="Moisture"
                        value={windrow.moisturePct}
                        min={windrow.safeMoistureMinPct}
                        target={windrow.targetMoisturePct}
                        threshold={windrow.safeMoistureMaxPct}
                        thresholdLabel="bale max"
                        tone={
                          windrow.moisturePct <= windrow.safeMoistureMaxPct
                            ? 'success'
                            : 'warning'
                        }
                      />
                    </div>
                    <p className={`mt-0.5 ${MUTED}`}>
                      Bale band {windrow.safeMoistureMinPct}–
                      {windrow.safeMoistureMaxPct}% (target{' '}
                      {windrow.targetMoisturePct}%) · now {windrow.moisturePct}%
                      · {windrow.moistureBandReason}
                    </p>
                    <p className={`mt-0.5 ${MUTED}`}>
                      {windrow.cureAdvice}
                      {windrow.daysToBaleWindow === null
                        ? ` · no bale window in the ${windrow.horizonDays}-day outlook (est.)`
                        : ` · bale in ~${windrow.daysToBaleWindow} d (est.)`}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {rakeForageAction === undefined ? null : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!rakeForageAction.available}
                          onClick={() =>
                            onOpenAction(rakeForageAction.id, {
                              field_id: windrow.fieldId,
                            })
                          }
                        >
                          Rake
                        </Button>
                      )}
                      {baleForageAction === undefined ? null : (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!baleForageAction.available}
                          onClick={() =>
                            onOpenAction(baleForageAction.id, {
                              field_id: windrow.fieldId,
                            })
                          }
                        >
                          Bale
                        </Button>
                      )}
                    </div>
                    {baleForageAction !== undefined &&
                    !baleForageAction.available ? (
                      <p className={`mt-1 text-[11px] ${MUTED}`}>
                        Bale is unavailable:{' '}
                        {baleForageAction.reason ??
                          'the windrow is not ready to bale.'}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            {forageEarlyCutPremium === undefined ? null : (
              <p className={`mt-1 text-[10px] ${MUTED}`}>
                Early cut pays ×{forageEarlyCutPremium}
                {forageRainPriceFactor === undefined
                  ? ''
                  : `; rain on the windrow costs ×${forageRainPriceFactor}`}
                . Multipliers are estimates, not a settlement.
                {context.weather.days.length === 0
                  ? ''
                  : ` Rain next ${Math.min(3, context.weather.days.length)} d: ${Math.round(
                      context.weather.days
                        .slice(0, 3)
                        .reduce((sum, day) => sum + day.precipMm, 0),
                    )} mm.`}
              </p>
            )}
          </section>

          <section aria-labelledby="forage-lots-heading">
            <h2 id="forage-lots-heading" className={HEADING}>
              Forage lots
            </h2>
            {riskyForageByStorage.size === 0 ? null : (
              <div className="mb-1 space-y-0.5 rounded border border-warning/40 bg-warning/10 px-2 py-1 text-xs">
                {[...riskyForageByStorage].map(([storage, lots]) => (
                  <p key={storage} className="flex items-start gap-1.5">
                    <RiskBadge level="medium" />
                    <span>
                      {storage}: {lots.length} lot{lots.length === 1 ? '' : 's'}{' '}
                      at heating risk - {lots.join(', ')}. No isolate action is
                      published; move or sell the lot.
                    </span>
                  </p>
                ))}
              </div>
            )}
            {forageLots.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No baled forage on hand. Mow a forage crop, let the windrow cure
                into its bale band, then Bale it; the lot appears here with its
                moisture, quality and value, and can be sold or fed.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {forageLots.map((lot) => (
                  <li
                    key={lot.lotId}
                    className="flex flex-wrap items-baseline gap-2 rounded border p-2"
                    title={lot.lotId}
                  >
                    <Badge variant="outline">{titleCase(lot.cropId)}</Badge>
                    <span className="tabular-nums">
                      {Math.round(lot.quantityKg)} kg ·{' '}
                      {lot.moisturePct.toFixed(1)}% moisture · Q
                      {Math.round(lot.qualityPct)}
                    </span>
                    {lot.grade === undefined ? null : (
                      <Badge variant="outline">{lot.grade}</Badge>
                    )}
                    {lot.saleBlockedReason === undefined ? null : (
                      <Badge variant="destructive">
                        sale blocked: {lot.saleBlockedReason}
                      </Badge>
                    )}
                    {lot.storageLabel === undefined ? null : (
                      <span className={MUTED}>{lot.storageLabel}</span>
                    )}
                    {lot.storageStructureId === undefined ? null : (
                      <Badge variant="outline">
                        structure {lot.storageStructureId}
                      </Badge>
                    )}
                    {lot.daysStored === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        {lot.daysStored} d stored
                      </span>
                    )}
                    {lot.testedRfv === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        RFV {lot.testedRfv}
                      </span>
                    )}
                    {lot.foragePriceFactor === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        price ×{lot.foragePriceFactor}
                      </span>
                    )}
                    {lot.storageMonthlyLossPct === undefined ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        {lot.storageMonthlyLossPct}%/mo spoilage
                      </span>
                    )}
                    {lot.heatingRisk === true ? (
                      <>
                        <RiskBadge level="medium" />
                        <span className="text-[10px] text-destructive">
                          heating risk - aerate or sell before storage
                        </span>
                      </>
                    ) : null}
                    {(lot.combustionRiskPct ?? 0) > 0 ? (
                      <>
                        <RiskBadge level="high" />
                        <span className="tabular-nums text-destructive">
                          {lot.combustionRiskPct}% nightly fire risk · loss
                          capped at{' '}
                          {Math.round(FORAGE_COMBUSTION_MAX_LOSS_SHARE * 100)}%
                          per night
                          {lot.storageCapacityKg === undefined
                            ? ''
                            : ` · ${Math.round(lot.quantityKg)} of ${Math.round(lot.storageCapacityKg)} kg storage capacity`}
                        </span>
                      </>
                    ) : null}
                    {lot.unsaleable === true ? (
                      <Badge variant="destructive">unsaleable</Badge>
                    ) : null}
                    <span className={`ml-auto tabular-nums ${MUTED}`}>
                      {money(Math.round(lot.valueCentsPerKg * lot.quantityKg))}
                    </span>
                    {manageForageAction === undefined ? null : (
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={!manageForageAction.available}
                        title={
                          manageForageAction.reason ??
                          'Send this lot to the forage lab for a measured RFV'
                        }
                        onClick={() =>
                          onOpenAction(manageForageAction.id, {
                            action: 'test',
                            lotId: lot.lotId,
                          })
                        }
                      >
                        Test lot
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {binDustRisk.length === 0 ? null : (
            <section aria-labelledby="bin-dust-heading">
              <h2 id="bin-dust-heading" className={HEADING}>
                Bin dust risk
              </h2>
              <ul className="space-y-0.5 text-xs">
                {binDustRisk.map((entry, index) => (
                  <li
                    key={entry.lotId}
                    className="flex flex-wrap items-baseline gap-2"
                    title={entry.lotId}
                  >
                    <span className="font-medium">Stored lot {index + 1}</span>
                    <span className="tabular-nums">
                      risk index {entry.riskIndex}
                    </span>
                    {entry.advisory ? (
                      <Badge variant="outline">advisory</Badge>
                    ) : (
                      <Badge variant="destructive">action needed</Badge>
                    )}
                  </li>
                ))}
              </ul>
              <p className={`text-[10px] ${MUTED}`}>
                Index is the engine&apos;s dust-explosion risk read, not a
                percentage.
              </p>
            </section>
          )}

          <StatusCard
            title="Power summary"
            status={power.nightsLeft === undefined ? undefined : 'estimate'}
            tone={power.nightsLeft === undefined ? 'muted' : 'info'}
            hint={
              power.nightsLeft === undefined
                ? undefined
                : 'Nights left is an estimate: fuel on hand divided by reported burn.'
            }
          >
            {power.kw === undefined &&
            power.fuelL === undefined &&
            power.nightsLeft === undefined ? (
              <p className={`text-xs ${MUTED}`}>
                No power, fuel or burn figures reported.
              </p>
            ) : (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                {power.kw === undefined ? null : (
                  <div className="contents">
                    <dt className={MUTED}>Power</dt>
                    <dd className="text-right tabular-nums">{power.kw} kW</dd>
                  </div>
                )}
                {power.fuelL === undefined ? null : (
                  <div className="contents">
                    <dt className={MUTED}>Fuel</dt>
                    <dd className="text-right tabular-nums">{power.fuelL} L</dd>
                  </div>
                )}
                {power.nightsLeft === undefined ? null : (
                  <div className="contents">
                    <dt className={MUTED}>Nights left</dt>
                    <dd className="text-right tabular-nums">
                      ~{Math.round(power.nightsLeft * 10) / 10} nights (est.)
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </StatusCard>

          <div>
            <h4 className={HEADING}>Service queue</h4>
            {serviceRows.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No service due days, fees or resale values reported.
              </p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-1 font-medium">
                        Asset
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Due day
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Days left
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Fee
                      </th>
                      <th scope="col" className="py-1 text-right font-medium">
                        Resale
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {serviceRows.map((row) => (
                      <tr key={row.id} className="border-b border-border/50">
                        <th
                          scope="row"
                          className="py-1 text-left font-normal"
                          title={row.id}
                        >
                          {row.label ??
                            titleCase(row.id.replace(/[_-]+/g, ' '))}
                        </th>
                        <td className="py-1 text-right">
                          {row.serviceDueDay ?? '—'}
                        </td>
                        <td className="py-1 text-right">
                          {row.daysLeft ?? '—'}
                        </td>
                        <td className="py-1 text-right">
                          {row.feeCents === undefined
                            ? '—'
                            : money(row.feeCents)}
                        </td>
                        <td className="py-1 text-right">
                          {row.resaleCents === undefined
                            ? '—'
                            : money(row.resaleCents)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div>
            <h4 className={HEADING}>Backup assets</h4>
            {backups.length === 0 ? (
              <p className={`text-xs ${MUTED}`}>
                No backup or standby assets reported.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {backups.map((id) => (
                  <Badge key={id} variant="outline" className="gap-1">
                    <span title={id}>
                      {entityNames.get(id) ??
                        titleCase(id.replace(/[_-]+/g, ' '))}
                    </span>
                    <span className={MUTED}>standby</span>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <ActionButtons
            actions={quickActions}
            selected={selected}
            onOpen={onOpenAction}
          />
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No equipment actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
