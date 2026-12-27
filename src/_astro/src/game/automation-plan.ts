import { sort } from 'remeda';
import { money } from '@/lib/format';
import { asRecord } from './format';
import type { PlanLine } from './season-plan';

// @lat: [[web-client#Web client#Game logic#Automation plan]]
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
  /** Player-facing asset name when the record publishes one. */
  readonly label?: string;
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

function labelOf(raw: unknown): string | undefined {
  const record = asRecord(raw);
  const label = record['label'];
  if (typeof label === 'string' && label.length > 0) return label;
  const fieldLabel = fieldsOf(raw)['label'];
  return typeof fieldLabel === 'string' && fieldLabel.length > 0
    ? fieldLabel
    : undefined;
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
  /** Authoritative rule-bound state from the automation slice, when it has one. */
  ruleBoundOverride?: boolean,
): AutomationPlan {
  const lines: PlanLine[] = [];
  const warnings: string[] = [];
  if (asset === undefined) return { lines, warnings, ruleBound: false };

  const fields = fieldsOf(asset);
  const ruleHit = Object.entries(fields).find(([key]) => RULE_KEY.test(key));
  const ruleBound =
    ruleBoundOverride ?? (ruleHit !== undefined && !isEmpty(ruleHit[1]));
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
      ...(labelOf(raw) === undefined ? {} : { label: labelOf(raw) }),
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

export type AutomationLogOutcome = 'delivered' | 'no-op' | 'power' | 'notice';

/** One automation-related engine notice, as the nightly farm log reads it. */
export interface AutomationLogEntry {
  readonly id: string;
  readonly day: number;
  readonly code: string;
  readonly message: string;
  readonly outcome: AutomationLogOutcome;
  /** Plain-language verdict; a no-op never reads as applied work. */
  readonly outcomeLabel: string;
  readonly enablingTool?: string;
  /** Automation asset the notice came from, parsed from the engine notice id. */
  readonly assetId?: string;
}

/** Codes that report a deliberate no-op rather than real work. */
const AUTOMATION_NO_OP_CODES: ReadonlySet<string> = new Set([
  'AUTOMATION_NO_FEED',
  'AUTOMATION_NO_HERD',
  'AUTOMATION_NO_PIVOT',
  'AUTOMATION_NO_CASH',
  'AUTOMATION_NO_DRYER',
  'AUTOMATION_NO_DRYER_FUEL',
  'AUTOMATION_DRYER_UNSERVICED',
]);

const AUTOMATION_POWER_CODES: ReadonlySet<string> = new Set([
  'POWER_UNAVAILABLE',
  'IRRIGATION_POWER_UNAVAILABLE',
  'GRID_DOWN',
  'GENERATOR_LOW_RESERVE',
]);

const AUTOMATION_DELIVERED_CODES: ReadonlySet<string> = new Set([
  'AUTOMATION_FEED_DELIVERED',
  'AUTOMATION_EGGS_COLLECTED',
  'AUTOMATION_MILKING_DONE',
  'AUTOMATION_SCRAPING_DONE',
  'AUTOMATION_VENTILATION_DONE',
  'AUTOMATION_IRRIGATION_TUNED',
  'AUTOMATION_GRAIN_DRIED',
  'AUTOMATION_GENERATOR_READY',
  'AUTOMATION_SECURITY_MONITORED',
]);

const AUTOMATION_NOTICE_CODE =
  /^(AUTOMATION_|POWER_UNAVAILABLE|IRRIGATION_POWER_UNAVAILABLE|GRID_|GENERATOR_)/;

const OUTCOME_LABELS: Readonly<Record<AutomationLogOutcome, string>> = {
  delivered: 'Delivered',
  'no-op': 'No-op',
  power: 'No power',
  notice: 'Notice',
};

/**
 * Filters engine notices down to the automation, power and generator log and
 * labels each with its outcome. The message is the engine's own wording, so a
 * missed run keeps its exact reason; nothing is rewritten to sound applied.
 */
export function automationLogEntries(
  notices: readonly unknown[],
): AutomationLogEntry[] {
  const entries: AutomationLogEntry[] = [];
  notices.forEach((raw, index) => {
    const record = asRecord(raw);
    const code = record['code'];
    if (typeof code !== 'string' || !AUTOMATION_NOTICE_CODE.test(code)) return;
    const day = record['day'];
    if (typeof day !== 'number' || !Number.isFinite(day)) return;
    const outcome: AutomationLogOutcome = AUTOMATION_NO_OP_CODES.has(code)
      ? 'no-op'
      : AUTOMATION_POWER_CODES.has(code)
        ? 'power'
        : AUTOMATION_DELIVERED_CODES.has(code)
          ? 'delivered'
          : 'notice';
    const enablingTool = record['enablingTool'];
    const noticeId = record['id'];
    const assetId =
      typeof noticeId === 'string' && noticeId.startsWith('NOTICE-AUTO-EFFECT-')
        ? (() => {
            const rest = noticeId.slice('NOTICE-AUTO-EFFECT-'.length);
            const marker = `-${code}`;
            const at = rest.indexOf(marker);
            return at > 0 ? rest.slice(0, at) : undefined;
          })()
        : typeof record['assetId'] === 'string'
          ? record['assetId']
          : undefined;
    entries.push({
      id:
        typeof noticeId === 'string'
          ? noticeId
          : `${code}-${String(day)}-${index}`,
      day,
      code,
      message:
        typeof record['message'] === 'string' && record['message'].length > 0
          ? record['message']
          : code,
      outcome,
      outcomeLabel: OUTCOME_LABELS[outcome],
      ...(typeof enablingTool === 'string' && enablingTool.length > 0
        ? { enablingTool }
        : {}),
      ...(assetId === undefined ? {} : { assetId }),
    });
  });
  return sort(
    entries,
    (left, right) => right.day - left.day || left.id.localeCompare(right.id),
  );
}

/** One installed automation asset as the status slice publishes it. */
export interface AutomationAssetCard {
  readonly assetId: string;
  readonly kind: string;
  readonly label: string;
  readonly conditionPct: number;
  readonly serviceDue: boolean;
  readonly wornOut: boolean;
  readonly serviceCostCents?: number;
  readonly serviceDueDay?: number;
  readonly powerKw?: number;
  /** True when the asset's rated draw is met; absent when not published. */
  readonly powered?: boolean;
  readonly ruleKind?: string;
  readonly ruleBound: boolean;
  readonly targetId?: string;
  readonly hoursSavedPerDay?: number;
  readonly hoursStillRequiredPerDay?: number;
  readonly milkingEffect?: string;
  readonly lastRunApplied?: boolean;
  readonly lastRunReason?: string;
  readonly enablingTool?: string;
}

/** One automation rule's outcome from the last Night pass. */
export interface AutomationNightExecution {
  readonly ruleId: string;
  readonly kind: string;
  readonly applied: boolean;
  readonly reason?: string;
}

/** One standing Night rule as the observation publishes it. */
export interface AutomationRuleRow {
  readonly ruleId: string;
  readonly kind: string;
  readonly enabled: boolean;
  readonly fieldId?: string;
  readonly herdId?: string;
  readonly assetId?: string;
  readonly triggerPct?: number;
  readonly amount?: number;
  readonly createdYearIndex?: number;
  readonly createdDay?: number;
}

/** One schedulable rule kind with its plain-language summary and rules. */
export interface RuleCatalogEntry {
  readonly kind: string;
  readonly summary: string;
  readonly rules: readonly AutomationRuleRow[];
  readonly enabledCount: number;
}

/** Installed automation as one bounded slice from the observation. */
export interface AutomationStatusSlice {
  readonly assets: readonly AutomationAssetCard[];
  readonly totalLoadKw?: number;
  readonly backupCapacityKw?: number;
  readonly loadWithinBackup?: boolean;
  readonly hoursSavedPerDay?: number;
  readonly hoursStillRequiredPerDay?: number;
  readonly maxAssets?: number;
  /** Per-kind purchase gates and running costs, before an install is refused. */
  readonly catalog?: readonly AutomationCatalogRow[];
  readonly lastNightDay?: number;
  /** Per-rule outcomes of the last Night pass, bounded. */
  readonly lastNightExecutions?: readonly AutomationNightExecution[];
  /** Standing rules, bounded; `ruleCount` is the truthful total. */
  readonly rules?: readonly AutomationRuleRow[];
  readonly ruleCount?: number;
  /** Schedulable rule kinds the Night tick can execute. */
  readonly ruleKinds?: readonly string[];
}

/** One automation asset kind's published purchase gates and costs. */
export interface AutomationCatalogRow {
  readonly kind: string;
  readonly label: string;
  readonly capitalCents: number;
  readonly annualMaintenanceCents: number;
  readonly powerKw: number;
  readonly hoursSavedPerDay: number;
  readonly hoursStillRequiredPerDay: number;
  readonly minScale?: number;
  readonly scaleBasis?: 'head' | 'acres';
  readonly ruleKind: string;
  readonly targetSpeciesIds?: readonly string[];
  readonly needsPivot?: boolean;
}

function fieldNumber(
  record: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

/**
 * Reads `desks.infrastructure.automation`: the installed assets with condition,
 * rule binding, rated load, labour effect and last Night outcome. Malformed
 * rows are dropped; absent fields stay absent.
 */
export function automationStatusSlice(raw: unknown): AutomationStatusSlice {
  const record = asRecord(raw);
  const assetsRaw = Array.isArray(record['assets']) ? record['assets'] : [];
  const assets = assetsRaw.flatMap((entry): AutomationAssetCard[] => {
    const asset = asRecord(entry);
    const assetId = asset['assetId'];
    const conditionPct = fieldNumber(asset, 'conditionPct');
    if (
      typeof assetId !== 'string' ||
      assetId.length === 0 ||
      conditionPct === undefined
    ) {
      return [];
    }
    const kind = asset['kind'];
    const label = asset['label'];
    const serviceCostCents = fieldNumber(asset, 'serviceCostCents');
    const serviceDueDay = fieldNumber(asset, 'serviceDueDay');
    const powerKw = fieldNumber(asset, 'powerKw');
    const ruleKind = asset['ruleKind'];
    const targetId = asset['linkedId'];
    const hoursSavedPerDay = fieldNumber(asset, 'hoursSavedPerDay');
    const hoursStillRequiredPerDay = fieldNumber(
      asset,
      'hoursStillRequiredPerDay',
    );
    const enablingTool = asset['enablingTool'];
    const lastRun = asRecord(asset['lastRun']);
    const applied = lastRun['applied'];
    const reason = lastRun['reason'];
    return [
      {
        assetId,
        kind: typeof kind === 'string' ? kind : 'asset',
        label:
          typeof label === 'string' && label.length > 0
            ? label
            : typeof kind === 'string'
              ? kind
              : assetId,
        conditionPct: Math.max(0, Math.min(100, conditionPct)),
        serviceDue: asset['serviceDue'] === true,
        wornOut: asset['wornOut'] === true,
        ...(serviceCostCents === undefined ? {} : { serviceCostCents }),
        ...(serviceDueDay === undefined ? {} : { serviceDueDay }),
        ...(powerKw === undefined ? {} : { powerKw }),
        ...(typeof asset['powered'] === 'boolean'
          ? { powered: asset['powered'] }
          : {}),
        ...(typeof ruleKind === 'string' && ruleKind.length > 0
          ? { ruleKind }
          : {}),
        ruleBound: asset['ruleBound'] === true,
        ...(typeof targetId === 'string' && targetId.length > 0
          ? { targetId }
          : {}),
        ...(hoursSavedPerDay === undefined ? {} : { hoursSavedPerDay }),
        ...(hoursStillRequiredPerDay === undefined
          ? {}
          : { hoursStillRequiredPerDay }),
        ...(typeof asset['milkingEffect'] === 'string' &&
        asset['milkingEffect'].length > 0
          ? { milkingEffect: asset['milkingEffect'] }
          : {}),
        ...(typeof applied === 'boolean' ? { lastRunApplied: applied } : {}),
        ...(typeof reason === 'string' && reason.length > 0
          ? { lastRunReason: reason }
          : {}),
        ...(typeof enablingTool === 'string' && enablingTool.length > 0
          ? { enablingTool }
          : {}),
      },
    ];
  });
  const totalLoadKw = fieldNumber(record, 'totalLoadKw');
  const backupCapacityKw = fieldNumber(record, 'backupCapacityKw');
  const labour = asRecord(record['labour']);
  const hoursSavedPerDay = fieldNumber(labour, 'hoursSavedPerDay');
  const hoursStillRequiredPerDay = fieldNumber(
    labour,
    'hoursStillRequiredPerDay',
  );
  const maxAssets = fieldNumber(record, 'maxAssets');
  const catalog = (Array.isArray(record['catalog']) ? record['catalog'] : [])
    .slice(0, 40)
    .flatMap((entry): AutomationCatalogRow[] => {
      const row = asRecord(entry);
      const kind = row['kind'];
      if (typeof kind !== 'string' || kind.length === 0) return [];
      const label = row['label'];
      const scaleBasis = row['scaleBasis'];
      const targetSpeciesIds = Array.isArray(row['targetSpeciesIds'])
        ? row['targetSpeciesIds'].filter(
            (id): id is string => typeof id === 'string' && id.length > 0,
          )
        : [];
      const minScale = fieldNumber(row, 'minScale');
      return [
        {
          kind,
          label: typeof label === 'string' && label.length > 0 ? label : kind,
          capitalCents: fieldNumber(row, 'capitalCents') ?? 0,
          annualMaintenanceCents:
            fieldNumber(row, 'annualMaintenanceCents') ?? 0,
          powerKw: fieldNumber(row, 'powerKw') ?? 0,
          hoursSavedPerDay: fieldNumber(row, 'hoursSavedPerDay') ?? 0,
          hoursStillRequiredPerDay:
            fieldNumber(row, 'hoursStillRequiredPerDay') ?? 0,
          ...(minScale === undefined ? {} : { minScale }),
          ...(scaleBasis === 'head' || scaleBasis === 'acres'
            ? { scaleBasis }
            : {}),
          ruleKind: typeof row['ruleKind'] === 'string' ? row['ruleKind'] : '',
          ...(targetSpeciesIds.length === 0 ? {} : { targetSpeciesIds }),
          ...(row['needsPivot'] === true ? { needsPivot: true } : {}),
        },
      ];
    });
  const lastNight = asRecord(record['lastNight']);
  const lastNightDay = fieldNumber(lastNight, 'day');
  const lastNightExecutions = (
    Array.isArray(lastNight['executions']) ? lastNight['executions'] : []
  )
    .slice(0, 20)
    .flatMap((entry): AutomationNightExecution[] => {
      const execution = asRecord(entry);
      const ruleId = execution['ruleId'];
      const kind = execution['kind'];
      if (typeof ruleId !== 'string' || ruleId.length === 0) return [];
      const reason = execution['reason'];
      return [
        {
          ruleId,
          kind: typeof kind === 'string' && kind.length > 0 ? kind : 'rule',
          applied: execution['applied'] === true,
          ...(typeof reason === 'string' && reason.length > 0
            ? { reason }
            : {}),
        },
      ];
    });
  const rules = (Array.isArray(record['rules']) ? record['rules'] : [])
    .slice(0, 50)
    .flatMap((entry): AutomationRuleRow[] => {
      const rule = asRecord(entry);
      const ruleId = rule['ruleId'];
      const kind = rule['kind'];
      if (typeof ruleId !== 'string' || ruleId.length === 0) return [];
      if (typeof kind !== 'string' || kind.length === 0) return [];
      const fieldId = rule['fieldId'];
      const herdId = rule['herdId'];
      const assetId = rule['assetId'];
      const triggerPct = fieldNumber(rule, 'triggerPct');
      const amount = fieldNumber(rule, 'amount');
      const createdYearIndex = fieldNumber(rule, 'createdYearIndex');
      const createdDay = fieldNumber(rule, 'createdDay');
      return [
        {
          ruleId,
          kind,
          enabled: rule['enabled'] === true,
          ...(typeof fieldId === 'string' && fieldId.length > 0
            ? { fieldId }
            : {}),
          ...(typeof herdId === 'string' && herdId.length > 0
            ? { herdId }
            : {}),
          ...(typeof assetId === 'string' && assetId.length > 0
            ? { assetId }
            : {}),
          ...(triggerPct === undefined ? {} : { triggerPct }),
          ...(amount === undefined ? {} : { amount }),
          ...(createdYearIndex === undefined ? {} : { createdYearIndex }),
          ...(createdDay === undefined ? {} : { createdDay }),
        },
      ];
    });
  const ruleCount = fieldNumber(record, 'ruleCount');
  const ruleKinds = (
    Array.isArray(record['ruleKinds']) ? record['ruleKinds'] : []
  ).filter(
    (kind): kind is string => typeof kind === 'string' && kind.length > 0,
  );
  const loadWithinBackup = record['loadWithinBackup'];
  return {
    assets,
    ...(totalLoadKw === undefined ? {} : { totalLoadKw }),
    ...(backupCapacityKw === undefined ? {} : { backupCapacityKw }),
    ...(typeof loadWithinBackup === 'boolean' ? { loadWithinBackup } : {}),
    ...(hoursSavedPerDay === undefined ? {} : { hoursSavedPerDay }),
    ...(hoursStillRequiredPerDay === undefined
      ? {}
      : { hoursStillRequiredPerDay }),
    ...(maxAssets === undefined ? {} : { maxAssets }),
    ...(catalog.length === 0 ? {} : { catalog }),
    ...(lastNightDay === undefined ? {} : { lastNightDay }),
    ...(lastNightExecutions.length === 0 ? {} : { lastNightExecutions }),
    ...(rules.length === 0 ? {} : { rules }),
    ...(ruleCount === undefined ? {} : { ruleCount }),
    ...(ruleKinds.length === 0 ? {} : { ruleKinds }),
  };
}

/**
 * Joins the engine's schedulable rule kinds with the standing rules bound to
 * each, so the catalogue lists exactly the kinds the Night tick can execute -
 * never a client-side list. A kind with no rule is still shown, unbound.
 */
export function ruleCatalogue(
  slice: AutomationStatusSlice,
): RuleCatalogEntry[] {
  const rules = slice.rules ?? [];
  return (slice.ruleKinds ?? []).map((kind) => {
    const matching = rules.filter((rule) => rule.kind === kind);
    return {
      kind,
      summary: ruleSummary(kind),
      rules: matching,
      enabledCount: matching.filter((rule) => rule.enabled).length,
    };
  });
}

/**
 * Prefill for editing one standing rule: the id and kind it was stored under
 * plus every target and bounded value the engine published, so `set_automation`
 * replaces that rule instead of creating a second one. Keys the rule does not
 * carry are omitted rather than sent as empty strings.
 */
export function ruleEditPrefill(
  rule: AutomationRuleRow,
): Record<string, unknown> {
  return {
    ruleId: rule.ruleId,
    ruleType: rule.kind,
    ...(rule.fieldId === undefined ? {} : { fieldId: rule.fieldId }),
    ...(rule.herdId === undefined ? {} : { herdId: rule.herdId }),
    ...(rule.assetId === undefined ? {} : { assetId: rule.assetId }),
    ...(rule.triggerPct === undefined ? {} : { triggerPct: rule.triggerPct }),
    ...(rule.amount === undefined ? {} : { amount: rule.amount }),
  };
}

const RULE_SUMMARIES: Readonly<Record<string, string>> = {
  irrigation_timer:
    'Runs the bound field irrigation when the soil-moisture trigger is met, applying the bounded millimetre amount.',
  frost_heater:
    'Turns on frost protection for the bound site when a frost is forecast.',
  auto_feeder:
    'Delivers daily feed to the bound herd from inventory. With no herd or no feed it does nothing and says why.',
  security:
    'Runs the overnight security pass. The camera effect is notice-only and does not itself reduce theft.',
  overnight_work_continuation:
    'Keeps a bound work order running through the Night for the bounded number of hours.',
  set_milking:
    'Runs the milking pass for the bound dairy herd. The milker stamps the day; it creates no milk by itself.',
};

/**
 * One plain-language paragraph for a rule kind. Unknown kinds say so rather
 * than borrowing another rule's meaning.
 */
export function ruleSummary(ruleKind: string | undefined): string {
  if (ruleKind === undefined) return 'No rule kind is published.';
  return (
    RULE_SUMMARIES[ruleKind] ??
    `No plain-language summary is published for the ${ruleKind} rule.`
  );
}
