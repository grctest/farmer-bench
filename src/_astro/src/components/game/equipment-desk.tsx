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
  automationPlan,
  backupAssets,
  powerSummary,
  serviceQueue,
} from '@/game/automation-plan';
import { asRecord } from '@/game/format.ts';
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
} from '@/game/machine-dossier';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { MachineCareWizard } from './machine-care-wizard';
import { PowerPanel } from './power-panel';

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
    <div className="flex flex-wrap gap-1.5">
      {actions.map((action) => (
        <Button
          key={action.id}
          size="sm"
          variant="outline"
          disabled={!action.available}
          title={action.reason ?? action.description}
          onClick={() => onOpen(action.id, prefillFor(action, selected))}
        >
          {action.label}
        </Button>
      ))}
    </div>
  );
}

function MachineRow({
  record,
  active,
  onSelect,
}: {
  record: EntityRecordView;
  active: boolean;
  onSelect: () => void;
}) {
  const condition = conditionOf(record);
  const down = record.fields?.['outOfService'] === true;
  const repair = record.fields?.['repairTimeDays'];
  return (
    <li
      className={`rounded border px-2 py-1.5 ${active ? 'border-primary/50 bg-muted' : ''}`}
    >
      <button
        type="button"
        aria-pressed={active}
        aria-label={`Select machine ${record.label ?? record.id}`}
        onClick={onSelect}
        className="flex w-full flex-wrap items-baseline gap-1.5 text-left text-xs"
      >
        <span className="font-medium">{record.label ?? record.id}</span>
        <span className={`font-mono text-[11px] ${MUTED}`}>{record.id}</span>
        {down ? <Badge variant="destructive">Down</Badge> : null}
        {typeof repair === 'number' ? (
          <Badge variant="outline">Repair {repair}d</Badge>
        ) : null}
      </button>
      {condition === undefined ? null : (
        <div className="mt-1">
          <MetricGauge
            label={`Condition ${record.id}`}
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
        <span className="font-mono">{record.id}</span>
        {record.label === undefined ? null : (
          <span className={MUTED}>{record.label}</span>
        )}
      </button>
    </li>
  );
}

export function EquipmentDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<Selection | undefined>();
  const [careOpen, setCareOpen] = useState(false);
  const [automationId, setAutomationId] = useState<string | undefined>();

  const machineRecords = context.machines.map(asRecord).map(machineRecord);
  const machineIds = new Set(machineRecords.map((record) => record.id));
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
  const power = powerSummary(context.machines);
  const serviceRows = serviceQueue(context.records);
  const backups = backupAssets(context.records);
  const selectedAutomation = automations.find(
    (choice) => choice.id === automationId,
  );
  const selectedAutomationPlan =
    selectedAutomation === undefined
      ? undefined
      : automationPlan(selectedAutomation);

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
  const machineDetail: Record<string, unknown> | undefined =
    selected === undefined
      ? undefined
      : {
          ...(selected.fields ?? {}),
          ...(selectedMachineId === undefined
            ? {}
            : (context.records.find((record) => record.id === selectedMachineId)
                ?.fields ?? {})),
        };
  const machineFields = asRecord(machineDetail);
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
  const powerMatch = powerCheck(machineDetail, implement);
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
  const shopRows = mergeQuotes(quotes, shopCompare(machineDetail));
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
    ['Storage structures', String(storageCount)],
    ['Auction listings', String(auctionCount)],
  ];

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
                <div>
                  <h3 className={HEADING}>Machines ({shownMachines.length})</h3>
                  <ul className="space-y-1.5">
                    {shownMachines.map((record) => (
                      <MachineRow
                        key={record.id}
                        record={record}
                        active={isActive(record)}
                        onSelect={() => select(record)}
                      />
                    ))}
                  </ul>
                </div>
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
                    <span className="font-mono text-sm">{selected.id}</span>
                    {selected.label === undefined ? null : (
                      <span className={`text-xs ${MUTED}`}>
                        {selected.label}
                      </span>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="ml-auto"
                      aria-label={`Copy id ${selected.id}`}
                      onClick={() => copyId(selected.id)}
                    >
                      Copy id
                    </Button>
                  </div>
                  {selected.detail === undefined ? null : (
                    <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                  )}
                  {selectedCondition === undefined ? null : (
                    <MetricGauge
                      label={`Condition ${selected.id}`}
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
                  aria-label={`Dossier for ${selectedMachineId}`}
                  className="space-y-2"
                >
                  {dossier.condition === undefined ? null : (
                    <MetricGauge
                      label={`Condition ${selectedMachineId}`}
                      value={Math.round(dossier.condition)}
                      tone={conditionTone(dossier.condition)}
                    />
                  )}
                  {dossier.fuelPct === undefined ? null : (
                    <MetricGauge
                      label="Fuel"
                      value={Math.round(dossier.fuelPct)}
                      tone={
                        dossier.fuelPct < 20
                          ? 'danger'
                          : dossier.fuelPct < 40
                            ? 'warning'
                            : 'success'
                      }
                    />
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

                <section aria-label="Calibration">
                  <h4 className={HEADING}>
                    Calibration ({calibration.length})
                  </h4>
                  {calibration.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No calibration stamps reported for this machine.
                    </p>
                  ) : (
                    <div className="overflow-auto">
                      <table className="w-full text-xs tabular-nums">
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th scope="col" className="py-1 font-medium">
                              Kind
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Last calibrated
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Days since
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {calibration.map((row) => (
                            <tr
                              key={row.kind}
                              className="border-b border-border/50"
                            >
                              <th
                                scope="row"
                                className="py-1 text-left font-normal"
                              >
                                {row.kind}
                              </th>
                              <td className="py-1 text-right">
                                {row.lastDayOrdinal === undefined
                                  ? 'not recorded'
                                  : `day ${row.lastDayOrdinal}`}
                              </td>
                              <td className="py-1 text-right">
                                {row.daysSince === undefined
                                  ? '—'
                                  : row.daysSince < 0
                                    ? `in ${Math.abs(row.daysSince)} d`
                                    : `${row.daysSince} d`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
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
                          <span className="font-mono">{row.orderId}</span>
                          <span>{row.operation}</span>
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
                  <h4 className={HEADING}>Booking board ({bookings.length})</h4>
                  {bookings.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No work orders bound to this machine.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <CalendarStrip
                        label={`Booking calendar for ${selectedMachineId}`}
                        days={capacity}
                      />
                      <ul className="space-y-0.5 text-xs">
                        {bookings.map((booking) => (
                          <li
                            key={booking.id}
                            className="flex flex-wrap items-baseline gap-2"
                          >
                            <span className="font-mono">{booking.id}</span>
                            {booking.fieldId === undefined ? null : (
                              <span className={MUTED}>{booking.fieldId}</span>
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
                  <h4 className={HEADING}>Shop compare ({shopRows.length})</h4>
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
                              </th>
                              <td className="py-1 text-right">
                                {money(quote.totalCents)}
                              </td>
                              <td className="py-1 text-right">
                                {quote.days ?? '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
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

      <Card size="sm">
        <CardHeader>
          <CardTitle>Automation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {automations.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No automation, controller or transfer records reported.
            </p>
          ) : (
            <div>
              <h4 className={HEADING}>
                Controllers & automation ({automations.length})
              </h4>
              <ul className="space-y-0.5">
                {automations.map((choice) => {
                  const plan = automationPlan(choice);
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
                        <span className="font-mono">{choice.id}</span>
                        {choice.label === undefined ? null : (
                          <span className={MUTED}>{choice.label}</span>
                        )}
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
              aria-label={`Rule drawer for ${selectedAutomation.id}`}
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
            </section>
          )}

          <PowerPanel machines={context.machines} records={context.records} />

          {context.desks?.equipment?.dryer === undefined ? null : (
            <section aria-labelledby="dryer-heading">
              <h2 id="dryer-heading" className={HEADING}>
                Grain dryer
              </h2>
              <dl className="grid grid-cols-2 gap-x-3 text-xs">
                <dt className={MUTED}>Asset</dt>
                <dd className="text-right font-mono">
                  {context.desks.equipment.dryer.id}
                </dd>
                <dt className={MUTED}>Throughput</dt>
                <dd className="text-right tabular-nums">
                  {context.desks.equipment.dryer.capacityBuPerHour} bu/h
                </dd>
                <dt className={MUTED}>Fuel rate</dt>
                <dd className="text-right tabular-nums">
                  {context.desks.equipment.dryer.fuelLitresPerBu} L/bu
                </dd>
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
                      {context.desks.equipment.dryer.fuelGallonsAvailable} gal
                    </dd>
                  </>
                )}
              </dl>
              {context.desks.equipment.dryer.outOfService === true ? (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-destructive">
                  <RiskBadge level="high" /> Dryer out of service.
                </p>
              ) : null}
              <p className={`text-[10px] ${MUTED}`}>
                Batch queue is not persisted yet, so only the asset is shown.
              </p>
            </section>
          )}

          <section aria-labelledby="forage-lots-heading">
            <h2 id="forage-lots-heading" className={HEADING}>
              Forage lots
            </h2>
            {(context.desks?.equipment?.forageLots ?? []).length === 0 ? (
              <p className={`text-xs ${MUTED}`}>No baled forage on hand.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {(context.desks?.equipment?.forageLots ?? []).map((lot) => (
                  <li
                    key={lot.lotId}
                    className="flex flex-wrap items-baseline gap-2 rounded border p-2"
                  >
                    <span className="font-mono">{lot.lotId}</span>
                    <Badge variant="outline">{lot.cropId}</Badge>
                    <span className="tabular-nums">
                      {Math.round(lot.quantityKg)} kg ·{' '}
                      {lot.moisturePct.toFixed(1)}% moisture · Q
                      {Math.round(lot.qualityPct)}
                    </span>
                    {lot.heatingRisk === true ? (
                      <RiskBadge level="medium" />
                    ) : null}
                    {(lot.combustionRiskPct ?? 0) > 0 ? (
                      <RiskBadge level="high" />
                    ) : null}
                    {lot.unsaleable === true ? (
                      <Badge variant="destructive">unsaleable</Badge>
                    ) : null}
                    <span className={`ml-auto tabular-nums ${MUTED}`}>
                      {money(Math.round(lot.valueCentsPerKg * lot.quantityKg))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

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
                          className="py-1 text-left font-mono font-normal"
                        >
                          {row.id}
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
                    <span className="font-mono">{id}</span>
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
