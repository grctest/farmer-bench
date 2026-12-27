import { sortBy, take, uniqueBy } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Machine dossier]]
export type DossierValue = string | number | boolean;
export type Facts = Readonly<Record<string, DossierValue>>;

export interface MachineDossier {
  readonly condition?: number;
  readonly hours?: number;
  readonly serviceDueDay?: number;
  readonly serviceDaysLeft?: number;
  readonly leaseExpiryDay?: number;
  readonly fuelPct?: number;
  readonly fuelL?: number;
  readonly fuelCapacityL?: number;
  readonly outOfService?: boolean;
  readonly repairTimeDays?: number;
  readonly resaleCents?: number;
  readonly bookCents?: number;
}

export interface RepairQuote {
  readonly partsCents?: number;
  readonly labourCents?: number;
  readonly totalCents?: number;
  readonly days?: number;
}

export interface PartRow {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
  readonly condition?: number;
  readonly valueCents?: number;
  /** Units on hand, when the part record publishes stock. */
  readonly onHand?: number;
  /** Units already ordered and not yet arrived. */
  readonly incoming?: number;
  /** Day the incoming order is expected. */
  readonly etaDay?: number;
  readonly orderStatus?: string;
}

export interface BookingRow {
  readonly id: string;
  readonly fieldId?: string;
  readonly status: string;
  readonly dueDay?: number;
  readonly daysLeft?: number;
}

export interface QuoteRow {
  readonly vendor?: string;
  readonly totalCents: number;
  readonly days?: number;
  /** Condition after the quoted repair, when the engine priced it. */
  readonly conditionAfter?: number;
  readonly conditionGainApplied?: number;
  readonly resaleBeforeCents?: number;
  readonly resaleAfterCents?: number;
  readonly valueGainCents?: number;
  readonly netNavCents?: number;
  readonly express?: boolean;
}

export interface ResumeRow {
  readonly orderId: string;
  readonly operation: string;
  readonly status: string;
  readonly fieldId?: string;
  readonly nextStep: string;
}

export interface AuctionEstimate {
  readonly bookCents: number;
  readonly hammerCents: number;
  readonly commissionCents: number;
  readonly transportCents: number;
  readonly netCents: number;
  readonly relistFeeCents?: number;
  readonly noisePct?: number;
  readonly marketDay?: number;
  readonly marketYearIndex?: number;
}

export interface AuctionImpact {
  readonly dependentOrders: number;
  readonly dependentFields: string[];
  readonly otherMachinesWithSameCapability: number;
  readonly warning?: string;
  /** Seeded auction estimate published on the machine, when available. */
  readonly estimate?: AuctionEstimate;
}

export interface CalibrationRow {
  readonly kind: string;
  readonly lastDayOrdinal?: number;
  readonly daysSince?: number;
  /** Interval published by the engine calibration table, when projected. */
  readonly intervalDays?: number;
  readonly dueDayOrdinal?: number;
  /** Days until due; negative means overdue. */
  readonly daysLeft?: number;
  readonly overdue?: boolean;
  readonly tone?: 'success' | 'warning' | 'danger';
  /** Plain consequence of running the next pass overdue. */
  readonly consequence?: string;
}

export type CapacityTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface CapacityDay {
  readonly day: number;
  readonly label: string;
  readonly marker?: string;
  readonly tone?: CapacityTone;
}

const CONDITION_KEY = /^(machine)?condition|health/i;
const HOURS_KEY =
  /^(engine)?hours$|engineHours|hoursUsed|operatingHours|hourmeter/i;
const HOURS_EXCLUDE = /last|since|service|interval|capacity/i;
const SERVICE_DUE_KEY =
  /service.*(due|next|at).*day|serviceDue|nextServiceDay/i;
const SERVICE_LEFT_KEY =
  /service.*(days?.*(left|remaining|until)|countdown)|daysUntilService|serviceDaysLeft/i;
const LEASE_EXPIRY_KEY =
  /lease.*(expir|end|until|renew).*day|leaseExpiry|leaseEndDay|leaseUntilDay/i;
const FUEL_PCT_KEY = /fuel.*(pct|percent)|fuelPct/i;
const FUEL_L_KEY = /^(diesel|fuel)(L|Litres|Liters)?$|fuel(Tank|OnHand)L?/i;
const FUEL_CAP_KEY = /fuel.*capacity|tank.*capacity/i;
const OUT_OF_SERVICE_KEY =
  /out.?of.?service|breakdown|broken|grounded|(^|_)down$/i;
const REPAIR_DAYS_KEY = /repair.*(time|days?|duration)|downtime/i;
const RESALE_KEY =
  /(resale|trade.?in|salvage).*(cents|value|price)|(cents|value|price).*(resale|trade.?in|salvage)/i;
const BOOK_KEY = /book.*(cents|value|price)|net.?book/i;
const STATUS_KEY = /^status$|^state$/i;

const QUOTE_KIND = /quote|estimate|repair|invoice|workshop/i;
const PARTS_KEY = /parts?.*(cents|cost|price)|partsCents/i;
const LABOUR_KEY = /labou?r.*(cents|cost|price)|labourCents/i;
const TOTAL_KEY = /^(grand.?)?total(Cents|Cost)?$|total.*cents/i;
const QUOTE_DAYS_KEY = /days?$|downtime|lead.?time|repair.?time/i;
const VENDOR_KEY = /vendor|dealer|shop|supplier|provider|seller/i;

const PART_KIND = /attachment|implement|part/i;
const PART_VALUE_KEY =
  /value.*cents|price.*cents|cost.*cents|^value$|^price$|^cost$/i;

const BOOKING_KIND = /work.?order|job|booking|task|repair.?order/i;
const FIELD_ID_KEY = /^fieldId$|^field_id$|^field$/i;
const DUE_DAY_KEY = /due.?day|^due$|deadline/i;
const DAYS_LEFT_KEY = /days?.*(left|remaining|until)|daysLeft|daysUntil/i;

const LINK_KEYS = [
  'machineId',
  'machine_id',
  'lastMachineId',
  'powerUnitId',
  'attachmentId',
  'configuredAttachmentId',
  'headerId',
  'assetId',
] as const;

function scalarFields(value: unknown): Record<string, DossierValue> {
  const out: Record<string, DossierValue> = {};
  for (const [key, entry] of Object.entries(asRecord(value))) {
    if (typeof entry === 'string') {
      out[key] = entry;
    } else if (typeof entry === 'number' && Number.isFinite(entry)) {
      out[key] = entry;
    } else if (typeof entry === 'boolean') {
      out[key] = entry;
    }
  }
  return out;
}

function factsOf(value: unknown): Facts {
  const record = asRecord(value);
  return { ...scalarFields(record), ...scalarFields(record['fields']) };
}

function numberField(
  fields: Facts,
  pattern: RegExp,
  exclude?: RegExp,
): number | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (exclude?.test(key) ?? false) continue;
    if (pattern.test(key)) return value;
  }
  return undefined;
}

function firstNumber(
  sources: readonly Facts[],
  pattern: RegExp,
  exclude?: RegExp,
): number | undefined {
  for (const source of sources) {
    const value = numberField(source, pattern, exclude);
    if (value !== undefined) return value;
  }
  return undefined;
}

function stringField(fields: Facts, pattern: RegExp): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'string' && value.length > 0 && pattern.test(key)) {
      return value;
    }
  }
  return undefined;
}

function machineIdOf(machine: unknown): string | undefined {
  const facts = factsOf(machine);
  for (const key of [
    'machineId',
    'machine_id',
    'equipmentId',
    'assetId',
    'id',
  ]) {
    const value = facts[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function linkedTo(record: EntityRecordView, machineId: string): boolean {
  if (record.links?.includes(machineId) ?? false) return true;
  const fields = asRecord(record.fields);
  return LINK_KEYS.some((key) => fields[key] === machineId);
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Machine dossier from the fields a machine actually reports. Linked records
 * (service, lease, valuation) may fill service, lease and value details; no
 * number is derived unless both inputs are present.
 */
export function machineDossier(
  machine: unknown,
  records: readonly EntityRecordView[],
): MachineDossier {
  const facts = factsOf(machine);
  const id = machineIdOf(machine);
  const linked =
    id === undefined
      ? []
      : records.filter((record) => linkedTo(record, id)).map(factsOf);
  const sources = [facts, ...linked];
  const condition = firstNumber([facts], CONDITION_KEY);
  const hours = firstNumber([facts], HOURS_KEY, HOURS_EXCLUDE);
  const serviceDueDay = firstNumber(sources, SERVICE_DUE_KEY);
  const serviceDaysLeft = firstNumber(sources, SERVICE_LEFT_KEY);
  const leaseExpiryDay = firstNumber(sources, LEASE_EXPIRY_KEY);
  const fuelPctDirect = firstNumber([facts], FUEL_PCT_KEY);
  const fuelL = firstNumber([facts], FUEL_L_KEY, FUEL_CAP_KEY);
  const fuelCapacity = firstNumber([facts], FUEL_CAP_KEY);
  const fuelPct =
    fuelPctDirect ??
    (fuelL !== undefined && fuelCapacity !== undefined && fuelCapacity > 0
      ? round1((fuelL / fuelCapacity) * 100)
      : undefined);
  const status = stringField(facts, STATUS_KEY);
  const outOfService =
    Object.entries(facts).some(
      ([key, value]) => value === true && OUT_OF_SERVICE_KEY.test(key),
    ) ||
    (status !== undefined && OUT_OF_SERVICE_KEY.test(status))
      ? true
      : undefined;
  const repairTimeDays = firstNumber([facts], REPAIR_DAYS_KEY);
  const resaleCents = firstNumber(sources, RESALE_KEY);
  const bookCents = firstNumber(sources, BOOK_KEY);
  return {
    ...(condition === undefined ? {} : { condition }),
    ...(hours === undefined ? {} : { hours }),
    ...(serviceDueDay === undefined ? {} : { serviceDueDay }),
    ...(serviceDaysLeft === undefined ? {} : { serviceDaysLeft }),
    ...(leaseExpiryDay === undefined ? {} : { leaseExpiryDay }),
    ...(fuelPct === undefined ? {} : { fuelPct }),
    ...(fuelL === undefined ? {} : { fuelL }),
    ...(fuelCapacity === undefined ? {} : { fuelCapacityL: fuelCapacity }),
    ...(outOfService === undefined ? {} : { outOfService }),
    ...(repairTimeDays === undefined ? {} : { repairTimeDays }),
    ...(resaleCents === undefined ? {} : { resaleCents }),
    ...(bookCents === undefined ? {} : { bookCents }),
  };
}

/**
 * Aggregated repair quote from quote records linked to the machine: parts and
 * labour line items are summed, each quote contributes its explicit total (or
 * parts + labour when no total is given), and downtime is the longest quote.
 */
export function repairQuote(
  records: readonly EntityRecordView[],
  machineId: string,
): RepairQuote {
  let partsCents: number | undefined;
  let labourCents: number | undefined;
  let totalCents: number | undefined;
  let days: number | undefined;
  for (const record of records) {
    if (!QUOTE_KIND.test(record.kind) || !linkedTo(record, machineId)) continue;
    const facts = factsOf(record);
    const parts = numberField(facts, PARTS_KEY);
    const labour = numberField(facts, LABOUR_KEY);
    const explicit = numberField(facts, TOTAL_KEY);
    const quoteTotal =
      explicit ??
      (parts === undefined && labour === undefined
        ? undefined
        : (parts ?? 0) + (labour ?? 0));
    if (parts !== undefined) partsCents = (partsCents ?? 0) + parts;
    if (labour !== undefined) labourCents = (labourCents ?? 0) + labour;
    if (quoteTotal !== undefined) totalCents = (totalCents ?? 0) + quoteTotal;
    const recordDays = numberField(facts, QUOTE_DAYS_KEY);
    if (recordDays !== undefined) days = Math.max(days ?? 0, recordDays);
  }
  return {
    ...(partsCents === undefined ? {} : { partsCents }),
    ...(labourCents === undefined ? {} : { labourCents }),
    ...(totalCents === undefined ? {} : { totalCents }),
    ...(days === undefined ? {} : { days }),
  };
}

/** Attachment, implement and part records linked to the machine. */
export function partsTable(
  records: readonly EntityRecordView[],
  machineId: string,
): PartRow[] {
  const rows: PartRow[] = [];
  for (const record of records) {
    if (!PART_KIND.test(record.kind) || !linkedTo(record, machineId)) continue;
    const facts = factsOf(record);
    const condition = numberField(facts, CONDITION_KEY);
    const valueCents = numberField(facts, PART_VALUE_KEY);
    const onHand = numberField(facts, /on.?hand|in.?stock|quantity$/i);
    const incoming = numberField(facts, /incoming|on.?order|back.?order|in.?transit/i);
    const etaDay = numberField(facts, /eta|available.*day|arrival.*day|delivery.*day/i);
    const orderStatus = stringField(facts, /order.*status|delivery.*status|parts.*status/i);
    const name = facts['name'];
    const label =
      record.label ??
      (typeof name === 'string' && name.length > 0 ? name : undefined);
    rows.push({
      id: record.id,
      kind: record.kind,
      ...(label === undefined ? {} : { label }),
      ...(condition === undefined ? {} : { condition }),
      ...(valueCents === undefined ? {} : { valueCents }),
      ...(onHand === undefined ? {} : { onHand }),
      ...(incoming === undefined ? {} : { incoming }),
      ...(etaDay === undefined ? {} : { etaDay }),
      ...(orderStatus === undefined ? {} : { orderStatus }),
    });
  }
  return sortBy(
    rows,
    (row) => row.kind,
    (row) => row.id,
  );
}

/** One shop parts line as the machine repair detail reads it. */
export interface ShopPartRow {
  readonly partId: string;
  readonly label: string;
  readonly quantity: number;
  readonly onHand: number;
  readonly inbound: number;
  readonly arrivesDay?: number;
  readonly arrivesYearIndex?: number;
}

/** One workshop job with its quoted price, gain and ready day. */
export interface WorkshopJobRow {
  readonly jobId: string;
  readonly kind: 'repair' | 'service';
  readonly complete: boolean;
  readonly quoteCents: number;
  readonly labourHours: number;
  readonly conditionGain: number;
  readonly readyDay: number;
  readonly readyYearIndex: number;
  readonly partId?: string;
}

/** Shop parts lines projected on a machine's observation. */
export function shopPartsBoard(machine: unknown): ShopPartRow[] {
  const record = asRecord(machine);
  const fields = asRecord(record['fields']);
  const raw = record['parts'] ?? fields['parts'];
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): ShopPartRow[] => {
    const entry = asRecord(item);
    const partId = typeof entry['partId'] === 'string' ? entry['partId'] : undefined;
    if (partId === undefined) return [];
    const label =
      typeof entry['label'] === 'string' && entry['label'].length > 0
        ? entry['label']
        : partId;
    const quantity =
      typeof entry['quantity'] === 'number' ? entry['quantity'] : 0;
    const onHand = typeof entry['onHand'] === 'number' ? entry['onHand'] : 0;
    const inbound = typeof entry['inbound'] === 'number' ? entry['inbound'] : 0;
    return [
      {
        partId,
        label,
        quantity,
        onHand,
        inbound,
        ...(typeof entry['arrivesDay'] === 'number'
          ? { arrivesDay: entry['arrivesDay'] }
          : {}),
        ...(typeof entry['arrivesYearIndex'] === 'number'
          ? { arrivesYearIndex: entry['arrivesYearIndex'] }
          : {}),
      },
    ];
  });
}

/** Workshop jobs bound to the machine, newest first. */
export function workshopJobsBoard(machine: unknown): WorkshopJobRow[] {
  const record = asRecord(machine);
  const fields = asRecord(record['fields']);
  const raw = record['workshopJobs'] ?? fields['workshopJobs'];
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): WorkshopJobRow[] => {
    const entry = asRecord(item);
    const jobId = typeof entry['jobId'] === 'string' ? entry['jobId'] : undefined;
    if (jobId === undefined) return [];
    const rawKind = entry['kind'];
    const kind =
      rawKind === 'service' ? 'service' : rawKind === 'repair' ? 'repair' : undefined;
    if (kind === undefined) return [];
    return [
      {
        jobId,
        kind,
        complete: entry['complete'] === true,
        quoteCents: typeof entry['quoteCents'] === 'number' ? entry['quoteCents'] : 0,
        labourHours:
          typeof entry['labourHours'] === 'number' ? entry['labourHours'] : 0,
        conditionGain:
          typeof entry['conditionGain'] === 'number' ? entry['conditionGain'] : 0,
        readyDay: typeof entry['readyDay'] === 'number' ? entry['readyDay'] : 0,
        readyYearIndex:
          typeof entry['readyYearIndex'] === 'number' ? entry['readyYearIndex'] : 0,
        ...(typeof entry['partId'] === 'string' ? { partId: entry['partId'] } : {}),
      },
    ];
  });
}

/** Work orders bound to the machine, soonest due first. */
export function bookingBoard(
  records: readonly EntityRecordView[],
  machineId: string,
  currentDay: number,
): BookingRow[] {
  const rows: BookingRow[] = [];
  for (const record of records) {
    if (!BOOKING_KIND.test(record.kind) || !linkedTo(record, machineId)) {
      continue;
    }
    const facts = factsOf(record);
    const status = stringField(facts, STATUS_KEY) ?? 'unknown';
    const fieldId = stringField(facts, FIELD_ID_KEY);
    const dueDay = numberField(facts, DUE_DAY_KEY);
    const explicitLeft = numberField(facts, DAYS_LEFT_KEY);
    const daysLeft =
      explicitLeft ?? (dueDay === undefined ? undefined : dueDay - currentDay);
    rows.push({
      id: record.id,
      ...(fieldId === undefined ? {} : { fieldId }),
      status,
      ...(dueDay === undefined ? {} : { dueDay }),
      ...(daysLeft === undefined ? {} : { daysLeft }),
    });
  }
  return sortBy(
    rows,
    (row) => row.daysLeft ?? Number.POSITIVE_INFINITY,
    (row) => row.dueDay ?? Number.POSITIVE_INFINITY,
    (row) => row.id,
  );
}

/** Comparable quotes for the machine, cheapest total first. */
export function quoteComparison(
  records: readonly EntityRecordView[],
  machineId: string,
): QuoteRow[] {
  const rows: QuoteRow[] = [];
  for (const record of records) {
    if (!QUOTE_KIND.test(record.kind) || !linkedTo(record, machineId)) continue;
    const facts = factsOf(record);
    const explicit = numberField(facts, TOTAL_KEY);
    const parts = numberField(facts, PARTS_KEY);
    const labour = numberField(facts, LABOUR_KEY);
    const totalCents =
      explicit ??
      (parts === undefined && labour === undefined
        ? undefined
        : (parts ?? 0) + (labour ?? 0));
    if (totalCents === undefined) continue;
    const vendor = stringField(facts, VENDOR_KEY) ?? record.label;
    const days = numberField(facts, QUOTE_DAYS_KEY);
    rows.push({
      ...(vendor === undefined ? {} : { vendor }),
      totalCents,
      ...(days === undefined ? {} : { days }),
    });
  }
  return sortBy(
    rows,
    (row) => row.totalCents,
    (row) => row.days ?? Number.POSITIVE_INFINITY,
    (row) => row.vendor ?? '',
  );
}

const ORDER_ID_KEYS = ['orderId', 'workOrderId', 'id'] as const;
const ORDER_STATUS_KEYS = ['status', 'state'] as const;
const ORDER_OPERATION_KEYS = ['operation', 'op'] as const;
const ORDER_FIELD_KEYS = ['fieldId', 'field_id'] as const;
const ORDER_MACHINE_KEYS = ['machineId', 'machine_id'] as const;
const TERMINAL_ORDER_STATUS =
  /^(complete|completed|cancelled|canceled|failed)$/i;
const CAPABILITY_KEYS = [
  'capabilities',
  'capability',
  'operations',
  'operation',
] as const;
const CALIBRATION_KIND_KEYS = ['kind', 'calibrationKind', 'name'] as const;
const CALIBRATION_DAY_KEYS = [
  'lastDayOrdinal',
  'lastCalibratedDayOrdinal',
  'day',
  'lastDay',
] as const;
const CALIBRATION_INTERVAL_KEYS = ['intervalDays', 'interval'] as const;
/**
 * Plain consequence of an overdue routine. These describe the engine's
 * calibration debits; the numbers stay in engine/calibration.ts and are not
 * restated here.
 */
const CALIBRATION_CONSEQUENCE: Readonly<Record<string, string>> = {
  planter:
    'Seeding population runs off target and the planter pulls harder (extra fuel).',
  sprayer: 'Chemical is over-applied and the sprayer burns extra fuel.',
  combine: 'The combine burns extra fuel and loses more grain at the header.',
  tyres: 'Soft or wrong-pressure tyres raise fuel burn.',
  cultivator_depth:
    'The depth gauge is stale: uneven depth and extra draft until recalibrated.',
  tmr_mixer:
    'Ration output runs below the recipe until the mixer is recalibrated.',
  milking_parlor:
    'Vacuum and liner settings drift, raising somatic cell count.',
  mower: 'Cutting height and conditioner bands drift, costing forage quality.',
  baler: 'Bale density and pickup settings drift, costing bale quality.',
  mulcher: 'Residue incorporation is uneven until the mulcher is recalibrated.',
};
const CALIBRATION_FALLBACK_CONSEQUENCE =
  'The engine applies its calibration debit on the next pass.';
const CALIBRATION_WARNING_DAYS = 30;
const MAX_CALIBRATION_ROWS = 32;
const MAX_CALIBRATION_ENTRIES = 256;
const MAX_QUOTE_SOURCES = 100;
const MAX_SHOP_QUOTES = 50;
const RESUME_RANK: Readonly<Record<string, number>> = {
  paused_operator: 0,
  paused_weather: 1,
  paused_zone_blocked: 2,
  queued: 3,
  proposed: 4,
  reserved: 5,
  active: 6,
};

function nonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function firstString(
  fields: Readonly<Record<string, DossierValue | unknown>>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = nonEmptyString(fields[key]);
    if (value !== undefined) return value;
  }
  return undefined;
}

function firstValue(
  record: Readonly<Record<string, unknown>>,
  keys: readonly string[],
): unknown {
  for (const key of keys) {
    const value = record[key];
    if (value !== undefined) return value;
  }
  return undefined;
}

interface OrderEntry {
  readonly id: string;
  readonly operation: string;
  readonly status: string;
  readonly fieldId?: string;
  readonly machineId?: string;
  readonly priority: number;
  readonly dueDay: number;
  /** Engine pause reason, e.g. `machine refuel - tank dry`. */
  readonly pausedReason?: string;
}

function orderEntries(workOrders: readonly unknown[]): OrderEntry[] {
  const entries: OrderEntry[] = [];
  for (const workOrder of workOrders) {
    const facts = factsOf(workOrder);
    const id = firstString(facts, ORDER_ID_KEYS);
    if (id === undefined) continue;
    const fieldId = firstString(facts, ORDER_FIELD_KEYS);
    const machineId = firstString(facts, ORDER_MACHINE_KEYS);
    const priority = facts['priority'];
    const dueDay = facts['dueDay'];
    const pausedReason = firstString(facts, ['pausedReason', 'pauseReason']);
    entries.push({
      id,
      operation: firstString(facts, ORDER_OPERATION_KEYS) ?? 'unknown',
      status: firstString(facts, ORDER_STATUS_KEYS) ?? 'unknown',
      ...(fieldId === undefined ? {} : { fieldId }),
      ...(machineId === undefined ? {} : { machineId }),
      ...(pausedReason === undefined ? {} : { pausedReason }),
      priority:
        typeof priority === 'number' && Number.isFinite(priority)
          ? priority
          : Number.POSITIVE_INFINITY,
      dueDay:
        typeof dueDay === 'number' && Number.isFinite(dueDay)
          ? dueDay
          : Number.POSITIVE_INFINITY,
    });
  }
  return entries;
}

function resumeRank(status: string): number {
  return RESUME_RANK[status.toLowerCase()] ?? 7;
}

function resumeStep(
  status: string,
  queuedAhead: number,
  pausedReason?: string,
): string {
  switch (status.toLowerCase()) {
    case 'paused_operator':
      return pausedReason !== undefined &&
        /refuel|fuel|dry tank/i.test(pausedReason)
        ? 'paused at the fuel reserve - refuel, then resume'
        : 'resumes automatically after repair';
    case 'paused_weather':
      return 'paused by weather - resume when conditions clear';
    case 'paused_zone_blocked':
      return 'paused by a zone block - check the zone, then resume';
    case 'queued':
      return queuedAhead === 0
        ? 'queued - next up when a machine and operator free up'
        : `queued behind ${queuedAhead} order${queuedAhead === 1 ? '' : 's'}`;
    case 'proposed':
      return 'proposed - activate it with a machine and operator';
    case 'reserved':
      return 'reserved - activate it when the machine and operator are ready';
    case 'active':
      return 'running now - repair will pause it';
    case 'complete':
      return 'complete - nothing to resume';
    case 'cancelled':
    case 'canceled':
      return 'cancelled - nothing to resume';
    case 'failed':
      return 'failed - review it before reactivating';
    default:
      return `status ${status} - check the scheduler`;
  }
}

/**
 * Work orders bound to the machine with the next step each one needs: paused
 * orders that resume after a repair, queued orders and their queue position,
 * proposed orders waiting for activation, and finished orders with no resume.
 */
export function resumePlan(
  workOrders: readonly unknown[],
  machineId: string,
): ResumeRow[] {
  const entries = orderEntries(workOrders);
  const queued = sortBy(
    entries.filter((entry) => entry.status.toLowerCase() === 'queued'),
    (entry) => entry.priority,
    (entry) => entry.dueDay,
    (entry) => entry.id,
  );
  const rows = entries
    .filter((entry) => entry.machineId === machineId)
    .map((entry): ResumeRow => {
      const ahead =
        entry.status.toLowerCase() === 'queued'
          ? Math.max(
              0,
              queued.findIndex((candidate) => candidate.id === entry.id),
            )
          : 0;
      return {
        orderId: entry.id,
        operation: entry.operation,
        status: entry.status,
        ...(entry.fieldId === undefined ? {} : { fieldId: entry.fieldId }),
        nextStep: resumeStep(entry.status, ahead, entry.pausedReason),
      };
    });
  return sortBy(
    rows,
    (row) => resumeRank(row.status),
    (row) => row.orderId,
  );
}

function stringTokens(value: unknown): string[] {
  if (typeof value === 'string') {
    const token = value.trim().toLowerCase();
    return token.length === 0 ? [] : [token];
  }
  if (!Array.isArray(value)) return [];
  const tokens: string[] = [];
  for (const entry of value) tokens.push(...stringTokens(entry));
  return tokens;
}

function capabilityTokens(value: unknown): Set<string> {
  const tokens = new Set<string>();
  const record = asRecord(value);
  for (const source of [record, asRecord(record['fields'])]) {
    for (const key of CAPABILITY_KEYS) {
      for (const token of stringTokens(source[key])) tokens.add(token);
    }
  }
  return tokens;
}

function operationsByMachine(
  entries: readonly OrderEntry[],
): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const entry of entries) {
    if (entry.machineId === undefined || entry.operation === 'unknown') {
      continue;
    }
    const operations = map.get(entry.machineId) ?? new Set<string>();
    operations.add(entry.operation.toLowerCase());
    map.set(entry.machineId, operations);
  }
  return map;
}

function auctionWarning(
  orders: number,
  fields: readonly string[],
  otherMachines: number,
): string {
  const fieldPart =
    fields.length === 0
      ? ''
      : ` (field${fields.length === 1 ? '' : 's'} ${fields.join(', ')})`;
  const capabilityPart =
    otherMachines === 0
      ? ' No other machine shares its capability, so the work waits for its return.'
      : ` ${otherMachines} other machine${otherMachines === 1 ? '' : 's'} share${otherMachines === 1 ? 's' : ''} its capability and could take over.`;
  return `${orders} open work order${orders === 1 ? '' : 's'} ${orders === 1 ? 'depends' : 'depend'} on this machine${fieldPart}.${capabilityPart}`;
}

/**
 * What a machine carries before it is listed: open work orders and fields that
 * depend on it, and how many other machines could cover its capability. The
 * capability is read from machine fields, or from the operations of orders
 * already bound to the machine when no capability field is reported.
 */
/**
 * Reads the seeded auction estimate the observation publishes on a MachineView,
 * so the auction check can show hammer, fees and net instead of only dependencies.
 */
function auctionEstimateOf(machine: unknown): AuctionEstimate | undefined {
  const record = asRecord(machine);
  const fields = asRecord(record['fields']);
  const raw = record['auctionEstimate'] ?? fields['auctionEstimate'];
  if (raw === undefined) return undefined;
  const facts = factsOf(raw);
  const bookCents = numberField(facts, /^bookCents$/i);
  const hammerCents = numberField(facts, /^hammerCents$/i);
  const commissionCents = numberField(facts, /^commissionCents$/i);
  const transportCents = numberField(facts, /^transportCents$/i);
  const netCents = numberField(facts, /^netCents$/i);
  if (
    bookCents === undefined ||
    hammerCents === undefined ||
    commissionCents === undefined ||
    transportCents === undefined ||
    netCents === undefined
  ) {
    return undefined;
  }
  const noisePct = numberField(facts, /^noisePct$/i);
  const marketDay = numberField(facts, /^marketDay$/i);
  const marketYearIndex = numberField(facts, /^marketYearIndex$/i);
  const relistFeeCents = numberField(facts, /^relistFeeCents$/i);
  return {
    bookCents,
    hammerCents,
    commissionCents,
    transportCents,
    netCents,
    ...(relistFeeCents === undefined ? {} : { relistFeeCents }),
    ...(noisePct === undefined ? {} : { noisePct }),
    ...(marketDay === undefined ? {} : { marketDay }),
    ...(marketYearIndex === undefined ? {} : { marketYearIndex }),
  };
}

export function auctionImpact(
  machine: unknown,
  workOrders: readonly unknown[],
  machines: readonly unknown[],
): AuctionImpact {
  const machineId = machineIdOf(machine);
  const entries = orderEntries(workOrders);
  const operations = operationsByMachine(entries);
  const dependent = entries.filter(
    (entry) =>
      machineId !== undefined &&
      entry.machineId === machineId &&
      !TERMINAL_ORDER_STATUS.test(entry.status),
  );
  const dependentFields = [
    ...new Set(
      dependent.flatMap((entry) =>
        entry.fieldId === undefined ? [] : [entry.fieldId],
      ),
    ),
  ].sort();
  const ownCapabilities = capabilityTokens(machine);
  if (machineId !== undefined) {
    for (const operation of operations.get(machineId) ?? []) {
      ownCapabilities.add(operation);
    }
  }
  let otherMachinesWithSameCapability = 0;
  for (const candidate of machines) {
    const candidateId = machineIdOf(candidate);
    if (candidateId === undefined || candidateId === machineId) continue;
    const tokens = capabilityTokens(candidate);
    for (const operation of operations.get(candidateId) ?? []) {
      tokens.add(operation);
    }
    if (
      ownCapabilities.size > 0 &&
      [...tokens].some((token) => ownCapabilities.has(token))
    ) {
      otherMachinesWithSameCapability += 1;
    }
  }
  const dependentOrders = dependent.length;
  const estimate = auctionEstimateOf(machine);
  return {
    dependentOrders,
    dependentFields,
    otherMachinesWithSameCapability,
    ...(estimate === undefined ? {} : { estimate }),
    ...(dependentOrders === 0
      ? {}
      : {
          warning: auctionWarning(
            dependentOrders,
            dependentFields,
            otherMachinesWithSameCapability,
          ),
        }),
  };
}

interface CalibrationEntry {
  readonly kind: string;
  readonly day: unknown;
  readonly intervalDays?: number;
}

function calibrationPairs(machine: unknown): CalibrationEntry[] {
  const record = asRecord(machine);
  const fields = asRecord(record['fields']);
  const raw =
    record['calibration'] ??
    record['calibrationDays'] ??
    fields['calibration'] ??
    fields['calibrationDays'];
  const pairs: CalibrationEntry[] = [];
  if (Array.isArray(raw)) {
    for (const item of raw.slice(0, MAX_CALIBRATION_ENTRIES)) {
      const entry = asRecord(item);
      const kind = firstString(entry, CALIBRATION_KIND_KEYS);
      if (kind === undefined) continue;
      const interval = firstValue(entry, CALIBRATION_INTERVAL_KEYS);
      pairs.push({
        kind,
        day: firstValue(entry, CALIBRATION_DAY_KEYS),
        ...(typeof interval === 'number' && Number.isFinite(interval)
          ? { intervalDays: interval }
          : {}),
      });
    }
  } else if (typeof raw === 'object' && raw !== null) {
    for (const [kind, day] of Object.entries(raw).slice(
      0,
      MAX_CALIBRATION_ENTRIES,
    )) {
      if (kind.length > 0) pairs.push({ kind, day });
    }
  }
  return pairs;
}

/**
 * One row per calibration kind with its last stamp and days since. Accepts the
 * bounded MachineView calibration array or the engine's kind-to-day record;
 * entries without a usable day keep the kind and omit the numbers.
 */
export function calibrationBoard(
  machine: unknown,
  currentDayOrdinal?: number,
): CalibrationRow[] {
  const current =
    typeof currentDayOrdinal === 'number' && Number.isFinite(currentDayOrdinal)
      ? currentDayOrdinal
      : undefined;
  const latest = new Map<string, { day?: number; intervalDays?: number }>();
  for (const entry of calibrationPairs(machine)) {
    const day =
      typeof entry.day === 'number' && Number.isFinite(entry.day)
        ? entry.day
        : undefined;
    const existing = latest.get(entry.kind);
    if (existing === undefined) {
      latest.set(entry.kind, { day, intervalDays: entry.intervalDays });
      continue;
    }
    latest.set(entry.kind, {
      day:
        existing.day === undefined || (day !== undefined && day > existing.day)
          ? day
          : existing.day,
      intervalDays: existing.intervalDays ?? entry.intervalDays,
    });
  }
  // Known routines from the engine table stay visible before a machine is
  // stamped, so the player can open the calibration action for any kind.
  const machineRecord = asRecord(machine);
  const machineFields = asRecord(machineRecord['fields']);
  const knownRaw =
    machineRecord['calibrationKinds'] ?? machineFields['calibrationKinds'];
  if (Array.isArray(knownRaw)) {
    for (const item of knownRaw.slice(0, MAX_CALIBRATION_ENTRIES)) {
      const entry = asRecord(item);
      const kind = firstString(entry, CALIBRATION_KIND_KEYS);
      if (kind === undefined || latest.has(kind)) continue;
      const interval = entry['intervalDays'];
      latest.set(kind, {
        ...(typeof interval === 'number' && Number.isFinite(interval)
          ? { intervalDays: interval }
          : {}),
      });
    }
  }
  return [...latest.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(0, MAX_CALIBRATION_ROWS)
    .map(([kind, entry]) => {
      const day = entry.day;
      const intervalDays = entry.intervalDays;
      const dueDayOrdinal =
        day === undefined || intervalDays === undefined
          ? undefined
          : day + intervalDays;
      const daysLeft =
        dueDayOrdinal === undefined || current === undefined
          ? undefined
          : round1(dueDayOrdinal - current);
      const overdue = daysLeft === undefined ? undefined : daysLeft <= 0;
      return {
        kind,
        ...(day === undefined
          ? {}
          : {
              lastDayOrdinal: day,
              ...(current === undefined
                ? {}
                : { daysSince: round1(current - day) }),
            }),
        ...(intervalDays === undefined ? {} : { intervalDays }),
        ...(dueDayOrdinal === undefined ? {} : { dueDayOrdinal }),
        ...(daysLeft === undefined ? {} : { daysLeft }),
        ...(overdue === undefined ? {} : { overdue }),
        ...(overdue === undefined
          ? {}
          : {
              tone: overdue
                ? 'danger'
                : daysLeft !== undefined && daysLeft <= CALIBRATION_WARNING_DAYS
                  ? 'warning'
                  : 'success',
            }),
        ...(intervalDays === undefined
          ? {}
          : {
              consequence:
                CALIBRATION_CONSEQUENCE[kind] ??
                CALIBRATION_FALLBACK_CONSEQUENCE,
            }),
      };
    });
}

function quoteSources(machine: unknown): unknown[] {
  const record = asRecord(machine);
  const sources: unknown[] = [];
  const add = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const entry of value) {
        if (typeof entry === 'object' && entry !== null) sources.push(entry);
      }
    } else if (typeof value === 'object' && value !== null) {
      for (const entry of Object.values(value as Record<string, unknown>)) {
        if (typeof entry === 'object' && entry !== null) sources.push(entry);
      }
    }
  };
  for (const container of [record, asRecord(record['fields'])]) {
    for (const [key, value] of Object.entries(container)) {
      if (QUOTE_KIND.test(key)) add(value);
    }
  }
  return sources.slice(0, MAX_QUOTE_SOURCES);
}

function quoteRowFrom(value: unknown): QuoteRow | undefined {
  const facts = factsOf(value);
  const explicit = numberField(facts, TOTAL_KEY);
  const parts = numberField(facts, PARTS_KEY);
  const labour = numberField(facts, LABOUR_KEY);
  const totalCents =
    explicit ??
    (parts === undefined && labour === undefined
      ? undefined
      : (parts ?? 0) + (labour ?? 0));
  if (totalCents === undefined) return undefined;
  const record = asRecord(value);
  const vendor =
    stringField(facts, VENDOR_KEY) ??
    nonEmptyString(record['label']) ??
    nonEmptyString(record['name']);
  const days = numberField(facts, QUOTE_DAYS_KEY);
  const conditionAfter = numberField(facts, /^conditionAfter$/i);
  const conditionGainApplied = numberField(facts, /^conditionGainApplied$/i);
  const resaleBeforeCents = numberField(facts, /^resaleBeforeCents$/i);
  const resaleAfterCents = numberField(facts, /^resaleAfterCents$/i);
  const valueGainCents = numberField(facts, /^valueGainCents$/i);
  const netNavCents = numberField(facts, /^netNavCents$/i);
  const express = facts['express'];
  return {
    ...(vendor === undefined ? {} : { vendor }),
    totalCents,
    ...(days === undefined ? {} : { days }),
    ...(conditionAfter === undefined ? {} : { conditionAfter }),
    ...(conditionGainApplied === undefined ? {} : { conditionGainApplied }),
    ...(resaleBeforeCents === undefined ? {} : { resaleBeforeCents }),
    ...(resaleAfterCents === undefined ? {} : { resaleAfterCents }),
    ...(valueGainCents === undefined ? {} : { valueGainCents }),
    ...(netNavCents === undefined ? {} : { netNavCents }),
    ...(typeof express === 'boolean' ? { express } : {}),
  };
}

/**
 * Repair quotes carried on the machine record itself: quote, estimate, repair,
 * invoice or workshop entries (arrays or vendor-keyed objects), or a direct
 * total with its vendor and downtime. A quote without a total is skipped, never
 * priced.
 */
export function shopCompare(machine: unknown): QuoteRow[] {
  const rows: QuoteRow[] = [];
  const push = (row: QuoteRow | undefined): void => {
    if (row !== undefined) rows.push(row);
  };
  for (const source of quoteSources(machine)) push(quoteRowFrom(source));
  if (rows.length === 0) push(quoteRowFrom(machine));
  const unique: QuoteRow[] = uniqueBy(
    rows,
    (row) => `${row.vendor ?? ''}|${row.totalCents}|${row.days ?? ''}`,
  );
  return take(
    sortBy(
      unique,
      (row) => row.totalCents,
      (row) => row.days ?? Number.POSITIVE_INFINITY,
      (row) => row.vendor ?? '',
    ),
    MAX_SHOP_QUOTES,
  );
}

/**
 * Day-by-day capacity strip for a booking board: one cell per day from today,
 * marked when a booking is due (or late on today's cell).
 */
export function capacityDays(
  bookings: readonly BookingRow[],
  currentDay: number,
  length = 14,
): CapacityDay[] {
  const days: CapacityDay[] = [];
  const span = Math.max(0, Math.trunc(length));
  for (let offset = 0; offset < span; offset += 1) {
    const day = currentDay + offset;
    const due = bookings.filter((booking) => booking.dueDay === day);
    const late =
      offset === 0
        ? bookings.filter(
            (booking) =>
              booking.daysLeft !== undefined &&
              booking.daysLeft < 0 &&
              booking.dueDay !== day,
          )
        : [];
    const entries = [...late, ...due];
    const marker =
      entries.length === 0
        ? undefined
        : entries.length === 1
          ? entries[0]?.status
          : `${entries.length} jobs`;
    const tone: CapacityTone | undefined =
      entries.length === 0
        ? undefined
        : entries.some(
              (entry) =>
                (entry.daysLeft ?? 0) < 0 ||
                /overdue|late|blocked|failed/i.test(entry.status),
            )
          ? 'danger'
          : offset <= 2
            ? 'warning'
            : 'info';
    days.push({
      day,
      label: offset === 0 ? 'today' : `+${offset}`,
      ...(marker === undefined ? {} : { marker }),
      ...(tone === undefined ? {} : { tone }),
    });
  }
  return days;
}

export interface PowerCheck {
  readonly engineKw?: number;
  readonly requiredKw?: number;
  readonly ok?: boolean;
  readonly note?: string;
}

export interface MachineSettingRow {
  readonly label: string;
  readonly value: string;
}

export type FieldConditionTopic =
  | 'moisture'
  | 'stand'
  | 'compaction'
  | 'frost'
  | 'wind'
  | 'wear';

export interface FieldConditionWarning {
  readonly topic: FieldConditionTopic;
  readonly message: string;
}

export interface RollingWindow {
  readonly availableDay?: number;
  readonly daysLeft?: number;
  readonly ordered?: boolean;
  readonly onOrder?: boolean;
}

export interface ServiceMarker {
  readonly hours?: number;
  readonly nextServiceHours?: number;
  readonly servicePct?: number;
}

const HP_TO_KW = 0.7457;
const SPRAY_WIND_LIMIT_MS = 5;

const KW_KEY = /kw|kilowatt/i;
const KW_EXCLUDE = /kwh|cost|price|cents|hour/i;
const ENGINE_KW_KEY = /engine|rated|power|^kw$/i;
const REQUIRED_KW_KEY = /requir|pto|implement|demand|draw/i;
const HP_KEY = /hp|horsepower/i;
const ENGINE_HP_KEY = /engine|rated|power|^hp$/i;
const REQUIRED_HP_KEY = /requir|pto|implement|demand|draw/i;

const HEADER_WIDTH_KEY =
  /header.*(width|size)|width.*header|cutting.*width|platform.*width/i;
const LOSS_PCT_KEY = /loss.*(pct|percent)|(pct|percent).*loss/i;
const SETTINGS_KEY =
  /concave|fan|rotor|sieve|chaffer|cylinder|clearance|ground.*speed|thresh|separator|beater|shoe/i;

const SOIL_WATER_KEY = /soil.*water|soilWater|available.*water/i;
const FIELD_CAPACITY_KEY = /field.*capacity/i;
const EMERGED_KEY =
  /emerged.*plants|plants.*acre|population.*acre|stand.*plants/i;
const TARGET_PLANTS_KEY = /target.*plants|plants.*target/i;
const COMPACTION_KEY = /compaction/i;
const SOIL_TEMP_KEY = /soil.*temp|temp.*soil/i;
const GROUND_FROZEN_KEY = /frozen/i;
const WIND_KEY = /wind.*(ms|m\/s|speed)|windMs|^wind$/i;
const WIND_LIMIT_KEY = /(max|limit).*wind|wind.*(max|limit)/i;
const WIND_EXCLUDE = /mph|kph|gust|direction/i;

const AVAILABLE_DAY_KEY =
  /available.*day|delivery.*day|deliver.*day|arrival.*day|expected.*day|eta/i;
const ORDERED_DAY_KEY = /ordered.*day|order.*day|purchase.*day|acquired.*day/i;
const ORDER_STATUS_KEY = /delivery.*status|order.*status|^status$/i;
const ON_ORDER_KEY =
  /on.?order|awaiting.*delivery|in.?transit|pending.*delivery/i;
const ORDERED_FLAG_KEY = /^ordered$|is.?ordered/i;

const SERVICE_INTERVAL_KEY =
  /service.*interval|interval.*service|maintenance.*interval/i;
const NEXT_SERVICE_HOURS_KEY =
  /next.*service.*hours|service.*due.*hours|hours.*(until|to).*service/i;
const LAST_SERVICE_HOURS_KEY =
  /last.*service.*hours|service.*since.*hours|hours.*since.*service/i;

function numberWhere(
  fields: Facts,
  test: (key: string, value: number) => boolean,
): [string, number] | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (test(key, value)) return [key, value];
  }
  return undefined;
}

function boolField(fields: Facts, pattern: RegExp): boolean | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'boolean' && pattern.test(key)) return value;
  }
  return undefined;
}

function hpToKw(value: number | undefined): number | undefined {
  return value === undefined ? undefined : round1(value * HP_TO_KW);
}

function labelFor(key: string): string {
  const cleaned = key
    .replace(
      /(pct|percent|mm|rpm|kph|kmh|ft|feet|kw|hp|hours?|days?|cents)$/i,
      '',
    )
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  const text = cleaned.length === 0 ? key : cleaned;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatWidth(key: string, value: DossierValue): string {
  if (typeof value !== 'number') return String(value);
  if (/mm$/i.test(key)) return `${round1(value)} mm`;
  if (/(ft|feet|inch)$/i.test(key)) return `${round1(value)} ft`;
  if (/(m|metre|meter)$/i.test(key)) return `${round1(value)} m`;
  return String(round1(value));
}

function formatLoss(value: DossierValue): string {
  return typeof value === 'number' ? `${round1(value)}%` : String(value);
}

function formatSetting(key: string, value: DossierValue): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/rpm$/i.test(key)) return `${Math.round(value)} rpm`;
  if (/mm$/i.test(key)) return `${round1(value)} mm`;
  if (/(kph|kmh)$/i.test(key)) return `${round1(value)} km/h`;
  if (/(pct|percent)$/i.test(key)) return `${round1(value)}%`;
  if (/(ft|feet|inch)$/i.test(key)) return `${round1(value)} ft`;
  if (/m$/i.test(key)) return `${round1(value)} m`;
  return String(round1(value));
}

function weatherFacts(weather: unknown): Facts {
  const record = asRecord(weather);
  const today = asRecord(record['today']);
  const days = Array.isArray(record['days']) ? record['days'] : [];
  const todayEntry =
    days.map(asRecord).find((day) => day['offset'] === 0) ?? asRecord(days[0]);
  const facts: Record<string, DossierValue> = {
    ...scalarFields(today),
    ...scalarFields(todayEntry),
    ...scalarFields(record),
  };
  const workWindow = asRecord(today['workWindow'] ?? record['workWindow']);
  const spray = asRecord(workWindow['spray']);
  if (typeof spray['status'] === 'string')
    facts['sprayStatus'] = spray['status'];
  if (typeof spray['code'] === 'string') facts['sprayCode'] = spray['code'];
  return facts;
}

export function powerCheck(machine: unknown, implement?: unknown): PowerCheck {
  const machineFacts = factsOf(machine);
  const implementFacts = implement === undefined ? {} : factsOf(implement);
  const engineKw =
    numberWhere(
      machineFacts,
      (key) =>
        KW_KEY.test(key) &&
        !KW_EXCLUDE.test(key) &&
        ENGINE_KW_KEY.test(key) &&
        !REQUIRED_KW_KEY.test(key),
    )?.[1] ??
    hpToKw(
      numberWhere(
        machineFacts,
        (key) =>
          HP_KEY.test(key) &&
          ENGINE_HP_KEY.test(key) &&
          !REQUIRED_HP_KEY.test(key),
      )?.[1],
    );
  const requiredKw =
    numberWhere(
      implementFacts,
      (key) =>
        KW_KEY.test(key) && !KW_EXCLUDE.test(key) && REQUIRED_KW_KEY.test(key),
    )?.[1] ??
    hpToKw(
      numberWhere(
        implementFacts,
        (key) => HP_KEY.test(key) && REQUIRED_HP_KEY.test(key),
      )?.[1],
    ) ??
    numberWhere(
      machineFacts,
      (key) =>
        KW_KEY.test(key) && !KW_EXCLUDE.test(key) && REQUIRED_KW_KEY.test(key),
    )?.[1] ??
    hpToKw(
      numberWhere(
        machineFacts,
        (key) => HP_KEY.test(key) && REQUIRED_HP_KEY.test(key),
      )?.[1],
    );
  const values = {
    ...(engineKw === undefined ? {} : { engineKw }),
    ...(requiredKw === undefined ? {} : { requiredKw }),
  };
  if (engineKw !== undefined && requiredKw !== undefined) {
    return { ...values, ok: engineKw >= requiredKw };
  }
  const note =
    engineKw === undefined && requiredKw === undefined
      ? 'Power is not reported for this machine or implement.'
      : engineKw === undefined
        ? 'Engine power is not reported.'
        : 'Implement power requirement is not reported.';
  return { ...values, note };
}

export function headerLoss(machine: unknown): MachineSettingRow[] {
  const record = asRecord(machine);
  const rows: { readonly key: string; readonly row: MachineSettingRow }[] = [];
  let lossPct: number | undefined;
  const push = (key: string, value: DossierValue): void => {
    if (HEADER_WIDTH_KEY.test(key)) {
      rows.push({
        key,
        row: { label: 'Header width', value: formatWidth(key, value) },
      });
    } else if (LOSS_PCT_KEY.test(key)) {
      if (typeof value === 'number' && Number.isFinite(value)) {
        lossPct ??= value;
      }
      rows.push({
        key,
        row: { label: 'Header loss', value: formatLoss(value) },
      });
    } else if (SETTINGS_KEY.test(key)) {
      rows.push({
        key,
        row: { label: labelFor(key), value: formatSetting(key, value) },
      });
    }
  };
  for (const [key, value] of Object.entries(factsOf(machine))) push(key, value);
  for (const container of [record, asRecord(record['fields'])]) {
    for (const name of ['combineSettings', 'headerSettings', 'settings']) {
      for (const [key, value] of Object.entries(
        scalarFields(container[name]),
      )) {
        push(key, value);
      }
    }
  }
  const facts = factsOf(machine);
  const yieldBuPerAcre = numberField(
    facts,
    /yield.*(bu|bushel).*(acre)?|(bu|bushel).*acre|expected.*yield/i,
  );
  const priceCentsPerBu = numberField(
    facts,
    /price.*(cents|bu|bushel)|(cents|bu|bushel).*price/i,
  );
  if (
    lossPct !== undefined &&
    yieldBuPerAcre !== undefined &&
    priceCentsPerBu !== undefined
  ) {
    const lostBu = (lossPct / 100) * yieldBuPerAcre;
    const lostCents = lostBu * priceCentsPerBu;
    rows.push({
      key: 'headerLossValue',
      row: {
        label: 'Header loss value',
        value: `${Math.round(lostBu * 100) / 100} bu/ac · ${money(Math.round(lostCents))}/ac`,
      },
    });
  }
  return uniqueBy(rows, (entry) => entry.key).map((entry) => entry.row);
}

export function fieldConditions(
  field: unknown,
  weather: unknown,
): FieldConditionWarning[] {
  const record = asRecord(field);
  const fieldFacts: Facts = {
    ...factsOf(field),
    ...scalarFields(record['crop']),
    ...scalarFields(record['establishment']),
  };
  const warnings: FieldConditionWarning[] = [];

  const soilWater = numberField(fieldFacts, SOIL_WATER_KEY);
  const fieldCapacity = numberField(fieldFacts, FIELD_CAPACITY_KEY);
  if (
    soilWater !== undefined &&
    fieldCapacity !== undefined &&
    fieldCapacity > 0 &&
    soilWater >= fieldCapacity
  ) {
    warnings.push({
      topic: 'moisture',
      message: `Soil moisture ${round1(soilWater)} mm is at or above field capacity ${round1(fieldCapacity)} mm.`,
    });
  } else if (fieldFacts['trafficable'] === false) {
    const reason =
      typeof fieldFacts['trafficabilityReason'] === 'string'
        ? fieldFacts['trafficabilityReason']
        : undefined;
    warnings.push({
      topic: 'moisture',
      message:
        reason === undefined
          ? 'Ground is not trafficable; soil is likely too wet.'
          : `Ground is not trafficable: ${reason}.`,
    });
  }

  const emerged = numberField(fieldFacts, EMERGED_KEY);
  const target = numberField(fieldFacts, TARGET_PLANTS_KEY);
  if (
    emerged !== undefined &&
    target !== undefined &&
    target > 0 &&
    emerged < target
  ) {
    warnings.push({
      topic: 'stand',
      message: `Stand is short: ${Math.round(emerged)} of ${Math.round(target)} plants/acre.`,
    });
  } else if (fieldFacts['replantRecommended'] === true) {
    warnings.push({
      topic: 'stand',
      message: 'Replant is recommended for this field.',
    });
  }

  const compaction = numberField(fieldFacts, COMPACTION_KEY);
  if (compaction !== undefined && compaction > 0) {
    warnings.push({
      topic: 'compaction',
      message: `Compaction recorded (${
        compaction <= 1
          ? `${Math.round(compaction * 100)}%`
          : round1(compaction)
      }).`,
    });
  }

  const frozen = Object.entries(fieldFacts).some(
    ([key, value]) => value === true && GROUND_FROZEN_KEY.test(key),
  );
  const soilTemp = numberField(fieldFacts, SOIL_TEMP_KEY);
  if (frozen) {
    warnings.push({
      topic: 'frost',
      message: 'Ground is frozen; avoid tillage and traffic.',
    });
  } else if (soilTemp !== undefined && soilTemp <= 0) {
    warnings.push({
      topic: 'frost',
      message: `Soil temperature is ${round1(soilTemp)} °C; ground may be frozen.`,
    });
  }

  const weatherRecord = weatherFacts(weather);
  const wind = numberField(weatherRecord, WIND_KEY, WIND_EXCLUDE);
  const wearMultiplier = numberField(
    fieldFacts,
    /workWearMultiplier|wearMultiplier/i,
  );
  const fuelUpliftPct = numberField(
    fieldFacts,
    /terrainFuelUpliftPct|fuelUpliftPct/i,
  );
  if (wearMultiplier !== undefined && wearMultiplier > 1) {
    warnings.push({
      topic: 'wear',
      message: `Wet or frozen ground wears machines ${round1(wearMultiplier)}× faster${
        fuelUpliftPct === undefined || fuelUpliftPct <= 0
          ? ''
          : ` and burns ${fuelUpliftPct}% more fuel`
      }.`,
    });
  }
  const sprayStop = asRecord(record['sprayStop']);
  const limit =
    numberField(weatherRecord, WIND_LIMIT_KEY) ?? SPRAY_WIND_LIMIT_MS;
  if (wind !== undefined && wind > limit) {
    warnings.push({
      topic: 'wind',
      message: `Wind ${round1(wind)} m/s is above the ${round1(limit)} m/s spray guideline.`,
    });
  }
  const drift = scalarFields(sprayStop['driftDecision']);
  const driftRisk = numberField(drift, /^risk$/i);
  const driftTolerance = numberField(drift, /^tolerance$/i);
  if (
    drift['proceed'] === false &&
    driftRisk !== undefined &&
    driftTolerance !== undefined
  ) {
    warnings.push({
      topic: 'wind',
      message: `Spray drift risk ${Math.round(driftRisk * 100)}% is above the ${Math.round(driftTolerance * 100)}% tolerance; spraying is blocked until wind or direction changes.`,
    });
  }
  const windBand = scalarFields(asRecord(sprayStop['forecastBand'])['windMs']);
  const bandP10 = numberField(windBand, /^p10$/i);
  const bandP50 = numberField(windBand, /^p50$/i);
  const bandP90 = numberField(windBand, /^p90$/i);
  if (bandP90 !== undefined && bandP90 > limit) {
    warnings.push({
      topic: 'wind',
      message: `Tomorrow's wind band is ${round1(bandP10 ?? bandP50 ?? bandP90)}-${round1(bandP90)} m/s (median ${round1(bandP50 ?? bandP90)}); the upper band is above the ${round1(limit)} m/s spray guideline.`,
    });
  }
  const driftGeometry = scalarFields(asRecord(record['driftGeometry']));
  const geometryTarget = numberField(
    driftGeometry,
    /^nearestTargetDistanceM$/i,
  );
  const geometrySetback = numberField(driftGeometry, /^setbackM$/i);
  const geometryDeposition = numberField(driftGeometry, /^depositionFactor$/i);
  const geometryWind = numberField(driftGeometry, /^windMs$/i);
  if (
    driftGeometry['windTowardSensitive'] === true ||
    (geometryDeposition !== undefined && geometryDeposition > 0)
  ) {
    warnings.push({
      topic: 'wind',
      message: `Spray drift geometry: ${
        geometryTarget === undefined
          ? 'the nearest sensitive target distance is not published'
          : `${Math.round(geometryTarget)} m to the nearest sensitive target`
      }${
        geometrySetback === undefined
          ? ''
          : `, a ${Math.round(geometrySetback)} m setback at ${round1(geometryWind ?? 0)} m/s`
      }${
        driftGeometry['windTowardSensitive'] === true
          ? '; the wind is blowing toward it'
          : ''
      }${
        geometryDeposition === undefined
          ? ''
          : ` (deposition ×${geometryDeposition})`
      }.`,
    });
  }
  return warnings;
}

export function rollingWindow(
  machine: unknown,
  currentDay: number,
): RollingWindow {
  const facts = factsOf(machine);
  const availableDay = numberField(facts, AVAILABLE_DAY_KEY);
  const orderedDay = numberField(facts, ORDERED_DAY_KEY);
  const status = stringField(facts, ORDER_STATUS_KEY);
  const delivered = boolField(facts, /^delivered$|is.?delivered/i);
  const onOrder =
    boolField(facts, ON_ORDER_KEY) ??
    (delivered === false ? true : undefined) ??
    (status === undefined
      ? undefined
      : /order|transit|pending|await/i.test(status));
  const ordered =
    orderedDay === undefined ? boolField(facts, ORDERED_FLAG_KEY) : true;
  return {
    ...(availableDay === undefined ? {} : { availableDay }),
    ...(availableDay === undefined
      ? {}
      : { daysLeft: availableDay - currentDay }),
    ...(ordered === undefined ? {} : { ordered }),
    ...(onOrder === undefined ? {} : { onOrder }),
  };
}

export function serviceMarker(machine: unknown): ServiceMarker {
  const facts = factsOf(machine);
  const hours = numberField(facts, HOURS_KEY, HOURS_EXCLUDE);
  if (hours === undefined) return {};
  const interval = numberField(facts, SERVICE_INTERVAL_KEY, /day/i);
  const explicitNext = numberField(facts, NEXT_SERVICE_HOURS_KEY, /day/i);
  const lastService = numberField(facts, LAST_SERVICE_HOURS_KEY, /day/i);
  const nextServiceHours =
    explicitNext ??
    (interval !== undefined && lastService !== undefined
      ? round1(lastService + interval)
      : undefined);
  const baseline =
    lastService ??
    (nextServiceHours !== undefined && interval !== undefined
      ? round1(nextServiceHours - interval)
      : undefined);
  const servicePct =
    nextServiceHours === undefined || nextServiceHours <= (baseline ?? 0)
      ? undefined
      : round1(
          Math.min(
            100,
            Math.max(
              0,
              ((hours - (baseline ?? 0)) /
                (nextServiceHours - (baseline ?? 0))) *
                100,
            ),
          ),
        );
  return {
    hours,
    ...(nextServiceHours === undefined ? {} : { nextServiceHours }),
    ...(servicePct === undefined ? {} : { servicePct }),
  };
}
