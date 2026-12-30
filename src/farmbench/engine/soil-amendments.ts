/**
 * Organic and biological soil amendments.
 *
 * Amendments are paid, bounded field records with slow or conditional effects.
 * Fields without records return neutral factors, so standard runs are unchanged.
 */
import soilAmendmentCatalog from '../catalog/data/products/soil_amendment.json' with {
  type: 'json',
};
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { AmendmentRecord, FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[crops#Crops and soil#Soil amendments and biologicals]]
declare module './state/field-state.ts' {
  interface AmendmentRecord {
    /** True (full authored duration) rather than the capped expiry-day stamp. */
    readonly durationDays?: number;
    /** Crop year in which the authored duration actually ends. */
    readonly untilYearIndex?: number;
    /** Extra charge for stacking the same amendment while one is active. */
    readonly overApplicationPenaltyCents?: number;
  }
}

/** Published amendment profiles with provisional efficacy bands. */
export const AMENDMENT_PROFILES = {
  compost: {
    id: 'compost',
    name: 'Finished compost',
    costCentsPerAcre: 4200,
    uptakeFactor: 1.04,
    waterHoldingUplift: 0.08,
    nitrogenCreditKgHa: 18,
    persistenceDays: 365,
  },
  biochar: {
    id: 'biochar',
    name: 'Biochar',
    costCentsPerAcre: 9800,
    uptakeFactor: 1.07,
    waterHoldingUplift: 0.12,
    nitrogenCreditKgHa: 0,
    persistenceDays: 730,
  },
  mycorrhizal_inoculant: {
    id: 'mycorrhizal_inoculant',
    name: 'Mycorrhizal inoculant',
    costCentsPerAcre: 2600,
    uptakeFactor: 1.12,
    waterHoldingUplift: 0,
    nitrogenCreditKgHa: 0,
    persistenceDays: 120,
  },
  seed_treatment: {
    id: 'seed_treatment',
    name: 'Seed-applied biological treatment',
    costCentsPerAcre: 1500,
    uptakeFactor: 1.05,
    waterHoldingUplift: 0,
    nitrogenCreditKgHa: 0,
    persistenceDays: 60,
  },
} as const;

/** One amendment id. */
export type AmendmentId = keyof typeof AMENDMENT_PROFILES;

/** Upper bound on retained amendment records per field. */
export const MAX_AMENDMENTS_PER_FIELD = 6;

/** Largest combined uptake multiplier from amendments. */
export const MAX_AMENDMENT_UPTAKE_FACTOR = 1.2;

/** True when a string names a published amendment. */
export function isAmendmentId(value: string): value is AmendmentId {
  return Object.hasOwn(AMENDMENT_PROFILES, value);
}

export interface AmendmentPriceCatalog {
  readonly products: readonly {
    readonly id: string;
    readonly base_price: {
      readonly amount_cents: number;
      readonly unit: string;
    };
  }[];
}

function catalogAmendmentPriceCentsPerAcre(
  amendmentId: AmendmentId,
  catalog?: AmendmentPriceCatalog,
): number | undefined {
  const rows = catalog?.products ?? soilAmendmentCatalog.products;
  return rows.find(
    (product) =>
      product.id === amendmentId && product.base_price.unit === 'acre',
  )?.base_price.amount_cents;
}

export const AMENDMENT_OUT_OF_WINDOW_STAGES: readonly string[] = [
  'flowering',
  'grain_fill',
  'mature',
];

export function amendmentApplicationInWindow(field: FieldState): boolean {
  const stage = field.cropStand?.stage;
  return stage === undefined || !AMENDMENT_OUT_OF_WINDOW_STAGES.includes(stage);
}

function consumeAmendmentInventory(
  state: FarmState,
  amendmentId: AmendmentId,
  requiredUnits: number,
  lotId?: string,
): {
  readonly inventory: FarmState['inventory'];
  readonly valueCents: number;
} | null {
  let remaining = requiredUnits;
  let valueCents = 0;
  let matched = false;
  const inventory: FarmState['inventory'][number][] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== amendmentId ||
      lot.unit !== 'acre' ||
      (lotId !== undefined && lot.id !== lotId) ||
      lot.quantity <= 1e-9 ||
      remaining <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }
    matched = true;
    const takesAll = remaining >= lot.quantity - 1e-9;
    const taken = takesAll ? lot.quantity : Math.min(lot.quantity, remaining);
    const takenValue = takesAll
      ? lot.valueCents
      : Math.round((lot.valueCents * taken) / lot.quantity);
    remaining = Math.max(0, remaining - taken);
    valueCents += takenValue;
    const left = lot.quantity - taken;
    if (left > 1e-9) {
      inventory.push({
        ...lot,
        quantity: left,
        valueCents: lot.valueCents - takenValue,
      });
    }
  }
  return matched && remaining <= 1e-7 ? { inventory, valueCents } : null;
}

/** Result of an amendment purchase. */
export type AmendmentResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly fieldId: string;
        readonly costCents: number;
        readonly overApplicationPenaltyCents?: number;
      };
    }
  | { readonly ok: false; readonly code: string };

/** Dated record carrying its authored duration and capped expiry-day stamp. */
type PersistentAmendmentRecord = AmendmentRecord;

/**
 * Effective duration in days for one application. Purpose: `untilDay` is capped
 * by the persisted invariant at 730, so a 730-day biochar applied on day 100
 * must not silently shrink to 630 days. Owner: soil amendments; Sync: fall back
 * to the stamped window for legacy records that predate `durationDays`.
 */
export function amendmentDurationDays(record: AmendmentRecord): number {
  if (
    typeof record.durationDays === 'number' &&
    Number.isFinite(record.durationDays) &&
    record.durationDays >= 0
  ) {
    return record.durationDays;
  }
  return Math.max(0, record.untilDay - record.appliedDay);
}

/** Absolute ordinal on which one application stops contributing. */
function amendmentEndOrdinal(record: AmendmentRecord): number {
  return (
    record.appliedYearIndex * 365 +
    record.appliedDay +
    amendmentDurationDays(record)
  );
}

/** True while an application is inside its authored persistence window. */
export function isActiveAmendment(
  record: AmendmentRecord,
  clock: SimClock,
): boolean {
  const now = clock.yearIndex * 365 + clock.day;
  return (
    now >= record.appliedYearIndex * 365 + record.appliedDay &&
    now <= amendmentEndOrdinal(record)
  );
}

/** Legacy name retained for internal callers. */
const isActive = isActiveAmendment;

/** Penalty per acre for stacking the same amendment past its overlap cap. */
export const AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE = 900;

/** Maximum count of simultaneously active records of one amendment id. */
export const MAX_ACTIVE_AMENDMENTS_PER_ID = 2;

// @lat: [[environmental-systems#Environmental systems#Manure storage and valorization]]
/** Buys and records one soil amendment on a field. */
export function applySoilAmendment(
  state: FarmState,
  fieldId: string,
  amendmentId: AmendmentId,
  clock: SimClock,
  options: {
    readonly catalog?: AmendmentPriceCatalog;
    readonly requireInventory?: boolean;
    readonly inventoryLotId?: string;
    /**
     * Explicit application charge, used when the caller already owns the
     * amendment mass (a cured compost windrow). When absent the per-acre
     * catalog price applies.
     */
    readonly costCentsOverride?: number;
  } = {},
): AmendmentResult {
  const index = state.fields.findIndex((candidate) => candidate.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (!amendmentApplicationInWindow(field)) {
    return { ok: false, code: 'OUT_OF_WINDOW' };
  }
  const profile = AMENDMENT_PROFILES[amendmentId];
  const catalogPriceCentsPerAcre = catalogAmendmentPriceCentsPerAcre(
    amendmentId,
    options.catalog,
  );
  if (profile === undefined || catalogPriceCentsPerAcre === undefined) {
    return { ok: false, code: 'UNKNOWN_PRODUCT' };
  }
  const records = field.amendments ?? [];
  if (records.length >= MAX_AMENDMENTS_PER_FIELD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  // Idempotency: a repeat of the same application on the same clock stamp is a
  // no-op acknowledgement, not a second charge or a second record. The record
  // cap stays authoritative first, so a full history still refuses new writes.
  if (
    records.some(
      (record) =>
        record.amendmentId === amendmentId &&
        record.appliedYearIndex === clock.yearIndex &&
        record.appliedDay === clock.day,
    )
  ) {
    return { ok: true, state, data: { fieldId, costCents: 0 } };
  }
  const activeSameId = records.filter(
    (record) =>
      record.amendmentId === amendmentId && isActiveAmendment(record, clock),
  ).length;
  const overApplicationPenaltyCents =
    activeSameId >= MAX_ACTIVE_AMENDMENTS_PER_ID
      ? Math.max(
          1,
          Math.round(
            field.acres * AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE,
          ),
        )
      : 0;
  const cashCostCents =
    Math.max(
      1,
      Math.round(
        options.costCentsOverride ?? field.acres * catalogPriceCentsPerAcre,
      ),
    ) + overApplicationPenaltyCents;
  const consumedLot = consumeAmendmentInventory(
    state,
    amendmentId,
    field.acres,
    options.inventoryLotId,
  );
  const consumed =
    consumedLot !== null &&
    (consumedLot.valueCents > 0 || options.requireInventory === true)
      ? consumedLot
      : null;
  if (options.requireInventory === true && consumed === null) {
    return { ok: false, code: 'MISSING_INVENTORY' };
  }
  const costCents =
    (consumed === null ? cashCostCents : consumed.valueCents) +
    overApplicationPenaltyCents;
  const cashRequiredCents =
    consumed === null ? cashCostCents : overApplicationPenaltyCents;
  if (state.finance.cashCents < cashRequiredCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  // The persisted expiry-day stamp stays inside the 730-day invariant while
  // `durationDays` carries the authored span, so biochar keeps its full 730
  // days even when applied late in the year.
  const untilDay = Math.min(730, clock.day + profile.persistenceDays);
  const endOrdinal =
    clock.yearIndex * 365 + clock.day + profile.persistenceDays;
  const untilYearIndex = Math.floor((endOrdinal - 1) / 365);
  const record: PersistentAmendmentRecord = {
    id: `AM-${clock.yearIndex}-${clock.day}-${records.length + 1}`,
    amendmentId,
    appliedYearIndex: clock.yearIndex,
    appliedDay: clock.day,
    untilDay,
    durationDays: profile.persistenceDays,
    untilYearIndex,
    ...(overApplicationPenaltyCents > 0 ? { overApplicationPenaltyCents } : {}),
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Soil amendment: ${profile.name}`,
    [
      {
        accountId: 'fertilizer',
        direction: 'debit',
        amountCents: costCents,
      },
      ...(consumed === null
        ? [
            {
              accountId: 'cash',
              direction: 'credit' as const,
              amountCents: costCents,
            },
          ]
        : [
            {
              accountId: 'inventory',
              direction: 'credit' as const,
              amountCents: consumed.valueCents,
            },
            ...(overApplicationPenaltyCents > 0
              ? [
                  {
                    accountId: 'cash',
                    direction: 'credit' as const,
                    amountCents: overApplicationPenaltyCents,
                  },
                ]
              : []),
          ]),
    ],
  );
  const fields = [...state.fields];
  fields[index] = { ...field, amendments: [...records, record] };
  return {
    ok: true,
    state: {
      ...state,
      fields,
      ledger,
      inventory: consumed === null ? state.inventory : consumed.inventory,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      fieldId,
      costCents,
      ...(overApplicationPenaltyCents > 0
        ? { overApplicationPenaltyCents }
        : {}),
    },
  };
}

/** Days inside which an active amendment is reported as expiring. */
export const AMENDMENT_EXPIRY_ALERT_DAYS = 30;

/**
 * Agent-facing expiry and stale-waste alerts for soil amendments. Purpose: a
 * watcher can see an expiring biological or an over-applied stack before it
 * quietly stops contributing. Owner: soil amendments; Sync: uses the authored
 * `durationDays` clock, never the capped expiry stamp.
 */
export function amendmentAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
}[] {
  const alerts: {
    readonly id: string;
    readonly kind: 'event';
    readonly message: string;
    readonly severity: 'low' | 'medium' | 'high';
    readonly enablingTool: string;
  }[] = [];
  const now = state.clock.yearIndex * 365 + state.clock.day;
  for (const field of state.fields) {
    for (const record of field.amendments ?? []) {
      if (!isActiveAmendment(record, state.clock)) continue;
      const remaining = amendmentEndOrdinal(record) - now;
      if (
        record.overApplicationPenaltyCents !== undefined &&
        record.overApplicationPenaltyCents > 0
      ) {
        alerts.push({
          id: `amendment:over_applied:${field.id}:${record.id}`,
          kind: 'event',
          message: `${field.id} over-applied ${record.amendmentId}; waste penalty charged`,
          severity: 'medium',
          enablingTool: 'apply_soil_amendment',
        });
      }
      if (remaining <= AMENDMENT_EXPIRY_ALERT_DAYS) {
        alerts.push({
          id: `amendment:expiring:${field.id}:${record.id}`,
          kind: 'event',
          message: `${field.id} ${record.amendmentId} expires in ${Math.max(0, remaining)} days`,
          severity: 'low',
          enablingTool: 'apply_soil_amendment',
        });
      }
    }
  }
  return alerts;
}

/**
 * Records an amendment whose price was already paid at input purchase (for
 * example a seed-applied biological on a treated seed lot). Purpose: planting
 * must not double-charge the treatment it carries in from inventory. Owner:
 * soil amendments; Sync: uses the same capped expiry stamp and authored
 * `durationDays` as the paid path.
 */
export function recordPrepaidAmendment(
  state: FarmState,
  fieldId: string,
  amendmentId: AmendmentId,
  clock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex((item) => item.id === fieldId);
  const field = state.fields[fieldIndex];
  const profile = AMENDMENT_PROFILES[amendmentId];
  if (field === undefined || profile === undefined) return state;
  const records = field.amendments ?? [];
  if (
    records.some(
      (record) =>
        record.amendmentId === amendmentId &&
        record.appliedYearIndex === clock.yearIndex &&
        record.appliedDay === clock.day,
    )
  ) {
    return state;
  }
  const untilDay = Math.min(730, clock.day + profile.persistenceDays);
  const endOrdinal =
    clock.yearIndex * 365 + clock.day + profile.persistenceDays;
  const record: PersistentAmendmentRecord = {
    id: `AM-${clock.yearIndex}-${clock.day}-PREPAID-${records.length + 1}`,
    amendmentId,
    appliedYearIndex: clock.yearIndex,
    appliedDay: clock.day,
    untilDay,
    durationDays: profile.persistenceDays,
    untilYearIndex: Math.floor((endOrdinal - 1) / 365),
  };
  const fields = [...state.fields];
  fields[fieldIndex] = { ...field, amendments: [...records, record] };
  return { ...state, fields };
}

/** Crop-uptake multiplier from active amendments (1 when none). */
export function amendmentUptakeFactor(
  field: FieldState,
  clock: SimClock,
): number {
  let factor = 1;
  for (const record of field.amendments ?? []) {
    if (!isActive(record, clock)) continue;
    const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
    if (profile !== undefined) factor *= profile.uptakeFactor;
  }
  return (
    Math.round(Math.min(MAX_AMENDMENT_UPTAKE_FACTOR, factor) * 1000) / 1000
  );
}

/** Water-holding multiplier from active amendments (1 when none). */
export function amendmentWaterFactor(
  field: FieldState,
  clock: SimClock,
): number {
  let uplift = 0;
  for (const record of field.amendments ?? []) {
    if (!isActive(record, clock)) continue;
    const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
    if (profile !== undefined) uplift += profile.waterHoldingUplift;
  }
  return Math.round((1 + Math.min(0.3, uplift)) * 1000) / 1000;
}

/** Slow-release nitrogen credit in kg/ha from active amendments. */
export function amendmentNitrogenCredit(
  field: FieldState,
  clock: SimClock,
): number {
  let credit = 0;
  for (const record of field.amendments ?? []) {
    if (!isActive(record, clock)) continue;
    const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
    if (profile !== undefined) credit += profile.nitrogenCreditKgHa;
  }
  return credit;
}
