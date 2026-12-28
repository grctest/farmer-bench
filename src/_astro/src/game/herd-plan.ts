import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';
import {
  type HerdChoice,
  type HousingChoice,
  housingHeadroom,
} from './entity-choices';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Herd plan]]
export type HerdTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface HerdLine {
  readonly label: string;
  readonly value: string;
  readonly tone?: HerdTone;
}

export type HerdSectionId =
  | 'health'
  | 'feed'
  | 'reproduction'
  | 'production'
  | 'housing';

export interface HerdSection {
  readonly id: HerdSectionId;
  readonly title: string;
  readonly rows: readonly HerdLine[];
}

/**
 * A herd row as reported by the engine, plus the optional detail fields the
 * herd observation carries beyond the compact `HerdChoice` projection.
 */
export interface HerdSnapshot extends HerdChoice {
  readonly breeding?: unknown;
  /** Species growth-curve weights: birth, wean, market and days to market. */
  readonly speciesWeights?: unknown;
  readonly calvingDue?: unknown;
  readonly lactationDay?: unknown;
  readonly productUnits?: unknown;
  readonly avgWeightKg?: unknown;
  readonly withdrawal?: unknown;
  readonly treatments?: unknown;
  readonly nutrition?: unknown;
  readonly welfare?: unknown;
  readonly eggLay?: unknown;
  readonly flock?: unknown;
  readonly milk?: unknown;
  readonly milkHold?: unknown;
  readonly wool?: unknown;
  readonly standstill?: unknown;
  readonly mineral?: unknown;
  readonly ration?: unknown;
  /** Feed conversion ratio (kg feed per kg gain) from the calibrated baseline. */
  readonly feedConversionRatio?: unknown;
  /** Active timed-AI protocols with their published AI day and countdown. */
  readonly syncProtocols?: unknown;
  /** Poultry floor litter readout: condition, age and nightly debit. */
  readonly litter?: unknown;
  /** Guardian-dog walk freshness readout. */
  readonly guardianWalk?: unknown;
  readonly withdrawalClocks?: unknown;
  readonly poultryBatches?: unknown;
  readonly beddingDry?: unknown;
  readonly tankTempC?: unknown;
  readonly thi?: unknown;
  readonly windChillC?: unknown;
  readonly thermalThreshold?: unknown;
  readonly droughtForageFactor?: unknown;
  readonly coverDaysRemaining?: unknown;
  readonly tankTargetC?: unknown;
  readonly tankSafeMaxC?: unknown;
  readonly tankFullDumpC?: unknown;
  readonly coolerWorking?: unknown;
  readonly coolerCapacityCPerTick?: unknown;
  readonly penConditionBand?: unknown;
  readonly ammoniaPpm?: unknown;
  readonly shelterKind?: unknown;
  readonly heaterEffective?: unknown;
  readonly ventilationAirflowHours?: unknown;
  readonly frozenFraction?: unknown;
  readonly dystociaRisk?: unknown;
  readonly colostrum?: unknown;
  readonly brooder?: unknown;
  readonly litterConditionPct?: unknown;
  readonly dumpShare?: unknown;
  readonly newbornHead?: unknown;
  readonly coldWetRisk?: unknown;
  readonly flyRiskBand?: unknown;
  readonly lamenessScore?: unknown;
  readonly lamenessBand?: unknown;
  readonly movementCertificate?: unknown;
  readonly predationRiskBand?: unknown;
  readonly predationProtectionPct?: unknown;
  readonly predationRecoverySteps?: unknown;
  readonly daysToPeak?: unknown;
  readonly conditionHistory?: unknown;
  readonly bcsTrend?: unknown;
  readonly evasion?: unknown;
}

/** One herd's care-due row from `readiness.herdCare`. */
export interface HerdCareRow {
  readonly herdId: string;
  readonly due: readonly string[];
  readonly neglected: boolean;
  readonly withdrawalTicks: number;
  readonly disease?: {
    readonly pathogen: string;
    readonly severity: number;
    readonly quarantined: boolean;
    /** Within-herd contact factor feeding disease spread, when published. */
    readonly contactFactor?: number;
    /** Neighbour-pressure multiplier feeding introduction, when published. */
    readonly neighbourPressure?: number;
  };
  readonly housingHeadroom?: number;
  readonly beddingAgeDays?: number;
  /** Daily health points charged while the herd is neglected. */
  readonly healthPenaltyPerDay?: number;
  readonly dueDay?: number;
  readonly dueYearIndex?: number;
  readonly overdueDays?: number;
  /** Whole days until the earliest due day; negative once overdue. */
  readonly daysUntilDue?: number;
  /** Earliest care reason with the stamp that set its due day. */
  readonly lastDone?: {
    readonly reason: string;
    readonly yearIndex: number;
    readonly day: number;
  } | null;
  readonly enablingTool?: string;
  readonly blockedCapabilities: readonly string[];
  readonly alternatives: readonly string[];
  /** Diagnostics the engine already settled, with their basis and date. */
  readonly diagnostics: readonly {
    readonly kind: string;
    readonly value: number;
    readonly basis?: string;
    readonly yearIndex?: number;
    readonly day?: number;
  }[];
}

/**
 * Care-due rows the engine already publishes under `readiness.herdCare`.
 * Nothing is recomputed: a chore is due because the engine says so.
 */
export function herdCareRows(readiness: unknown): HerdCareRow[] {
  const rows = asRecord(readiness)['herdCare'];
  if (!Array.isArray(rows)) return [];
  return rows.flatMap((raw) => {
    const row = asRecord(raw);
    const herdId = asText(row['herdId']);
    if (herdId === undefined) return [];
    const disease = asRecord(row['disease']);
    const pathogen = asText(disease['pathogen']);
    const severity = asNumber(disease['severity']);
    const contactFactor = asNumber(disease['contactFactor']);
    const neighbourPressure = asNumber(disease['neighbourPressure']);
    const housingHeadroom = asNumber(row['housingHeadroom']);
    const beddingAgeDays = asNumber(row['beddingAgeDays']);
    const healthPenaltyPerDay = asNumber(row['healthPenaltyPerDay']);
    const dueDay = asNumber(row['dueDay']);
    const dueYearIndex = asNumber(row['dueYearIndex']);
    const overdueDays = asNumber(row['overdueDays']);
    const daysUntilDue = asNumber(row['daysUntilDue']);
    const rawLastDone = asRecord(row['lastDone']);
    const lastDoneReason = asText(rawLastDone['reason']);
    const lastDoneYear = asNumber(rawLastDone['yearIndex']);
    const lastDoneDay = asNumber(rawLastDone['day']);
    const lastDone =
      lastDoneReason === undefined ||
      lastDoneYear === undefined ||
      lastDoneDay === undefined
        ? null
        : {
            reason: lastDoneReason,
            yearIndex: lastDoneYear,
            day: lastDoneDay,
          };
    const enablingTool = asText(row['enablingTool']);
    const diagnostics = Array.isArray(row['diagnostics'])
      ? row['diagnostics'].flatMap((rawDiagnostic) => {
          const diagnostic = asRecord(rawDiagnostic);
          const kind = asText(diagnostic['kind']);
          const value = asNumber(diagnostic['value']);
          if (kind === undefined || value === undefined) return [];
          const basis = asText(diagnostic['basis']);
          const yearIndex = asNumber(diagnostic['yearIndex']);
          const day = asNumber(diagnostic['day']);
          return [
            {
              kind,
              value,
              ...(basis === undefined ? {} : { basis }),
              ...(yearIndex === undefined ? {} : { yearIndex }),
              ...(day === undefined ? {} : { day }),
            },
          ];
        })
      : [];
    return [
      {
        herdId,
        due: asTextList(row['due']),
        neglected: row['neglected'] === true,
        withdrawalTicks: asNumber(row['withdrawalTicks']) ?? 0,
        ...(pathogen === undefined
          ? {}
          : {
              disease: {
                pathogen,
                severity: severity ?? 0,
                quarantined: disease['quarantined'] === true,
                ...(contactFactor === undefined ? {} : { contactFactor }),
                ...(neighbourPressure === undefined
                  ? {}
                  : { neighbourPressure }),
              },
            }),
        ...(housingHeadroom === undefined ? {} : { housingHeadroom }),
        ...(beddingAgeDays === undefined ? {} : { beddingAgeDays }),
        ...(healthPenaltyPerDay === undefined ? {} : { healthPenaltyPerDay }),
        ...(dueDay === undefined ? {} : { dueDay }),
        ...(dueYearIndex === undefined ? {} : { dueYearIndex }),
        ...(overdueDays === undefined ? {} : { overdueDays }),
        ...(daysUntilDue === undefined ? {} : { daysUntilDue }),
        ...(lastDone === null ? {} : { lastDone }),
        ...(enablingTool === undefined ? {} : { enablingTool }),
        blockedCapabilities: asTextList(row['blockedCapabilities']),
        alternatives: asTextList(row['alternatives']),
        diagnostics,
      },
    ];
  });
}

export interface ReproEntry {
  readonly label: string;
  readonly day?: number;
  readonly daysLeft?: number;
}
export interface LinkedRow {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly rows: readonly HerdLine[];
}

export interface ProductionCard {
  readonly productUnits?: string;
  readonly avgWeightKg?: string;
  readonly lactationDay?: string;
}

export interface WithdrawalClock {
  readonly label: string;
  readonly days: number;
}

export interface HerdAlert {
  readonly id: string;
  readonly message: string;
  readonly tone: HerdTone;
}

const RATION = /ration|feed/i;
const SALE = /sale|quote|cull|auction|listing/i;
const SEVERITY: Record<string, HerdTone> = {
  high: 'danger',
  medium: 'warning',
  low: 'info',
};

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

function asText(value: unknown): string | undefined {
  if (typeof value === 'string') return value.length === 0 ? undefined : value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

function asTextList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.flatMap((entry) => {
        const text = asText(entry);
        return text === undefined ? [] : [text];
      })
    : [];
}

function words(key: string): string {
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return spaced.length === 0
    ? key
    : spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function formatField(key: string, value: string | number | boolean): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents/i.test(key)) return money(value);
  if (/pct|percent/i.test(key)) return `${value}%`;
  if (/kg$/i.test(key)) return `${value} kg`;
  if (/l$/i.test(key)) return `${value} L`;
  return String(value);
}

/**
 * Health, feed & water, reproduction, production and housing rows for one
 * herd. Sections are always returned; a section with no reported values has
 * an empty row list so the caller can render its own empty state.
 */
export function herdSections(
  herd: HerdSnapshot,
  housings: readonly HousingChoice[],
  records: readonly EntityRecordView[] = [],
): readonly HerdSection[] {
  const health: HerdLine[] = [];
  const healthPct = asNumber(herd.healthPct);
  if (healthPct !== undefined) {
    health.push({
      label: 'Health',
      value: `${healthPct}%`,
      tone: healthPct < 60 ? 'danger' : healthPct < 80 ? 'warning' : 'success',
    });
  }
  const flags = herd.flags ?? [];
  if (flags.length > 0) {
    health.push({
      label: 'Flags',
      value: flags.join(', '),
      tone: flags.some((flag) => /sick|quarantin/i.test(flag))
        ? 'warning'
        : 'info',
    });
  }
  if (asRecord(herd.withdrawal)['blocked'] === true) {
    health.push({ label: 'Withdrawal blocked', value: 'yes', tone: 'danger' });
  }
  for (const clock of withdrawalClocks(herd, records)) {
    health.push({
      label: clock.label,
      value: `${clock.days} ${/tick/i.test(clock.label) ? 'tick(s)' : 'day(s)'}`,
      tone: clock.days > 0 ? 'warning' : 'success',
    });
  }

  const feed: HerdLine[] = [];
  const feedKg = asNumber(herd.feedReserveKg);
  if (feedKg !== undefined) {
    feed.push({
      label: 'Feed reserve',
      value: `${feedKg} kg`,
      ...(feedKg <= 0 ? { tone: 'warning' as const } : {}),
    });
  }
  const waterL = asNumber(herd.waterReserveL);
  if (waterL !== undefined) {
    feed.push({
      label: 'Water reserve',
      value: `${waterL} L`,
      ...(waterL <= 0 ? { tone: 'warning' as const } : {}),
    });
  }

  const reproduction: HerdLine[] = [];
  const breeding = asRecord(herd.breeding);
  const status = asText(breeding['status']);
  const daysBred = asNumber(breeding['daysBred']);
  if (status !== undefined || daysBred !== undefined) {
    reproduction.push({
      label: 'Breeding',
      value: [
        status ?? 'reported',
        ...(daysBred === undefined ? [] : [`${daysBred} day(s) bred`]),
      ].join(' · '),
    });
  }
  const calving = asRecord(herd.calvingDue);
  const dueDay = asNumber(calving['dueDay']);
  if (dueDay !== undefined) {
    const forecast = calving['forecastOnly'] === true;
    reproduction.push({
      label: forecast ? 'Forecast calving' : 'Calving due',
      value: `day ${dueDay}${forecast ? ' (forecast)' : ''}`,
    });
  }
  const lactationDay = asNumber(herd.lactationDay);
  if (lactationDay !== undefined) {
    reproduction.push({
      label: 'Lactation day',
      value: `day ${lactationDay}`,
    });
  }

  const production: HerdLine[] = [];
  const card = productionCard(herd);
  if (card.productUnits !== undefined) {
    production.push({ label: 'Product units', value: card.productUnits });
  }
  if (card.avgWeightKg !== undefined) {
    production.push({ label: 'Avg weight', value: card.avgWeightKg });
  }
  if (card.lactationDay !== undefined) {
    production.push({ label: 'Lactation day', value: card.lactationDay });
  }

  const housing: HerdLine[] = [];
  const room = housingHeadroom(herd, housings);
  if (room.capacity !== undefined) {
    housing.push({
      label: 'Housing',
      value: `${room.used ?? 0}/${room.capacity} head · ${room.free ?? 0} free`,
      tone: (room.free ?? 0) <= 0 ? 'danger' : 'info',
    });
  }

  return [
    { id: 'health', title: 'Health', rows: health },
    { id: 'feed', title: 'Feed & water', rows: feed },
    { id: 'reproduction', title: 'Reproduction', rows: reproduction },
    { id: 'production', title: 'Production', rows: production },
    { id: 'housing', title: 'Housing', rows: housing },
  ];
}

/**
 * Days until calving, or undefined when the due date is in another year and
 * the countdown cannot be honest. A bare `dueDay - currentDay` reads a due
 * date next spring as a large negative number in the fall.
 */
function calvingDaysLeft(
  herd: HerdSnapshot,
  currentDay?: number,
  currentYearIndex?: number,
): number | undefined {
  if (currentDay === undefined) return undefined;
  const due = asRecord(herd.calvingDue);
  const dueDay = asNumber(due['dueDay']);
  // A forecast due day is an estimate, not a settled countdown; presenting a
  // precise days-left makes an uncertain prediction look like a commitment.
  if (dueDay === undefined || due['forecastOnly'] === true) return undefined;
  const dueYearIndex = asNumber(due['dueYearIndex']);
  if (
    dueYearIndex !== undefined &&
    currentYearIndex !== undefined &&
    dueYearIndex !== currentYearIndex
  ) {
    return undefined;
  }
  return dueDay - currentDay;
}

/**
 * Breeding, calving and lactation entries for a herd. When `currentDay` is
 * supplied, a reported calving due day also gets its days left.
 */
export function reproTimeline(
  herd: HerdSnapshot,
  currentDay?: number,
  currentYearIndex?: number,
): readonly ReproEntry[] {
  const entries: ReproEntry[] = [];
  const breeding = asRecord(herd.breeding);
  const status = asText(breeding['status']);
  const daysBred = asNumber(breeding['daysBred']);
  if (status !== undefined || daysBred !== undefined) {
    entries.push({
      label:
        status === 'open'
          ? 'Open for breeding'
          : status === 'bred'
            ? 'Bred'
            : 'Breeding',
      ...(daysBred === undefined ? {} : { day: daysBred }),
    });
  }
  const calving = asRecord(herd.calvingDue);
  const dueDay = asNumber(calving['dueDay']);
  if (dueDay !== undefined) {
    const forecast = calving['forecastOnly'] === true;
    const daysLeft = calvingDaysLeft(herd, currentDay, currentYearIndex);
    entries.push({
      label: forecast ? 'Forecast calving' : 'Calving due',
      day: dueDay,
      ...(daysLeft === undefined ? {} : { daysLeft }),
    });
  }
  const lactationDay = asNumber(herd.lactationDay);
  if (lactationDay !== undefined) {
    entries.push({ label: 'Lactation day', day: lactationDay });
  }
  return entries;
}

/**
 * Every withdrawal-ish field on the herd that reports a number, from direct
 * keys (`withdrawalDays`, ...) to nested records (`withdrawal.ticksRemaining`,
 * treatment records). Tick-based clocks keep their tick label so the UI never
 * presents ticks as days.
 */
export function withdrawalClocks(
  herd: HerdSnapshot,
  records: readonly EntityRecordView[] = [],
): readonly WithdrawalClock[] {
  const out: WithdrawalClock[] = [];
  const seen = new Set<string>();
  const walk = (
    value: unknown,
    path: readonly string[],
    depth: number,
  ): void => {
    if (depth > 4 || out.length >= 24) return;
    if (Array.isArray(value)) {
      for (const entry of value.slice(0, 20)) walk(entry, path, depth + 1);
      return;
    }
    if (typeof value !== 'object' || value === null) return;
    for (const [key, entry] of Object.entries(
      value as Record<string, unknown>,
    )) {
      const next = [...path, key];
      const withdrawalish =
        /withdraw/i.test(key) || path.some((part) => /withdraw/i.test(part));
      // Tick ordinals are not day counts. Reading `withdrawalUntilTick` or
      // `startedTick` as days makes the sale gate print a tick as a deadline.
      const isTick = /tick|ordinal|ticksRemaining/i.test(key);
      if (withdrawalish && !isTick) {
        const days = asNumber(entry);
        if (days !== undefined) {
          const label = next
            .filter((part) => !/^\d+$/.test(part))
            .map(words)
            .join(' ');
          const dedupe = `${label}:${days}`;
          if (!seen.has(dedupe)) {
            seen.add(dedupe);
            out.push({ label, days });
          }
        }
      }
      if (typeof entry === 'object' && entry !== null) {
        walk(entry, next, depth + 1);
      }
    }
  };
  walk(herd, [], 0);
  for (const record of records) {
    if (record.id === herd.id || !references(record, herd.id)) continue;
    walk({ [record.kind]: record.fields ?? {} }, [], 0);
  }
  return out;
}

/** Formatted product units, average weight and lactation day, when present. */
export function productionCard(herd: HerdSnapshot): ProductionCard {
  const units = asNumber(herd.productUnits);
  const weight = asNumber(herd.avgWeightKg);
  const lactation = asNumber(herd.lactationDay);
  return {
    ...(units === undefined ? {} : { productUnits: `${units} unit(s)` }),
    ...(weight === undefined ? {} : { avgWeightKg: `${weight} kg/head` }),
    ...(lactation === undefined ? {} : { lactationDay: `day ${lactation}` }),
  };
}

/**
 * Fallback daily draw used to estimate reserve days when the engine does not
 * publish its own cover reading. These mirror the engine's alert defaults
 * (`DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD` / `..._WATER_L_PER_HEAD`) and are a
 * rough planning estimate, never a settled reading.
 */
export const DEFAULT_DAILY_FEED_KG_PER_HEAD = 5;
export const DEFAULT_DAILY_WATER_L_PER_HEAD = 30;

export interface ReserveMeter {
  readonly id: 'feed' | 'water';
  readonly label: string;
  readonly days: number;
  /** True when `days` comes from the default draw, not from the engine. */
  readonly estimated: boolean;
  readonly unit: 'kg' | 'L';
  readonly reserve?: number;
  /** Total daily draw used for the estimate (per-head default × head). */
  readonly dailyDraw: number;
  readonly note: string;
}

/**
 * Feed and water days remaining for a herd. When the observation publishes
 * `nutrition.feedDaysRemaining` / `nutrition.waterDaysRemaining` those are
 * used as-is; otherwise days are estimated from the stored reserve at the
 * documented default draw and flagged `estimated: true`.
 */
export function herdReserveMeters(herd: HerdSnapshot): readonly ReserveMeter[] {
  const raw = asRecord(herd);
  const nutrition = asRecord(raw['nutrition']);
  const head = Math.max(1, asNumber(herd.head) ?? 1);
  const out: ReserveMeter[] = [];
  const add = (
    id: ReserveMeter['id'],
    label: string,
    reserve: number | undefined,
    unit: ReserveMeter['unit'],
    published: number | undefined,
    perHead: number,
  ) => {
    if (reserve === undefined && published === undefined) return;
    const dailyDraw = perHead * head;
    const estimated = published === undefined;
    const days = published ?? (reserve ?? 0) / dailyDraw;
    out.push({
      id,
      label,
      days: Math.round(days * 10) / 10,
      estimated,
      unit,
      ...(reserve === undefined ? {} : { reserve }),
      dailyDraw,
      note: estimated
        ? `Estimate, not an engine reading: ${perHead} ${unit}/head/day for ${head} head.`
        : 'Reported by the engine from usable reserves and species need.',
    });
  };
  add(
    'feed',
    'Feed',
    asNumber(herd.feedReserveKg),
    'kg',
    asNumber(nutrition['feedDaysRemaining']) ??
      asNumber(raw['feedDaysRemaining']),
    DEFAULT_DAILY_FEED_KG_PER_HEAD,
  );
  add(
    'water',
    'Water',
    asNumber(herd.waterReserveL),
    'L',
    asNumber(nutrition['waterDaysRemaining']) ??
      asNumber(raw['waterDaysRemaining']),
    DEFAULT_DAILY_WATER_L_PER_HEAD,
  );
  return out;
}

export interface LifecycleStage {
  readonly id: 'breeding' | 'calving' | 'lactating';
  readonly label: string;
  readonly day?: number;
  readonly daysLeft?: number;
}

/**
 * Current lifecycle rows for a herd from its breeding status, calving due day
 * and lactation day. `daysLeft` is only added when `currentDay` is supplied.
 */
export function herdLifecycle(
  herd: HerdSnapshot,
  currentDay?: number,
  currentYearIndex?: number,
): readonly LifecycleStage[] {
  const stages: LifecycleStage[] = [];
  const breeding = asRecord(herd.breeding);
  const status = asText(breeding['status']);
  const daysBred = asNumber(breeding['daysBred']);
  if (status !== undefined || daysBred !== undefined) {
    stages.push({
      id: 'breeding',
      label:
        status === 'open'
          ? 'Open for breeding'
          : status === 'bred'
            ? 'Bred'
            : 'Breeding',
      ...(daysBred === undefined ? {} : { day: daysBred }),
    });
  }
  const calving = asRecord(herd.calvingDue);
  const dueDay = asNumber(calving['dueDay']);
  if (dueDay !== undefined) {
    const forecast = calving['forecastOnly'] === true;
    const daysLeft = calvingDaysLeft(herd, currentDay, currentYearIndex);
    stages.push({
      id: 'calving',
      label: forecast ? 'Forecast calving' : 'Calving due',
      day: dueDay,
      ...(daysLeft === undefined ? {} : { daysLeft }),
    });
  }
  const lactationDay = asNumber(herd.lactationDay);
  if (lactationDay !== undefined) {
    stages.push({ id: 'lactating', label: 'Lactating', day: lactationDay });
  }
  return stages;
}

export type ConditionBandId = 'good' | 'fair' | 'poor' | 'unknown';

export interface HerdConditionBand {
  readonly band: ConditionBandId;
  readonly label: string;
  readonly tone: HerdTone;
  readonly value?: number;
  readonly source?: 'health' | 'welfare';
  readonly conditionScore?: number;
  readonly detail: string;
}

/**
 * Health/condition band for a herd. Uses health percent first, the welfare
 * score when health is not reported, and never invents a value when both are
 * missing. A reported body condition score is carried alongside as detail.
 */
export function herdConditionBand(herd: HerdSnapshot): HerdConditionBand {
  const raw = asRecord(herd);
  const conditionScore = asNumber(asRecord(raw['nutrition'])['conditionScore']);
  const health = asNumber(herd.healthPct);
  const welfare = asNumber(asRecord(raw['welfare'])['score']);
  const value = health ?? welfare;
  const source =
    health !== undefined
      ? ('health' as const)
      : welfare !== undefined
        ? ('welfare' as const)
        : undefined;
  const conditionNote =
    conditionScore === undefined
      ? ''
      : ` Body condition score ${conditionScore}.`;
  // The engine publishes a bounded condition-score trend next to the history;
  // carrying it here lets the gauge say which way the herd is going instead of
  // drawing one flat reading.
  const trendRecord = asRecord(raw['bcsTrend']);
  const trendDirection = asText(trendRecord['direction']);
  const trendEntries = asNumber(trendRecord['entries']);
  const trendNote =
    trendDirection === undefined
      ? ''
      : ` Body-condition trend ${trendDirection}${
          trendEntries === undefined ? '' : ` over ${trendEntries} readings`
        }.`;
  if (value === undefined) {
    return {
      band: 'unknown',
      label: 'Not tested',
      tone: 'muted',
      ...(conditionScore === undefined ? {} : { conditionScore }),
      detail: `No health or welfare reading reported (not tested); this is not a pass.${conditionNote}${trendNote}`,
    };
  }
  const band: ConditionBandId =
    value >= 80 ? 'good' : value >= 60 ? 'fair' : 'poor';
  return {
    band,
    label: band === 'good' ? 'Good' : band === 'fair' ? 'Fair' : 'Poor',
    tone: band === 'good' ? 'success' : band === 'fair' ? 'warning' : 'danger',
    value,
    ...(source === undefined ? {} : { source }),
    ...(conditionScore === undefined ? {} : { conditionScore }),
    detail: `${value}% ${source === 'welfare' ? 'welfare score' : 'health'}.${conditionNote}${trendNote}`,
  };
}

function references(record: EntityRecordView, herdId: string): boolean {
  if (record.id === herdId) return true;
  if (record.links?.includes(herdId) === true) return true;
  return Object.entries(record.fields ?? {}).some(
    ([key, value]) => /id/i.test(key) && String(value) === herdId,
  );
}

function linkedRows(
  records: readonly EntityRecordView[],
  herdId: string,
  kind: RegExp,
): LinkedRow[] {
  return records.flatMap((record) => {
    if (!kind.test(record.kind) || !references(record, herdId)) return [];
    const rows = Object.entries(record.fields ?? {})
      .filter(([key, value]) => !(/id/i.test(key) && String(value) === herdId))
      .map(([key, value]) => ({
        label: words(key),
        value: formatField(key, value),
      }));
    return [
      {
        id: record.id,
        kind: record.kind,
        label: record.label ?? record.kind,
        rows,
      },
    ];
  });
}

/** Ration and feed-lot records that reference the herd. */
export function rationSummary(
  records: readonly EntityRecordView[],
  herdId: string,
): readonly LinkedRow[] {
  return linkedRows(records, herdId, RATION);
}

/** Sale, quote, cull or auction records that reference the herd. */
export function cullQuote(
  records: readonly EntityRecordView[],
  herdId: string,
): readonly LinkedRow[] {
  return linkedRows(records, herdId, SALE);
}

/** Alert lines whose id, message, enabling tool or data mention the herd. */
export function herdAlerts(
  alerts: readonly unknown[],
  herdId: string,
): readonly HerdAlert[] {
  const out: HerdAlert[] = [];
  for (const raw of alerts) {
    const alert = asRecord(raw);
    const id = asText(alert['id']) ?? '';
    const message = asText(alert['message']) ?? '';
    const hay = [
      id,
      message,
      asText(alert['enablingTool']) ?? '',
      ...Object.values(asRecord(alert['data'])).map((value) =>
        typeof value === 'object' && value !== null
          ? JSON.stringify(value)
          : String(value),
      ),
    ].join(' ');
    if (!hay.includes(herdId)) continue;
    out.push({
      id: id === '' ? `${herdId}:${out.length}` : id,
      message: message === '' ? hay.trim() : message,
      tone: SEVERITY[String(alert['severity'])] ?? 'info',
    });
  }
  return out;
}

/** Why a herd's sale-class actions are blocked right now, if they are. */
export interface SaleBlock {
  readonly reason: string;
  readonly daysRemaining?: number;
  readonly source?: string;
}

const SALE_ACTION_IDS = new Set([
  'sell-livestock',
  'auction-livestock',
  'process-livestock',
  'cull',
]);

/** True for the guided actions that move animals off the farm. */
export function isSaleAction(actionId: string): boolean {
  return SALE_ACTION_IDS.has(actionId);
}

/** Withdrawal-only block from the published treatment clocks. */
function withdrawalSaleBlock(
  herd: HerdSnapshot,
  records: readonly EntityRecordView[],
): SaleBlock | undefined {
  const withdrawal = asRecord(herd.withdrawal);
  const clocks = withdrawalClocks(herd, records).filter(
    (clock) => clock.days > 0,
  );
  const worst = clocks.reduce<WithdrawalClock | undefined>(
    (found, clock) =>
      found === undefined || clock.days > found.days ? clock : found,
    undefined,
  );
  const flagged = withdrawal['blocked'] === true || worst !== undefined;
  if (!flagged) return undefined;
  const direct = asNumber(withdrawal['daysRemaining']);
  const daysRemaining = worst?.days ?? direct;
  const source = worst?.label;
  const reason =
    source === undefined
      ? 'A treatment withdrawal blocks this sale.'
      : `${source} blocks this sale.`;
  return {
    reason,
    ...(daysRemaining === undefined ? {} : { daysRemaining }),
    ...(source === undefined ? {} : { source }),
  };
}

/**
 * First blocking cause for a herd's sale actions, in the engine's gate order:
 * movement standstill, then quarantine, then treatment withdrawal, with the
 * cause and days remaining so a disabled Sell button never looks like a bug.
 */
export function saleBlock(
  herd: HerdSnapshot,
  records: readonly EntityRecordView[] = [],
): SaleBlock | undefined {
  const standstill = standstillReadout(herd);
  if (standstill !== undefined && standstill.daysRemaining > 0) {
    return {
      reason: 'A movement standstill blocks this sale.',
      daysRemaining: standstill.daysRemaining,
      source: 'Standstill',
    };
  }
  if (standstill?.quarantined === true) {
    return {
      reason: 'A disease quarantine blocks this sale.',
      source: 'Quarantine',
    };
  }
  return withdrawalSaleBlock(herd, records);
}

export type SaleGateBlockId =
  | 'standstill'
  | 'quarantine'
  | 'withdrawal'
  | 'milk-hold'
  | 'cold-chain'
  | 'scc'
  | 'dump-share'
  | 'certificate'
  | 'contract'
  | 'lien'
  | 'traceability'
  | 'phi'
  | 'moisture'
  | 'sample-grade'
  | 'don'
  | 'cooler'
  | 'vase-life'
  | 'grade'
  | 'price'
  | 'buyer-test'
  | 'evasion';

/**
 * `warn` is a published check that does not refuse the sale but prices or
 * flags it (a drying discount, a suspected sample grade, a cull lot).
 */
export type SaleGateStatus = 'blocked' | 'open' | 'warn' | 'not-published';

/** One row of the ordered sale gate shown before a herd or cull sale. */
export interface SaleGateBlock {
  readonly id: SaleGateBlockId;
  readonly label: string;
  readonly status: SaleGateStatus;
  /** Engine reason, or why the check could not be made. */
  readonly detail?: string;
  readonly daysRemaining?: number;
  /** Resolvable tool that can clear the block, when one exists. */
  readonly remedy?: string;
}

/** Ordered sale gate: every check in engine order with its honest state. */
export interface SaleGateView {
  readonly blocked: boolean;
  readonly blocks: readonly SaleGateBlock[];
}

/**
 * Ordered sale gate for one herd, mirroring the engine's check order
 * (`livestock-sale-gate.ts`): standstill, quarantine, withdrawal, then the
 * checks the herd observation does not publish. A check the observation
 * cannot prove is `not-published`, never a green pass.
 */
export function saleGate(
  herd: HerdSnapshot,
  records: readonly EntityRecordView[] = [],
): SaleGateView {
  const standstill = standstillReadout(herd);
  const withdrawal = withdrawalSaleBlock(herd, records);
  const evasion = asRecord(herd.evasion);
  const evasionPathogen = asText(evasion['pathogen']);
  const evasionMovementId = asText(evasion['movementId']);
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
    withdrawal === undefined
      ? herd.withdrawal === undefined &&
        withdrawalClocks(herd, records).length === 0
        ? {
            id: 'withdrawal',
            label: 'Treatment withdrawal',
            status: 'not-published',
            detail:
              'Withdrawal state is not reported; treat the herd as still in withdrawal.',
          }
        : { id: 'withdrawal', label: 'Treatment withdrawal', status: 'open' }
      : {
          id: 'withdrawal',
          label: 'Treatment withdrawal',
          status: 'blocked',
          detail: withdrawal.reason,
          ...(withdrawal.daysRemaining === undefined
            ? {}
            : { daysRemaining: withdrawal.daysRemaining }),
        },
    ...(Object.keys(evasion).length === 0
      ? []
      : [
          {
            id: 'evasion' as const,
            label: 'Movement evasion',
            status: 'warn' as const,
            detail: `An unreported movement was logged${
              evasionPathogen === undefined ? '' : ` for ${evasionPathogen}`
            }${
              evasionMovementId === undefined
                ? ''
                : ` (movement ${evasionMovementId})`
            }; a sale refused after an evasion can carry a fine.`,
          },
        ]),
    (() => {
      const certificate = asRecord(herd.movementCertificate);
      const movementId =
        typeof certificate['movementId'] === 'string'
          ? certificate['movementId']
          : undefined;
      const certificateId =
        typeof certificate['certificateId'] === 'string'
          ? certificate['certificateId']
          : undefined;
      if (movementId === undefined) {
        return {
          id: 'certificate' as const,
          label: 'Movement certificate',
          status: 'not-published' as const,
          detail:
            'The herd observation carries no movement record; the engine checks a certificate at sale time.',
        };
      }
      return {
        id: 'certificate' as const,
        label: 'Movement certificate',
        status:
          certificateId === undefined ? ('warn' as const) : ('open' as const),
        detail:
          certificateId === undefined
            ? `Movement ${movementId} carries no certificate id; the sale gate can refuse it.`
            : `Movement ${movementId} carries certificate ${certificateId}.`,
      };
    })(),
    {
      id: 'traceability',
      label: 'Traceability',
      status: 'not-published',
      detail:
        'Traceability is published per saleable lot, not per herd; the sale receipt reports it.',
    },
    {
      id: 'buyer-test',
      label: 'Buyer test',
      status: 'not-published',
      detail:
        'No buyer test is recorded in the herd observation; the sale response reports any residue test.',
    },
  ];
  return {
    blocked: blocks.some((block) => block.status === 'blocked'),
    blocks,
  };
}

/* ------------------------------------------------------------------ */
/* Species module registry                                             */
/* ------------------------------------------------------------------ */

export type HerdSpeciesFamily =
  | 'poultry'
  | 'dairy'
  | 'sheep'
  | 'beef'
  | 'feedlot'
  | 'swine'
  | 'guardian'
  | 'bees'
  | 'other';

export type HerdTabId =
  | 'home'
  | 'feed'
  | 'health'
  | 'breeding'
  | 'sell'
  | 'history'
  | 'eggs'
  | 'lifecycle'
  | 'milking'
  | 'wool'
  | 'batch'
  | 'litter'
  | 'protection'
  | 'grazing';

export interface HerdTabSpec {
  readonly id: HerdTabId;
  readonly label: string;
  readonly hint: string;
}

const TAB_LIBRARY: Record<HerdTabId, HerdTabSpec> = {
  home: {
    id: 'home',
    label: 'Home',
    hint: 'Housing, condition gauge and feed/water reserve meters.',
  },
  feed: {
    id: 'feed',
    label: 'Feed',
    hint: 'Ration records plus feed and water days remaining.',
  },
  health: {
    id: 'health',
    label: 'Health',
    hint: 'Withdrawal clocks, sale blocks and herd alerts.',
  },
  breeding: {
    id: 'breeding',
    label: 'Breeding',
    hint: 'Reproduction timeline and the current lifecycle stage.',
  },
  sell: {
    id: 'sell',
    label: 'Sell',
    hint: 'Cull quote and whether a sale is blocked right now.',
  },
  history: {
    id: 'history',
    label: 'History',
    hint: 'Every linked record that references this herd.',
  },
  eggs: {
    id: 'eggs',
    label: 'Eggs',
    hint: 'Eggs ready to collect, laying head, lay multiplier and flock lighting.',
  },
  lifecycle: {
    id: 'lifecycle',
    label: 'Lifecycle',
    hint: 'Poultry batches from incubating to rearing, laying and finish.',
  },
  milking: {
    id: 'milking',
    label: 'Milking',
    hint: 'Lactation, bulk-tank temperature, cooler state and dump share.',
  },
  wool: {
    id: 'wool',
    label: 'Wool',
    hint: 'Fleece and copper band, condition score and fly risk.',
  },
  batch: {
    id: 'batch',
    label: 'Batch',
    hint: 'Average weight, market readiness and pen conditions.',
  },
  litter: {
    id: 'litter',
    label: 'Litter',
    hint: 'Newborns, bedding state and cold-wet risk.',
  },
  protection: {
    id: 'protection',
    label: 'Protection',
    hint: 'Predation risk band, protection effect and recovery steps.',
  },
  grazing: {
    id: 'grazing',
    label: 'Grazing',
    hint: 'Heat index, cold stress, drought forage factor and forage cover.',
  },
};

export interface SpeciesModule {
  readonly family: HerdSpeciesFamily;
  readonly label: string;
  readonly tabs: readonly HerdTabId[];
  /** False when the species must never be offered a sale action. */
  readonly sellable: boolean;
  /** Why a non-sellable species is kept off the sale list. */
  readonly sellNote?: string;
  /** Set when another desk owns this species and the herd page only links it. */
  readonly redirect?: string;
}

/**
 * One descriptor per species family: which tabs apply, whether the animal can
 * be sold and whether another desk owns it. New species become a row here
 * instead of a fork of the herd page.
 */
export function speciesModule(speciesId: string | undefined): SpeciesModule {
  const id = (speciesId ?? '').toLowerCase();
  if (/layer|broiler|chicken|poultry|hen|duck|turkey|goose/.test(id)) {
    // A meat bird finishes through the batch card; a layer's batch tab would
    // only repeat the egg panel, so it stays off.
    const meatBird = /broiler|fryer|roaster|meat.?bird/.test(id);
    return {
      family: 'poultry',
      label: 'Poultry',
      tabs: [
        'home',
        'feed',
        // A meat bird finishes through the batch card and lays no eggs; a
        // layer keeps the Eggs tab and gets no separate batch tab.
        ...(meatBird ? (['batch'] as const) : (['eggs'] as const)),
        'health',
        'lifecycle',
        'sell',
        'history',
      ],
      sellable: true,
    };
  }
  if (/dairy/.test(id)) {
    return {
      family: 'dairy',
      label: 'Dairy',
      tabs: [
        'home',
        'feed',
        'milking',
        'grazing',
        'health',
        'breeding',
        'sell',
        'history',
      ],
      sellable: true,
    };
  }
  if (/sheep|lamb|goat/.test(id)) {
    return {
      family: 'sheep',
      label: 'Sheep',
      tabs: [
        'home',
        'feed',
        'wool',
        'grazing',
        'health',
        'breeding',
        'protection',
        'sell',
        'history',
      ],
      sellable: true,
    };
  }
  if (/feedlot/.test(id)) {
    return {
      family: 'feedlot',
      label: 'Feedlot',
      tabs: ['home', 'feed', 'batch', 'grazing', 'health', 'sell', 'history'],
      sellable: true,
    };
  }
  if (/beef|cow_calf|cattle/.test(id)) {
    return {
      family: 'beef',
      label: 'Beef cattle',
      tabs: [
        'home',
        'feed',
        'grazing',
        'health',
        'breeding',
        'sell',
        'history',
      ],
      sellable: true,
    };
  }
  if (/swine|pig|hog|sow/.test(id)) {
    return {
      family: 'swine',
      label: 'Swine',
      tabs: ['home', 'feed', 'litter', 'health', 'breeding', 'sell', 'history'],
      sellable: true,
    };
  }
  if (/guardian|dog/.test(id)) {
    return {
      family: 'guardian',
      label: 'Guardian dog',
      tabs: ['home', 'feed', 'health', 'protection', 'history'],
      sellable: false,
      sellNote:
        'A guardian dog is retired, not sold: the engine has no sale path for it.',
    };
  }
  if (/bee|hive|colony|apiary/.test(id)) {
    return {
      family: 'bees',
      label: 'Bees',
      tabs: ['home', 'feed', 'health', 'history'],
      sellable: false,
      sellNote:
        'Hives are managed through the apiary tools, not sold as a herd.',
      redirect: 'Open the Apiary desk to manage hives, queens and honey.',
    };
  }
  return {
    family: 'other',
    label: 'Herd',
    tabs: ['home', 'feed', 'health', 'breeding', 'sell', 'history'],
    sellable: true,
  };
}

/** Tabs for one species in display order, with label and one-line hint. */
export function herdTabsFor(
  speciesId: string | undefined,
): readonly HerdTabSpec[] {
  return speciesModule(speciesId).tabs.map((id) => TAB_LIBRARY[id]);
}

/** True when the species must never be offered a sale-class action. */
export function speciesSellable(speciesId: string | undefined): boolean {
  return speciesModule(speciesId).sellable;
}

/* ------------------------------------------------------------------ */
/* Herd observation detail readers                                     */
/* ------------------------------------------------------------------ */

export interface FlyRiskBandWord {
  readonly label: string;
  readonly tone: 'danger' | 'success' | 'info';
}

/**
 * Named level and one-line meaning for the engine's fly-risk band. The engine
 * publishes `off`, `managed` or `high`; anything else is passed through raw.
 */
export function flyRiskBandWord(
  band: string | undefined,
): FlyRiskBandWord | undefined {
  if (band === undefined) return undefined;
  if (band === 'off') {
    return { label: 'off season - no fly activity forecast', tone: 'info' };
  }
  if (band === 'managed') {
    return { label: 'managed - fresh fly control active', tone: 'success' };
  }
  if (band === 'high') {
    return {
      label: 'high - fly season with no recent control',
      tone: 'danger',
    };
  }
  return { label: band, tone: 'info' };
}

export interface EggLayReadout {
  readonly uncollectedEggs: number;
  readonly layingHead: number;
  /** Absent when the observation does not publish a lay multiplier. */
  readonly layMultiplier?: number;
  readonly eggsPerHenPerDay?: number;
  readonly eggPremiumMultiplier?: number;
  readonly housingKind?: string;
  readonly housingGradeLabel?: string;
  readonly enablingTool?: string;
}

/** Poultry egg-lay readout the observation publishes; undefined off-poultry. */
export function eggLayReadout(herd: HerdSnapshot): EggLayReadout | undefined {
  const record = asRecord(herd.eggLay);
  const uncollectedEggs = asNumber(record['uncollectedEggs']);
  const layingHead = asNumber(record['layingHead']);
  const layMultiplier = asNumber(record['layMultiplier']);
  if (
    uncollectedEggs === undefined &&
    layingHead === undefined &&
    layMultiplier === undefined
  ) {
    return undefined;
  }
  const enablingTool = asText(record['enablingTool']);
  const eggsPerHenPerDay = asNumber(record['eggsPerHenPerDay']);
  const eggPremiumMultiplier = asNumber(record['eggPremiumMultiplier']);
  const housingKind = asText(record['housingKind']);
  const housingGradeLabel = asText(record['housingGradeLabel']);
  return {
    uncollectedEggs: uncollectedEggs ?? 0,
    layingHead: layingHead ?? 0,
    ...(layMultiplier === undefined ? {} : { layMultiplier }),
    ...(eggsPerHenPerDay === undefined ? {} : { eggsPerHenPerDay }),
    ...(eggPremiumMultiplier === undefined ? {} : { eggPremiumMultiplier }),
    ...(housingKind === undefined ? {} : { housingKind }),
    ...(housingGradeLabel === undefined ? {} : { housingGradeLabel }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
  };
}

export interface FlockReadout {
  readonly registered: boolean;
  readonly photoperiodHours?: number;
  readonly stimulatoryHours?: number;
  readonly daysToMolt?: number | null;
  readonly moltRecoveryRemaining?: number;
  readonly enablingTool?: string;
}

/** Poultry flock program readout; undefined when the flock block is absent. */
export function flockReadout(herd: HerdSnapshot): FlockReadout | undefined {
  const record = asRecord(herd.flock);
  if (Object.keys(record).length === 0) return undefined;
  const photoperiodHours = asNumber(record['photoperiodHours']);
  const stimulatoryHours = asNumber(record['stimulatoryHours']);
  const daysToMolt = record['daysToMolt'];
  const moltRecoveryRemaining = asNumber(record['moltRecoveryRemaining']);
  const enablingTool = asText(record['enablingTool']);
  return {
    registered: record['registered'] === true,
    ...(photoperiodHours === undefined ? {} : { photoperiodHours }),
    ...(stimulatoryHours === undefined ? {} : { stimulatoryHours }),
    ...(daysToMolt === null
      ? { daysToMolt: null }
      : asNumber(daysToMolt) === undefined
        ? {}
        : { daysToMolt: asNumber(daysToMolt) }),
    ...(moltRecoveryRemaining === undefined ? {} : { moltRecoveryRemaining }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
  };
}

export interface MilkReadout {
  readonly fatPct?: number;
  readonly proteinPct?: number;
  readonly testedYearIndex?: number;
  readonly testedDay?: number;
}

/** Milk components from the last test; undefined until the herd is tested. */
export function milkReadout(herd: HerdSnapshot): MilkReadout | undefined {
  const record = asRecord(herd.milk);
  const fatPct = asNumber(record['fatPct']);
  const proteinPct = asNumber(record['proteinPct']);
  const testedYearIndex = asNumber(record['testedYearIndex']);
  const testedDay = asNumber(record['testedDay']);
  if (
    fatPct === undefined &&
    proteinPct === undefined &&
    testedYearIndex === undefined &&
    testedDay === undefined
  ) {
    return undefined;
  }
  return {
    ...(fatPct === undefined ? {} : { fatPct }),
    ...(proteinPct === undefined ? {} : { proteinPct }),
    ...(testedYearIndex === undefined ? {} : { testedYearIndex }),
    ...(testedDay === undefined ? {} : { testedDay }),
  };
}

export interface MilkHoldReadout {
  readonly active: boolean;
  readonly untilTick: number | null;
  readonly remainingTicks: number;
  readonly daysRemaining: number;
}

/**
 * Dairy milk hold as the observation dates it. Absent means the observation
 * did not carry the field, which the desk must show as not published rather
 * than a clear hold; a published inactive hold is a real clear.
 */
export function milkHoldReadout(
  herd: HerdSnapshot,
): MilkHoldReadout | undefined {
  const record = asRecord(herd.milkHold);
  if (Object.keys(record).length === 0) return undefined;
  const untilTick = record['untilTick'];
  const remainingTicks = asNumber(record['remainingTicks']) ?? 0;
  const daysRemaining = asNumber(record['daysRemaining']) ?? 0;
  return {
    active: record['active'] === true,
    untilTick: typeof untilTick === 'number' ? untilTick : null,
    remainingTicks,
    daysRemaining,
  };
}

export interface WoolReadout {
  readonly grade: 'A' | 'B' | 'C';
  readonly daysSinceShear: number | null;
  readonly clipTakenThisYear: boolean;
  readonly clipLb?: number;
  readonly priceCentsPerLb?: number;
  readonly clipValueCents?: number;
}

/** Wool clip grade and fleece age the sheep observation publishes. */
export function woolReadout(herd: HerdSnapshot): WoolReadout | undefined {
  const record = asRecord(herd.wool);
  const grade = record['grade'];
  if (grade !== 'A' && grade !== 'B' && grade !== 'C') return undefined;
  const daysSinceShear = asNumber(record['daysSinceShear']);
  const clipLb = asNumber(record['clipLb']);
  const priceCentsPerLb = asNumber(record['priceCentsPerLb']);
  const clipValueCents = asNumber(record['clipValueCents']);
  return {
    grade,
    daysSinceShear: daysSinceShear ?? null,
    clipTakenThisYear: record['clipTakenThisYear'] === true,
    ...(clipLb === undefined ? {} : { clipLb }),
    ...(priceCentsPerLb === undefined ? {} : { priceCentsPerLb }),
    ...(clipValueCents === undefined ? {} : { clipValueCents }),
  };
}

export interface StandstillReadout {
  readonly daysRemaining: number;
  readonly quarantined: boolean;
}

/** Movement standstill / quarantine the observation publishes, when active. */
export function standstillReadout(
  herd: HerdSnapshot,
): StandstillReadout | undefined {
  const record = asRecord(herd.standstill);
  const daysRemaining = asNumber(record['daysRemaining']);
  const quarantined = record['quarantined'] === true;
  if ((daysRemaining ?? 0) <= 0 && !quarantined) return undefined;
  return { daysRemaining: daysRemaining ?? 0, quarantined };
}

export interface MineralCopperReadout {
  readonly speciesId?: string;
  readonly sensitive?: boolean;
  readonly toxicMgPerHead?: number | null;
  readonly copperMgPerKg?: number;
  readonly mineralInventoryKg?: number;
  readonly dailyNeedKg?: number;
  readonly doseMgPerHead?: number;
  readonly severityPct?: number;
  readonly marginMgPerHead?: number | null;
  readonly recommendedProductId?: string | null;
  /** Persisted copper dose stamps held against the dose-stamp cap. */
  readonly doseStamps?: number;
  readonly doseStampCap?: number;
  readonly note?: string;
  readonly withdrawal?: {
    readonly active: boolean;
    readonly copperCause: boolean;
    readonly ticksRemaining?: number;
    readonly daysRemaining?: number;
    readonly untilYearIndex?: number;
    readonly untilDay?: number;
  };
  readonly saleGate?: {
    readonly allowed?: boolean;
    readonly code?: string;
    readonly attributionCapped?: boolean;
    readonly attributionCapHead?: number;
  };
}

export interface MineralReadout {
  readonly deficiencyFlags: readonly string[];
  readonly copperBand?: string;
  readonly copper?: MineralCopperReadout;
}

/** Parses the bounded copper projection; every value stays engine-shaped. */
function mineralCopperReadout(
  value: unknown,
): MineralCopperReadout | undefined {
  const record = asRecord(value);
  if (Object.keys(record).length === 0) return undefined;
  const withdrawal = asRecord(record['withdrawal']);
  const gate = asRecord(record['saleGate']);
  const speciesId = asText(record['speciesId']);
  const toxicMgPerHead =
    record['toxicMgPerHead'] === null
      ? null
      : asNumber(record['toxicMgPerHead']);
  const marginMgPerHead =
    record['marginMgPerHead'] === null
      ? null
      : asNumber(record['marginMgPerHead']);
  const recommendedProductId =
    record['recommendedProductId'] === null
      ? null
      : asText(record['recommendedProductId']);
  const copperMgPerKg = asNumber(record['copperMgPerKg']);
  const mineralInventoryKg = asNumber(record['mineralInventoryKg']);
  const dailyNeedKg = asNumber(record['dailyNeedKg']);
  const doseMgPerHead = asNumber(record['doseMgPerHead']);
  const severityPct = asNumber(record['severityPct']);
  const note = asText(record['note']);
  const doseStamps = asNumber(record['doseStamps']);
  const doseStampCap = asNumber(record['doseStampCap']);
  const ticksRemaining = asNumber(withdrawal['ticksRemaining']);
  const daysRemaining = asNumber(withdrawal['daysRemaining']);
  const untilYearIndex = asNumber(withdrawal['untilYearIndex']);
  const untilDay = asNumber(withdrawal['untilDay']);
  const gateCode = asText(gate['code']);
  const attributionCapHead = asNumber(gate['attributionCapHead']);
  return {
    ...(speciesId === undefined ? {} : { speciesId }),
    ...(typeof record['sensitive'] === 'boolean'
      ? { sensitive: record['sensitive'] }
      : {}),
    ...(toxicMgPerHead === undefined ? {} : { toxicMgPerHead }),
    ...(copperMgPerKg === undefined ? {} : { copperMgPerKg }),
    ...(mineralInventoryKg === undefined ? {} : { mineralInventoryKg }),
    ...(dailyNeedKg === undefined ? {} : { dailyNeedKg }),
    ...(doseMgPerHead === undefined ? {} : { doseMgPerHead }),
    ...(severityPct === undefined ? {} : { severityPct }),
    ...(marginMgPerHead === undefined ? {} : { marginMgPerHead }),
    ...(recommendedProductId === undefined ? {} : { recommendedProductId }),
    ...(doseStamps === undefined ? {} : { doseStamps }),
    ...(doseStampCap === undefined ? {} : { doseStampCap }),
    ...(note === undefined ? {} : { note }),
    ...(Object.keys(withdrawal).length === 0
      ? {}
      : {
          withdrawal: {
            active: withdrawal['active'] === true,
            copperCause: withdrawal['copperCause'] === true,
            ...(ticksRemaining === undefined ? {} : { ticksRemaining }),
            ...(daysRemaining === undefined ? {} : { daysRemaining }),
            ...(untilYearIndex === undefined ? {} : { untilYearIndex }),
            ...(untilDay === undefined ? {} : { untilDay }),
          },
        }),
    ...(Object.keys(gate).length === 0
      ? {}
      : {
          saleGate: {
            ...(gate['allowed'] === undefined
              ? {}
              : { allowed: gate['allowed'] === true }),
            ...(gateCode === undefined ? {} : { code: gateCode }),
            ...(gate['attributionCapped'] === undefined
              ? {}
              : { attributionCapped: gate['attributionCapped'] === true }),
            ...(attributionCapHead === undefined ? {} : { attributionCapHead }),
          },
        }),
  };
}

/** Mineral deficiency flags, copper band and copper projection. */
export function mineralReadout(herd: HerdSnapshot): MineralReadout | undefined {
  const record = asRecord(herd.mineral);
  const flags = Array.isArray(record['deficiencyFlags'])
    ? record['deficiencyFlags'].flatMap((flag) =>
        typeof flag === 'string' && flag.length > 0 ? [flag] : [],
      )
    : [];
  const copperBand = asText(record['copperBand']);
  const copper = mineralCopperReadout(record['copper']);
  if (flags.length === 0 && copperBand === undefined && copper === undefined) {
    return undefined;
  }
  return {
    deficiencyFlags: flags,
    ...(copperBand === undefined ? {} : { copperBand }),
    ...(copper === undefined ? {} : { copper }),
  };
}

export interface NutritionReadout {
  readonly conditionScore?: number;
  readonly feedDaysRemaining?: number;
  readonly waterDaysRemaining?: number;
  readonly frozenWaterFraction?: number;
  readonly readyForMarket?: boolean;
}

/** Body condition, published reserve days and market readiness. */
export function nutritionReadout(
  herd: HerdSnapshot,
): NutritionReadout | undefined {
  const record = asRecord(herd.nutrition);
  if (Object.keys(record).length === 0) return undefined;
  const conditionScore = asNumber(record['conditionScore']);
  const feedDaysRemaining = asNumber(record['feedDaysRemaining']);
  const waterDaysRemaining = asNumber(record['waterDaysRemaining']);
  const frozenWaterFraction = asNumber(record['frozenWaterFraction']);
  const readyForMarket = record['readyForMarket'];
  return {
    ...(conditionScore === undefined ? {} : { conditionScore }),
    ...(feedDaysRemaining === undefined ? {} : { feedDaysRemaining }),
    ...(waterDaysRemaining === undefined ? {} : { waterDaysRemaining }),
    ...(frozenWaterFraction === undefined ? {} : { frozenWaterFraction }),
    ...(typeof readyForMarket === 'boolean' ? { readyForMarket } : {}),
  };
}

export interface RationSwitchReadout {
  readonly active: boolean;
  readonly daysOnRation: number;
  readonly daysLeft: number;
  readonly endsYearIndex: number;
  readonly endsDay: number;
  readonly healthPenaltyPerDay?: number;
}

export interface RationReadout {
  readonly rationId?: string;
  readonly phase?: string;
  readonly components: readonly string[];
  readonly missing: readonly string[];
  readonly complete: boolean;
  readonly completeness: number;
  readonly substituteOnly: boolean;
  readonly outputMultiplier?: number;
  readonly code?: string;
  readonly forbidden: readonly string[];
  readonly switch?: RationSwitchReadout;
  readonly feedDaysRemaining?: number;
  readonly feedValueCentsPerKg?: number;
  readonly rationOutputDebitPct?: number;
  readonly bunkCmPerHead?: number;
}

/** Ration completeness, switch clock and feed cover the observation publishes. */
export function rationReadout(herd: HerdSnapshot): RationReadout | undefined {
  const record = asRecord(herd.ration);
  if (Object.keys(record).length === 0) return undefined;
  const completeness = asNumber(record['completeness']);
  if (completeness === undefined) return undefined;
  const switchRecord = asRecord(record['switchPenalty']);
  const daysOnRation = asNumber(switchRecord['daysOnRation']);
  const daysLeft = asNumber(switchRecord['daysLeft']);
  const endsYearIndex = asNumber(switchRecord['endsYearIndex']);
  const endsDay = asNumber(switchRecord['endsDay']);
  const healthPenaltyPerDay = asNumber(switchRecord['healthPenaltyPerDay']);
  const rationId = asText(record['rationId']);
  const phase = asText(record['phase']);
  const outputMultiplier = asNumber(record['outputMultiplier']);
  const code = asText(record['code']);
  const feedDaysRemaining = asNumber(record['feedDaysRemaining']);
  const feedValueCentsPerKg = asNumber(record['feedValueCentsPerKg']);
  const rationOutputDebitPct = asNumber(record['rationOutputDebitPct']);
  const bunkCmPerHead = asNumber(record['bunkCmPerHead']);
  return {
    ...(rationId === undefined ? {} : { rationId }),
    ...(phase === undefined ? {} : { phase }),
    components: asTextList(record['components']),
    missing: asTextList(record['missing']),
    complete: record['complete'] === true,
    completeness,
    substituteOnly: record['substituteOnly'] === true,
    ...(outputMultiplier === undefined ? {} : { outputMultiplier }),
    ...(code === undefined ? {} : { code }),
    forbidden: asTextList(record['forbidden']),
    ...(daysOnRation === undefined ||
    daysLeft === undefined ||
    endsYearIndex === undefined ||
    endsDay === undefined
      ? {}
      : {
          switch: {
            active: switchRecord['active'] === true,
            daysOnRation,
            daysLeft,
            endsYearIndex,
            endsDay,
            ...(healthPenaltyPerDay === undefined
              ? {}
              : { healthPenaltyPerDay }),
          },
        }),
    ...(feedDaysRemaining === undefined ? {} : { feedDaysRemaining }),
    ...(feedValueCentsPerKg === undefined ? {} : { feedValueCentsPerKg }),
    ...(rationOutputDebitPct === undefined ? {} : { rationOutputDebitPct }),
    ...(bunkCmPerHead === undefined ? {} : { bunkCmPerHead }),
  };
}

/** Table rows for the ration card; the ring and missing chips render apart. */
export function rationLines(readout: RationReadout): readonly HerdLine[] {
  const rows: HerdLine[] = [
    {
      label: 'Components',
      value:
        readout.components.length === 0
          ? 'none recorded'
          : readout.components.join(', '),
    },
  ];
  if (readout.missing.length > 0) {
    rows.push({
      label: 'Missing',
      value: readout.missing.join(', '),
      tone: 'danger',
    });
  }
  if (readout.forbidden.length > 0) {
    rows.push({
      label: 'Forbidden',
      value: readout.forbidden.join(', '),
      tone: 'danger',
    });
  }
  if (readout.outputMultiplier !== undefined) {
    rows.push({
      label: 'Ration output',
      value: `${Math.round(readout.outputMultiplier * 100)}%`,
      tone: readout.outputMultiplier < 1 ? 'warning' : 'success',
    });
  }
  if (
    readout.rationOutputDebitPct !== undefined &&
    readout.rationOutputDebitPct > 0
  ) {
    rows.push({
      label: 'Mixer calibration',
      value: `-${Math.round(readout.rationOutputDebitPct * 100)}%`,
      tone: 'warning',
    });
  }
  if (readout.switch !== undefined) {
    rows.push({
      label: 'Days on ration',
      value: String(readout.switch.daysOnRation),
    });
  }
  if (readout.feedDaysRemaining !== undefined) {
    rows.push({
      label: 'Feed days',
      value: String(readout.feedDaysRemaining),
      tone:
        readout.feedDaysRemaining < 1
          ? 'danger'
          : readout.feedDaysRemaining < 3
            ? 'warning'
            : 'info',
    });
  }
  if (readout.feedValueCentsPerKg !== undefined) {
    rows.push({
      label: 'Feed value',
      value: `${money(readout.feedValueCentsPerKg)}/kg`,
    });
  }
  if (readout.bunkCmPerHead !== undefined) {
    rows.push({
      label: 'Bunk space',
      value: `${readout.bunkCmPerHead} cm/head`,
    });
  }
  return rows;
}

export interface WelfareComponent {
  readonly id: string;
  readonly label: string;
  readonly value: number;
}

export interface WelfareReadout {
  readonly band?: string;
  readonly score?: number;
  readonly premiumMultiplier?: number;
  readonly eligible?: boolean;
  readonly components: readonly WelfareComponent[];
  readonly issues: readonly string[];
}

const WELFARE_COMPONENTS: readonly (readonly [string, string])[] = [
  ['space', 'Space'],
  ['housing', 'Housing'],
  ['health', 'Health'],
  ['bedding', 'Bedding'],
  ['scc', 'SCC'],
  ['care', 'Care'],
  ['procedure', 'Procedures'],
  ['facility', 'Facilities'],
];

/**
 * Welfare band plus the component scores the engine reports. The tile shows
 * the band; the components say why it is low without inventing a reason.
 */
export function welfareReadout(herd: HerdSnapshot): WelfareReadout | undefined {
  const record = asRecord(herd.welfare);
  if (Object.keys(record).length === 0) return undefined;
  const band = asText(record['band']);
  const score = asNumber(record['score']);
  const premiumMultiplier = asNumber(record['premiumMultiplier']);
  const eligible = record['eligible'];
  const rawComponents = asRecord(record['components']);
  const components: WelfareComponent[] = [];
  for (const [id, label] of WELFARE_COMPONENTS) {
    const value = asNumber(rawComponents[id]);
    if (value === undefined) continue;
    components.push({ id, label, value });
  }
  const issues = Array.isArray(record['issues'])
    ? record['issues'].flatMap((issue) =>
        typeof issue === 'string' && issue.length > 0 ? [issue] : [],
      )
    : [];
  return {
    ...(band === undefined ? {} : { band }),
    ...(score === undefined ? {} : { score }),
    ...(premiumMultiplier === undefined ? {} : { premiumMultiplier }),
    ...(typeof eligible === 'boolean' ? { eligible } : {}),
    components,
    issues,
  };
}

export interface TreatmentClock {
  readonly label: string;
  readonly days: number;
  readonly treatmentId?: string;
  readonly product?: string;
  /** Animals the treatment was given to, when the engine records them. */
  readonly animalIds?: readonly string[];
}

/**
 * Every active treatment clock with the product that owns it, longest first.
 * The generic withdrawal walker labels fields by key path; this reads the
 * engine's `withdrawalClocks` so the herd page can name the treatment itself.
 */
export function treatmentClocks(herd: HerdSnapshot): readonly TreatmentClock[] {
  const clocks = Array.isArray(herd.withdrawalClocks)
    ? herd.withdrawalClocks
    : [];
  const out: TreatmentClock[] = [];
  for (const raw of clocks) {
    const clock = asRecord(raw);
    const days = asNumber(clock['daysRemaining']);
    const ticks = asNumber(clock['ticksRemaining']);
    const treatmentId = asText(clock['treatmentId']);
    const product = asText(clock['product']);
    const animalIds = asTextList(clock['animalIds']);
    // A tick ordinal is not a day count. When the engine publishes only ticks,
    // the 4-ticks-per-day conversion is an estimate and the label says so.
    const fromTicks = days === undefined && ticks !== undefined;
    const label = `${product ?? treatmentId ?? 'Treatment'}${
      fromTicks ? ' (estimated from ticks)' : ''
    }`;
    const value = days ?? (ticks === undefined ? undefined : ticks / 4);
    if (value === undefined) continue;
    out.push({
      label,
      days: Math.round(value * 10) / 10,
      ...(treatmentId === undefined ? {} : { treatmentId }),
      ...(product === undefined ? {} : { product }),
      ...(animalIds.length === 0 ? {} : { animalIds }),
    });
  }
  return out.sort((left, right) => right.days - left.days);
}

export interface PoultryBatchStage {
  readonly id: string;
  readonly kind: string;
  readonly phase: string;
  readonly eggsSet: number;
  readonly hatched: number;
  readonly birdCount: number;
  /** Shell quality of the eggs this batch sets, when the engine publishes it. */
  readonly shellQualityPct?: number;
  /** Days until the next phase change, only when the engine dates it. */
  readonly daysLeft?: number;
  readonly note?: string;
}

/**
 * Poultry batch timeline from `poultryBatches`. Countdowns use the run-day
 * ordinal (yearIndex * 365 + day) so a hatch across a year boundary stays
 * correct; a batch without a dated next step reports no countdown.
 */
export function poultryBatchTimeline(
  herd: HerdSnapshot,
  currentDay?: number,
  currentYearIndex?: number,
): readonly PoultryBatchStage[] {
  const batches = Array.isArray(herd.poultryBatches) ? herd.poultryBatches : [];
  const now =
    currentDay === undefined
      ? undefined
      : (currentYearIndex ?? 0) * 365 + currentDay;
  const flock = flockReadout(herd);
  return batches.map((raw) => {
    const batch = asRecord(raw);
    const id = asText(batch['id']) ?? 'batch';
    const kind = asText(batch['kind']) ?? 'poultry';
    const phase = asText(batch['phase']) ?? 'unknown';
    const eggsSet = asNumber(batch['eggsSet']) ?? 0;
    const hatched = asNumber(batch['hatched']) ?? 0;
    const birdCount = asNumber(batch['birdCount']) ?? 0;
    const shellQualityPct = asNumber(batch['shellQualityPct']);
    let daysLeft: number | undefined;
    let note: string | undefined;
    const hatchOrdinal =
      asNumber(batch['hatchYearIndex']) === undefined ||
      asNumber(batch['hatchDay']) === undefined
        ? undefined
        : (asNumber(batch['hatchYearIndex']) ?? 0) * 365 +
          (asNumber(batch['hatchDay']) ?? 0);
    const moltOrdinal =
      asNumber(batch['moltYearIndex']) === undefined ||
      asNumber(batch['moltDay']) === undefined
        ? undefined
        : (asNumber(batch['moltYearIndex']) ?? 0) * 365 +
          (asNumber(batch['moltDay']) ?? 0);
    if (
      phase === 'incubating' &&
      hatchOrdinal !== undefined &&
      now !== undefined
    ) {
      daysLeft = Math.max(0, hatchOrdinal - now);
      note = 'to hatch';
    } else if (
      phase === 'laying' &&
      moltOrdinal !== undefined &&
      now !== undefined
    ) {
      daysLeft = Math.max(0, moltOrdinal - now);
      note = 'to molt';
    } else if (
      phase === 'rearing' &&
      flock?.daysToMolt !== undefined &&
      flock.daysToMolt !== null
    ) {
      daysLeft = flock.daysToMolt;
      note = 'to point of lay';
    }
    return {
      id,
      kind,
      phase,
      eggsSet,
      hatched,
      birdCount,
      ...(shellQualityPct === undefined ? {} : { shellQualityPct }),
      ...(daysLeft === undefined ? {} : { daysLeft }),
      ...(note === undefined ? {} : { note }),
    };
  });
}

/**
 * Species-specific header facts for the herd page, built only from values the
 * observation publishes. A missing value is omitted here; the tab that owns
 * it states "Not published" with the reason instead of guessing.
 */
export function speciesHeaderFacts(herd: HerdSnapshot): readonly HerdLine[] {
  const family = speciesModule(herd.species).family;
  const lines: HerdLine[] = [];
  const push = (label: string, value: string | undefined, tone?: HerdTone) => {
    if (value !== undefined) {
      lines.push({ label, value, ...(tone === undefined ? {} : { tone }) });
    }
  };
  if (family === 'poultry') {
    const eggs = eggLayReadout(herd);
    if (eggs !== undefined) {
      push('Eggs ready', String(eggs.uncollectedEggs));
      push('Laying head', String(eggs.layingHead));
      push(
        'Lay multiplier',
        eggs.layMultiplier === undefined ? undefined : `×${eggs.layMultiplier}`,
      );
    }
    const batches = Array.isArray(herd.poultryBatches)
      ? herd.poultryBatches
      : [];
    const byKind = new Map<string, number>();
    for (const raw of batches) {
      const batch = asRecord(raw);
      const kind =
        typeof batch['kind'] === 'string' && batch['kind'].length > 0
          ? batch['kind']
          : undefined;
      const count = asNumber(batch['birdCount']);
      if (kind !== undefined && count !== undefined) {
        byKind.set(kind, (byKind.get(kind) ?? 0) + count);
      }
    }
    if (byKind.size > 0) {
      push(
        'Hens by class',
        [...byKind.entries()]
          .map(([kind, count]) => `${kind} ${count}`)
          .join(' · '),
      );
    }
    const flockHealth = asNumber(herd.healthPct);
    push(
      'Flock health',
      flockHealth === undefined ? undefined : `${flockHealth}%`,
      flockHealth === undefined
        ? undefined
        : flockHealth < 60
          ? 'danger'
          : flockHealth < 80
            ? 'warning'
            : 'success',
    );
    const flock = flockReadout(herd);
    push(
      'Photoperiod',
      flock?.photoperiodHours === undefined
        ? undefined
        : `${flock.photoperiodHours} h`,
    );
    push(
      'Days to molt',
      flock?.daysToMolt === undefined || flock.daysToMolt === null
        ? undefined
        : String(flock.daysToMolt),
    );
    push(
      'Molt recovery',
      flock?.moltRecoveryRemaining === undefined
        ? undefined
        : `${flock.moltRecoveryRemaining} d`,
    );
  }
  if (family === 'dairy') {
    push(
      'Lactation day',
      asNumber(herd.lactationDay) === undefined
        ? undefined
        : String(herd.lactationDay),
    );
    push(
      'Tank temp',
      asNumber(herd.tankTempC) === undefined
        ? undefined
        : `${herd.tankTempC} °C`,
    );
    push(
      'Cooler',
      asText(herd.coolerWorking) === undefined
        ? undefined
        : herd.coolerWorking === true
          ? 'working'
          : 'down',
    );
    push(
      'Dump share',
      asNumber(herd.dumpShare) === undefined
        ? undefined
        : `${Math.round((asNumber(herd.dumpShare) ?? 0) * 100)}%`,
    );
  }
  if (family === 'sheep') {
    const mineral = mineralReadout(herd);
    push('Copper band', mineral?.copperBand);
    push('Fly risk', asText(herd.flyRiskBand));
    push(
      'Condition score',
      nutritionReadout(herd)?.conditionScore === undefined
        ? undefined
        : String(nutritionReadout(herd)?.conditionScore),
    );
  }
  if (family === 'guardian') {
    push('Predation risk', asText(herd.predationRiskBand));
    push(
      'Protection',
      asNumber(herd.predationProtectionPct) === undefined
        ? undefined
        : `${herd.predationProtectionPct}% avoided`,
    );
    push(
      'Days to peak',
      asNumber(herd.daysToPeak) === undefined
        ? undefined
        : String(herd.daysToPeak),
    );
  }
  if (family === 'swine') {
    push(
      'Newborns',
      asNumber(herd.newbornHead) === undefined
        ? undefined
        : String(herd.newbornHead),
    );
    push(
      'Bedding',
      herd.beddingDry === undefined
        ? undefined
        : herd.beddingDry
          ? 'dry'
          : 'stale',
      herd.beddingDry === false ? 'warning' : undefined,
    );
    push(
      'Cold-wet risk',
      herd.coldWetRisk === true ? 'yes' : undefined,
      'danger',
    );
  }
  if (family === 'feedlot' || family === 'beef') {
    const nutrition = nutritionReadout(herd);
    push(
      'Ready for market',
      nutrition?.readyForMarket === undefined
        ? undefined
        : nutrition.readyForMarket
          ? 'yes'
          : 'no',
    );
    push(
      'Avg weight',
      asNumber(herd.avgWeightKg) === undefined
        ? undefined
        : `${herd.avgWeightKg} kg`,
    );
  }
  const standstill = standstillReadout(herd);
  if (standstill !== undefined) {
    push(
      standstill.quarantined ? 'Quarantine' : 'Movement standstill',
      `${standstill.daysRemaining} day(s) left`,
      'warning',
    );
  }
  return lines;
}
