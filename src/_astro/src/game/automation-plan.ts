import { money } from '@/lib/format';
import { asRecord } from './format';
import type { PlanLine } from './season-plan';

export type AutomationScalar = string | number | boolean;
export type AutomationFields = Readonly<Record<string, AutomationScalar>>;

export interface AutomationAsset {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
  readonly fields?: AutomationFields;
}

export interface AutomationChoice extends AutomationAsset {
  readonly fields: AutomationFields;
}

export interface AutomationPlan {
  readonly lines: readonly PlanLine[];
  readonly warnings: readonly string[];
  readonly ruleBound: boolean;
}

export interface PowerSummary {
  readonly kw?: number;
  readonly fuelL?: number;
  readonly nightsLeft?: number;
}

export interface ServiceQueueRow {
  readonly id: string;
  readonly serviceDueDay?: number;
  readonly daysLeft?: number;
  readonly feeCents?: number;
  readonly resaleCents?: number;
}

const AUTOMATION_KIND =
  /automation|controller|feeder|milker|scraper|ventilation|dryer|camera|generator|transfer|irrigation/i;
const STATUS_KEY = /status|state/i;
const RULE_KEY = /rule|schedule|routine|program/i;
const TARGET_KEY = /target|setpoint|set.?point|threshold|goal/i;
const POWER_KEY = /power|kw|kilowatt/i;
const UPKEEP_KEY = /upkeep|maintenance|overhead|operating.?cost/i;
const SERVICE_KEY =
  /service.*due|due.*service|next.*service|service.*day|service.*interval|service.?at|^service$|due.?day/i;
const CONDITION_KEY = /condition|health|wear/i;
const BACKUP_KEY = /backup|standby/i;
const FUEL_KEY = /fuel|diesel|gasoline|petrol/i;
const BURN_KEY =
  /burn|consumption|consume|per.?night|fuel.?use|use.?per.?night|draw/i;
const DAYS_LEFT_KEY =
  /days?.?left|days?.?remaining|remaining.?days|days?.?until|due.?in.?days/i;
const FEE_KEY = /fee|service.?cost|service.?charge|maintenance.?cost/i;
const RESALE_KEY = /resale|trade.?in|salvage|disposal|scrap/i;
const NON_UPKEEP_NUMBER = /cents|cost|price/i;

const UNBOUND_RULE = 'No rule bound - nothing will run';

function scalarFields(value: unknown): Record<string, AutomationScalar> {
  const out: Record<string, AutomationScalar> = {};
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

function fieldsOf(raw: unknown): Record<string, AutomationScalar> {
  const record = asRecord(raw);
  const nested = record['fields'];
  if (typeof nested === 'object' && nested !== null) {
    return scalarFields(nested);
  }
  const fields = scalarFields(record);
  delete fields['id'];
  delete fields['kind'];
  delete fields['label'];
  return fields;
}

function idOf(raw: unknown, index: number): string {
  const record = asRecord(raw);
  const fields = fieldsOf(raw);
  for (const source of [record, fields]) {
    for (const key of [
      'id',
      'machineId',
      'machine_id',
      'assetId',
      'asset_id',
    ]) {
      const value = source[key];
      if (typeof value === 'string' && value.length > 0) return value;
      if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
      }
    }
  }
  return `asset-${index + 1}`;
}

function kindOf(raw: unknown): string {
  const record = asRecord(raw);
  if (typeof record['kind'] === 'string' && record['kind'].length > 0) {
    return record['kind'];
  }
  const fields = fieldsOf(raw);
  const value = fields['kind'] ?? fields['type'];
  return typeof value === 'string' ? value : '';
}

function isEmpty(value: AutomationScalar): boolean {
  if (typeof value === 'string') return value.trim().length === 0;
  if (typeof value === 'boolean') return !value;
  return false;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function display(key: string, value: AutomationScalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    return /cents$/i.test(key) ? money(value) : String(round(value));
  }
  return value;
}

function firstEntry(
  fields: AutomationFields,
  pattern: RegExp,
  used: ReadonlySet<string> = new Set(),
): [string, AutomationScalar] | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (used.has(key) || isEmpty(value) || !pattern.test(key)) continue;
    return [key, value];
  }
  return undefined;
}

function numberField(
  fields: AutomationFields,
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

function truthy(value: AutomationScalar): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  return /^(true|yes|on|1)$/i.test(value.trim());
}

export function automationChoices(
  records: readonly unknown[],
): AutomationChoice[] {
  const choices: AutomationChoice[] = [];
  records.forEach((raw, index) => {
    const kind = kindOf(raw);
    if (!AUTOMATION_KIND.test(kind)) return;
    const record = asRecord(raw);
    const fields = fieldsOf(raw);
    const label =
      typeof record['label'] === 'string'
        ? record['label']
        : typeof fields['label'] === 'string'
          ? fields['label']
          : undefined;
    choices.push({
      id: idOf(raw, index),
      kind,
      ...(label === undefined ? {} : { label }),
      fields,
    });
  });
  return choices;
}

export function automationPlan(
  asset: AutomationAsset | undefined,
): AutomationPlan {
  const lines: PlanLine[] = [];
  const warnings: string[] = [];
  if (asset === undefined) return { lines, warnings, ruleBound: false };

  const fields = fieldsOf(asset);
  const ruleHit = Object.entries(fields).find(([key]) => RULE_KEY.test(key));
  const ruleBound = ruleHit !== undefined && !isEmpty(ruleHit[1]);
  if (!ruleBound) warnings.push(UNBOUND_RULE);

  const used = new Set<string>();
  const push = (
    label: string,
    pattern: RegExp,
    format: (key: string, value: AutomationScalar) => string = display,
  ) => {
    const hit = firstEntry(fields, pattern, used);
    if (hit === undefined) return;
    used.add(hit[0]);
    lines.push({ label, value: format(...hit) });
  };

  push('Status', STATUS_KEY);
  push('Rule', RULE_KEY);
  push('Target', TARGET_KEY);
  push('Power kW', POWER_KEY, (key, value) =>
    typeof value === 'number' ? `${round(value)} kW` : display(key, value),
  );
  push('Upkeep', UPKEEP_KEY, (key, value) =>
    typeof value === 'number' ? money(value) : display(key, value),
  );
  push('Service due', SERVICE_KEY, (key, value) =>
    typeof value === 'number' && !NON_UPKEEP_NUMBER.test(key)
      ? `day ${round(value)}`
      : display(key, value),
  );
  push('Condition', CONDITION_KEY, (key, value) =>
    typeof value === 'number' ? `${round(value)}%` : display(key, value),
  );
  push('Backup', BACKUP_KEY);

  return { lines, warnings, ruleBound };
}

export function powerSummary(machines: readonly unknown[]): PowerSummary {
  let kw: number | undefined;
  let fuelL: number | undefined;
  let burn: number | undefined;
  for (const raw of machines) {
    const fields = fieldsOf(raw);
    for (const [key, value] of Object.entries(fields)) {
      if (typeof value !== 'number' || !Number.isFinite(value)) continue;
      if (/cents|cost|price/i.test(key)) continue;
      if (FUEL_KEY.test(key) && /capacity|max/i.test(key)) continue;
      if (FUEL_KEY.test(key) && BURN_KEY.test(key)) {
        burn = (burn ?? 0) + value;
      } else if (FUEL_KEY.test(key)) {
        fuelL = (fuelL ?? 0) + value;
      } else if (POWER_KEY.test(key)) {
        kw = (kw ?? 0) + value;
      } else if (BURN_KEY.test(key)) {
        burn = (burn ?? 0) + value;
      }
    }
  }
  const nightsLeft =
    fuelL === undefined || burn === undefined || burn <= 0
      ? undefined
      : fuelL / burn;
  return {
    ...(kw === undefined ? {} : { kw }),
    ...(fuelL === undefined ? {} : { fuelL }),
    ...(nightsLeft === undefined ? {} : { nightsLeft }),
  };
}

function queueOrder(left: ServiceQueueRow, right: ServiceQueueRow): number {
  const leftDays = left.daysLeft ?? Number.POSITIVE_INFINITY;
  const rightDays = right.daysLeft ?? Number.POSITIVE_INFINITY;
  if (leftDays !== rightDays) return leftDays - rightDays;
  const leftDue = left.serviceDueDay ?? Number.POSITIVE_INFINITY;
  const rightDue = right.serviceDueDay ?? Number.POSITIVE_INFINITY;
  if (leftDue !== rightDue) return leftDue - rightDue;
  return left.id.localeCompare(right.id);
}

export function serviceQueue(records: readonly unknown[]): ServiceQueueRow[] {
  const rows: ServiceQueueRow[] = [];
  records.forEach((raw, index) => {
    const fields = fieldsOf(raw);
    const serviceDueDay = numberField(fields, SERVICE_KEY, DAYS_LEFT_KEY);
    const daysLeft = numberField(fields, DAYS_LEFT_KEY);
    const feeCents = numberField(fields, FEE_KEY);
    const resaleCents = numberField(fields, RESALE_KEY);
    if (
      serviceDueDay === undefined &&
      daysLeft === undefined &&
      feeCents === undefined &&
      resaleCents === undefined
    ) {
      return;
    }
    rows.push({
      id: idOf(raw, index),
      ...(serviceDueDay === undefined ? {} : { serviceDueDay }),
      ...(daysLeft === undefined ? {} : { daysLeft }),
      ...(feeCents === undefined ? {} : { feeCents }),
      ...(resaleCents === undefined ? {} : { resaleCents }),
    });
  });
  return rows.sort(queueOrder);
}

export function backupAssets(records: readonly unknown[]): string[] {
  const ids = new Set<string>();
  records.forEach((raw, index) => {
    const fields = fieldsOf(raw);
    const backedUp = Object.entries(fields).some(
      ([key, value]) => BACKUP_KEY.test(key) && truthy(value),
    );
    if (backedUp) ids.add(idOf(raw, index));
  });
  return [...ids];
}
