import { firstBy, isDefined, isString, meanBy, sortBy, sumBy } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type { TurnContext } from '@/api/types.ts';
import { asRecord } from './format';
import { type HealthBand, healthBand } from './view-model';

// @lat: [[web-client#Web client#Game logic#Apiary plan]]
export type HiveTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface BloomWindow {
  readonly startDay: number;
  readonly endDay: number;
  readonly active: boolean;
}

export interface NectarWindowReadout {
  readonly bloomActive: boolean;
  readonly cutBlackoutUntilDay: number | null;
  readonly basis?: string;
}

export interface DriftGeometryReadout {
  readonly placement: string | null;
  readonly nearestTargetDistanceKm: number | null;
  readonly exposureFactor: number;
  readonly windMs?: number;
  readonly windDirectionDeg?: number;
  readonly basis?: string;
}

export interface MiteDynamicsReadout {
  readonly accumulatedMiteGrowth?: number;
  readonly predictedThresholdDay: number | null;
  readonly treatmentWindowOpen: boolean;
  readonly withdrawalUntilTick: number | null;
  /** Tick the mite treatment behind the withdrawal began. */
  readonly treatmentStartedAtTick?: number;
}

export interface HoldCountdownReadout {
  readonly holdUntilTick: number | null;
  readonly ticksRemaining: number | null;
}

export interface ApiaryHive {
  readonly colonyId: string;
  readonly healthPct?: number;
  readonly healthBand?: HealthBand;
  readonly population?: number;
  readonly honeyKg?: number;
  readonly miteLevel?: number;
  readonly varroaSeasonFactor?: number;
  readonly queenStatus?: string;
  readonly feedEtaTicks?: number;
  readonly withdrawalActive: boolean;
  readonly buyerStanding?: string;
  readonly placement?: string;
  readonly inBloom: boolean;
  /** True when an active pollination contract rents this colony onto a block. */
  readonly rentedForPollination?: boolean;
  readonly contractId?: string;
  readonly contractStatus?: string;
  readonly contractDirection?: string | null;
  readonly feeCentsPerHive?: number;
  readonly settlementCents?: number;
  readonly settlementKind?: string;
  readonly settlementNote?: string;
  readonly feeFactor?: number;
  readonly feePosted?: boolean;
  readonly feeDepositCents?: number;
  readonly depositAppliedCents?: number;
  readonly settlementRiskFactor?: number;
  readonly fulfilledColonies?: number;
  readonly colonyCount?: number;
  readonly requiredHives?: number;
  readonly requiredHivesPerAcre?: number;
  readonly contractEndDay?: number;
  readonly coverageShortfall?: number;
  readonly pollinationDelivered?: boolean;
  readonly contractDaysRemaining?: number;
  readonly contractSettlementDue?: boolean;
  readonly contractSettlementNotice?: string;
  /** Field this colony is credited to, when an apiary seam exists. */
  readonly creditedBlockId?: string | null;
  readonly forageIndex?: number;
  readonly forageGates?: ForageGateFactors;
  readonly waterL?: number;
  readonly waterStressed: boolean;
  readonly waterCapacityL?: number;
  readonly waterDrawLPerDay?: number;
  readonly waterCoverDays?: number;
  readonly waterHaulCostCents?: number;
  readonly smokeTaintPct?: number;
  readonly sitingHazardFactor?: number;
  readonly driftExposureFactor?: number;
  readonly storedGrade?: string;
  readonly storageLossPct?: number;
  readonly storageTempC?: number;
  readonly storageHumidityPct?: number;
  readonly winterRisk?: string;
  readonly splitReady: boolean;
  readonly splitBlockers: readonly string[];
  readonly starvationTicks?: number;
  readonly syrupReserveKg?: number;
  readonly winterFeedDeficitKg?: number;
  readonly springSurvivors?: number;
  readonly bloomOverlapDays?: number;
  readonly deliveryBasis?: string;
  readonly settlementRisk?: string;
  readonly hold?: HoldCountdownReadout;
  readonly taintGrade?: string | null;
  readonly mite?: MiteDynamicsReadout;
  readonly nectarWindow?: NectarWindowReadout;
  readonly drift?: DriftGeometryReadout;
  readonly bloomCalendar: readonly BloomWindow[];
}

export interface HiveNeed {
  readonly id: string;
  readonly label: string;
  readonly tone: HiveTone;
  readonly rank: number;
}

export interface ApiarySummary {
  readonly hives: number;
  readonly inBloom: number;
  readonly honeyKg: number;
  readonly withdrawals: number;
  readonly waterStressed: number;
  readonly needsAttention: number;
  readonly winterHighRisk: number;
  readonly forageMeanPct?: number;
}

export interface FieldBloomRow {
  readonly fieldId: string;
  readonly cropId?: string;
  readonly bloomActive: boolean;
  readonly cutBlackoutUntilDay: number | null;
  readonly blackoutDaysLeft?: number;
  readonly basis?: string;
}

export interface ForageWeather {
  readonly tMaxC?: number;
  readonly tMinC?: number;
  readonly windMs?: number;
  readonly precipMm?: number;
  readonly relativeHumidityPct?: number;
  readonly smokeIndex?: number;
}

/** Per-gate terms behind the engine forage index (all 0..1 multipliers). */
export interface ForageGateFactors {
  readonly temperature: number;
  readonly wind: number;
  readonly rain: number;
  readonly frost: number;
  readonly bloom: number;
  readonly smoke: number;
  readonly drought: number;
  readonly grounded: boolean;
}

export interface ForageGateRow {
  readonly gate: string;
  readonly label: string;
  readonly factor: number;
  readonly pct: number;
  readonly limiting: boolean;
}

const FORAGE_GATE_LABELS: Readonly<Record<string, string>> = {
  temperature: 'Temperature',
  wind: 'Wind',
  rain: 'Rain',
  frost: 'Frost',
  bloom: 'Bloom',
  smoke: 'Smoke',
  drought: 'Drought',
};

/**
 * Readable per-gate rows for the published forage index. Ordering follows the
 * engine field order so the same weather yields the same table.
 */
export function forageGateRows(gates: ForageGateFactors): ForageGateRow[] {
  const entries: readonly (readonly [string, number])[] = [
    ['temperature', gates.temperature],
    ['wind', gates.wind],
    ['rain', gates.rain],
    ['frost', gates.frost],
    ['bloom', gates.bloom],
    ['smoke', gates.smoke],
    ['drought', gates.drought],
  ];
  const lowest = gates.grounded
    ? undefined
    : entries
        .filter(([, factor]) => Number.isFinite(factor))
        .reduce<number | undefined>(
          (min, [, factor]) =>
            min === undefined || factor < min ? factor : min,
          undefined,
        );
  return entries
    .filter(([, factor]) => Number.isFinite(factor))
    .map(([gate, factor]) => ({
      gate,
      label: FORAGE_GATE_LABELS[gate] ?? gate,
      factor,
      pct: Math.round(factor * 100),
      limiting: lowest !== undefined && factor === lowest,
    }));
}

/** Names the gate that decides today's forage index, when one is published. */
export function forageDecidingGate(
  gates: ForageGateFactors,
): string | undefined {
  if (gates.grounded) return 'driving rain grounds foragers';
  const limiting = forageGateRows(gates).find((row) => row.limiting);
  return limiting === undefined
    ? undefined
    : `${limiting.label} (×${limiting.pct}%)`;
}

export interface PollinationRow {
  readonly colonyId: string;
  readonly bloomOverlapDays?: number;
  readonly deliveryBasis?: string;
  readonly settlementRisk?: string;
  readonly contractId?: string;
  readonly contractStatus?: string;
  readonly contractDirection?: string | null;
  readonly feeCentsPerHive?: number;
  readonly settlementCents?: number;
  readonly settlementKind?: string;
  readonly settlementNote?: string;
  readonly feeFactor?: number;
  readonly feePosted?: boolean;
  readonly requiredHives?: number;
  readonly requiredHivesPerAcre?: number;
  readonly contractEndDay?: number;
  readonly coverageShortfall?: number;
  readonly contractDaysRemaining?: number;
  readonly contractSettlementDue?: boolean;
  readonly contractSettlementNotice?: string;
}

export const TICKS_PER_DAY = 4;

const RANK: Readonly<Record<HiveTone, number>> = {
  danger: 3,
  warning: 2,
  info: 1,
  success: 0,
  muted: 0,
};

function num(record: UnknownRecord, key: string): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function str(record: UnknownRecord, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function bool(record: UnknownRecord, key: string): boolean {
  return record[key] === true;
}

function records(value: unknown): UnknownRecord[] {
  return Array.isArray(value)
    ? value
        .filter((entry) => typeof entry === 'object' && entry !== null)
        .map((entry) => entry as UnknownRecord)
    : [];
}

function hiveRows(source: unknown): UnknownRecord[] {
  if (Array.isArray(source)) return records(source);
  const record = asRecord(source);
  for (const key of ['hives', 'colonies', 'apiary']) {
    const rows = records(record[key]);
    if (rows.length > 0) return rows;
  }
  return [];
}

function bloomWindowsOf(record: UnknownRecord): BloomWindow[] {
  return records(record['bloomCalendar']).flatMap((entry) => {
    const startDay = num(entry, 'startDay');
    const endDay = num(entry, 'endDay');
    if (startDay === undefined || endDay === undefined) return [];
    return [{ startDay, endDay, active: bool(entry, 'active') }];
  });
}

function nectarWindowOf(
  record: UnknownRecord,
): NectarWindowReadout | undefined {
  const raw = asRecord(record['nectarWindow']);
  if (Object.keys(raw).length === 0) return undefined;
  const until = num(raw, 'cutBlackoutUntilDay');
  return {
    bloomActive: bool(raw, 'bloomActive'),
    cutBlackoutUntilDay: until ?? null,
    ...(str(raw, 'basis') === undefined ? {} : { basis: str(raw, 'basis') }),
  };
}

function driftOf(record: UnknownRecord): DriftGeometryReadout | undefined {
  const raw = asRecord(record['driftGeometry']);
  if (Object.keys(raw).length === 0) return undefined;
  const placement = str(raw, 'placement');
  const nearest = num(raw, 'nearestTargetDistanceKm');
  return {
    placement: placement ?? null,
    nearestTargetDistanceKm: nearest ?? null,
    exposureFactor: num(raw, 'exposureFactor') ?? 1,
    ...(num(raw, 'windMs') === undefined ? {} : { windMs: num(raw, 'windMs') }),
    ...(num(raw, 'windDirectionDeg') === undefined
      ? {}
      : { windDirectionDeg: num(raw, 'windDirectionDeg') }),
    ...(str(raw, 'basis') === undefined ? {} : { basis: str(raw, 'basis') }),
  };
}

function miteOf(record: UnknownRecord): MiteDynamicsReadout | undefined {
  const raw = asRecord(record['miteDynamics']);
  if (Object.keys(raw).length === 0) return undefined;
  return {
    ...(num(raw, 'accumulatedMiteGrowth') === undefined
      ? {}
      : { accumulatedMiteGrowth: num(raw, 'accumulatedMiteGrowth') }),
    predictedThresholdDay: num(raw, 'predictedThresholdDay') ?? null,
    treatmentWindowOpen: bool(raw, 'treatmentWindowOpen'),
    withdrawalUntilTick: num(raw, 'withdrawalUntilTick') ?? null,
    ...(num(raw, 'treatmentStartedAtTick') === undefined
      ? {}
      : { treatmentStartedAtTick: num(raw, 'treatmentStartedAtTick') }),
  };
}

function holdOf(record: UnknownRecord): HoldCountdownReadout | undefined {
  const raw = asRecord(record['holdCountdown']);
  if (Object.keys(raw).length === 0) return undefined;
  return {
    holdUntilTick: num(raw, 'holdUntilTick') ?? null,
    ticksRemaining: num(raw, 'ticksRemaining') ?? null,
  };
}

function forageGatesOf(record: UnknownRecord): ForageGateFactors | undefined {
  const raw = asRecord(record['forageGates']);
  const temperature = num(raw, 'temperature');
  const wind = num(raw, 'wind');
  const rain = num(raw, 'rain');
  const frost = num(raw, 'frost');
  const bloom = num(raw, 'bloom');
  const smoke = num(raw, 'smoke');
  const drought = num(raw, 'drought');
  if (
    temperature === undefined ||
    wind === undefined ||
    rain === undefined ||
    frost === undefined ||
    bloom === undefined ||
    smoke === undefined ||
    drought === undefined
  ) {
    return undefined;
  }
  return {
    temperature,
    wind,
    rain,
    frost,
    bloom,
    smoke,
    drought,
    grounded: bool(raw, 'grounded'),
  };
}

function parseHive(record: UnknownRecord): ApiaryHive | undefined {
  const colonyId = str(record, 'colonyId') ?? str(record, 'id');
  if (colonyId === undefined) return undefined;
  const healthPct = num(record, 'healthPct');
  const taint = asRecord(record['taintReadout']);
  const taintGrade =
    typeof taint['grade'] === 'string'
      ? taint['grade']
      : taint['grade'] === null
        ? null
        : undefined;
  return {
    colonyId,
    ...(healthPct === undefined ? {} : { healthPct }),
    ...(healthBand(healthPct) === undefined
      ? {}
      : { healthBand: healthBand(healthPct) }),
    ...(num(record, 'population') === undefined
      ? {}
      : { population: num(record, 'population') }),
    ...(num(record, 'honeyKg') === undefined
      ? {}
      : { honeyKg: num(record, 'honeyKg') }),
    ...(num(record, 'miteLevel') === undefined
      ? {}
      : { miteLevel: num(record, 'miteLevel') }),
    ...(num(record, 'varroaSeasonFactor') === undefined
      ? {}
      : { varroaSeasonFactor: num(record, 'varroaSeasonFactor') }),
    ...(str(record, 'queenStatus') === undefined
      ? {}
      : { queenStatus: str(record, 'queenStatus') }),
    ...(num(record, 'feedEtaTicks') === undefined
      ? {}
      : { feedEtaTicks: num(record, 'feedEtaTicks') }),
    withdrawalActive: bool(record, 'withdrawalActive'),
    ...(str(record, 'buyerStanding') === undefined
      ? {}
      : { buyerStanding: str(record, 'buyerStanding') }),
    ...(str(record, 'placement') === undefined
      ? {}
      : { placement: str(record, 'placement') }),
    inBloom: bool(record, 'inBloom'),
    ...(typeof record['rentedForPollination'] === 'boolean'
      ? { rentedForPollination: record['rentedForPollination'] }
      : {}),
    ...(str(record, 'contractId') === undefined
      ? {}
      : { contractId: str(record, 'contractId') }),
    ...(str(record, 'contractStatus') === undefined
      ? {}
      : { contractStatus: str(record, 'contractStatus') }),
    ...(typeof record['contractDirection'] === 'string' ||
    record['contractDirection'] === null
      ? { contractDirection: record['contractDirection'] as string | null }
      : {}),
    ...(num(record, 'feeCentsPerHive') === undefined
      ? {}
      : { feeCentsPerHive: num(record, 'feeCentsPerHive') }),
    ...(num(record, 'settlementCents') === undefined
      ? {}
      : { settlementCents: num(record, 'settlementCents') }),
    ...(str(record, 'settlementKind') === undefined
      ? {}
      : { settlementKind: str(record, 'settlementKind') }),
    ...(str(record, 'settlementNote') === undefined
      ? {}
      : { settlementNote: str(record, 'settlementNote') }),
    ...(num(record, 'feeFactor') === undefined
      ? {}
      : { feeFactor: num(record, 'feeFactor') }),
    ...(typeof record['feePosted'] === 'boolean'
      ? { feePosted: record['feePosted'] }
      : {}),
    ...(num(record, 'feeDepositCents') === undefined
      ? {}
      : { feeDepositCents: num(record, 'feeDepositCents') }),
    ...(num(record, 'depositAppliedCents') === undefined
      ? {}
      : { depositAppliedCents: num(record, 'depositAppliedCents') }),
    ...(num(record, 'settlementRiskFactor') === undefined
      ? {}
      : { settlementRiskFactor: num(record, 'settlementRiskFactor') }),
    ...(num(record, 'fulfilledColonies') === undefined
      ? {}
      : { fulfilledColonies: num(record, 'fulfilledColonies') }),
    ...(num(record, 'colonyCount') === undefined
      ? {}
      : { colonyCount: num(record, 'colonyCount') }),
    ...(num(record, 'requiredHives') === undefined
      ? {}
      : { requiredHives: num(record, 'requiredHives') }),
    ...(num(record, 'requiredHivesPerAcre') === undefined
      ? {}
      : { requiredHivesPerAcre: num(record, 'requiredHivesPerAcre') }),
    ...(num(record, 'contractEndDay') === undefined
      ? {}
      : { contractEndDay: num(record, 'contractEndDay') }),
    ...(num(record, 'coverageShortfall') === undefined
      ? {}
      : { coverageShortfall: num(record, 'coverageShortfall') }),
    ...(typeof record['pollinationDelivered'] === 'boolean'
      ? { pollinationDelivered: record['pollinationDelivered'] }
      : {}),
    ...(num(record, 'contractDaysRemaining') === undefined
      ? {}
      : { contractDaysRemaining: num(record, 'contractDaysRemaining') }),
    ...(typeof record['contractSettlementDue'] === 'boolean'
      ? { contractSettlementDue: record['contractSettlementDue'] }
      : {}),
    ...(str(record, 'contractSettlementNotice') === undefined
      ? {}
      : { contractSettlementNotice: str(record, 'contractSettlementNotice') }),
    ...(typeof record['creditedBlockId'] === 'string' ||
    record['creditedBlockId'] === null
      ? { creditedBlockId: record['creditedBlockId'] as string | null }
      : {}),
    ...(num(record, 'forageIndex') === undefined
      ? {}
      : { forageIndex: num(record, 'forageIndex') }),
    ...(forageGatesOf(record) === undefined
      ? {}
      : { forageGates: forageGatesOf(record) }),
    ...(num(record, 'waterL') === undefined
      ? {}
      : { waterL: num(record, 'waterL') }),
    waterStressed: bool(record, 'waterStressed'),
    ...(num(record, 'waterCapacityL') === undefined
      ? {}
      : { waterCapacityL: num(record, 'waterCapacityL') }),
    ...(num(record, 'waterDrawLPerDay') === undefined
      ? {}
      : { waterDrawLPerDay: num(record, 'waterDrawLPerDay') }),
    ...(num(record, 'waterCoverDays') === undefined
      ? {}
      : { waterCoverDays: num(record, 'waterCoverDays') }),
    ...(num(record, 'waterHaulCostCents') === undefined
      ? {}
      : { waterHaulCostCents: num(record, 'waterHaulCostCents') }),
    ...(num(record, 'smokeTaintPct') === undefined
      ? {}
      : { smokeTaintPct: num(record, 'smokeTaintPct') }),
    ...(num(record, 'sitingHazardFactor') === undefined
      ? {}
      : { sitingHazardFactor: num(record, 'sitingHazardFactor') }),
    ...(num(record, 'driftExposureFactor') === undefined
      ? {}
      : { driftExposureFactor: num(record, 'driftExposureFactor') }),
    ...(str(record, 'storedGrade') === undefined
      ? {}
      : { storedGrade: str(record, 'storedGrade') }),
    ...(num(record, 'storageLossPct') === undefined
      ? {}
      : { storageLossPct: num(record, 'storageLossPct') }),
    ...(num(record, 'storageTempC') === undefined
      ? {}
      : { storageTempC: num(record, 'storageTempC') }),
    ...(num(record, 'storageHumidityPct') === undefined
      ? {}
      : { storageHumidityPct: num(record, 'storageHumidityPct') }),
    ...(str(record, 'winterRisk') === undefined
      ? {}
      : { winterRisk: str(record, 'winterRisk') }),
    splitReady: bool(record, 'splitReady'),
    splitBlockers: Array.isArray(record['splitBlockers'])
      ? record['splitBlockers'].filter(isString).slice(0, 8)
      : [],
    ...(num(record, 'starvationTicks') === undefined
      ? {}
      : { starvationTicks: num(record, 'starvationTicks') }),
    ...(num(record, 'syrupReserveKg') === undefined
      ? {}
      : { syrupReserveKg: num(record, 'syrupReserveKg') }),
    ...(num(record, 'winterFeedDeficitKg') === undefined
      ? {}
      : { winterFeedDeficitKg: num(record, 'winterFeedDeficitKg') }),
    ...(num(record, 'springSurvivors') === undefined
      ? {}
      : { springSurvivors: num(record, 'springSurvivors') }),
    ...(num(record, 'bloomOverlapDays') === undefined
      ? {}
      : { bloomOverlapDays: num(record, 'bloomOverlapDays') }),
    ...(str(record, 'deliveryBasis') === undefined
      ? {}
      : { deliveryBasis: str(record, 'deliveryBasis') }),
    ...(str(record, 'settlementRisk') === undefined
      ? {}
      : { settlementRisk: str(record, 'settlementRisk') }),
    ...(holdOf(record) === undefined ? {} : { hold: holdOf(record) }),
    ...(taintGrade === undefined ? {} : { taintGrade }),
    ...(miteOf(record) === undefined ? {} : { mite: miteOf(record) }),
    ...(nectarWindowOf(record) === undefined
      ? {}
      : { nectarWindow: nectarWindowOf(record) }),
    ...(driftOf(record) === undefined ? {} : { drift: driftOf(record) }),
    bloomCalendar: bloomWindowsOf(record),
  };
}

export function apiaryHives(context: TurnContext | undefined): ApiaryHive[] {
  return hiveRows(context?.desks?.apiary)
    .map(parseHive)
    .filter(isDefined)
    .sort((left, right) => left.colonyId.localeCompare(right.colonyId));
}

export function ticksToDays(ticks: number): number {
  return Math.round((ticks / TICKS_PER_DAY) * 10) / 10;
}

export function hiveNeeds(hive: ApiaryHive): HiveNeed[] {
  const needs: HiveNeed[] = [];
  const push = (id: string, label: string, tone: HiveTone): void => {
    needs.push({ id, label, tone, rank: RANK[tone] });
  };
  if ((hive.starvationTicks ?? 0) > 0) {
    push(
      'starvation',
      `Starving · ${hive.starvationTicks ?? 0} ticks without forage`,
      'danger',
    );
  }
  if ((hive.winterFeedDeficitKg ?? 0) > 0) {
    push(
      'winter-feed',
      `Winter feed short ${hive.winterFeedDeficitKg ?? 0} kg`,
      'warning',
    );
  }
  const holdTicks = hive.hold?.ticksRemaining;
  const holdDays =
    holdTicks === undefined || holdTicks === null
      ? undefined
      : ticksToDays(holdTicks);
  if (hive.withdrawalActive || (hive.hold?.ticksRemaining ?? 0) > 0) {
    push(
      'withdrawal',
      holdDays === undefined
        ? 'Treatment withdrawal'
        : `Treatment withdrawal · ${holdDays} days left`,
      'warning',
    );
  }
  if (hive.waterStressed) push('water', 'Water stressed', 'warning');
  if (hive.mite?.treatmentWindowOpen === true) {
    push('mite-window', 'Varroa treatment window open', 'warning');
  }
  if (hive.winterRisk === 'high') {
    push('winter-high', 'Winter risk high', 'warning');
  } else if (hive.winterRisk === 'medium') {
    push('winter-medium', 'Winter risk medium', 'info');
  }
  if (hive.healthBand === 'critical') {
    push('health-critical', `Health ${hive.healthPct ?? 0}%`, 'danger');
  } else if (hive.healthBand === 'poor') {
    push('health-poor', `Health ${hive.healthPct ?? 0}%`, 'warning');
  }
  if (hive.queenStatus !== undefined && hive.queenStatus !== 'queenright') {
    push('queen', `Queen: ${hive.queenStatus}`, 'danger');
  }
  if (hive.feedEtaTicks !== undefined && hive.feedEtaTicks <= 0) {
    push('feed-empty', 'Feed exhausted', 'danger');
  }
  if (hive.splitReady) push('split', 'Split ready', 'info');
  return needs.sort((left, right) => right.rank - left.rank);
}

export function hiveNeedRank(hive: ApiaryHive): number {
  return firstBy(hiveNeeds(hive), [(need) => need.rank, 'desc'])?.rank ?? 0;
}

export function apiarySummary(hives: readonly ApiaryHive[]): ApiarySummary {
  const honeyKg =
    Math.round(sumBy(hives, (hive) => hive.honeyKg ?? 0) * 10) / 10;
  const forageValues = hives.flatMap((hive) =>
    hive.forageIndex === undefined ? [] : [hive.forageIndex],
  );
  const forageMeanPct =
    forageValues.length === 0
      ? undefined
      : Math.round(meanBy(forageValues, (value) => value) * 100);
  return {
    hives: hives.length,
    inBloom: hives.filter((hive) => hive.inBloom).length,
    honeyKg,
    withdrawals: hives.filter(
      (hive) => hive.withdrawalActive || (hive.hold?.ticksRemaining ?? 0) > 0,
    ).length,
    waterStressed: hives.filter((hive) => hive.waterStressed).length,
    needsAttention: hives.filter((hive) => hiveNeedRank(hive) >= 2).length,
    winterHighRisk: hives.filter((hive) => hive.winterRisk === 'high').length,
    ...(forageMeanPct === undefined ? {} : { forageMeanPct }),
  };
}

export function bloomWindows(hives: readonly ApiaryHive[]): BloomWindow[] {
  const seen = new Set<string>();
  const windows: BloomWindow[] = [];
  for (const hive of hives) {
    for (const window of hive.bloomCalendar) {
      const key = `${window.startDay}-${window.endDay}`;
      if (seen.has(key)) continue;
      seen.add(key);
      windows.push(window);
    }
  }
  return sortBy(windows, (window) => window.startDay);
}

export function nextBloomWindow(
  windows: readonly BloomWindow[],
  today: number,
): BloomWindow | undefined {
  return firstBy(
    windows.filter((window) => window.endDay >= today && !window.active),
    (window) => window.startDay,
  );
}

function fieldIdOf(record: UnknownRecord, index: number): string {
  for (const key of ['id', 'fieldId', 'field_id']) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return `field-${index + 1}`;
}

function cropOf(record: UnknownRecord): string | undefined {
  for (const key of ['cropId', 'crop', 'cropName']) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  const crop = asRecord(record['crop']);
  return typeof crop['id'] === 'string' ? crop['id'] : undefined;
}

export function fieldBloomRows(
  context: TurnContext | undefined,
): FieldBloomRow[] {
  const today = context?.session.day;
  return (context?.fields ?? []).flatMap((raw, index) => {
    const record = asRecord(raw);
    const window = asRecord(record['nectarWindow']);
    if (Object.keys(window).length === 0) return [];
    const until = num(window, 'cutBlackoutUntilDay');
    return [
      {
        fieldId: fieldIdOf(record, index),
        ...(cropOf(record) === undefined ? {} : { cropId: cropOf(record) }),
        bloomActive: bool(window, 'bloomActive'),
        cutBlackoutUntilDay: until ?? null,
        ...(until === undefined || today === undefined
          ? {}
          : { blackoutDaysLeft: Math.max(0, until - today) }),
        ...(str(window, 'basis') === undefined
          ? {}
          : { basis: str(window, 'basis') }),
      },
    ];
  });
}

export function forageWeather(context: TurnContext | undefined): ForageWeather {
  const today = asRecord(context?.weather.today);
  const pick = (key: string): number | undefined => num(today, key);
  return {
    ...(pick('tMaxC') === undefined ? {} : { tMaxC: pick('tMaxC') }),
    ...(pick('tMinC') === undefined ? {} : { tMinC: pick('tMinC') }),
    ...(pick('windMs') === undefined ? {} : { windMs: pick('windMs') }),
    ...(pick('precipMm') === undefined ? {} : { precipMm: pick('precipMm') }),
    ...(pick('relativeHumidityPct') === undefined
      ? {}
      : { relativeHumidityPct: pick('relativeHumidityPct') }),
    ...(pick('smokeIndex') === undefined
      ? {}
      : { smokeIndex: pick('smokeIndex') }),
  };
}

export function pollinationRows(
  hives: readonly ApiaryHive[],
): PollinationRow[] {
  return hives.flatMap((hive) => {
    if (
      hive.bloomOverlapDays === undefined &&
      hive.deliveryBasis === undefined &&
      hive.settlementRisk === undefined &&
      hive.contractId === undefined
    ) {
      return [];
    }
    return [
      {
        colonyId: hive.colonyId,
        ...(hive.bloomOverlapDays === undefined
          ? {}
          : { bloomOverlapDays: hive.bloomOverlapDays }),
        ...(hive.deliveryBasis === undefined
          ? {}
          : { deliveryBasis: hive.deliveryBasis }),
        ...(hive.settlementRisk === undefined
          ? {}
          : { settlementRisk: hive.settlementRisk }),
        ...(hive.contractId === undefined
          ? {}
          : { contractId: hive.contractId }),
        ...(hive.contractStatus === undefined
          ? {}
          : { contractStatus: hive.contractStatus }),
        ...(hive.contractDirection === undefined
          ? {}
          : { contractDirection: hive.contractDirection }),
        ...(hive.feeCentsPerHive === undefined
          ? {}
          : { feeCentsPerHive: hive.feeCentsPerHive }),
        ...(hive.settlementCents === undefined
          ? {}
          : { settlementCents: hive.settlementCents }),
        ...(hive.settlementKind === undefined
          ? {}
          : { settlementKind: hive.settlementKind }),
        ...(hive.settlementNote === undefined
          ? {}
          : { settlementNote: hive.settlementNote }),
        ...(hive.feeFactor === undefined
          ? {}
          : { feeFactor: hive.feeFactor }),
        ...(hive.feePosted === undefined
          ? {}
          : { feePosted: hive.feePosted }),
        ...(hive.requiredHives === undefined
          ? {}
          : { requiredHives: hive.requiredHives }),
        ...(hive.requiredHivesPerAcre === undefined
          ? {}
          : { requiredHivesPerAcre: hive.requiredHivesPerAcre }),
        ...(hive.contractEndDay === undefined
          ? {}
          : { contractEndDay: hive.contractEndDay }),
        ...(hive.coverageShortfall === undefined
          ? {}
          : { coverageShortfall: hive.coverageShortfall }),
        ...(hive.contractDaysRemaining === undefined
          ? {}
          : { contractDaysRemaining: hive.contractDaysRemaining }),
        ...(hive.contractSettlementDue === undefined
          ? {}
          : { contractSettlementDue: hive.contractSettlementDue }),
        ...(hive.contractSettlementNotice === undefined
          ? {}
          : { contractSettlementNotice: hive.contractSettlementNotice }),
      },
    ];
  });
}

export function foragePct(hive: ApiaryHive): number | undefined {
  return hive.forageIndex === undefined
    ? undefined
    : Math.round(hive.forageIndex * 100);
}

export const HONEY_PRODUCT_ID = 'honey_extracted';

/**
 * Honest label for the unmodelled NPC apiary channel. The arena shares
 * elevator and contractor capacity only; it publishes no hive or forage
 * supply, so no pressure number is ever shown.
 */
export const NO_NPC_APIARY_SUPPLY_PRESSURE =
  'No modelled supply pressure: the NPC arena shares elevator and contractor capacity only, so no neighbour hive or forage count moves honey prices or pollination contracts.';

export interface ApiaryChannelPrice {
  readonly productId: string;
  /** Exchange quote, only when the market actually publishes one. */
  readonly quoteCents?: number;
  readonly changeCents?: number;
  /** Catalog reference price; not a live market quote. */
  readonly catalogBaseCents?: number;
  readonly unit?: string;
  readonly basis: 'exchange_quote' | 'catalog_base' | 'unpublished';
  readonly label: string;
}

export interface ApiaryChannelReadout {
  readonly summary: ApiarySummary;
  readonly price: ApiaryChannelPrice;
  /** Colony-level contract readouts already merged from apiary contracts. */
  readonly contracts: readonly PollinationRow[];
  readonly supplyPressure: {
    readonly modelled: false;
    readonly label: string;
  };
}

/** Apiary channel from published observation data, with no invented pressure. */
export function apiaryChannel(
  context: TurnContext | undefined,
): ApiaryChannelReadout {
  const hives = apiaryHives(context);
  const product = (context?.products ?? [])
    .map(asRecord)
    .find((entry) => entry['productId'] === HONEY_PRODUCT_ID);
  const quote = (context?.marketPrices ?? [])
    .map(asRecord)
    .find((entry) => entry['productId'] === HONEY_PRODUCT_ID);
  const quoteCents = num(quote ?? {}, 'priceCents');
  const changeCents = num(quote ?? {}, 'changeCents');
  const catalogBaseCents = num(product ?? {}, 'basePriceCents');
  const unit = str(quote ?? {}, 'unit') ?? str(product ?? {}, 'unit');
  const basis =
    quoteCents !== undefined
      ? ('exchange_quote' as const)
      : catalogBaseCents !== undefined
        ? ('catalog_base' as const)
        : ('unpublished' as const);
  return {
    summary: apiarySummary(hives),
    price: {
      productId: HONEY_PRODUCT_ID,
      ...(quoteCents === undefined ? {} : { quoteCents }),
      ...(changeCents === undefined ? {} : { changeCents }),
      ...(catalogBaseCents === undefined ? {} : { catalogBaseCents }),
      ...(unit === undefined ? {} : { unit }),
      basis,
      label:
        basis === 'exchange_quote'
          ? 'Exchange honey quote published.'
          : basis === 'catalog_base'
            ? 'Catalog base price only; no exchange honey quote.'
            : 'No honey price published.',
    },
    contracts: pollinationRows(hives),
    supplyPressure: { modelled: false, label: NO_NPC_APIARY_SUPPLY_PRESSURE },
  };
}

export function hiveTone(hive: ApiaryHive): HiveTone {
  const rank = hiveNeedRank(hive);
  if (rank >= 3) return 'danger';
  if (rank === 2) return 'warning';
  if (rank === 1) return 'info';
  return 'success';
}

export function winterRiskTone(band: string | undefined): HiveTone {
  if (band === 'high') return 'danger';
  if (band === 'medium') return 'warning';
  if (band === 'low') return 'success';
  return 'muted';
}
