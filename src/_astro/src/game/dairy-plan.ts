import { match } from 'ts-pattern';
import { asRecord } from './format';
import type { SaleGateBlock, SaleGateView } from './herd-plan';

// @lat: [[web-client#Web client#Game logic#Dairy plan]]
/**
 * Display bands for the bulk-tank temperature on the Dairy desk.
 *
 * DISPLAY ONLY: these bands exist to teach the cold-chain idea and now sit on
 * the engine's own marks (the engine treats <= 4 C as cooling OK and >= 9 C as
 * a full dump), so a "cool" reading is never already over the safe maximum.
 * The engine remains the authority for dump share, sale blocks and penalties;
 * never derive a gameplay outcome from these bands.
 */
export type TankBand = 'no-reading' | 'cool' | 'warm' | 'critical';

/** Teaching thresholds: at or below 4 C is cool, at or below 9 C is warm. */
export const TANK_BAND_COOL_MAX_C = 4;
export const TANK_BAND_WARM_MAX_C = 9;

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
  return match(band)
    .with('no-reading', () => 'No reading')
    .with('cool', () => 'Cool')
    .with('warm', () => 'Warm')
    .with('critical', () => 'Critical')
    .exhaustive();
}

/**
 * The engine's own bulk-tank marks in one line: cooling target, safe maximum
 * and full dump. Every number is a published field; undefined marks are left
 * out rather than filled with a UI guess.
 */
export function tankMarkText(
  row: Pick<DairyHerdRow, 'tankTargetC' | 'tankSafeMaxC' | 'tankFullDumpC'>,
): string | undefined {
  const marks: string[] = [];
  if (row.tankTargetC !== undefined) {
    marks.push(`target ${row.tankTargetC} °C`);
  }
  if (row.tankSafeMaxC !== undefined) {
    marks.push(`safe max ${row.tankSafeMaxC} °C`);
  }
  if (row.tankFullDumpC !== undefined) {
    marks.push(`full dump ${row.tankFullDumpC} °C`);
  }
  return marks.length === 0
    ? undefined
    : `Engine tank marks: ${marks.join(' · ')}.`;
}

/**
 * Where dumping starts and where it is total, from the engine marks. Absent
 * unless at least the safe maximum is published.
 */
export function dumpThresholdText(
  row: Pick<DairyHerdRow, 'tankSafeMaxC' | 'tankFullDumpC'>,
): string | undefined {
  const safe = row.tankSafeMaxC;
  const full = row.tankFullDumpC;
  if (safe !== undefined && full !== undefined) {
    return `Dump starts above ${safe} °C; full dump at ${full} °C.`;
  }
  if (safe !== undefined) return `Dump starts above ${safe} °C.`;
  if (full !== undefined) return `Full dump at ${full} °C.`;
  return undefined;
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
  /** Engine bulk-tank marks: cooling target, safe maximum and full dump. */
  readonly tankTargetC?: number;
  readonly tankSafeMaxC?: number;
  readonly tankFullDumpC?: number;
  readonly dumpShare?: number;
  readonly coolerWorking?: boolean;
  /** Bulk-tank cooling rate in degrees Celsius per tick, from the engine cooler. */
  readonly coolerCapacityCPerTick?: number;
  readonly calvingDueDay?: number;
  readonly calvingDueYearIndex?: number;
  readonly lactationDay?: number;
  /** Milking routine persisted on the herd, from the parlour crew readout. */
  readonly milkingsPerDay?: number;
  /** Today's milking blocks and whether each one was done or missed. */
  readonly milkingsDue?: number;
  readonly milkingsDone?: number;
  readonly milkingsMissed?: number;
  readonly productUnits?: number;
  readonly withdrawal?: DairyWithdrawal;
  readonly healthPct?: number;
  readonly standstill?: {
    readonly daysRemaining: number;
    readonly quarantined: boolean;
  };
  /** Somatic cell count from the parlour crew readout; null means unmeasured. */
  readonly scc?: number | null;
  /** Active mastitis cases in the herd, from the parlour crew readout. */
  readonly mastitisCases?: number;
  readonly qualifiedCrew?: number;
  /** The parlour's next enabling tool for this herd. */
  readonly nextStep?: string;
  /** Milk components from the last test; absent until the herd is tested. */
  readonly milk?: {
    readonly fatPct?: number;
    readonly proteinPct?: number;
    readonly testedYearIndex?: number;
    readonly testedDay?: number;
  };
  /**
   * Dairy milk hold as the observation dates it. Absent means the observation
   * did not publish the field; a present inactive hold is a real clear.
   */
  readonly milkHold?: {
    readonly active: boolean;
    readonly untilTick: number | null;
    readonly remainingTicks?: number;
    readonly daysRemaining?: number;
  };
  /** Grade the quality desk published for this herd's milk. */
  readonly milkGrade?: string | null;
  /** Engine component-grade multiplier behind the milk grade, when published. */
  readonly milkGradeMultiplier?: number;
  /** Yield multiplier the engine applies for missed milking sessions. */
  readonly missedMilkingFactor?: number;
  /**
   * Engine SCC settlement discount factor (1 = no discount) from the quality
   * readout. Absent when the observation publishes no SCC.
   */
  readonly sccDiscountFactor?: number;
}

export type SccBand = 'clean' | 'elevated' | 'mastitis' | 'reject';

/** SCC bands mirroring MILK_SCC_THRESHOLDS (values are thousands of cells/mL). */
export const SCC_BAND_ELEVATED_MAX = 200;
export const SCC_BAND_MASTITIS_MAX = 250;
export const SCC_BAND_REJECT_MAX = 750;

/**
 * Display band for a herd somatic cell count. The engine's own thresholds are
 * mirrored so a "clean" reading is never already flagged; the engine remains
 * the authority for price adjustments and rejection.
 */
export function sccBand(scc: number | null | undefined): SccBand | undefined {
  if (scc === undefined || scc === null || !Number.isFinite(scc)) {
    return undefined;
  }
  if (scc >= SCC_BAND_REJECT_MAX) return 'reject';
  if (scc >= SCC_BAND_MASTITIS_MAX) return 'mastitis';
  if (scc > SCC_BAND_ELEVATED_MAX) return 'elevated';
  return 'clean';
}

/** Human label for an SCC band, so meaning is never carried by color alone. */
export function sccBandLabel(band: SccBand): string {
  return match(band)
    .with('clean', () => 'Clean')
    .with('elevated', () => 'Elevated')
    .with('mastitis', () => 'Mastitis range')
    .with('reject', () => 'Reject range')
    .exhaustive();
}

/** Display milestones mirrored from the engine's calibrated lactation. */
export const LACTATION_CYCLE_DAYS = 305;
export const LACTATION_DRY_OFF_DAY = 245;
export const LACTATION_DRY_PERIOD_DAYS = 60;

export type LactationPhase = 'fresh' | 'mid' | 'late' | 'dry';

export interface LactationCalendar {
  readonly day: number;
  readonly phase: LactationPhase;
  /** Days until the engine's dry-off point; absent once the herd is dry. */
  readonly daysToDryOff?: number;
  /** Progress through the 305-day cycle, clamped to 0..100. */
  readonly progressPct: number;
}

/**
 * Where a herd sits in the 305-day lactation cycle. Display guidance only:
 * the engine owns dry-off and calving outcomes; a missing day yields undefined.
 */
export function lactationCalendar(
  lactationDay: number | undefined,
): LactationCalendar | undefined {
  if (
    lactationDay === undefined ||
    !Number.isFinite(lactationDay) ||
    lactationDay < 0
  ) {
    return undefined;
  }
  const day = Math.floor(lactationDay);
  const phase: LactationPhase =
    day >= LACTATION_DRY_OFF_DAY
      ? 'dry'
      : day < 100
        ? 'fresh'
        : day < 200
          ? 'mid'
          : 'late';
  return {
    day,
    phase,
    ...(day >= LACTATION_DRY_OFF_DAY
      ? {}
      : { daysToDryOff: LACTATION_DRY_OFF_DAY - day }),
    progressPct: Math.min(100, Math.round((day / LACTATION_CYCLE_DAYS) * 100)),
  };
}

/** Human label for a lactation phase. */
export function lactationPhaseLabel(phase: LactationPhase): string {
  return match(phase)
    .with('fresh', () => 'Fresh')
    .with('mid', () => 'Mid-lactation')
    .with('late', () => 'Late-lactation')
    .with('dry', () => 'Dry period')
    .exhaustive();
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
  parlourCrew: readonly unknown[] = [],
  qualityRows: readonly unknown[] = [],
): readonly DairyHerdRow[] {
  const crewByHerd = new Map<string, Record<string, unknown>>();
  for (const raw of parlourCrew) {
    const crew = asRecord(raw);
    const herdId = asText(crew['herdId']);
    if (herdId !== undefined) crewByHerd.set(herdId, crew);
  }
  const qualityByHerd = new Map<string, Record<string, unknown>>();
  for (const raw of qualityRows) {
    const qualityRow = asRecord(raw);
    const herdId = asText(qualityRow['herdId']);
    if (herdId !== undefined) qualityByHerd.set(herdId, qualityRow);
  }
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
    const tankTargetC = asNumber(herd['tankTargetC']);
    const tankSafeMaxC = asNumber(herd['tankSafeMaxC']);
    const tankFullDumpC = asNumber(herd['tankFullDumpC']);
    const calvingDue = asRecord(herd['calvingDue']);
    const head = asNumber(herd['head']);
    const dumpShare = asNumber(herd['dumpShare']);
    const coolerWorking = asBoolean(herd['coolerWorking']);
    const coolerCapacityCPerTick = asNumber(herd['coolerCapacityCPerTick']);
    const calvingDueDay = asNumber(calvingDue['dueDay']);
    const calvingDueYearIndex = asNumber(calvingDue['dueYearIndex']);
    const lactationDay = asNumber(herd['lactationDay']);
    const productUnits = asNumber(herd['productUnits']);
    const withdrawal = withdrawalOf(herd['withdrawal']);
    const healthPct = asNumber(herd['healthPct']);
    const standstillRecord = asRecord(herd['standstill']);
    const standstillDays = asNumber(standstillRecord['daysRemaining']);
    const standstillQuarantined = standstillRecord['quarantined'] === true;
    const parlour = crewByHerd.get(id);
    const sccRaw = parlour?.['scc'];
    const scc =
      typeof sccRaw === 'number' ? sccRaw : sccRaw === null ? null : undefined;
    const qualifiedCrew = asNumber(parlour?.['qualifiedCrew']);
    const mastitisCases = asNumber(parlour?.['mastitisCases']);
    const milkingsPerDay =
      asNumber(herd['milkingsPerDay']) ?? asNumber(parlour?.['milkingsDue']);
    const milkingsDue = asNumber(parlour?.['milkingsDue']);
    const milkingsDone = asNumber(parlour?.['milkingsDone']);
    const milkingsMissed = asNumber(parlour?.['milkingsMissed']);
    const nextStep = asText(parlour?.['enablingTool']);
    const milkRecord = asRecord(herd['milk']);
    const fatPct = asNumber(milkRecord['fatPct']);
    const proteinPct = asNumber(milkRecord['proteinPct']);
    const testedYearIndex = asNumber(milkRecord['testedYearIndex']);
    const testedDay = asNumber(milkRecord['testedDay']);
    const milk =
      fatPct === undefined &&
      proteinPct === undefined &&
      testedYearIndex === undefined &&
      testedDay === undefined
        ? undefined
        : {
            ...(fatPct === undefined ? {} : { fatPct }),
            ...(proteinPct === undefined ? {} : { proteinPct }),
            ...(testedYearIndex === undefined ? {} : { testedYearIndex }),
            ...(testedDay === undefined ? {} : { testedDay }),
          };
    const holdRecord = asRecord(herd['milkHold']);
    const holdUntil = holdRecord['untilTick'];
    const holdRemainingTicks = asNumber(holdRecord['remainingTicks']);
    const holdDaysRemaining = asNumber(holdRecord['daysRemaining']);
    const qualityRow = qualityByHerd.get(id);
    const milkGradeRaw = qualityRow?.['milkGrade'];
    const milkGradeRecord = asRecord(milkGradeRaw);
    const milkGrade =
      typeof milkGradeRaw === 'string'
        ? milkGradeRaw
        : milkGradeRaw === null
          ? null
          : typeof milkGradeRecord['grade'] === 'string'
            ? milkGradeRecord['grade']
            : undefined;
    const milkGradeMultiplierRaw = milkGradeRecord['multiplier'];
    const milkGradeMultiplier =
      typeof milkGradeMultiplierRaw === 'number' &&
      Number.isFinite(milkGradeMultiplierRaw)
        ? milkGradeMultiplierRaw
        : undefined;
    const missedFactorRaw = qualityRow?.['missedMilkingFactor'];
    const missedMilkingFactor =
      typeof missedFactorRaw === 'number' && Number.isFinite(missedFactorRaw)
        ? missedFactorRaw
        : undefined;
    const sccDiscountRaw = qualityRow?.['sccDiscountFactor'];
    const sccDiscountFactor =
      typeof sccDiscountRaw === 'number' && Number.isFinite(sccDiscountRaw)
        ? sccDiscountRaw
        : undefined;
    const milkHold =
      Object.keys(holdRecord).length === 0
        ? undefined
        : {
            active: holdRecord['active'] === true,
            untilTick: typeof holdUntil === 'number' ? holdUntil : null,
            ...(holdRemainingTicks === undefined
              ? {}
              : { remainingTicks: holdRemainingTicks }),
            ...(holdDaysRemaining === undefined
              ? {}
              : { daysRemaining: holdDaysRemaining }),
          };
    rows.push({
      id,
      ...(species === undefined ? {} : { species }),
      ...(head === undefined ? {} : { head }),
      ...(tankTempC === undefined ? {} : { tankTempC }),
      tankBand: tankBand(tankTempC),
      ...(tankTargetC === undefined ? {} : { tankTargetC }),
      ...(tankSafeMaxC === undefined ? {} : { tankSafeMaxC }),
      ...(tankFullDumpC === undefined ? {} : { tankFullDumpC }),
      ...(dumpShare === undefined ? {} : { dumpShare }),
      ...(coolerWorking === undefined ? {} : { coolerWorking }),
      ...(coolerCapacityCPerTick === undefined
        ? {}
        : { coolerCapacityCPerTick }),
      ...(calvingDueDay === undefined ? {} : { calvingDueDay }),
      ...(calvingDueYearIndex === undefined ? {} : { calvingDueYearIndex }),
      ...(lactationDay === undefined ? {} : { lactationDay }),
      ...(milkingsPerDay === undefined ? {} : { milkingsPerDay }),
      ...(milkingsDue === undefined ? {} : { milkingsDue }),
      ...(milkingsDone === undefined ? {} : { milkingsDone }),
      ...(milkingsMissed === undefined ? {} : { milkingsMissed }),
      ...(productUnits === undefined ? {} : { productUnits }),
      ...(withdrawal === undefined ? {} : { withdrawal }),
      ...(healthPct === undefined ? {} : { healthPct }),
      ...(standstillDays === undefined && !standstillQuarantined
        ? {}
        : {
            standstill: {
              daysRemaining: standstillDays ?? 0,
              quarantined: standstillQuarantined,
            },
          }),
      ...(scc === undefined ? {} : { scc }),
      ...(mastitisCases === undefined ? {} : { mastitisCases }),
      ...(qualifiedCrew === undefined ? {} : { qualifiedCrew }),
      ...(nextStep === undefined ? {} : { nextStep }),
      ...(milk === undefined ? {} : { milk }),
      ...(milkHold === undefined ? {} : { milkHold }),
      ...(milkGrade === undefined ? {} : { milkGrade }),
      ...(milkGradeMultiplier === undefined ? {} : { milkGradeMultiplier }),
      ...(missedMilkingFactor === undefined ? {} : { missedMilkingFactor }),
      ...(sccDiscountFactor === undefined ? {} : { sccDiscountFactor }),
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

function withdrawalDetail(
  withdrawal: DairyWithdrawal | undefined,
): string | undefined {
  if (withdrawal === undefined) return undefined;
  const parts: string[] = [];
  if (withdrawal.product !== undefined) parts.push(withdrawal.product);
  if (withdrawal.daysRemaining !== undefined) {
    parts.push(`${withdrawal.daysRemaining} day(s) left`);
  } else if (withdrawal.ticksRemaining !== undefined) {
    parts.push(`${withdrawal.ticksRemaining} tick(s) left`);
  }
  return parts.length === 0 ? undefined : parts.join(' · ');
}

/**
 * Ordered sale gate for a milk sale, in the engine's check order: movement
 * standstill, quarantine, treatment withdrawal, milk hold, cold chain, buyer
 * test. Every row is a published herd field; a check the herd observation
 * does not carry is `not-published` with the reason, never a green pass.
 */
export function milkSaleGate(row: DairyHerdRow): SaleGateView {
  const standstill = row.standstill;
  const blocks: SaleGateBlock[] = [
    standstill !== undefined && standstill.daysRemaining > 0
      ? {
          id: 'standstill',
          label: 'Movement standstill',
          status: 'blocked',
          detail: `${standstill.daysRemaining} day(s) remaining.`,
          daysRemaining: standstill.daysRemaining,
          remedy: 'manage_livestock action:standstill_status',
        }
      : { id: 'standstill', label: 'Movement standstill', status: 'open' },
    standstill?.quarantined === true
      ? {
          id: 'quarantine',
          label: 'Quarantine',
          status: 'blocked',
          detail: 'The herd is under a disease quarantine.',
          remedy: 'manage_livestock action:standstill_status',
        }
      : { id: 'quarantine', label: 'Quarantine', status: 'open' },
    withdrawalActive(row.withdrawal)
      ? {
          id: 'withdrawal',
          label: 'Treatment withdrawal',
          status: 'blocked',
          ...(withdrawalDetail(row.withdrawal) === undefined
            ? {}
            : { detail: withdrawalDetail(row.withdrawal) }),
        }
      : { id: 'withdrawal', label: 'Treatment withdrawal', status: 'open' },
    row.milkHold === undefined
      ? {
          id: 'milk-hold',
          label: 'Milk hold',
          status: 'not-published',
          detail:
            'The herd observation carries no milk-hold readout for this herd; a milk sale returns MILK_HOLD while one is active.',
        }
      : row.milkHold.active
        ? {
            id: 'milk-hold',
            label: 'Milk hold',
            status: 'blocked',
            detail: `Post-report milk hold${
              row.milkHold.daysRemaining === undefined
                ? ' is active; days remaining not published'
                : `: ${row.milkHold.daysRemaining} day(s) left`
            }.`,
            ...(row.milkHold.daysRemaining === undefined
              ? {}
              : { daysRemaining: row.milkHold.daysRemaining }),
            remedy: 'get_dairy_status',
          }
        : { id: 'milk-hold', label: 'Milk hold', status: 'open' },
    match({ coolerWorking: row.coolerWorking, band: row.tankBand })
      .with(
        { coolerWorking: false },
        (): SaleGateBlock => ({
          id: 'cold-chain',
          label: 'Cold chain',
          status: 'blocked',
          detail:
            'The bulk-tank cooler is down; milk cannot be held at temperature.',
          remedy: 'manage_dairy',
        }),
      )
      .with(
        { band: 'critical' },
        (): SaleGateBlock => ({
          id: 'cold-chain',
          label: 'Cold chain',
          status: 'warn',
          detail: `Bulk tank ${row.tankTempC ?? '?'} °C is above the safe maximum; the engine may dump milk.`,
          remedy: 'manage_dairy',
        }),
      )
      .with(
        { band: 'warm' },
        (): SaleGateBlock => ({
          id: 'cold-chain',
          label: 'Cold chain',
          status: 'warn',
          detail: `Bulk tank ${row.tankTempC ?? '?'} °C is above the cooling target.`,
          remedy: 'manage_dairy',
        }),
      )
      .with(
        { band: 'no-reading' },
        (): SaleGateBlock => ({
          id: 'cold-chain',
          label: 'Cold chain',
          status: 'not-published',
          detail:
            'No bulk-tank temperature is reported for this herd; the cooler and dump share are the only cold-chain truth on the row.',
        }),
      )
      .otherwise(
        (): SaleGateBlock => ({
          id: 'cold-chain',
          label: 'Cold chain',
          status: 'open',
          detail: `Bulk tank ${row.tankTempC ?? '?'} °C.`,
        }),
      ),
    row.scc === undefined || row.scc === null
      ? {
          id: 'scc',
          label: 'Somatic cell count',
          status: 'not-published',
          detail:
            'No SCC reading is reported for this herd; the engine rejects milk at 750k cells/mL (SCC_REJECTED).',
        }
      : sccBand(row.scc) === 'reject'
        ? {
            id: 'scc',
            label: 'Somatic cell count',
            status: 'blocked',
            detail: `${row.scc}k cells/mL is at or above the 750k reject limit; the engine returns SCC_REJECTED.`,
            remedy: 'milk_test',
          }
        : sccBand(row.scc) === 'elevated' || sccBand(row.scc) === 'mastitis'
          ? {
              id: 'scc',
              label: 'Somatic cell count',
              status: 'warn',
              detail: `${row.scc}k cells/mL is above the 200k elevated band; the engine still buys it at a discount.`,
            }
          : {
              id: 'scc',
              label: 'Somatic cell count',
              status: 'open',
              detail: `${row.scc}k cells/mL, below the 200k elevated band.`,
            },
    row.dumpShare === undefined
      ? {
          id: 'dump-share',
          label: 'Dump share',
          status: 'not-published',
          detail:
            'No dump share is reported for this herd; the engine refuses DUMPED at 100%.',
        }
      : row.dumpShare >= 1
        ? {
            id: 'dump-share',
            label: 'Dump share',
            status: 'blocked',
            detail:
              'The whole load is being dumped; the engine refuses DUMPED.',
            remedy: 'manage_livestock',
          }
        : row.dumpShare > 0
          ? {
              id: 'dump-share',
              label: 'Dump share',
              status: 'warn',
              detail: `${Math.round(row.dumpShare * 100)}% of the load is dumped; the engine prices the remainder.`,
            }
          : {
              id: 'dump-share',
              label: 'Dump share',
              status: 'open',
              detail: 'No milk is being discarded.',
            },
    {
      id: 'buyer-test',
      label: 'Buyer residue test',
      status: 'not-published',
      detail:
        'Residue and antibiotic screens run at settlement; the sale response reports the outcome.',
    },
  ];
  return {
    blocked: blocks.some((block) => block.status === 'blocked'),
    blocks,
  };
}

/** Today's milking blocks as the parlour crew readout counts them. */
export interface MilkingSchedule {
  readonly due: number;
  readonly done: number;
  readonly missed: number;
  readonly pending: number;
}

/**
 * A day strip for the milking blocks: done, missed and still pending. Every
 * count is a published parlour field; a schedule is absent until the due count
 * is reported, never synthesised from the routine.
 */
export function milkingSchedule(
  row: Pick<DairyHerdRow, 'milkingsDue' | 'milkingsDone' | 'milkingsMissed'>,
): MilkingSchedule | undefined {
  const due = row.milkingsDue;
  if (due === undefined || !Number.isFinite(due) || due < 0) return undefined;
  const done = Math.min(due, Math.max(0, row.milkingsDone ?? 0));
  const missed = Math.min(due - done, Math.max(0, row.milkingsMissed ?? 0));
  return {
    due,
    done,
    missed,
    pending: Math.max(0, due - done - missed),
  };
}

/**
 * The consequence line for a missed milking, naming the published yield
 * multiplier and the mastitis risk. Absent when no block was missed.
 */
export function missedMilkingNote(
  row: Pick<
    DairyHerdRow,
    'milkingsMissed' | 'missedMilkingFactor' | 'mastitisCases'
  >,
): string | undefined {
  if (row.milkingsMissed === undefined || row.milkingsMissed <= 0) {
    return undefined;
  }
  const parts = [
    `Missed ${row.milkingsMissed} milking${row.milkingsMissed === 1 ? '' : 's'} today.`,
  ];
  if (row.missedMilkingFactor !== undefined) {
    parts.push(
      `Yield runs at ×${Math.round(row.missedMilkingFactor * 100) / 100} until the next good block.`,
    );
  }
  parts.push('Mastitis pressure rises with every miss.');
  return parts.join(' ');
}
