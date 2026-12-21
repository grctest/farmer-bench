import { sort } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type { EntityRecordView } from '@/api/types.ts';
import type { PlanLine } from './season-plan';
import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Manure plan]]
type Fields = Readonly<UnknownRecord>;

const round = (value: number): number => Math.round(value * 100) / 100;

function numberLike(fields: Fields, pattern: RegExp): number | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (!pattern.test(key)) continue;
    const number =
      typeof value === 'number'
        ? value
        : typeof value === 'string' && value.trim() !== ''
          ? Number(value)
          : undefined;
    if (number !== undefined && Number.isFinite(number)) return number;
  }
  return undefined;
}

function textLike(fields: Fields, pattern: RegExp): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (pattern.test(key) && typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

export interface ManureStorageGauge {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
  readonly fillPct?: number;
  readonly used?: number;
  readonly capacity?: number;
  readonly unit?: string;
  readonly daysToFull?: number;
  readonly overflowFineCents?: number;
  readonly spillDays?: number;
}

export function storageGauges(
  records: readonly EntityRecordView[],
): ManureStorageGauge[] {
  return records
    .filter((record) =>
      /lagoon|pit|stockpile|storage|tank|structure|manurefacility/i.test(
        record.kind,
      ),
    )
    .map((record) => {
      const fields = record.fields ?? {};
      const used = numberLike(fields, /volume|stored|level|depth/i);
      const capacity = numberLike(fields, /capacity|maximum/i);
      const reportedPct = numberLike(fields, /fill|pct|percent/i);
      const fillPct =
        used !== undefined && capacity !== undefined && capacity > 0
          ? round(Math.min(100, (used / capacity) * 100))
          : reportedPct;
      const unit = textLike(fields, /unit/i);
      const daysToFull = numberLike(fields, /days.?to.?full|inflow/i);
      const overflowFineCents = numberLike(
        fields,
        /overflow.*cents|fine.*cents/i,
      );
      const spillDays = numberLike(fields, /spill.*days|days.*spill/i);
      return {
        id: record.id,
        kind: record.kind,
        ...(record.label === undefined ? {} : { label: record.label }),
        ...(fillPct === undefined ? {} : { fillPct }),
        ...(used === undefined ? {} : { used }),
        ...(capacity === undefined ? {} : { capacity }),
        ...(unit === undefined ? {} : { unit }),
        ...(daysToFull === undefined ? {} : { daysToFull }),
        ...(overflowFineCents === undefined ? {} : { overflowFineCents }),
        ...(spillDays === undefined ? {} : { spillDays }),
      };
    });
}

export interface MmpStatus {
  readonly au?: number;
  readonly auCap?: number;
  readonly feeCents?: number;
  readonly latePenaltyPct?: number;
  readonly deadlineDay?: number;
}

export function mmpStatus(
  records: readonly EntityRecordView[],
): MmpStatus | undefined {
  for (const record of records) {
    const fields = record.fields ?? {};
    const au = numberLike(fields, /^(au|animal.?units?)$|animal.?unit.*count/i);
    const auCap = numberLike(fields, /au.?cap|animal.?unit.*cap|capacity.?au/i);
    const feeCents = numberLike(fields, /fee.*cents|annual.*fee/i);
    const latePenaltyPct = numberLike(fields, /late.*penalt|penalty.*pct/i);
    const deadlineDay = numberLike(fields, /deadline|due.?day/i);
    if (
      [au, auCap, feeCents, latePenaltyPct, deadlineDay].some(
        (value) => value !== undefined,
      )
    ) {
      return {
        ...(au === undefined ? {} : { au }),
        ...(auCap === undefined ? {} : { auCap }),
        ...(feeCents === undefined ? {} : { feeCents }),
        ...(latePenaltyPct === undefined ? {} : { latePenaltyPct }),
        ...(deadlineDay === undefined ? {} : { deadlineDay }),
      };
    }
  }
  return undefined;
}

export interface CompostStatus {
  readonly windrows?: number;
  readonly turn?: number;
  readonly turns?: number;
  readonly curingDays?: number;
  readonly cap?: number;
}

export function compostStatus(
  records: readonly EntityRecordView[],
): CompostStatus | undefined {
  for (const record of records) {
    if (!/compost/i.test(record.kind)) continue;
    const fields = record.fields ?? {};
    const windrows = numberLike(fields, /windrow/i);
    const turn = numberLike(
      fields,
      /^turn$|turn.?count|turn.?index|turn.?number/i,
    );
    const turns = numberLike(fields, /turns/i);
    const curingDays = numberLike(fields, /curing/i);
    const cap = numberLike(fields, /cap|limit/i);
    if (
      [windrows, turn, turns, curingDays, cap].some(
        (value) => value !== undefined,
      )
    ) {
      return {
        ...(windrows === undefined ? {} : { windrows }),
        ...(turn === undefined ? {} : { turn }),
        ...(turns === undefined ? {} : { turns }),
        ...(curingDays === undefined ? {} : { curingDays }),
        ...(cap === undefined ? {} : { cap }),
      };
    }
  }
  return undefined;
}

export interface WindrowCard {
  readonly id: string;
  readonly feedstockKg?: number;
  readonly finishedKg?: number;
  readonly turnCount?: number;
  readonly temperatureC?: number;
  readonly cured: boolean;
  readonly lastTurnDay?: number;
  readonly daysSinceTurn?: number;
  readonly turnDue: boolean;
  readonly ageDays?: number;
  readonly cureDays?: number;
  readonly cureTargetDays: number;
  readonly stage: 'turning' | 'curing' | 'ready';
}

// @lat: [[environmental-systems#Environmental systems#Manure storage and valorization]]
/** Turns required before a windrow can cure; mirrors the engine constant. */
export const COMPOST_TURNS_REQUIRED = 3;
/** Minimum days between turns; mirrors the engine turn interval. */
export const COMPOST_TURN_INTERVAL_DAYS = 7;
/** Days a windrow cures before it is ready; mirrors the engine constant. */
export const COMPOST_CURE_DAYS = 60;

/**
 * Windrow cards read from the walked compost records. The engine owns the
 * records; this only groups the published fields for display. Pass the current
 * crop-year index so an age can cross a year boundary without going negative.
 */
export function windrowCards(
  records: readonly EntityRecordView[],
  today: number,
  todayYearIndex = 0,
): WindrowCard[] {
  return records
    .filter((record) => /windrow|compost/i.test(record.kind))
    .map((record) => {
      const fields = record.fields ?? {};
      const cured = fields['cured'] === true;
      const turnCount = numberLike(fields, /^turnCount$|turn.?count/i);
      const lastTurnDay = numberLike(fields, /lastTurnDay|last.?turn.?day/i);
      const lastTurnYearIndex = numberLike(
        fields,
        /lastTurnYearIndex|last.?turn.?year/i,
      );
      const todayOrdinal = todayYearIndex * 365 + today;
      const daysSinceTurn =
        lastTurnDay === undefined
          ? undefined
          : Math.max(
              0,
              todayOrdinal -
                ((lastTurnYearIndex ?? todayYearIndex) * 365 + lastTurnDay),
            );
      const builtDay = numberLike(fields, /builtDay|built.?day/i);
      const builtYearIndex = numberLike(fields, /builtYearIndex|built.?year/i);
      const ageDays =
        builtDay === undefined
          ? undefined
          : Math.max(
              0,
              todayOrdinal -
                ((builtYearIndex ?? todayYearIndex) * 365 + builtDay),
            );
      const feedstockKg = numberLike(fields, /feedstock/i);
      const finishedKg = numberLike(fields, /finished/i);
      const temperatureC = numberLike(fields, /temperature|temp/i);
      const turnDue =
        !cured &&
        (turnCount ?? 0) < COMPOST_TURNS_REQUIRED &&
        (daysSinceTurn === undefined ||
          daysSinceTurn >= COMPOST_TURN_INTERVAL_DAYS);
      return {
        id: record.id,
        ...(feedstockKg === undefined ? {} : { feedstockKg }),
        ...(finishedKg === undefined || finishedKg <= 0 ? {} : { finishedKg }),
        ...(turnCount === undefined ? {} : { turnCount }),
        ...(temperatureC === undefined ? {} : { temperatureC }),
        cured,
        ...(lastTurnDay === undefined ? {} : { lastTurnDay }),
        ...(daysSinceTurn === undefined ? {} : { daysSinceTurn }),
        turnDue,
        ...(ageDays === undefined ? {} : { ageDays }),
        ...(ageDays === undefined
          ? {}
          : { cureDays: Math.min(ageDays, COMPOST_CURE_DAYS) }),
        cureTargetDays: COMPOST_CURE_DAYS,
        stage: cured
          ? 'ready'
          : (turnCount ?? 0) >= COMPOST_TURNS_REQUIRED
            ? 'curing'
            : 'turning',
      } satisfies WindrowCard;
    })
    .sort((left, right) => left.id.localeCompare(right.id));
}

/** One-word fill band paired with the percentage so colour is never alone. */
export function fillWord(pct: number): string {
  if (pct >= 95) return 'full';
  if (pct >= 80) return 'nearly full';
  if (pct >= 50) return 'filling';
  return 'roomy';
}

/** MMP AU meter; the threshold comes from the server, never a client guess. */
export interface MmpMeter {
  readonly au?: number;
  readonly thresholdAu?: number;
  readonly pct?: number;
  readonly band: 'over' | 'required' | 'exempt' | 'unknown';
  readonly sentence: string;
}

export function mmpMeter(input: {
  readonly au?: number;
  readonly thresholdAu?: number;
}): MmpMeter {
  const { au, thresholdAu } = input;
  if (au === undefined || thresholdAu === undefined || thresholdAu <= 0) {
    return {
      band: 'unknown',
      sentence:
        'Animal units are not published in this desk - the MMP status view quotes effective AU, fees and classification.',
    };
  }
  const pct = Math.min(100, round((au / thresholdAu) * 100));
  // The engine requires an MMP only above the threshold (mmpApplicable is
  // `au > threshold`), so exactly at the cap is still exempt.
  const band = au > thresholdAu ? 'required' : 'exempt';
  return {
    au,
    thresholdAu,
    pct,
    band,
    sentence: `${au} AU at the last filing against the ${thresholdAu} AU threshold - MMP ${band === 'required' ? 'required' : 'not required (SAFO exempt)'}.`,
  };
}

export interface PenaltyNotice {
  readonly id: string;
  readonly code: string;
  readonly message: string;
  readonly day: number;
  readonly yearIndex: number;
}

const PENALTY_NOTICE = /penalt|fine/i;

/**
 * Penalty notices grouped by the crop year the engine recorded them in.
 * The ledger journal only carries a day, but a notice carries its year, so
 * this is the one penalty history that can be grouped honestly.
 */
export function penaltyNotices(
  notices: readonly {
    readonly id: string;
    readonly code: string;
    readonly message: string;
    readonly day: number;
    readonly yearIndex: number;
  }[],
): PenaltyNotice[] {
  return sort(
    notices
      .filter((notice) => PENALTY_NOTICE.test(notice.code))
      .map((notice) => ({
        id: notice.id,
        code: notice.code,
        message: notice.message,
        day: notice.day,
        yearIndex: notice.yearIndex,
      })),
    (left, right) =>
      right.yearIndex - left.yearIndex ||
      right.day - left.day ||
      left.id.localeCompare(right.id),
  );
}

/** Mass in, mass out and mass on hand, each labelled from the engine ledger. */
export interface MassRow {
  readonly label: string;
  readonly kg: number;
}

export function massStrip(
  ledger:
    | {
        readonly filledKg: number;
        readonly appliedKg: number;
        readonly hauledKg: number;
        readonly windrowFeedKg: number;
        readonly clampLossKg: number;
      }
    | undefined,
  storedKg?: number,
): MassRow[] {
  if (ledger === undefined) return [];
  const rows: MassRow[] = [
    { label: 'Filled in', kg: ledger.filledKg },
    { label: 'Applied out', kg: ledger.appliedKg },
    { label: 'Hauled out', kg: ledger.hauledKg },
    { label: 'Composted', kg: ledger.windrowFeedKg },
    { label: 'Clamp loss', kg: ledger.clampLossKg },
  ];
  if (storedKg !== undefined) rows.push({ label: 'Stored now', kg: storedKg });
  return rows;
}

export interface NutrientRow {
  readonly label: string;
  readonly value: string;
  readonly estimate: true;
}

export function nutrientPreview(input: {
  tonnes?: number;
  n?: number;
  p?: number;
  k?: number;
}): NutrientRow[] {
  const rows: NutrientRow[] = [];
  const add = (label: string, rate: number | undefined): void => {
    if (rate === undefined) return;
    const value =
      input.tonnes === undefined
        ? `${round(rate)} per unit`
        : `${round(rate)} per unit → ${round(rate * input.tonnes)} total`;
    rows.push({ label, value, estimate: true });
  };
  add('N', input.n);
  add('P2O5', input.p);
  add('K2O', input.k);
  return rows;
}

export interface SetbackRow {
  readonly label: string;
  readonly distanceM?: number;
  readonly minM?: number;
  readonly status: 'ok' | 'warn' | 'unknown';
}

const SETBACKS = [
  {
    pattern: /outstanding|oiw|exceptional/i,
    label: 'Outstanding water',
    min: 243.84,
  },
  { pattern: /well/i, label: 'Well', min: 30 },
  { pattern: /water|stream|ditch/i, label: 'Water / stream', min: 60.96 },
  { pattern: /house|residence|neighbour/i, label: 'House', min: 90 },
] as const;

export function setbackChecks(fields: Fields): SetbackRow[] {
  const rows: SetbackRow[] = [];
  for (const [key, value] of Object.entries(fields)) {
    if (!/setback|distance|buffer/i.test(key)) continue;
    const distance = typeof value === 'number' ? value : Number(String(value));
    if (!Number.isFinite(distance)) continue;
    const rule = SETBACKS.find((entry) => entry.pattern.test(key));
    rows.push({
      label: rule?.label ?? key,
      distanceM: distance,
      ...(rule === undefined ? {} : { minM: rule.min }),
      status:
        rule === undefined ? 'unknown' : distance >= rule.min ? 'ok' : 'warn',
    });
  }
  return rows;
}

/**
 * Values the spread preview read from the field that the application tool
 * accepts under its own name. Only same-unit keys are carried (snow in cm,
 * frozen ground as a boolean): a setback in metres is never relabelled as
 * feet, so the form keeps asking for anything it cannot prove.
 */
export function carryPreviewedArgs(
  actionKeys: readonly string[],
  fields: Fields,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const carry = (actionPattern: RegExp, fieldPattern: RegExp): void => {
    const key = actionKeys.find((entry) => actionPattern.test(entry));
    if (key === undefined) return;
    for (const [fieldKey, value] of Object.entries(fields)) {
      if (!fieldPattern.test(fieldKey)) continue;
      if (typeof value === 'number' || typeof value === 'boolean') {
        out[key] = value;
        return;
      }
    }
  };
  carry(/^(snow_cover_cm|snowCoverCm)$/, /snow/i);
  carry(/^(ground_frozen|groundFrozen)$/, /ground_?frozen/i);
  // The water buffer is metres on both sides; a distance in km is never
  // relabelled as metres.
  carry(/^buffer_m$/, /^waterSetbackM$/);
  return out;
}

export function spreadWindow(fields: Fields): string[] {
  const warnings: string[] = [];
  const snow = numberLike(fields, /snow/i);
  if (snow !== undefined && snow > 0) {
    warnings.push(`Snow cover ${snow} cm: winter rules may apply.`);
  }
  if (fields['ground_frozen'] === true || fields['groundFrozen'] === true) {
    warnings.push('Ground is frozen: winter rules may apply.');
  }
  const winter = textLike(fields, /winter/i);
  if (winter !== undefined) warnings.push(`Winter assessment: ${winter}`);
  return warnings;
}

export interface ManurePlanInput {
  readonly fieldId?: string;
  readonly acres?: number;
  readonly tonnes?: number;
  readonly storage?: ManureStorageGauge;
  readonly mmp?: MmpStatus;
  readonly currentDay?: number;
  readonly action?: GameActionView;
  readonly setbacks?: readonly SetbackRow[];
  readonly nutrients?: readonly NutrientRow[];
  readonly windowWarnings?: readonly string[];
}

export interface ManurePlan {
  readonly lines: readonly PlanLine[];
  readonly warnings: readonly string[];
  /** A gate the engine will refuse on, with the reason in words. */
  readonly blockedReason?: string;
}

export function manurePlan(input: ManurePlanInput): ManurePlan {
  const lines: PlanLine[] = [];
  if (input.fieldId !== undefined) {
    lines.push({ label: 'Field', value: input.fieldId });
  }
  if (input.acres !== undefined) {
    lines.push({ label: 'Acres', value: String(input.acres) });
  }
  if (input.tonnes !== undefined) {
    lines.push({ label: 'Amount', value: `${input.tonnes} t` });
  }
  if (input.storage?.fillPct !== undefined) {
    lines.push({
      label: 'Storage fill',
      value: `${input.storage.fillPct}%`,
      tone: input.storage.fillPct >= 90 ? 'danger' : 'info',
    });
  }
  if (input.mmp?.au !== undefined) {
    lines.push({
      label: 'MMP',
      value: `${input.mmp.au}${input.mmp.auCap === undefined ? '' : ` / ${input.mmp.auCap}`} AU`,
      tone:
        input.mmp.auCap !== undefined && input.mmp.au > input.mmp.auCap
          ? 'danger'
          : 'info',
    });
  }
  if (input.mmp?.deadlineDay !== undefined) {
    lines.push({
      label: 'Compliance deadline',
      value: `day ${input.mmp.deadlineDay}`,
    });
  }
  for (const nutrient of input.nutrients ?? []) {
    lines.push({
      label: nutrient.label,
      value: `${nutrient.value} (estimate)`,
      tone: 'muted',
    });
  }
  if (input.action !== undefined) {
    lines.push({ label: 'Operation', value: input.action.label });
  }

  const warnings: string[] = [...(input.windowWarnings ?? [])];
  for (const setback of input.setbacks ?? []) {
    if (setback.status === 'warn') {
      warnings.push(
        `${setback.label} setback is ${setback.distanceM} m; check the separation rule.`,
      );
    }
  }
  if ((input.storage?.fillPct ?? 0) >= 90) {
    warnings.push('Storage is nearly full; spread or haul soon.');
  }
  if (
    input.mmp?.deadlineDay !== undefined &&
    input.currentDay !== undefined &&
    input.mmp.deadlineDay - input.currentDay <= 14
  ) {
    warnings.push('Compliance deadline is within 14 days.');
  }
  const failedSetback = (input.setbacks ?? []).find(
    (setback) => setback.status === 'warn',
  );
  const blockedReason =
    failedSetback === undefined
      ? undefined
      : `${failedSetback.label} setback is ${failedSetback.distanceM} m, below the separation minimum.`;
  return {
    lines,
    warnings,
    ...(blockedReason === undefined ? {} : { blockedReason }),
  };
}
