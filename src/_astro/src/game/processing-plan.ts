import type { EntityRecordView } from '@/api/types.ts';
import { money } from '@/lib/format';
import { asRecord } from './format';
import type { GameActionView } from './types';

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
