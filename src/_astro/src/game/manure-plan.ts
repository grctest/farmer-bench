import type { EntityRecordView } from '@/api/types.ts';
import type { PlanLine } from './season-plan';
import type { GameActionView } from './types';

type Fields = Readonly<Record<string, unknown>>;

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
      /lagoon|pit|stockpile|storage|tank|structure/i.test(record.kind),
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
    const turn = numberLike(fields, /^turn$|turn.?index|turn.?number/i);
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
  readonly status: 'ok' | 'warn' | 'unknown';
}

const SETBACKS = [
  { pattern: /water|stream|ditch|well/i, label: 'Water / well', min: 30 },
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
      status:
        rule === undefined ? 'unknown' : distance >= rule.min ? 'ok' : 'warn',
    });
  }
  return rows;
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
  return { lines, warnings };
}
