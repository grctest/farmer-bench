/** Confined-space entry records and dust/fire consequences for grain bins. */

import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { mycotoxinRiskIndex } from './drying.ts';
import { postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly binEntries?: readonly BinEntryState[];
  }
}

/** One recorded bin-entry request. */
export interface BinEntryState {
  readonly id: string;
  readonly lotId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly allowed: boolean;
  readonly dustFireRiskIndex: number;
  readonly reasons: readonly string[];
}

/** Maximum retained bin-entry records per farm. */
export const MAX_BIN_ENTRIES = 40;

/** Risk index above which an allowed entry carries a dust/fire loss. */
export const BIN_DUST_FIRE_LOSS_THRESHOLD = 60;

/** Share of lot value lost when an entry proceeds above the dust/fire threshold. */
export const BIN_DUST_FIRE_LOSS_SHARE = 0.1;

/** Computes dust/fire risk for a lot from moisture, temperature and wet hours. */
export function binDustFireRisk(
  lot: FarmState['inventory'][number] | undefined,
  grainTemperatureC: number,
): number {
  if (lot === undefined) return 0;
  return mycotoxinRiskIndex(
    lot.moisturePct ?? 14,
    grainTemperatureC,
    lot.wetHoldingHours ?? 0,
  );
}

/** Records an entry and applies a dust/fire consequence when risk is high. */
export function recordBinEntry(
  state: FarmState,
  input: {
    readonly lotId: string;
    readonly allowed: boolean;
    readonly reasons: readonly string[];
    readonly dustFireRiskIndex: number;
  },
  clock: SimClock,
): FarmState {
  const lot = state.inventory.find((candidate) => candidate.id === input.lotId);
  if (lot === undefined || !Number.isFinite(input.dustFireRiskIndex)) {
    return state;
  }
  const prior = state.extendedSystems?.binEntries ?? [];
  const idPrefix = `BIN-ENTRY-${clock.yearIndex}-${clock.day}-`;
  let sequence = 1;
  for (const priorEntry of prior) {
    if (!priorEntry.id.startsWith(idPrefix)) continue;
    const suffix = Number(priorEntry.id.slice(idPrefix.length));
    if (Number.isSafeInteger(suffix)) sequence = Math.max(sequence, suffix + 1);
  }
  const entry: BinEntryState = {
    id: `${idPrefix}${sequence}`,
    lotId: input.lotId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    allowed: input.allowed,
    dustFireRiskIndex: Math.min(100, Math.max(0, input.dustFireRiskIndex)),
    reasons: [...input.reasons],
  };
  let next: FarmState = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      binEntries: [...prior, entry].slice(-MAX_BIN_ENTRIES),
    },
  };
  if (
    !input.allowed ||
    input.dustFireRiskIndex <= BIN_DUST_FIRE_LOSS_THRESHOLD
  ) {
    return next;
  }
  const lossCents = Math.round(lot.valueCents * BIN_DUST_FIRE_LOSS_SHARE);
  if (lossCents <= 0) return next;
  const ledger = postLedgerEntry(
    next.ledger,
    clock,
    `Grain bin dust hazard ${lot.id}`,
    [
      { accountId: 'losses', direction: 'debit', amountCents: lossCents },
      { accountId: 'inventory', direction: 'credit', amountCents: lossCents },
    ],
  );
  next = {
    ...next,
    ledger,
    inventory: next.inventory.map((candidate) =>
      candidate.id === lot.id
        ? {
            ...candidate,
            valueCents: candidate.valueCents - lossCents,
            grade: 'smoke_damaged',
          }
        : candidate,
    ),
    notices: [
      ...next.notices,
      {
        id: uniqueNoticeId(
          `NOTICE-BIN-DUST-${clock.yearIndex}-${clock.day}`,
          next.notices,
        ),
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'BIN_DUST_FIRE_LOSS',
        message: `Dust hazard during bin entry ${lot.id}: ${lossCents}c lot loss; grade smoke_damaged`,
      },
    ],
  };
  return next;
}

/** Validates bin-entry state. */
export function assertBinEntryState(state: FarmState): void {
  const entries = state.extendedSystems?.binEntries;
  if (entries === undefined) return;
  if (!Array.isArray(entries) || entries.length > MAX_BIN_ENTRIES) {
    throw new TypeError('binEntries must be a bounded array');
  }
  const lotIds = new Set(state.inventory.map((lot) => lot.id));
  for (const entry of entries) {
    if (entry.id.length === 0) throw new TypeError('bin entry id is blank');
    if (!lotIds.has(entry.lotId)) {
      throw new TypeError(`bin entry references unknown lot ${entry.lotId}`);
    }
    if (!Number.isSafeInteger(entry.yearIndex) || entry.yearIndex < 0) {
      throw new TypeError('bin entry year is invalid');
    }
    if (!Number.isSafeInteger(entry.day) || entry.day < 1 || entry.day > 365) {
      throw new TypeError('bin entry day is invalid');
    }
    if (
      !Number.isFinite(entry.dustFireRiskIndex) ||
      entry.dustFireRiskIndex < 0 ||
      entry.dustFireRiskIndex > 100
    ) {
      throw new TypeError('bin entry risk index is invalid');
    }
    if (typeof entry.allowed !== 'boolean') {
      throw new TypeError('bin entry allowed flag is invalid');
    }
  }
}
