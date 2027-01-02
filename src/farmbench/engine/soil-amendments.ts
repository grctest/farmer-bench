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
    /**
     * Total application cost recognised on the ledger when the record was
     * created (inventory value consumed plus any cash top-up and penalty).
     * Persisted so the 730-day commitment can be reconciled against the
     * scored year rather than re-derived from a profile constant.
     */
    readonly costCents?: number;
    /**
     * Per-application N-credit override (kg/ha). Zero for an on-farm compost
     * windrow whose nitrogen mass was applied directly, so the catalog's flat
     * per-acre credit is not banked a second time.
     */
    readonly nitrogenCreditKgHa?: number;
  }
}

/**
 * Published amendment profiles with provisional efficacy bands.
 *
 * `waterQualityUplift` is a crop-quality factor: it multiplies the daily crop
 * `waterQuality` term in `createAgronomySystem` and never touches persisted
 * soil water, field capacity or leaching. Prices are not duplicated here; the
 * single authority is the catalog (`amendmentPriceCentsPerAcre`).
 */
export const AMENDMENT_PROFILES = {
  compost: {
    id: 'compost',
    name: 'Finished compost',
    uptakeFactor: 1.04,
    waterQualityUplift: 0.08,
    nitrogenCreditKgHa: 18,
    persistenceDays: 365,
  },
  biochar: {
    id: 'biochar',
    name: 'Biochar',
    uptakeFactor: 1.07,
    waterQualityUplift: 0.12,
    nitrogenCreditKgHa: 0,
    persistenceDays: 730,
  },
  mycorrhizal_inoculant: {
    id: 'mycorrhizal_inoculant',
    name: 'Mycorrhizal inoculant',
    uptakeFactor: 1.12,
    waterQualityUplift: 0,
    nitrogenCreditKgHa: 0,
    persistenceDays: 120,
  },
  seed_treatment: {
    id: 'seed_treatment',
    name: 'Seed-applied biological treatment',
    uptakeFactor: 1.05,
    waterQualityUplift: 0,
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

/**
 * Per-acre price for one amendment from the run catalog (falling back to the
 * shipped `soil_amendment.json`). Purpose: the catalog row is the single price
 * authority for charging and for the observation profile, so a changed run
 * bundle cannot leave the quote and the charge out of step.
 */
export function amendmentPriceCentsPerAcre(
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

/** Agent-facing application-window view for one field. */
export function amendmentWindowView(field: FieldState): {
  readonly stage: string | null;
  readonly outOfWindowStages: readonly string[];
  readonly currentlyOpen: boolean;
} {
  return {
    stage: field.cropStand?.stage ?? null,
    outOfWindowStages: [...AMENDMENT_OUT_OF_WINDOW_STAGES],
    currentlyOpen: amendmentApplicationInWindow(field),
  };
}

/** Acres of one amendment held in inventory lots, ready to apply. */
export function amendmentInventoryAcres(
  state: FarmState,
  amendmentId: AmendmentId,
): number {
  let acres = 0;
  for (const lot of state.inventory) {
    if (
      lot.productId === amendmentId &&
      lot.unit === 'acre' &&
      lot.quantity > 0
    ) {
      acres += lot.quantity;
    }
  }
  return acres;
}

/**
 * Next tool a field's amendment application needs: `order_input` when no
 * amendment lot covers the field, otherwise `apply_soil_amendment`.
 */
export function amendmentEnablingTool(
  state: FarmState,
  field: FieldState,
): 'order_input' | 'apply_soil_amendment' {
  const covered = (Object.keys(AMENDMENT_PROFILES) as AmendmentId[]).some(
    (id) => amendmentInventoryAcres(state, id) >= field.acres - 1e-7,
  );
  return covered ? 'apply_soil_amendment' : 'order_input';
}

/** Days in the standard scored season horizon (see README). */
export const AMENDMENT_SCORED_HORIZON_DAYS = 365;

/**
 * Cost recognition for one application record. Purpose: a 730-day biochar
 * charge is expensed in full inside a 365-day scored year, so the record
 * publishes how much of the persisted cost falls inside the horizon and how
 * much is a second-year carry-over. Owner: soil amendments; Sync: reads the
 * persisted `costCents` and authored `durationDays`.
 */
export function amendmentCostRecognition(record: AmendmentRecord):
  | {
      readonly costCents: number;
      readonly persistenceDays: number;
      readonly dailyCents: number;
      readonly withinScoredHorizonCents: number;
      readonly beyondScoredHorizonCents: number;
      readonly withinHorizon: boolean;
    }
  | undefined {
  if (record.costCents === undefined) return undefined;
  const days = Math.max(1, amendmentDurationDays(record));
  const withinDays = Math.min(days, AMENDMENT_SCORED_HORIZON_DAYS);
  const within = Math.round((record.costCents * withinDays) / days);
  return {
    costCents: record.costCents,
    persistenceDays: days,
    dailyCents: Math.round((record.costCents / days) * 100) / 100,
    withinScoredHorizonCents: within,
    beyondScoredHorizonCents: record.costCents - within,
    withinHorizon: days <= AMENDMENT_SCORED_HORIZON_DAYS,
  };
}

function consumeAmendmentInventory(
  state: FarmState,
  amendmentId: AmendmentId,
  requiredUnits: number,
  lotId?: string,
): {
  readonly inventory: FarmState['inventory'];
  readonly valueCents: number;
  readonly consumedUnits: number;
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
  if (!matched) return null;
  // A partial lot is consumed in full for the acres it covers; the caller
  // tops up the remainder from cash instead of stranding the lot.
  return {
    inventory,
    valueCents,
    consumedUnits: Math.max(0, requiredUnits - remaining),
  };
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
        /** Acre-units covered from pre-paid inventory instead of cash. */
        readonly inventoryUnitsUsed: number;
        /** Acre-units charged to cash after consuming inventory. */
        readonly cashUnitsCharged: number;
        /** True when the same application already exists on this clock stamp. */
        readonly idempotent?: boolean;
        readonly existingRecordId?: string;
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

/**
 * Drops expired amendment records from every field so the lifetime record cap
 * reflects current history rather than stale records. Purpose: a regenerative
 * field that reapplies amendments across seasons must not lock out on expired
 * entries. Owner: soil amendments; Sync: keeps future/active records and the
 * invariant cap is still the hard bound.
 */
export function pruneExpiredAmendments(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const now = clock.yearIndex * 365 + clock.day;
  let changed = false;
  const fields = state.fields.map((field) => {
    const records = field.amendments;
    if (records === undefined || records.length === 0) return field;
    const kept = records.filter((record) => amendmentEndOrdinal(record) >= now);
    if (kept.length === records.length) return field;
    changed = true;
    return { ...field, amendments: kept };
  });
  return changed ? { ...state, fields } : state;
}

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
    /** Applied mass (kg) when the caller spreads its own amendment mass. */
    readonly appliedKg?: number;
    /**
     * Slow-release N-credit override (kg/ha). An on-farm windrow that applied
     * its nutrients directly passes 0 so the flat catalog credit is not
     * double-counted.
     */
    readonly nitrogenCreditKgHa?: number;
  } = {},
): AmendmentResult {
  const pruned = pruneExpiredAmendments(state, clock);
  const index = pruned.fields.findIndex(
    (candidate) => candidate.id === fieldId,
  );
  const field = pruned.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (!amendmentApplicationInWindow(field)) {
    return { ok: false, code: 'OUT_OF_WINDOW' };
  }
  const profile = AMENDMENT_PROFILES[amendmentId];
  const catalogPriceCentsPerAcre = amendmentPriceCentsPerAcre(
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
  const existingRecord = records.find(
    (record) =>
      record.amendmentId === amendmentId &&
      record.appliedYearIndex === clock.yearIndex &&
      record.appliedDay === clock.day,
  );
  if (existingRecord !== undefined) {
    return {
      ok: true,
      state,
      data: {
        fieldId,
        costCents: 0,
        inventoryUnitsUsed: 0,
        cashUnitsCharged: 0,
        idempotent: true,
        existingRecordId: existingRecord.id,
      },
    };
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
  const consumedLot = consumeAmendmentInventory(
    state,
    amendmentId,
    field.acres,
    options.inventoryLotId,
  );
  const consumed =
    consumedLot !== null && consumedLot.consumedUnits > 1e-7
      ? consumedLot
      : null;
  const remainingAcres =
    consumed === null
      ? field.acres
      : Math.max(0, field.acres - consumed.consumedUnits);
  if (options.requireInventory === true && remainingAcres > 1e-7) {
    return { ok: false, code: 'MISSING_INVENTORY' };
  }
  // Partial inventory covers the acres it holds; any shortfall is charged from
  // cash at the catalog price instead of re-charging the whole field while
  // stranding the pre-paid lot on the books.
  const cashBaseCents =
    remainingAcres <= 1e-7
      ? 0
      : options.costCentsOverride === undefined
        ? Math.max(1, Math.round(remainingAcres * catalogPriceCentsPerAcre))
        : Math.max(1, Math.round(options.costCentsOverride));
  const costCents =
    (consumed === null ? 0 : consumed.valueCents) +
    cashBaseCents +
    overApplicationPenaltyCents;
  const cashRequiredCents = cashBaseCents + overApplicationPenaltyCents;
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
    costCents,
    ...(options.nitrogenCreditKgHa === undefined
      ? {}
      : { nitrogenCreditKgHa: options.nitrogenCreditKgHa }),
    ...(options.appliedKg === undefined
      ? {}
      : { appliedKg: options.appliedKg }),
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
              amountCents: cashRequiredCents,
            },
          ]
        : [
            {
              accountId: 'inventory',
              direction: 'credit' as const,
              amountCents: consumed.valueCents,
            },
            ...(cashRequiredCents > 0
              ? [
                  {
                    accountId: 'cash',
                    direction: 'credit' as const,
                    amountCents: cashRequiredCents,
                  },
                ]
              : []),
          ]),
    ],
    undefined,
    field.id,
  );
  const fields = [...pruned.fields];
  fields[index] = { ...field, amendments: [...records, record] };
  return {
    ok: true,
    state: {
      ...pruned,
      fields,
      ledger,
      inventory: consumed === null ? pruned.inventory : consumed.inventory,
      finance: {
        ...pruned.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    data: {
      fieldId,
      costCents,
      inventoryUnitsUsed:
        consumed === null ? 0 : Math.round(consumed.consumedUnits * 1e6) / 1e6,
      cashUnitsCharged:
        remainingAcres <= 1e-7 ? 0 : Math.round(remainingAcres * 1e6) / 1e6,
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
      if (!isActiveAmendment(record, state.clock)) {
        if (amendmentEndOrdinal(record) < now) {
          alerts.push({
            id: `amendment:expired:${field.id}:${record.id}`,
            kind: 'event',
            message: `${field.id} ${record.amendmentId} expired and no longer contributes`,
            severity: 'low',
            enablingTool: 'get_amendment_status',
          });
        }
        continue;
      }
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
          // The refusal to repeat the stack comes from applying again; the
          // read the agent needs is the current record status, not the action
          // that caused the penalty.
          enablingTool: 'get_amendment_status',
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
  // Drop expired entries first so the lifetime cap counts live history only;
  // a field capped by season-old records must still accept a paid application.
  const pruned = pruneExpiredAmendments(state, clock);
  const fieldIndex = pruned.fields.findIndex((item) => item.id === fieldId);
  const field = pruned.fields[fieldIndex];
  const profile = AMENDMENT_PROFILES[amendmentId];
  if (field === undefined || profile === undefined) return state;
  const records = field.amendments ?? [];
  // The prepaid path shares the 6-record cap with the paid path: a planting
  // must never append a seventh record and blow the state invariant.
  if (records.length >= MAX_AMENDMENTS_PER_FIELD) return pruned;
  if (
    records.some(
      (record) =>
        record.amendmentId === amendmentId &&
        record.appliedYearIndex === clock.yearIndex &&
        record.appliedDay === clock.day,
    )
  ) {
    return pruned;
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
  const fields = [...pruned.fields];
  fields[fieldIndex] = { ...field, amendments: [...records, record] };
  return { ...pruned, fields };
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

/**
 * Crop water-quality multiplier from active amendments (1 when none).
 * Purpose: multiplies the daily `waterQuality` term in `createAgronomySystem`.
 * It is a crop-quality factor and never changes persisted soil water; see the
 * `amendmentProfile` observation rows for the matching `waterEffect` scope.
 */
export function amendmentWaterFactor(
  field: FieldState,
  clock: SimClock,
): number {
  let uplift = 0;
  for (const record of field.amendments ?? []) {
    if (!isActive(record, clock)) continue;
    const profile = AMENDMENT_PROFILES[record.amendmentId as AmendmentId];
    if (profile !== undefined) uplift += profile.waterQualityUplift;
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
    if (profile !== undefined) {
      credit += record.nitrogenCreditKgHa ?? profile.nitrogenCreditKgHa;
    }
  }
  return credit;
}
