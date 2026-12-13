import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';
import {
  type HerdChoice,
  type HousingChoice,
  housingHeadroom,
} from './entity-choices';
import { asRecord } from './format';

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
  readonly calvingDue?: unknown;
  readonly lactationDay?: unknown;
  readonly productUnits?: unknown;
  readonly avgWeightKg?: unknown;
  readonly withdrawal?: unknown;
  readonly treatments?: unknown;
  readonly nutrition?: unknown;
  readonly welfare?: unknown;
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
  const dueDay = asNumber(asRecord(herd.calvingDue)['dueDay']);
  if (dueDay !== undefined) {
    reproduction.push({ label: 'Calving due', value: `day ${dueDay}` });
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
 * Breeding, calving and lactation entries for a herd. When `currentDay` is
 * supplied, a reported calving due day also gets its days left.
 */
export function reproTimeline(
  herd: HerdSnapshot,
  currentDay?: number,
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
  const dueDay = asNumber(asRecord(herd.calvingDue)['dueDay']);
  if (dueDay !== undefined) {
    entries.push({
      label: 'Calving due',
      day: dueDay,
      ...(currentDay === undefined ? {} : { daysLeft: dueDay - currentDay }),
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
      if (withdrawalish) {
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
  const dueDay = asNumber(asRecord(herd.calvingDue)['dueDay']);
  if (dueDay !== undefined) {
    stages.push({
      id: 'calving',
      label: 'Calving due',
      day: dueDay,
      ...(currentDay === undefined ? {} : { daysLeft: dueDay - currentDay }),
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
  if (value === undefined) {
    return {
      band: 'unknown',
      label: 'Unknown',
      tone: 'muted',
      ...(conditionScore === undefined ? {} : { conditionScore }),
      detail: `No health or welfare reading reported.${conditionNote}`,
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
    detail: `${value}% ${source === 'welfare' ? 'welfare score' : 'health'}.${conditionNote}`,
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

/**
 * Withdrawal or quarantine block for a herd's sale actions, with the cause and
 * the days remaining so a disabled Sell button never looks like a bug.
 */
export function saleBlock(
  herd: HerdSnapshot,
  records: readonly EntityRecordView[] = [],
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
