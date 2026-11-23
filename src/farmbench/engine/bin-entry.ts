/** Confined-space entry records and dust/fire consequences for grain bins. */

import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { binEntryAllowed, mycotoxinRiskIndex } from './drying.ts';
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
/** Risk index above which an entry is advisory-only (no loss yet). */
const BIN_DUST_FIRE_ADVISORY_THRESHOLD = 40;

/** Share of lot value lost when an entry proceeds above the dust/fire threshold. */
export const BIN_DUST_FIRE_LOSS_SHARE = 0.1;
/** Share of lot bushels actually destroyed by a dust/fire event. */
const BIN_DUST_FIRE_QUANTITY_LOSS_SHARE = 0.02;

/**
 * Computes dust/fire risk for a lot from moisture, temperature, wet hours and
 * ambient humidity. Humid air raises the mold/dust loading; very dry air lowers
 * it. The mycotoxin curve remains the shared underlying moisture/temperature
 * response so the advisory and loss gates never disagree.
 */
export function binDustFireRisk(
  lot: FarmState['inventory'][number] | undefined,
  grainTemperatureC: number,
  relativeHumidityPct = 50,
): number {
  if (lot === undefined) return 0;
  const base = mycotoxinRiskIndex(
    lot.moisturePct ?? 14,
    grainTemperatureC,
    lot.wetHoldingHours ?? 0,
  );
  const humidityFactor =
    relativeHumidityPct >= 70 ? 1.15 : relativeHumidityPct < 40 ? 0.9 : 1;
  return Math.min(100, Math.round(base * humidityFactor * 100) / 100);
}

/** Shared consequence-bearing entry path used by every `enter_bin` caller. */
export function performBinEntry(
  state: FarmState,
  input: Readonly<Record<string, unknown>>,
  air: {
    readonly airTemperatureC: number;
    readonly relativeHumidityPct: number;
  },
  clock: SimClock,
): {
  readonly state: FarmState;
  readonly code: 'OK' | 'ENTRY_DENIED' | 'UNKNOWN_LOT';
  readonly data: Readonly<Record<string, unknown>>;
} {
  const lotId = typeof input['lotId'] === 'string' ? input['lotId'] : '';
  const oxygenPct = input['oxygenPct'];
  const gate = binEntryAllowed(
    typeof oxygenPct === 'number' && Number.isFinite(oxygenPct)
      ? oxygenPct
      : 21,
    input['crustedGrain'] === true,
    input['harnessUsed'] === true,
    input['standbyObserver'] === true,
  );
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  const risk =
    lot === undefined
      ? 0
      : binDustFireRisk(
          lot,
          lot.grainTemperatureC ?? air.airTemperatureC,
          lot.grainHumidityPct ?? air.relativeHumidityPct,
        );
  const next = recordBinEntry(
    state,
    {
      lotId,
      allowed: gate.allowed,
      reasons: gate.reasons,
      dustFireRiskIndex: risk,
    },
    clock,
  );
  return {
    state: next,
    code: gate.allowed ? 'OK' : 'ENTRY_DENIED',
    data:
      lotId.length === 0
        ? { allowed: gate.allowed, reasons: [...gate.reasons] }
        : {
            lotId,
            allowed: gate.allowed,
            reasons: [...gate.reasons],
            dustFireRiskIndex: risk,
            recorded:
              next.extendedSystems?.binEntries?.some(
                (entry) => entry.lotId === lotId && entry.day === clock.day,
              ) === true,
          },
  };
}

/** Read-only pre-entry safety view for one lot. */
export function binSafetyStatus(
  lot: FarmState['inventory'][number] | undefined,
  grainTemperatureC: number,
  relativeHumidityPct = 50,
): {
  readonly lotId: string | null;
  readonly binDustFireRisk: number;
  readonly advisory: boolean;
  readonly lossRisk: boolean;
  readonly moisturePct: number | null;
  readonly grainTemperatureC: number;
  readonly relativeHumidityPct: number;
  readonly wetHoldingHours: number;
  readonly wetHoldingLimitHours: number | null;
  readonly grade: string | null;
  readonly enablingTool: string;
} {
  if (lot === undefined) {
    return {
      lotId: null,
      binDustFireRisk: 0,
      advisory: false,
      lossRisk: false,
      moisturePct: null,
      grainTemperatureC,
      relativeHumidityPct,
      wetHoldingHours: 0,
      wetHoldingLimitHours: null,
      grade: null,
      enablingTool: 'manage_storage',
    };
  }
  const risk = binDustFireRisk(lot, grainTemperatureC, relativeHumidityPct);
  return {
    lotId: lot.id,
    binDustFireRisk: risk,
    advisory: risk > BIN_DUST_FIRE_ADVISORY_THRESHOLD,
    lossRisk: risk > BIN_DUST_FIRE_LOSS_THRESHOLD,
    moisturePct: lot.moisturePct ?? null,
    grainTemperatureC,
    relativeHumidityPct,
    wetHoldingHours: lot.wetHoldingHours ?? 0,
    wetHoldingLimitHours: lot.wetHoldingLimitHours ?? null,
    grade: lot.grade ?? null,
    enablingTool: 'bin_entry',
  };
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
  const quantityLoss = Math.min(
    lot.quantity,
    Math.round(lot.quantity * BIN_DUST_FIRE_QUANTITY_LOSS_SHARE),
  );
  if (lossCents <= 0 && quantityLoss <= 0) return next;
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
            quantity: Math.max(0, candidate.quantity - quantityLoss),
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
