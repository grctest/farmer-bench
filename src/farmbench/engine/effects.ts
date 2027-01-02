/** Defines deterministic state effects and helpers to apply and hash command changes. */
import { canonicalHash, canonicalStringify } from '../core/canonical.ts';
import { stableNoticeId, uniqueNoticeId } from '../core/ids.ts';
import {
  accountBalanceCents,
  type LedgerEntry,
  postLedgerEntry,
} from './ledger.ts';
import { assertStateInvariants } from './state/invariants.ts';
import type {
  FarmState,
  InventoryLotState,
  MachineState,
  StructureState,
} from './state/types.ts';

/** Named scalar target variant used across effects. */
export type ScalarTarget =
  | {
      readonly kind: 'finance';
      readonly field: 'cashCents' | 'debtCents' | 'operatingLineCents';
    }
  | {
      readonly kind: 'machine';
      readonly machineId: string;
      readonly field: 'condition' | 'engineHours' | 'resaleValueCents';
    }
  | {
      readonly kind: 'inventory';
      readonly lotId: string;
      readonly field: 'quantity' | 'valueCents';
    }
  | {
      readonly kind: 'structure';
      readonly structureId: string;
      readonly field: 'condition' | 'resaleValueCents';
    }
  | {
      readonly kind: 'herd';
      readonly herdId: string;
      readonly field: 'head' | 'valueCents';
    };

// @lat: [[engine-support#Engine support utilities#Effects and commands]]
/** Ledger-posting effect: carries a memo plus balanced entries for postLedgerEntry. */
export interface PostEffect {
  readonly type: 'post';
  readonly memo: string;
  readonly entries: readonly LedgerEntry[];
  /** Optional idempotency key so a replay cannot post the same settlement twice. */
  readonly onceKey?: string;
  /** Optional source field for field-scoped cost attribution. */
  readonly fieldId?: string;
}

/** Field-assignment effect: writes an absolute scalar value onto an engine target. */
export interface SetEffect {
  readonly type: 'set';
  readonly target: ScalarTarget;
  readonly value: number;
}

/** Incremental effect: adds a signed amount onto an engine scalar target. */
export interface DeltaEffect {
  readonly type: 'delta';
  readonly target: ScalarTarget;
  readonly amount: number;
}

/** Structured create inventory lot effect exchanged between effects callers. */
export interface CreateInventoryLotEffect {
  readonly type: 'create_inventory_lot';
  readonly lot: InventoryLotState;
}

/** Structured remove inventory lot effect exchanged between effects callers. */
export interface RemoveInventoryLotEffect {
  readonly type: 'remove_inventory_lot';
  readonly lotId: string;
}

/** Structured emit effect exchanged between effects callers. */
export interface EmitEffect {
  readonly type: 'emit';
  readonly code: string;
  readonly message: string;
  /** Optional resolving tool carried onto the persisted notice. */
  readonly enablingTool?: string;
  /**
   * Machine-readable next action (a `tool` name plus its `args`) carried onto
   * the persisted notice. Purpose: a capacity-shortfall notice can name the
   * exact `hire_contractor` call the agent may execute instead of only a prose
   * hint. Owner: effect plumbing; optional so existing emitters are unchanged.
   */
  readonly fallbackAction?: Readonly<Record<string, unknown>>;
}

/** Structured schedule effect exchanged between effects callers. */
export interface ScheduleEffect {
  readonly type: 'schedule';
  readonly id: string;
  readonly dueDay: number;
  readonly kind: string;
  readonly amountCents: number | null;
}

/** Named effect variant used across effects. */
export type Effect =
  | PostEffect
  | SetEffect
  | DeltaEffect
  | CreateInventoryLotEffect
  | RemoveInventoryLotEffect
  | EmitEffect
  | ScheduleEffect;

/** Applies effects in order and validates the resulting state. */
export function applyEffects(
  state: FarmState,
  effects: readonly Effect[],
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  let current = state;
  for (const effect of effects) {
    current = applyEffect(current, effect, postingClock);
  }
  assertStateInvariants(current);
  return current;
}

/** Applies a single effect without the final aggregate invariant check. */
export function applyEffect(
  state: FarmState,
  effect: Effect,
  postingClock: FarmState['clock'] = state.clock,
): FarmState {
  switch (effect.type) {
    case 'post': {
      const ledger = postLedgerEntry(
        state.ledger,
        postingClock,
        effect.memo,
        effect.entries,
        effect.onceKey,
        effect.fieldId,
      );
      return {
        ...state,
        ledger,
        finance: {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      };
    }
    case 'set':
      return applyScalar(state, effect.target, effect.value);
    case 'delta':
      return applyScalar(
        state,
        effect.target,
        readScalar(state, effect.target) + effect.amount,
      );
    case 'create_inventory_lot': {
      if (state.inventory.some((lot) => lot.id === effect.lot.id)) {
        throw new TypeError(`inventory lot already exists: ${effect.lot.id}`);
      }
      return { ...state, inventory: [...state.inventory, { ...effect.lot }] };
    }
    case 'remove_inventory_lot': {
      if (!state.inventory.some((lot) => lot.id === effect.lotId)) {
        throw new TypeError(`inventory lot does not exist: ${effect.lotId}`);
      }
      return {
        ...state,
        inventory: state.inventory.filter((lot) => lot.id !== effect.lotId),
      };
    }
    case 'emit':
      return {
        ...state,
        notices: [
          ...state.notices,
          {
            id: uniqueNoticeId(
              stableNoticeId(
                `NOTICE-${effect.code}-${state.clock.yearIndex}-${state.clock.day}`,
              ),
              state.notices,
            ),
            day: state.clock.day,
            yearIndex: state.clock.yearIndex,
            phase: state.clock.phase,
            code: effect.code,
            message: effect.message,
            ...(effect.enablingTool === undefined
              ? {}
              : { enablingTool: effect.enablingTool }),
            ...(effect.fallbackAction === undefined
              ? {}
              : { fallbackAction: effect.fallbackAction }),
          },
        ],
      };
    case 'schedule': {
      if (state.scheduled.some((item) => item.id === effect.id)) {
        throw new TypeError(`scheduled item already exists: ${effect.id}`);
      }
      if (
        !Number.isSafeInteger(effect.dueDay) ||
        effect.dueDay < state.clock.day
      ) {
        throw new TypeError('scheduled item due day must not be in the past');
      }
      return {
        ...state,
        scheduled: [
          ...state.scheduled,
          {
            id: effect.id,
            dueDay: effect.dueDay,
            kind: effect.kind,
            amountCents: effect.amountCents,
          },
        ],
      };
    }
  }
}

/** Encodes an effect list with the canonical JSON encoder. */
export function canonicalEffects(effects: readonly Effect[]): string {
  return canonicalStringify(effects);
}

/** Hashes an effect list for logs and idempotency checks. */
export function hashEffects(effects: readonly Effect[]): string {
  return canonicalHash(effects);
}

/** Reads a scalar property from the requested state path. */
function readScalar(state: FarmState, target: ScalarTarget): number {
  switch (target.kind) {
    case 'finance':
      return state.finance[target.field];
    case 'machine': {
      const value = readMachine(state, target.machineId)[target.field];
      if (value === null) {
        throw new TypeError(
          `machine ${target.machineId} does not track ${target.field}`,
        );
      }
      return value;
    }
    case 'inventory':
      return readInventory(state, target.lotId)[target.field];
    case 'structure':
      return readStructure(state, target.structureId)[target.field];
    case 'herd': {
      const herd = state.livestock.find(
        (candidate) => candidate.id === target.herdId,
      );
      if (herd === undefined) {
        throw new TypeError(`herd does not exist: ${target.herdId}`);
      }
      return herd[target.field];
    }
  }
}

/** Updates a scalar state property while preserving its declared value type. */
function applyScalar(
  state: FarmState,
  target: ScalarTarget,
  value: number,
): FarmState {
  validateScalar(target, value);
  switch (target.kind) {
    case 'finance':
      return {
        ...state,
        finance: { ...state.finance, [target.field]: value },
      };
    case 'machine':
      return {
        ...state,
        machinery: {
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === target.machineId
              ? { ...machine, [target.field]: value }
              : machine,
          ),
        },
      };
    case 'inventory':
      return {
        ...state,
        inventory: state.inventory.map((lot) =>
          lot.id === target.lotId ? { ...lot, [target.field]: value } : lot,
        ),
      };
    case 'structure':
      return {
        ...state,
        structures: state.structures.map((structure) =>
          structure.id === target.structureId
            ? { ...structure, [target.field]: value }
            : structure,
        ),
      };
    case 'herd':
      return {
        ...state,
        livestock: state.livestock.map((herd) =>
          herd.id === target.herdId ? { ...herd, [target.field]: value } : herd,
        ),
      };
  }
}

/** Checks that a scalar state value matches the expected type and constraints. */
function validateScalar(target: ScalarTarget, value: number): void {
  if (!Number.isSafeInteger(value)) {
    throw new TypeError('effect scalar must be a safe integer');
  }
  if (
    (target.kind === 'machine' || target.kind === 'structure') &&
    target.field === 'condition' &&
    (value < 0 || value > 100)
  ) {
    throw new TypeError('condition must be between 0 and 100');
  }
  if (value < 0) {
    throw new TypeError('effect scalar must not be negative');
  }
}

/** Resolves the requested machine from farm state or reports that it is unavailable. */
function readMachine(state: FarmState, machineId: string): MachineState {
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (machine === undefined) {
    throw new TypeError(`machine does not exist: ${machineId}`);
  }
  return machine;
}

/** Reads inventory quantities for the requested item from farm state. */
function readInventory(state: FarmState, lotId: string): InventoryLotState {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    throw new TypeError(`inventory lot does not exist: ${lotId}`);
  }
  return lot;
}

/** Resolves the requested farm structure from state. */
function readStructure(state: FarmState, structureId: string): StructureState {
  const structure = state.structures.find(
    (candidate) => candidate.id === structureId,
  );
  if (structure === undefined) {
    throw new TypeError(`structure does not exist: ${structureId}`);
  }
  return structure;
}
