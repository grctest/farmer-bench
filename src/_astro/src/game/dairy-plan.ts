import { asRecord } from './format';

/**
 * Display bands for the bulk-tank temperature on the Dairy desk.
 *
 * DISPLAY ONLY: these bands exist to teach the cold-chain idea and are
 * deliberately wider than the engine's own limits (the engine treats <= 4 C
 * as cooling OK and >= 9 C as a full dump). The engine remains the authority
 * for dump share, sale blocks and penalties; never derive a gameplay outcome
 * from these bands.
 */
export type TankBand = 'no-reading' | 'cool' | 'warm' | 'critical';

/** Teaching thresholds: at or below 4.5 C is cool, at or below 10 C is warm. */
export const TANK_BAND_COOL_MAX_C = 4.5;
export const TANK_BAND_WARM_MAX_C = 10;

/**
 * Display band for a tank temperature. A missing or non-finite reading is
 * `no-reading`; it is never treated as 0 C.
 */
export function tankBand(tempC: number | undefined): TankBand {
  if (tempC === undefined || !Number.isFinite(tempC)) return 'no-reading';
  if (tempC <= TANK_BAND_COOL_MAX_C) return 'cool';
  if (tempC <= TANK_BAND_WARM_MAX_C) return 'warm';
  return 'critical';
}

/** Human label for a band, so meaning is never carried by color alone. */
export function tankBandLabel(band: TankBand): string {
  switch (band) {
    case 'no-reading':
      return 'No reading';
    case 'cool':
      return 'Cool';
    case 'warm':
      return 'Warm';
    case 'critical':
      return 'Critical';
  }
}

/** Withdrawal clock as the herd observation reports it. */
export interface DairyWithdrawal {
  readonly ticksRemaining?: number;
  readonly daysRemaining?: number;
  readonly blocked?: boolean;
  readonly product?: string;
}

/** True when a reported withdrawal clock is still holding milk or sales. */
export function withdrawalActive(
  withdrawal: DairyWithdrawal | undefined,
): boolean {
  if (withdrawal === undefined) return false;
  if (withdrawal.blocked === true) return true;
  if (withdrawal.daysRemaining !== undefined && withdrawal.daysRemaining > 0) {
    return true;
  }
  if (
    withdrawal.ticksRemaining !== undefined &&
    withdrawal.ticksRemaining > 0
  ) {
    return true;
  }
  return false;
}

/**
 * One dairy-capable herd as read from the observation. Every field mirrors a
 * source field; a field the observation does not carry stays undefined (never
 * zero), so the desk can say "not reported" instead of inventing a value.
 */
export interface DairyHerdRow {
  readonly id: string;
  readonly species?: string;
  readonly head?: number;
  readonly tankTempC?: number;
  readonly tankBand: TankBand;
  readonly dumpShare?: number;
  readonly coolerWorking?: boolean;
  readonly calvingDueDay?: number;
  readonly calvingDueYearIndex?: number;
  readonly lactationDay?: number;
  readonly productUnits?: number;
  readonly withdrawal?: DairyWithdrawal;
  readonly healthPct?: number;
}

export interface MilkSummary {
  readonly herdCount: number;
  /** Sum of every reported productUnits; absent when none was reported. */
  readonly totalProductUnits?: number;
  readonly productUnitsHerdIds: readonly string[];
  readonly dumpingHerdIds: readonly string[];
  readonly coolerDownHerdIds: readonly string[];
  readonly withdrawalHerdIds: readonly string[];
}

const DAIRY_SPECIES = /dairy|cow/i;
const NON_DAIRY_CATTLE = /beef|feedlot|calf/i;
const DAIRY_KEY =
  /^(tankTempC|dumpShare|coolerWorking|coolerCapacityCPerTick|lactationDay|calvingDue|milkingsPerDay|scc|mastitisCases)$|dairy|milk|udder|mastitis|parlour|bulk.?tank/i;

function asNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function asBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function asText(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function withdrawalOf(value: unknown): DairyWithdrawal | undefined {
  const record = asRecord(value);
  const ticksRemaining = asNumber(record['ticksRemaining']);
  const daysRemaining = asNumber(record['daysRemaining']);
  const blocked = asBoolean(record['blocked']);
  const product = asText(record['product']);
  if (
    ticksRemaining === undefined &&
    daysRemaining === undefined &&
    blocked === undefined &&
    product === undefined
  ) {
    return undefined;
  }
  return {
    ...(ticksRemaining === undefined ? {} : { ticksRemaining }),
    ...(daysRemaining === undefined ? {} : { daysRemaining }),
    ...(blocked === undefined ? {} : { blocked }),
    ...(product === undefined ? {} : { product }),
  };
}

/**
 * Dairy-capable herds from a raw herds observation, in observation order.
 *
 * A herd is dairy-capable when its species/kind mentions dairy or cow (beef,
 * calf and feedlot cattle are excluded) or when it carries a dairy-ish field
 * (tank, cooler, lactation, calving, SCC, mastitis, udder, parlour). Plain
 * `productUnits` alone is not enough: every producing herd reports it (eggs,
 * wool, ...). Herds without a string id are skipped because there is nothing
 * stable to key the desk on.
 */
export function dairyHerdRows(
  herds: readonly unknown[],
): readonly DairyHerdRow[] {
  const rows: DairyHerdRow[] = [];
  for (const raw of herds) {
    const herd = asRecord(raw);
    const id = asText(herd['id']) ?? asText(herd['herdId']);
    if (id === undefined) continue;
    const species =
      asText(herd['speciesId']) ??
      asText(herd['species']) ??
      asText(herd['kind']) ??
      asText(herd['type']);
    const dairyCapable =
      (species !== undefined &&
        DAIRY_SPECIES.test(species) &&
        !NON_DAIRY_CATTLE.test(species)) ||
      Object.keys(herd).some((key) => DAIRY_KEY.test(key));
    if (!dairyCapable) continue;
    const tankTempC = asNumber(herd['tankTempC']);
    const calvingDue = asRecord(herd['calvingDue']);
    const head = asNumber(herd['head']);
    const dumpShare = asNumber(herd['dumpShare']);
    const coolerWorking = asBoolean(herd['coolerWorking']);
    const calvingDueDay = asNumber(calvingDue['dueDay']);
    const calvingDueYearIndex = asNumber(calvingDue['dueYearIndex']);
    const lactationDay = asNumber(herd['lactationDay']);
    const productUnits = asNumber(herd['productUnits']);
    const withdrawal = withdrawalOf(herd['withdrawal']);
    const healthPct = asNumber(herd['healthPct']);
    rows.push({
      id,
      ...(species === undefined ? {} : { species }),
      ...(head === undefined ? {} : { head }),
      ...(tankTempC === undefined ? {} : { tankTempC }),
      tankBand: tankBand(tankTempC),
      ...(dumpShare === undefined ? {} : { dumpShare }),
      ...(coolerWorking === undefined ? {} : { coolerWorking }),
      ...(calvingDueDay === undefined ? {} : { calvingDueDay }),
      ...(calvingDueYearIndex === undefined ? {} : { calvingDueYearIndex }),
      ...(lactationDay === undefined ? {} : { lactationDay }),
      ...(productUnits === undefined ? {} : { productUnits }),
      ...(withdrawal === undefined ? {} : { withdrawal }),
      ...(healthPct === undefined ? {} : { healthPct }),
    });
  }
  return rows;
}

/**
 * Milk-room totals across rows. Each bucket lists the herd ids that
 * contribute, and only reported values are summed: no herd reporting product
 * units yields no total rather than a zero, and a dump share of exactly 0 is
 * not "dumping". No milk price is invented here; the observation carries none.
 */
export function milkSummary(rows: readonly DairyHerdRow[]): MilkSummary {
  let units = 0;
  const productUnitsHerdIds: string[] = [];
  const dumpingHerdIds: string[] = [];
  const coolerDownHerdIds: string[] = [];
  const withdrawalHerdIds: string[] = [];
  for (const row of rows) {
    if (row.productUnits !== undefined) {
      units += row.productUnits;
      productUnitsHerdIds.push(row.id);
    }
    if (row.dumpShare !== undefined && row.dumpShare > 0) {
      dumpingHerdIds.push(row.id);
    }
    if (row.coolerWorking === false) coolerDownHerdIds.push(row.id);
    if (withdrawalActive(row.withdrawal)) withdrawalHerdIds.push(row.id);
  }
  return {
    herdCount: rows.length,
    ...(productUnitsHerdIds.length === 0
      ? {}
      : { totalProductUnits: Math.round(units * 100) / 100 }),
    productUnitsHerdIds,
    dumpingHerdIds,
    coolerDownHerdIds,
    withdrawalHerdIds,
  };
}
