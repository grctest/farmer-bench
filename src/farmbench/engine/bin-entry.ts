/** Confined-space entry records and dust/fire consequences for grain bins. */

import { uniqueNoticeId } from '../core/ids.ts';
import type { SimClock } from './clock.ts';
import { ORG_OWNER_ID } from './delegation.ts';
import type { MycotoxinRiskContext } from './drying.ts';
import {
  binEntryAllowed,
  mycotoxinRiskContextForLot,
  mycotoxinRiskIndex,
} from './drying.ts';
import { usablePPEQuantity } from './labour-compliance.ts';
import { postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly binEntries?: readonly BinEntryState[];
    /** Optional persisted bin-atmosphere probe reading (GB-07). */
    readonly binEntrySafety?: BinEntrySafetyState;
  }
}

/** Persisted confined-space prerequisites for one bin entry (GB-07). */
export interface BinEntrySafetyState {
  /** Probe-measured oxygen; authoritative when present, else safe-air default. */
  readonly oxygenPct?: number;
  /** Inventory lot id of an owned fall-protection harness. */
  readonly harnessLotId?: string;
  /** Persisted worker id assigned as the standby observer. */
  readonly standbyObserverId?: string;
}

/**
 * Fresh-air oxygen authority when no probe reading is persisted. A caller may
 * never supply this value: an agent-attested oxygen reading is not evidence.
 */
export const BIN_ENTRY_SAFE_OXYGEN_PCT = 21;

/** State-derived, caller-independent confined-space safety inputs. */
export interface ResolvedBinEntrySafety {
  readonly oxygenPct: number;
  readonly crustedGrain: boolean;
  readonly harnessUsed: boolean;
  readonly standbyObserver: boolean;
  readonly ignoredArgs: readonly string[];
  readonly sources: {
    readonly oxygen: string;
    readonly harness: string;
    readonly observer: string;
  };
}

/**
 * Resolves bin-entry safety from persisted state (GB-07). Oxygen comes from a
 * persisted probe when one exists, otherwise the published fresh-air default;
 * harness and standby observer come from persisted inventory/PPE and labour
 * records. Caller-attested oxygen/harness/observer values are ignored and
 * echoed in `ignoredArgs`, so a forged attestation cannot open a bin. Crusting
 * Caller-attested crusting is ignored; the persisted wet-holding limit is the
 * state-backed proxy for a crust or bridge.
 */
export function resolveBinEntrySafety(
  state: FarmState,
  input: Readonly<Record<string, unknown>>,
): ResolvedBinEntrySafety {
  const persisted = state.extendedSystems?.binEntrySafety;
  const probe = persisted?.oxygenPct;
  const oxygenPct =
    typeof probe === 'number' &&
    Number.isFinite(probe) &&
    probe >= 0 &&
    probe <= 100
      ? probe
      : BIN_ENTRY_SAFE_OXYGEN_PCT;
  const harnessLot = state.inventory.find(
    (lot) =>
      lot.quantity > 0 &&
      (lot.productId === persisted?.harnessLotId ||
        /harness/i.test(lot.productId)),
  );
  const ppeStock = state.extendedSystems?.labourCompliance?.ppe ?? [];
  const harnessStocked = ppeStock.some(
    (line) =>
      line.ppeId === 'fall_harness' && usablePPEQuantity(state, line) >= 1,
  );
  const harnessUsed = harnessLot !== undefined || harnessStocked;
  const observerId = persisted?.standbyObserverId;
  const standbyObserver =
    observerId !== undefined &&
    observerId !== ORG_OWNER_ID &&
    (state.labour?.workers.some(
      (worker) =>
        worker.id === observerId &&
        worker.employed &&
        worker.injury === undefined &&
        worker.illness === undefined &&
        worker.resignedDay === undefined &&
        (worker.timeOffDays ?? 0) <= 0 &&
        worker.fatigue < 90,
    ) ??
      false);
  return {
    oxygenPct,
    crustedGrain: false,
    harnessUsed,
    standbyObserver,
    ignoredArgs: [
      'oxygenPct',
      'harnessUsed',
      'standbyObserver',
      'crustedGrain',
    ].filter((key) => input[key] !== undefined),
    sources: {
      oxygen:
        typeof probe === 'number' && Number.isFinite(probe)
          ? 'persisted_probe'
          : 'engine_safe_air_default',
      harness:
        harnessLot !== undefined
          ? 'persisted_harness_lot'
          : harnessStocked
            ? 'persisted_ppe_stock'
            : 'none',
      observer: standbyObserver ? 'persisted_worker' : 'none',
    },
  };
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
 * response, resolved with the lot's catalog handling profile (and any recorded
 * aeration equilibrium) so the advisory and loss gates score the lot the same
 * way the sale-grade path does.
 */
export function binDustFireRisk(
  lot: FarmState['inventory'][number] | undefined,
  grainTemperatureC: number,
  relativeHumidityPct = 50,
  context?: MycotoxinRiskContext | null,
): number {
  if (lot === undefined) return 0;
  const base = mycotoxinRiskIndex(
    lot.moisturePct ?? 14,
    grainTemperatureC,
    lot.wetHoldingHours ?? 0,
    context ?? mycotoxinRiskContextForLot(lot),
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
  safety: ResolvedBinEntrySafety = resolveBinEntrySafety(state, input),
): {
  readonly state: FarmState;
  readonly code: 'OK' | 'ENTRY_DENIED' | 'UNKNOWN_LOT';
  readonly data: Readonly<Record<string, unknown>>;
} {
  const rawLotId = input['lotId'] ?? input['lot_id'];
  const lotId = typeof rawLotId === 'string' ? rawLotId : '';
  if (lotId.length === 0) {
    return {
      state,
      code: 'UNKNOWN_LOT',
      data: { lotId, reason: 'lot id is required' },
    };
  }
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined || lot.quantity <= 0) {
    return {
      state,
      code: 'UNKNOWN_LOT',
      data: { lotId },
    };
  }
  const crustedGrain =
    lot.wetHoldingLimitHours !== undefined &&
    (lot.wetHoldingHours ?? 0) > lot.wetHoldingLimitHours;
  const gate = binEntryAllowed(
    safety.oxygenPct,
    crustedGrain,
    safety.harnessUsed,
    safety.standbyObserver,
  );
  const risk = binDustFireRisk(
    lot,
    lot.grainTemperatureC ?? air.airTemperatureC,
    lot.grainHumidityPct ?? air.relativeHumidityPct,
  );
  let next = state;
  // Bin entry is where the grain atmosphere is first measured: persist the
  // resolved air on the lot so the Night heating pass and the sale-grade gate
  // read a recorded bin temperature instead of re-deriving it or falling back
  // to the provisional 25 C. An existing reading (aeration metadata or a
  // prior entry) is measured truth and is never overwritten.
  const entryAtmosphere = {
    ...(lot.grainTemperatureC === undefined
      ? { grainTemperatureC: air.airTemperatureC }
      : {}),
    ...(lot.grainHumidityPct === undefined
      ? { grainHumidityPct: air.relativeHumidityPct }
      : {}),
  };
  if (Object.keys(entryAtmosphere).length > 0) {
    next = {
      ...next,
      inventory: next.inventory.map((candidate) =>
        candidate.id === lotId
          ? { ...candidate, ...entryAtmosphere }
          : candidate,
      ),
    };
  }
  if (!gate.allowed) {
    // A refused entry is the safe outcome, not an exposure: file a denial
    // notice with the reasons instead of booking the $50 incident cost.
    next = {
      ...next,
      notices: [
        ...next.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-BIN-ENTRY-DENIED-${clock.yearIndex}-${clock.day}`,
            next.notices,
          ),
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'BIN_ENTRY_DENIED',
          enablingTool: 'manage_storage',
          message: `Bin entry ${lotId} denied: ${gate.reasons.join('; ')}`,
        },
      ],
    };
  }
  next = recordBinEntry(
    next,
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
    data: {
      lotId,
      allowed: gate.allowed,
      reasons: [...gate.reasons],
      dustFireRiskIndex: risk,
      recorded:
        next.extendedSystems?.binEntries?.some(
          (entry) => entry.lotId === lotId && entry.day === clock.day,
        ) === true,
      crustedGrain,
      ...(safety.ignoredArgs.length === 0
        ? {}
        : { ignoredArgs: safety.ignoredArgs }),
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

// @lat: [[environmental-systems#Worker safety]]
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
  const quantityLoss = Math.min(
    lot.quantity,
    Math.round(lot.quantity * BIN_DUST_FIRE_QUANTITY_LOSS_SHARE),
  );
  // The ledger must see both halves of the event: the value damage and the
  // book value of the bushels destroyed, so per-bushel value and the inventory
  // account stay consistent with physical stock.
  const unitValueCents = lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
  const quantityLossValueCents = Math.round(quantityLoss * unitValueCents);
  const lossCents = Math.min(
    lot.valueCents,
    Math.round(lot.valueCents * BIN_DUST_FIRE_LOSS_SHARE) +
      quantityLossValueCents,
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
            valueCents: Math.max(0, candidate.valueCents - lossCents),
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
  for (const entry of entries) {
    if (entry.id.length === 0) throw new TypeError('bin entry id is blank');
    // Historical records remain valid after their lot is sold or consumed.
    if (entry.lotId.length === 0)
      throw new TypeError('bin entry lot id is blank');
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
