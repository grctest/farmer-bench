import { sort, sortBy, sumBy } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';
import { asRecord } from './format';
import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Processing plan]]
export type ProcessingTone =
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'muted';

export interface ProcessingLine {
  readonly label: string;
  readonly value: string;
  readonly tone?: ProcessingTone;
}

export interface ProcessingInput {
  readonly id: string;
  readonly productId?: string;
  readonly quantity?: number;
  readonly unit?: string;
  readonly valueCents?: number;
  readonly grade?: string;
  readonly daysHeld?: number;
}

export interface ProcessingPlan {
  readonly lines: readonly ProcessingLine[];
  readonly warnings: readonly string[];
  readonly estimate?: string;
}

export interface ProcessingPlanInput {
  readonly lot: ProcessingInput | undefined;
  /** Raw record fields; scanned for engine-reported output and shelf life. */
  readonly fields?: Readonly<Record<string, unknown>>;
  readonly action?: GameActionView;
}

const INPUT_KIND = /lot|inventory|batch|product|finished|output/i;
const EXPECTED = /yield|output|finished|expected/i;
const SHELF = /shelf|expiry/i;
const DAYS = /days?/i;
const CAPACITY = /capacity|full|overflow/i;

function firstKey(
  fields: Readonly<Record<string, unknown>>,
  patterns: readonly RegExp[],
): unknown {
  for (const pattern of patterns) {
    const key = Object.keys(fields).find((entry) => pattern.test(entry));
    if (key !== undefined) return fields[key];
  }
  return undefined;
}

function asText(value: unknown): string | undefined {
  if (typeof value === 'string') return value.length === 0 ? undefined : value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return undefined;
}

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

/** Lots, batches and inventory records normalized for the processing wizard. */
export function processingInputs(
  records: readonly EntityRecordView[],
): ProcessingInput[] {
  return records
    .filter((record) => INPUT_KIND.test(record.kind))
    .filter((record) => !/processing|manure/i.test(record.kind))
    .map((record) => {
      const fields = asRecord(record.fields);
      const productId = asText(
        firstKey(fields, [/^product(Id|_id)?$/i, /product/i]),
      );
      const quantity = asNumber(
        firstKey(fields, [/^(quantity|qty)$/i, /quantity|qty/i]),
      );
      const unit = asText(firstKey(fields, [/^unit$/i, /unit/i]));
      const valueCents = asNumber(firstKey(fields, [/valueCents$/i, /value/i]));
      const grade = asText(firstKey(fields, [/^grade$/i, /grade|quality/i]));
      const daysHeld = asNumber(
        firstKey(fields, [
          /^(daysHeld|days_held|daysInStorage|storageDays|ageDays)$/i,
          /held|stored|storage|age/i,
        ]),
      );
      return {
        id: record.id,
        ...(productId === undefined ? {} : { productId }),
        ...(quantity === undefined ? {} : { quantity }),
        ...(unit === undefined ? {} : { unit }),
        ...(valueCents === undefined ? {} : { valueCents }),
        ...(grade === undefined ? {} : { grade }),
        ...(daysHeld === undefined ? {} : { daysHeld }),
      };
    });
}

/** Batch preview from the lot record; yields are only shown when the engine reports them. */
export function processingPlan(input: ProcessingPlanInput): ProcessingPlan {
  const { lot, action } = input;
  const fields = input.fields ?? {};
  const expected = lot === undefined ? undefined : firstKey(fields, [EXPECTED]);
  const shelf =
    lot === undefined
      ? undefined
      : (firstKey(fields, [SHELF]) ?? firstKey(fields, [DAYS]));
  const lines: ProcessingLine[] = [];

  if (lot !== undefined) {
    lines.push({ label: 'Input', value: lot.id });
    lines.push({
      label: 'Product',
      value: lot.productId ?? 'unknown',
      ...(lot.productId === undefined ? { tone: 'muted' as const } : {}),
    });
    lines.push({
      label: 'Quantity',
      value:
        lot.quantity === undefined
          ? 'unknown'
          : `${lot.quantity}${lot.unit === undefined ? '' : ` ${lot.unit}`}`,
      ...(lot.quantity === undefined
        ? { tone: 'muted' as const }
        : lot.quantity <= 0
          ? { tone: 'danger' as const }
          : {}),
    });
    lines.push({ label: 'Value', value: money(lot.valueCents) });
    lines.push({
      label: 'Expected output',
      value:
        expected === undefined ? 'unknown until processed' : String(expected),
      ...(expected === undefined ? { tone: 'muted' as const } : {}),
    });
    if (shelf !== undefined) {
      lines.push({
        label: 'Shelf life',
        value: typeof shelf === 'number' ? `${shelf} days` : String(shelf),
      });
    }
  }

  const warnings: string[] = [];
  if (lot !== undefined && lot.quantity === undefined) {
    warnings.push(
      'No quantity is recorded for this lot; check the record before processing.',
    );
  } else if (
    lot !== undefined &&
    lot.quantity !== undefined &&
    lot.quantity <= 0
  ) {
    warnings.push('Quantity must be greater than zero to process.');
  }
  if (
    Object.entries(fields).some(
      ([key, value]) => CAPACITY.test(key) && value === true,
    )
  ) {
    warnings.push('Storage is full; free capacity before processing.');
  }
  if (action === undefined) {
    warnings.push('No processing action is available for this lot.');
  } else if (!action.available) {
    warnings.push(
      `${action.label} is unavailable${
        action.reason === undefined ? '' : `: ${action.reason}`
      }.`,
    );
  }

  return {
    lines,
    warnings,
    ...(expected === undefined ? {} : { estimate: String(expected) }),
  };
}

/** One owned line's capacity and economics, as the desk projection publishes them. */
export interface ProcessingLineInput {
  readonly id?: string;
  readonly kind: string;
  readonly label: string;
  readonly capacityKgPerDay: number;
  readonly remainingKg: number;
  readonly usedTodayKg?: number;
  readonly yieldRatio: number;
  readonly shelfLifeDays: number;
  readonly salePriceCentsPerKg: number;
  readonly inputProductId: string;
  readonly inputAliases: readonly string[];
  /** Engine labour minutes per kg of input, when the line profile publishes it. */
  readonly labourMinutesPerKg?: number;
  /** Engine energy charge per kg of input, cents, when published. */
  readonly energyCentsPerKg?: number;
  /** Published value-added labour rate, cents per minute. */
  readonly labourCentsPerMinute?: number;
}

/** True when a line's published input ids accept the lot's product. */
export function lineAccepts(
  line: Pick<ProcessingLineInput, 'inputProductId' | 'inputAliases'>,
  productId: string | undefined,
): boolean {
  if (productId === undefined) return false;
  return (
    productId === line.inputProductId || line.inputAliases.includes(productId)
  );
}

/**
 * Aging bands per line, in days left before spoilage. These are presentation
 * thresholds for the clock, not engine constants: the shelf life itself comes
 * from the server profile.
 */
export const PROCESSING_AGING_THRESHOLDS: Readonly<
  Record<string, { readonly amberDays: number; readonly redDays: number }>
> = {
  cheese: { amberDays: 15, redDays: 5 },
  butter: { amberDays: 10, redDays: 3 },
  canning: { amberDays: 45, redDays: 10 },
  freezing: { amberDays: 30, redDays: 7 },
  curing: { amberDays: 20, redDays: 5 },
  bouquet: { amberDays: 3, redDays: 1 },
  wreath: { amberDays: 4, redDays: 1 },
  dried_flowers: { amberDays: 45, redDays: 10 },
  postharvest: { amberDays: 3, redDays: 1 },
};

export interface AgingRung {
  readonly band: 'fresh' | 'amber' | 'red' | 'unknown';
  readonly tone: ProcessingTone;
  readonly sentence: string;
}

/** Text-first aging rung: the band changes the wording, not only the colour. */
export function agingLadder(input: {
  readonly kind: string;
  readonly label?: string;
  readonly daysLeft: number | undefined;
  readonly kgAtRisk?: number;
}): AgingRung {
  const { kind, daysLeft } = input;
  const label = input.label ?? kind;
  if (daysLeft === undefined) {
    return {
      band: 'unknown',
      tone: 'muted',
      sentence: 'Shelf clock not published for this lot.',
    };
  }
  const threshold = PROCESSING_AGING_THRESHOLDS[kind] ?? {
    amberDays: 15,
    redDays: 5,
  };
  const risk =
    input.kgAtRisk === undefined ? '' : ` - ${input.kgAtRisk} kg at risk`;
  if (daysLeft <= threshold.redDays) {
    return {
      band: 'red',
      tone: 'danger',
      sentence: `${daysLeft} days - sell this ${label.toLowerCase()} now${risk}`,
    };
  }
  if (daysLeft <= threshold.amberDays) {
    return {
      band: 'amber',
      tone: 'warning',
      sentence: `${daysLeft} days left - plan the sale${risk}`,
    };
  }
  if (daysLeft > 365) {
    return {
      band: 'fresh',
      tone: 'success',
      sentence: `${daysLeft} days left - a year is still a clock${risk}`,
    };
  }
  return {
    band: 'fresh',
    tone: 'success',
    sentence: `${daysLeft} days left${risk}`,
  };
}

/** Packhouse grade ladder, worst to best, as the postharvest lines stamp it. */
export const POSTHARVEST_GRADE_LADDER = [
  'cull',
  'C',
  'B',
  'A',
  'premium',
] as const;

/** Florist bunch ladder, cull to premium, as the flower bench stamps it. */
export const FLORIST_GRADE_LADDER = [
  'cull',
  'florist_c',
  'florist_b',
  'florist_a',
] as const;

export type LadderRungState = 'below' | 'current' | 'above' | 'unmarked';

export interface LadderRung {
  readonly label: string;
  readonly state: LadderRungState;
}

export interface GradeLadder {
  readonly rungs: readonly LadderRung[];
  readonly sentence: string;
}

/**
 * One grade's position on a published ladder. Only the current grade is
 * known: the engine does not publish the grade a lot carried before a
 * processing step, so the ladder marks a position and never invents a
 * `was -> now` pair.
 */
export function gradeLadder(
  grade: string | null | undefined,
  ladder: readonly string[] = POSTHARVEST_GRADE_LADDER,
  previousGrade?: string | null,
): GradeLadder {
  const needle =
    grade === null || grade === undefined ? undefined : grade.toLowerCase();
  const index =
    needle === undefined
      ? -1
      : ladder.findIndex((rung) => rung.toLowerCase() === needle);
  if (index < 0) {
    return {
      rungs: ladder.map((label) => ({ label, state: 'unmarked' })),
      sentence: `${grade ?? 'Ungraded'} is not on this ladder - read the lot stamp.`,
    };
  }
  const previousNeedle =
    previousGrade === null || previousGrade === undefined
      ? undefined
      : previousGrade.toLowerCase();
  const previousIndex =
    previousNeedle === undefined
      ? -1
      : ladder.findIndex((rung) => rung.toLowerCase() === previousNeedle);
  const hasWas = previousIndex >= 0 && previousIndex !== index;
  return {
    rungs: ladder.map((label, rung) => ({
      label,
      state: rung < index ? 'below' : rung === index ? 'current' : 'above',
    })),
    sentence: hasWas
      ? `Now ${ladder[index]} - was ${ladder[previousIndex]} before processing.`
      : `Now ${ladder[index]} - the grade before processing is not published, so no was/now pair is shown.`,
  };
}

/** The profile fields a comparison needs; capacity is not one of them. */
export type ProcessingProfileInput = Pick<
  ProcessingLineInput,
  | 'kind'
  | 'label'
  | 'yieldRatio'
  | 'salePriceCentsPerKg'
  | 'shelfLifeDays'
  | 'inputProductId'
  | 'inputAliases'
>;

export interface CompareRow {
  readonly kind: string;
  readonly label: string;
  readonly outputKg: number;
  readonly priceCentsPerKg: number;
  readonly grossCents: number;
  readonly shelfLifeDays: number;
}

/** The same lot priced across every compatible line: which earns more? */
export function compareStrip(
  inputKg: number | undefined,
  productId: string | undefined,
  lines: readonly ProcessingProfileInput[],
): CompareRow[] {
  if (inputKg === undefined || inputKg <= 0) return [];
  return sortBy(
    lines
      .filter((line) => lineAccepts(line, productId))
      .map((line) => {
        const outputKg = Math.round(inputKg * line.yieldRatio * 1000) / 1000;
        return {
          kind: line.kind,
          label: line.label,
          outputKg,
          priceCentsPerKg: line.salePriceCentsPerKg,
          grossCents: Math.round(outputKg * line.salePriceCentsPerKg),
          shelfLifeDays: line.shelfLifeDays,
        };
      }),
    [(left) => left.grossCents, 'desc'],
  );
}

export interface CapacityLotSlice {
  readonly lotId: string;
  readonly kg: number;
  readonly productId?: string;
}

export interface CapacityLinePlan {
  readonly lineId: string;
  readonly label: string;
  readonly kind: string;
  readonly capacityKg: number;
  readonly remainingKg: number;
  readonly plannedKg: number;
  readonly lots: readonly CapacityLotSlice[];
}

export interface CapacityLeftover {
  readonly lotId: string;
  readonly kg: number;
  readonly reason: string;
}

export interface CapacityPlan {
  readonly totalRemainingKg: number;
  readonly totalPlannedKg: number;
  readonly spareKg: number;
  readonly assignments: readonly CapacityLinePlan[];
  readonly leftovers: readonly CapacityLeftover[];
}

/**
 * Today's capacity plan across every owned line. This is a plan, not a
 * booking: it only divides the published remaining kg of each line across the
 * raw lots that line accepts, oldest stock first. The engine still caps each
 * batch at its own remaining capacity, so nothing here is a promise.
 */
export function capacityPlan(input: {
  readonly lines: readonly ProcessingLineInput[];
  readonly lots: readonly ProcessingInput[];
}): CapacityPlan {
  const remaining = input.lines.map((line) => Math.max(0, line.remainingKg));
  const planned: CapacityLotSlice[][] = input.lines.map(() => []);
  const leftovers: CapacityLeftover[] = [];
  const ordered = sort(
    input.lots,
    (left, right) =>
      (right.daysHeld ?? -1) - (left.daysHeld ?? -1) ||
      (right.quantity ?? 0) - (left.quantity ?? 0) ||
      left.id.localeCompare(right.id),
  );
  for (const lot of ordered) {
    if (lot.quantity === undefined || lot.quantity <= 0) {
      leftovers.push({
        lotId: lot.id,
        kg: 0,
        reason:
          lot.quantity === undefined
            ? 'No quantity is recorded for this lot.'
            : 'The lot is empty.',
      });
      continue;
    }
    const compatible = sortBy(
      input.lines
        .map((line, index) => ({ line, index }))
        .filter(({ line }) => lineAccepts(line, lot.productId)),
      [(entry) => remaining[entry.index], 'desc'],
      (entry) => entry.index,
    );
    if (compatible.length === 0) {
      leftovers.push({
        lotId: lot.id,
        kg: lot.quantity,
        reason: `No line accepts ${lot.productId ?? 'this product'}.`,
      });
      continue;
    }
    let left = lot.quantity;
    for (const { index } of compatible) {
      if (left <= 0) break;
      const take = Math.min(left, remaining[index] ?? 0);
      if (take <= 0) continue;
      remaining[index] = (remaining[index] ?? 0) - take;
      left -= take;
      planned[index]?.push({
        lotId: lot.id,
        kg: Math.round(take * 1000) / 1000,
        ...(lot.productId === undefined ? {} : { productId: lot.productId }),
      });
    }
    if (left > 0) {
      leftovers.push({
        lotId: lot.id,
        kg: Math.round(left * 1000) / 1000,
        reason: 'Every accepting line is out of capacity today.',
      });
    }
  }
  const assignments = input.lines.map((line, index): CapacityLinePlan => {
    const lots = planned[index] ?? [];
    return {
      lineId: line.id ?? `${line.kind}-${index}`,
      label: line.label,
      kind: line.kind,
      capacityKg: line.capacityKgPerDay,
      remainingKg: Math.max(0, line.remainingKg),
      plannedKg: Math.round(sumBy(lots, (entry) => entry.kg) * 1000) / 1000,
      lots,
    };
  });
  const totalRemainingKg = sumBy(assignments, (entry) => entry.remainingKg);
  const totalPlannedKg =
    Math.round(sumBy(assignments, (entry) => entry.plannedKg) * 1000) / 1000;
  return {
    totalRemainingKg,
    totalPlannedKg,
    spareKg: Math.round((totalRemainingKg - totalPlannedKg) * 1000) / 1000,
    assignments,
    leftovers,
  };
}

export interface BatchPreview {
  readonly plannedKg?: number;
  readonly outputKg?: number;
  readonly grossCents?: number;
  readonly costCents?: number;
  readonly marginCents?: number;
  readonly cappedByCapacity: boolean;
  readonly lines: readonly ProcessingLine[];
  readonly warnings: readonly string[];
}

/**
 * Live batch preview from the line profile. Yield and price are the server's;
 * the only arithmetic is kg x ratio and kg x price, and the gross is labelled
 * an estimate because grade and settlement can move it.
 */
export function batchPreview(input: {
  readonly lotKg: number | undefined;
  readonly lotProductId: string | undefined;
  readonly lotQuantity?: number;
  readonly lotUnit?: string;
  readonly line: ProcessingLineInput | undefined;
}): BatchPreview {
  const { lotKg, lotProductId, line } = input;
  const warnings: string[] = [];
  if (line === undefined) {
    return {
      cappedByCapacity: false,
      lines: [],
      warnings: ['Pick a line that accepts this lot.'],
    };
  }
  if (!lineAccepts(line, lotProductId)) {
    warnings.push(
      `${line.label} does not accept ${lotProductId ?? 'this lot'}; pick a compatible line.`,
    );
  }
  if (lotKg === undefined || lotKg <= 0) {
    warnings.push(
      input.lotQuantity === undefined
        ? 'No quantity is recorded for this lot.'
        : `The lot is ${input.lotQuantity} ${input.lotUnit ?? 'units'} - the engine converts it to kg and caps at remaining capacity.`,
    );
  }
  if (line.remainingKg <= 0) {
    warnings.push(
      `${line.label} has no capacity left today; the next batch runs tomorrow.`,
    );
  }
  const plannedKg =
    lotKg === undefined
      ? undefined
      : Math.max(0, Math.min(lotKg, line.remainingKg));
  const cappedByCapacity = lotKg !== undefined && lotKg > line.remainingKg;
  if (cappedByCapacity) {
    warnings.push(
      `Only ${line.remainingKg} kg runs today; ${Math.round((lotKg - line.remainingKg) * 1000) / 1000} kg stays in the lot for tomorrow.`,
    );
  }
  const outputKg =
    plannedKg === undefined
      ? undefined
      : Math.floor(plannedKg * line.yieldRatio * 1000) / 1000;
  const grossCents =
    outputKg === undefined
      ? undefined
      : Math.round(outputKg * line.salePriceCentsPerKg);
  const costCents =
    plannedKg !== undefined &&
    line.labourMinutesPerKg !== undefined &&
    line.energyCentsPerKg !== undefined &&
    line.labourCentsPerMinute !== undefined
      ? Math.round(
          plannedKg *
            (line.labourMinutesPerKg * line.labourCentsPerMinute +
              line.energyCentsPerKg),
        )
      : undefined;
  const marginCents =
    grossCents !== undefined && costCents !== undefined
      ? grossCents - costCents
      : undefined;
  const lines: ProcessingLine[] = [];
  if (plannedKg !== undefined && outputKg !== undefined) {
    lines.push({
      label: 'Batch',
      value: `${plannedKg} kg ${lotProductId ?? 'lot'} -> ${outputKg} kg ${line.kind}`,
    });
    lines.push({ label: 'Shelf life', value: `${line.shelfLifeDays} days` });
  }
  if (grossCents !== undefined) {
    lines.push({
      label: 'Est. gross',
      value: `${money(grossCents)} (estimate)`,
      tone: 'muted',
    });
  }
  if (costCents === undefined) {
    lines.push({
      label: 'Cost',
      value: 'posted by the engine (labour + energy)',
      tone: 'muted',
    });
  } else {
    lines.push({
      label: 'Est. cost',
      value: `${money(costCents)} (labour + energy, estimate)`,
      tone: 'muted',
    });
  }
  if (marginCents !== undefined) {
    lines.push({
      label: 'Est. margin',
      value: `${money(marginCents)} (estimate)`,
      tone: marginCents < 0 ? 'warning' : 'muted',
    });
  }
  return {
    plannedKg,
    ...(outputKg === undefined ? {} : { outputKg }),
    ...(grossCents === undefined ? {} : { grossCents }),
    ...(costCents === undefined ? {} : { costCents }),
    ...(marginCents === undefined ? {} : { marginCents }),
    cappedByCapacity,
    lines,
    warnings,
  };
}
