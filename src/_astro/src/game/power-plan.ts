import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Power plan]]
type Scalar = string | number | boolean;
type Fields = Readonly<Record<string, Scalar>>;

const POWER_KEY = /power|kw|kilowatt/i;
const NON_POWER_NUMBER = /cents|cost|price|pct|percent|hours?|rate/i;
const FUEL_KEY = /fuel|diesel|gasoline|petrol/i;
const FUEL_EXCLUDE =
  /capacity|max|burn|consumption|per.?night|draw|cents|cost|price|pct|percent|hours?/i;
const CAPACITY_KEY = /capacity|max|size/i;
const WINTER_KEY = /winter.?diesel/i;
const BACKUP_KEY = /backup|standby|transfer.?switch|auto.?transfer/i;
const STATUS_KEY = /status|state/i;
const POWER_ASSET_KIND =
  /generator|power|electric|fuel|diesel|pump|solar|battery|transfer|energy|outage|grid/i;
const ALERT_KIND =
  /alert|notice|event|warning|incident|inbox|message|outage|failure|issue/i;
const POWER_ALERT_TEXT = /power|outage|generator|fuel|electric/i;
const HIGH_SEVERITY = /^(high|critical|severe|urgent)$/i;

/** Fuel reserve below which the outage risk is raised. */
export const LOW_FUEL_PCT = 25;

export interface PowerAsset {
  readonly id: string;
  readonly label?: string;
  readonly kind: string;
  readonly kw?: number;
  readonly fuelL?: number;
  readonly fuelCapacityL?: number;
  readonly winterDiesel?: boolean;
  readonly status?: string;
  readonly backup?: boolean;
}

export interface PowerSummary {
  readonly totalKw?: number;
  readonly fuelL?: number;
  readonly fuelPct?: number;
  readonly backupCount: number;
}

export interface PowerAlert {
  readonly id: string;
  readonly code?: string;
  readonly message: string;
  readonly severity?: string;
}

export type OutageRisk = 'ok' | 'watch' | 'risk';

/**
 * One automation asset the power gate paused. Mirrors the engine's
 * `PausedAutomationAsset` projection; nothing is added client-side.
 */
export interface PausedAutomation {
  readonly assetId: string;
  readonly kind: string;
  readonly loadKw: number;
}

/**
 * The observation's authoritative power seam (`desks.infrastructure.power`).
 * Every numeric field is present only when the engine published it.
 */
export interface PowerSeamReadout {
  readonly gridUp: boolean;
  readonly cause?: string;
  readonly outageDaysRemaining: number;
  readonly generatorFuelL: number;
  /** Rated standby capacity; undefined when the seam does not carry it. */
  readonly generatorKw?: number;
  /** Automatic transfer switch state; undefined when not published. */
  readonly autoTransfer?: boolean;
  readonly installedAutomationLoadKw: number;
  /** Reserve hours at the reported load; undefined when not published. */
  readonly generatorReserveHours?: number;
  /** Estimate only: reserve hours divided by 24. A published zero stays 0. */
  readonly nightsLeft?: number;
  /** True when the estimate is under the engine's two-night reserve. */
  readonly lowReserve: boolean;
  readonly pausedAutomation: readonly PausedAutomation[];
  readonly pausedAutomationIds: readonly string[];
}

/** Engine low-reserve tick; mirrors `GENERATOR_LOW_RESERVE_NIGHTS`. */
export const GENERATOR_LOW_RESERVE_NIGHTS = 2;

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function pausedAutomationOf(value: unknown): PausedAutomation[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    const record = asRecord(entry);
    const assetId = record['assetId'];
    if (typeof assetId !== 'string' || assetId.length === 0) return [];
    const kind = record['kind'];
    const loadKw = finiteNumber(record['loadKw']);
    return [
      {
        assetId,
        kind: typeof kind === 'string' ? kind : 'asset',
        loadKw: loadKw ?? 0,
      },
    ];
  });
}

/**
 * Reads the power seam into the card's display shape. Returns undefined when
 * the observation carries no seam (or no grid truth), so the card prints
 * `Not published` instead of inferring an outage from machine fields.
 */
export function powerSeamReadout(raw: unknown): PowerSeamReadout | undefined {
  const record = asRecord(raw);
  if (typeof record['gridUp'] !== 'boolean') return undefined;
  const outageDaysRemaining = finiteNumber(record['outageDaysRemaining']) ?? 0;
  const generatorFuelL = finiteNumber(record['generatorFuelL']) ?? 0;
  const generatorKw = finiteNumber(record['generatorKw']);
  const autoTransfer =
    typeof record['autoTransfer'] === 'boolean'
      ? record['autoTransfer']
      : undefined;
  const installedAutomationLoadKw =
    finiteNumber(record['installedAutomationLoadKw']) ?? 0;
  const generatorReserveHours = finiteNumber(
    record['generatorReserveHours'],
  );
  const nightsLeft =
    generatorReserveHours === undefined
      ? undefined
      : round(generatorReserveHours / 24, 1);
  const pausedAutomation = pausedAutomationOf(record['pausedAutomation']);
  const cause = record['cause'];
  return {
    gridUp: record['gridUp'],
    ...(typeof cause === 'string' && cause.length > 0 ? { cause } : {}),
    outageDaysRemaining,
    generatorFuelL,
    ...(generatorKw === undefined ? {} : { generatorKw }),
    ...(autoTransfer === undefined ? {} : { autoTransfer }),
    installedAutomationLoadKw,
    ...(generatorReserveHours === undefined
      ? {}
      : { generatorReserveHours }),
    ...(nightsLeft === undefined ? {} : { nightsLeft }),
    lowReserve:
      nightsLeft !== undefined && nightsLeft < GENERATOR_LOW_RESERVE_NIGHTS,
    pausedAutomation,
    pausedAutomationIds: pausedAutomation.map((asset) => asset.assetId),
  };
}

function scalarFields(value: unknown): Record<string, Scalar> {
  const out: Record<string, Scalar> = {};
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

function fieldsOf(raw: unknown): Fields {
  const record = asRecord(raw);
  return { ...scalarFields(record), ...scalarFields(record['fields']) };
}

function idOf(raw: unknown, index: number, prefix: string): string {
  const record = asRecord(raw);
  const fields = fieldsOf(raw);
  for (const source of [record, fields]) {
    for (const key of [
      'id',
      'machineId',
      'machine_id',
      'assetId',
      'asset_id',
      'generatorId',
    ]) {
      const value = source[key];
      if (typeof value === 'string' && value.length > 0) return value;
      if (typeof value === 'number' && Number.isFinite(value)) {
        return String(value);
      }
    }
  }
  return `${prefix}-${index + 1}`;
}

function kindOf(raw: unknown): string {
  const record = asRecord(raw);
  const fields = fieldsOf(raw);
  for (const key of ['kind', 'type', 'assetKind']) {
    const inner = fields[key];
    if (typeof inner === 'string' && inner.length > 0) return inner;
  }
  return typeof record['kind'] === 'string' && record['kind'].length > 0
    ? record['kind']
    : '';
}

function numberField(
  fields: Fields,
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

function textField(fields: Fields, pattern: RegExp): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (
      typeof value === 'string' &&
      value.trim().length > 0 &&
      pattern.test(key)
    ) {
      return value;
    }
  }
  return undefined;
}

function truthy(value: Scalar): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  return /^(true|yes|on|1)$/i.test(value.trim());
}

function fuelCapacityOf(fields: Fields): number | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (!CAPACITY_KEY.test(key)) continue;
    if (!FUEL_KEY.test(key) && !/^tank/i.test(key)) continue;
    return value;
  }
  return undefined;
}

function winterDieselOf(fields: Fields): boolean | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (WINTER_KEY.test(key) && truthy(value)) return true;
  }
  return undefined;
}

function backupOf(fields: Fields): boolean | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (BACKUP_KEY.test(key) && truthy(value)) return true;
  }
  return undefined;
}

function statusOf(fields: Fields): string | undefined {
  const text = textField(fields, STATUS_KEY);
  if (text !== undefined) return text;
  for (const [key, value] of Object.entries(fields)) {
    if (!truthy(value)) continue;
    if (/out.?of.?service/i.test(key)) return 'out of service';
    if (/fail|breakdown|broken|grounded/i.test(key)) return 'failed';
  }
  return undefined;
}

function rowOf(raw: unknown, index: number, prefix: string): PowerAsset {
  const fields = fieldsOf(raw);
  const kw = numberField(fields, POWER_KEY, NON_POWER_NUMBER);
  const fuelL = numberField(fields, FUEL_KEY, FUEL_EXCLUDE);
  const fuelCapacityL = fuelCapacityOf(fields);
  const winterDiesel = winterDieselOf(fields);
  const status = statusOf(fields);
  const backup = backupOf(fields);
  const label = textField(fields, /^(name|label|title)$/i);
  return {
    id: idOf(raw, index, prefix),
    ...(label === undefined ? {} : { label }),
    kind: kindOf(raw) || prefix,
    ...(kw === undefined ? {} : { kw }),
    ...(fuelL === undefined ? {} : { fuelL }),
    ...(fuelCapacityL === undefined ? {} : { fuelCapacityL }),
    ...(winterDiesel === undefined ? {} : { winterDiesel }),
    ...(status === undefined ? {} : { status }),
    ...(backup === undefined ? {} : { backup }),
  };
}

function hasPowerFields(row: PowerAsset): boolean {
  return (
    row.kw !== undefined ||
    row.fuelL !== undefined ||
    row.fuelCapacityL !== undefined ||
    row.winterDiesel === true ||
    row.backup === true
  );
}

function round(value: number, places = 2): number {
  const scale = 10 ** places;
  return Math.round(value * scale) / scale;
}

/**
 * Power-relevant rows for the machine fleet and the entity record feed. A row
 * is kept only when it reports power, fuel, tank capacity, winter diesel or a
 * backup/standby switch, or when its kind is a power asset (generator, pump,
 * transfer switch). Absent fields stay absent; nothing is defaulted.
 */
export function powerAssets(
  machines: readonly unknown[],
  records: readonly unknown[] = [],
): PowerAsset[] {
  const rows = new Map<string, PowerAsset>();
  const put = (row: PowerAsset) => {
    const existing = rows.get(row.id);
    rows.set(row.id, existing === undefined ? row : { ...row, ...existing });
  };
  machines.forEach((raw, index) => {
    const row = rowOf(raw, index, 'machine');
    if (hasPowerFields(row)) put(row);
  });
  records.forEach((raw, index) => {
    const row = rowOf(raw, index, 'asset');
    if (hasPowerFields(row) || POWER_ASSET_KIND.test(row.kind)) put(row);
  });
  return [...rows.values()];
}

/**
 * Installed kW, fuel on hand and backup count. Fuel percentage is only
 * computed when both fuel and tank capacity are reported (and capacity is
 * positive); it is an estimate, not a measurement.
 */
export function powerSummary(assets: readonly PowerAsset[]): PowerSummary {
  let kw: number | undefined;
  let fuelL: number | undefined;
  let capacityL: number | undefined;
  let backupCount = 0;
  for (const asset of assets) {
    if (asset.kw !== undefined) kw = (kw ?? 0) + asset.kw;
    if (asset.fuelL !== undefined) fuelL = (fuelL ?? 0) + asset.fuelL;
    if (asset.fuelCapacityL !== undefined) {
      capacityL = (capacityL ?? 0) + asset.fuelCapacityL;
    }
    if (asset.backup === true) backupCount += 1;
  }
  const fuelPct =
    fuelL === undefined || capacityL === undefined || capacityL <= 0
      ? undefined
      : round((fuelL / capacityL) * 100, 1);
  return {
    ...(kw === undefined ? {} : { totalKw: round(kw) }),
    ...(fuelL === undefined ? {} : { fuelL: round(fuelL) }),
    ...(fuelPct === undefined ? {} : { fuelPct }),
    backupCount,
  };
}

/** Ids whose record reports a true backup, standby or transfer-switch field. */
export function backupBadges(records: readonly unknown[]): string[] {
  const ids = new Set<string>();
  records.forEach((raw, index) => {
    if (backupOf(fieldsOf(raw)) === true) ids.add(idOf(raw, index, 'asset'));
  });
  return [...ids];
}

/**
 * Alert-like records (alert, notice, event, outage…) whose id, label, message
 * or fields mention power, outage, generator, fuel or electricity.
 */
export function powerAlerts(records: readonly unknown[]): PowerAlert[] {
  const out: PowerAlert[] = [];
  records.forEach((raw, index) => {
    const record = asRecord(raw);
    const outerKind = typeof record['kind'] === 'string' ? record['kind'] : '';
    if (!ALERT_KIND.test(outerKind)) return;
    const fields = fieldsOf(raw);
    const id = idOf(raw, index, 'alert');
    const label =
      textField(fields, /label|title/i) ??
      (typeof record['label'] === 'string' ? record['label'] : undefined);
    const message =
      textField(fields, /message|summary|text|detail|description/i) ??
      label ??
      id;
    const hay = [
      outerKind,
      id,
      label ?? '',
      message,
      ...Object.values(fields).filter(
        (value): value is string => typeof value === 'string',
      ),
    ].join(' ');
    if (!POWER_ALERT_TEXT.test(hay)) return;
    const code = textField(fields, /code/i);
    const severity = textField(fields, /severity|priority|level/i);
    out.push({
      id,
      ...(code === undefined ? {} : { code }),
      message,
      ...(severity === undefined ? {} : { severity }),
    });
  });
  return out;
}

/**
 * Outage band from present signals only: a high-severity alert is a risk; a
 * fuel reserve under a quarter or missing backup while power assets report
 * load/fuel is a watch; otherwise ok.
 */
export function outageRisk(
  summary: PowerSummary,
  alerts: readonly PowerAlert[],
): OutageRisk {
  const highAlert = alerts.some(
    (alert) =>
      alert.severity !== undefined && HIGH_SEVERITY.test(alert.severity.trim()),
  );
  if (highAlert) return 'risk';
  const fuelPct = summary.fuelPct;
  if (fuelPct !== undefined && fuelPct < LOW_FUEL_PCT) return 'watch';
  const hasAssets =
    summary.totalKw !== undefined || summary.fuelL !== undefined;
  if (hasAssets && summary.backupCount === 0) return 'watch';
  return 'ok';
}
