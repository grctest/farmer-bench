import type { TurnContext } from '@/api/types.ts';
import type { GameInput } from './types';

export interface ResolvedBounds {
  readonly min?: number;
  readonly max?: number;
  readonly hint?: string;
}

/**
 * Product id the player picked in the form. The dialog stores inputs under
 * their own key (product_id / productId / product across tools), so all three
 * spellings are accepted.
 */
function pickedProductId(
  values: Readonly<Record<string, unknown>>,
): string | undefined {
  for (const key of ['product_id', 'productId', 'product']) {
    const value = values[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

/** Herd id the form is pointed at: the chosen target or a herd argument. */
function pickedHerdId(
  values: Readonly<Record<string, unknown>>,
  targetId: string | undefined,
): string | undefined {
  if (targetId !== undefined && targetId.length > 0) return targetId;
  for (const key of ['herd_id', 'herdId', 'herd']) {
    const value = values[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

const HEAD_KEYS = new Set(['head', 'headCount', 'head_count']);

/** Machine id the form points at (the target or a machine argument). */
function pickedMachineId(
  values: Readonly<Record<string, unknown>>,
  targetId: string | undefined,
): string | undefined {
  if (targetId !== undefined && targetId.length > 0) return targetId;
  for (const key of ['machine_id', 'machineId', 'machine']) {
    const value = values[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

/**
 * Per-record bounds resolved from the published observation for the record the
 * player already chose in the form. Returns undefined when the record is not
 * chosen or the observation publishes no bound for it — a missing bound is
 * never turned into an invented number.
 */
export function resolvedBounds(
  input: GameInput,
  context: TurnContext | undefined,
  values: Readonly<Record<string, unknown>>,
  targetId?: string,
): ResolvedBounds | undefined {
  if (context === undefined) return undefined;
  if (input.key === 'rate_l_ac') {
    const productId = pickedProductId(values);
    if (productId === undefined) return undefined;
    const label = (context.desks?.pest?.labels ?? []).find(
      (entry) => entry.productId === productId,
    );
    if (label === undefined) return undefined;
    return {
      max: label.maxRateLPerAcre,
      hint: `The label maximum for ${productId} is ${label.maxRateLPerAcre} L/ac.`,
    };
  }
  if (HEAD_KEYS.has(input.key)) {
    const herdId = pickedHerdId(values, targetId);
    if (herdId === undefined) return undefined;
    const herd = context.herds.find((entry) => {
      const record = entry as Record<string, unknown>;
      return record['herdId'] === herdId || record['id'] === herdId;
    }) as Record<string, unknown> | undefined;
    const head = herd?.['head'];
    if (typeof head !== 'number') return undefined;
    return {
      max: head,
      hint: `This herd holds ${head} head.`,
    };
  }
  if (input.key === 'seed_units') {
    const lotId = values['seedLotId'] ?? values['seed_lot_id'];
    if (typeof lotId !== 'string' || lotId.length === 0) return undefined;
    const lot = (context.desks?.seed?.lots ?? []).find(
      (entry) => entry.lotId === lotId,
    );
    if (lot === undefined) return undefined;
    return {
      max: lot.quantity,
      hint: `This seed lot holds ${lot.quantity} ${lot.unit}.`,
    };
  }
  if (input.key === 'litres') {    const machineId = pickedMachineId(values, targetId);
    if (machineId === undefined) return undefined;
    const machine = context.machines.find((entry) => {
      const record = entry as Record<string, unknown>;
      return record['machineId'] === machineId || record['id'] === machineId;
    }) as Record<string, unknown> | undefined;
    const capacity = machine?.['fuelCapacityL'];
    if (typeof capacity !== 'number') return undefined;
    const level = machine?.['fuelTankL'];
    const free =
      typeof level === 'number' ? Math.max(0, capacity - level) : capacity;
    return {
      max: free,
      hint:
        free > 0
          ? `The tank has ${free} L of free capacity.`
          : 'The tank is already full.',
    };
  }
  return undefined;
}

/** The input with any record-resolved bound merged over its static defaults. */
export function withResolvedBounds(
  input: GameInput,
  context: TurnContext | undefined,
  values: Readonly<Record<string, unknown>>,
  targetId?: string,
): GameInput {
  const bounds = resolvedBounds(input, context, values, targetId);
  if (bounds === undefined) return input;
  return {
    ...input,
    ...(bounds.min === undefined ? {} : { min: bounds.min }),
    ...(bounds.max === undefined ? {} : { max: bounds.max }),
    ...(bounds.hint === undefined ? {} : { hint: bounds.hint }),
  };
}
