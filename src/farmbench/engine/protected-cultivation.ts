/**
 * Protected cultivation: greenhouses, high tunnels, nurseries and cold frames.
 *
 * Structures are capital assets recorded on the field and as structures (so
 * NAV applies). They raise field quality through a published multiplier and
 * charge a nightly energy cost; they do not reveal hidden weather truth.
 */

import { fishPondForField } from './animal-enterprises.ts';
import type { SimClock } from './clock.ts';
import { STRUCTURE_FAILED_CONDITION_PCT } from './infrastructure-service.ts';
import { accountBalanceCents, payOrAccrue, postLedgerEntry } from './ledger.ts';
import type { FieldState } from './state/field-state.ts';
import type { FarmState } from './state/types.ts';

/** Published protected structure profiles (provisional bands). */
// @lat: [[crops#Crops and soil#Greenhouse climate and IPM]]
export const PROTECTED_STRUCTURES = {
  greenhouse: {
    id: 'greenhouse',
    label: 'Greenhouse',
    capitalCentsPerAcre: 6_000_000,
    coveredAcres: 1,
    yieldMultiplier: 1.35,
    energyCentsPerNight: 900,
    seasonExtensionDays: 90,
  },
  high_tunnel: {
    id: 'high_tunnel',
    label: 'High tunnel',
    capitalCentsPerAcre: 2_400_000,
    coveredAcres: 1,
    yieldMultiplier: 1.18,
    energyCentsPerNight: 100,
    seasonExtensionDays: 45,
  },
  nursery: {
    id: 'nursery',
    label: 'Nursery',
    capitalCentsPerAcre: 1_800_000,
    coveredAcres: 0.5,
    yieldMultiplier: 1.1,
    energyCentsPerNight: 200,
    seasonExtensionDays: 30,
  },
  cold_frame: {
    id: 'cold_frame',
    label: 'Cold frame',
    capitalCentsPerAcre: 600_000,
    coveredAcres: 0.25,
    yieldMultiplier: 1.06,
    energyCentsPerNight: 0,
    seasonExtensionDays: 20,
  },
} as const;

/** One protected structure kind. */
export type ProtectedStructureKind = keyof typeof PROTECTED_STRUCTURES;

/** Upper bound on installed protected structures. */
export const MAX_PROTECTED_STRUCTURES = 20;

/** One installed protected structure. */
export interface ProtectedStructureState {
  readonly id: string;
  readonly fieldId: string;
  readonly kind: ProtectedStructureKind;
  readonly installedYearIndex: number;
  readonly installedDay: number;
  /** Covered footprint in acres; absent legacy rows fall back to the profile. */
  readonly coveredAcres?: number;
}

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly protectedStructures?: readonly ProtectedStructureState[];
  }
}

/** True when a string names a published protected structure. */
export function isProtectedStructure(
  value: string,
): value is ProtectedStructureKind {
  return Object.hasOwn(PROTECTED_STRUCTURES, value);
}

export const FROST_BUFFER_C: Readonly<Record<ProtectedStructureKind, number>> =
  {
    greenhouse: 4,
    high_tunnel: 2.5,
    nursery: 1.5,
    cold_frame: 1,
  };

/**
 * Condition-derived service factor of the covering structure, 0..1.
 * Purpose: protected benefits must derate with the cover they come from.
 * Owner: engine protected cultivation. Sync: zero at or below
 * STRUCTURE_FAILED_CONDITION_PCT, linear to 1 at full condition; an unsynced
 * seam keeps full service so legacy states price identically.
 */
export function protectedStructureConditionFactor(field: FieldState): number {
  const conditionPct = field.protectedStructure?.conditionPct;
  if (conditionPct === undefined) return 1;
  if (
    !Number.isFinite(conditionPct) ||
    conditionPct <= STRUCTURE_FAILED_CONDITION_PCT
  ) {
    return 0;
  }
  const service =
    (conditionPct - STRUCTURE_FAILED_CONDITION_PCT) /
    (100 - STRUCTURE_FAILED_CONDITION_PCT);
  return Math.round(Math.max(0, Math.min(1, service)) * 1000) / 1000;
}

/** Extra degrees against frost kill inside a protected structure, over its covered share. */
export function frostBufferC(field: FieldState): number {
  const kind = field.protectedStructure?.kind;
  if (kind === undefined) return 0;
  return (
    (FROST_BUFFER_C[kind] ?? 0) *
    protectedCoverShare(field) *
    protectedStructureConditionFactor(field)
  );
}

/** Covered acres of one installed structure, zero on open ground. */
export function protectedCoverAcres(field: FieldState): number {
  const cover = field.protectedStructure;
  if (cover === undefined) return 0;
  if (
    typeof cover.coveredAcres === 'number' &&
    Number.isFinite(cover.coveredAcres) &&
    cover.coveredAcres > 0
  ) {
    return Math.min(Math.max(0, field.acres), cover.coveredAcres);
  }
  return PROTECTED_STRUCTURES[cover.kind]?.coveredAcres ?? 0;
}

/** Covered acres carried by a persisted structure row. */
export function protectedStructureAcres(
  structure: Pick<ProtectedStructureState, 'kind' | 'coveredAcres'>,
): number {
  if (
    typeof structure.coveredAcres === 'number' &&
    Number.isFinite(structure.coveredAcres) &&
    structure.coveredAcres > 0
  ) {
    return structure.coveredAcres;
  }
  return PROTECTED_STRUCTURES[structure.kind]?.coveredAcres ?? 0;
}

/**
 * Share of the field's acres actually under the structure, 0..1. Purpose: a
 * 1-acre greenhouse must not buffer or lift all 40 acres; every protected
 * effect scales by this share.
 */
export function protectedCoverShare(field: FieldState): number {
  if (field.protectedStructure === undefined) return 0;
  const acres = Math.max(0, field.acres);
  if (!(acres > 0)) return 0;
  return Math.min(1, protectedCoverAcres(field) / acres);
}

/** Price one structure by its covered footprint, not by the whole field. */
export function protectedStructureCostCents(
  kind: ProtectedStructureKind,
  coveredAcres?: number,
): number {
  const profile = PROTECTED_STRUCTURES[kind];
  const acres =
    coveredAcres !== undefined &&
    Number.isFinite(coveredAcres) &&
    coveredAcres > 0
      ? coveredAcres
      : profile.coveredAcres;
  return Math.max(1, Math.round(acres * profile.capitalCentsPerAcre));
}

/** Nightly flat energy for one structure, linear in its covered footprint. */
export function protectedStructureNightlyEnergyCents(
  structure: Pick<ProtectedStructureState, 'kind' | 'coveredAcres'>,
): number {
  const profile = PROTECTED_STRUCTURES[structure.kind];
  if (profile === undefined) return 0;
  const baseAcres = profile.coveredAcres > 0 ? profile.coveredAcres : 1;
  return Math.round(
    (profile.energyCentsPerNight * protectedStructureAcres(structure)) /
      baseAcres,
  );
}

/** Forecast minimum felt by the crop after the structure's frost buffer. */
export function frostAdjustedForecastMinC(
  field: FieldState,
  forecastMinC: number,
): number {
  return forecastMinC + frostBufferC(field);
}

/** Field quality multiplier from an installed protected structure. */
export function protectedYieldFactor(field: FieldState): number {
  const kind = field.protectedStructure?.kind;
  if (kind === undefined) return 1;
  const full = PROTECTED_STRUCTURES[kind]?.yieldMultiplier ?? 1;
  // Proportional to the covered share, so an acre of cover lifts an acre.
  return (
    1 +
    (full - 1) *
      protectedCoverShare(field) *
      protectedStructureConditionFactor(field)
  );
}

/** Recomputes one field's aggregate cover seam from its structure rows. */
function aggregateFieldCover(
  field: FieldState,
  structures: readonly ProtectedStructureState[],
  conditionByStructure: ReadonlyMap<string, number>,
): FieldState['protectedStructure'] | undefined {
  if (structures.length === 0) return undefined;
  const dominant = [...structures].sort(
    (left, right) =>
      protectedStructureAcres(right) - protectedStructureAcres(left),
  )[0];
  if (dominant === undefined) return undefined;
  const coveredAcres = Math.min(
    Math.max(0, field.acres),
    structures.reduce(
      (total, structure) => total + protectedStructureAcres(structure),
      0,
    ),
  );
  const conditions = structures
    .map((structure) => conditionByStructure.get(structure.id))
    .filter((value): value is number => value !== undefined);
  const installedYearIndex = Math.min(
    ...structures.map((structure) => structure.installedYearIndex),
  );
  const installedDay = structures
    .filter((structure) => structure.installedYearIndex === installedYearIndex)
    .reduce(
      (earliest, structure) => Math.min(earliest, structure.installedDay),
      Number.MAX_SAFE_INTEGER,
    );
  return {
    kind: dominant.kind,
    installedYearIndex,
    installedDay: Number.isFinite(installedDay) ? installedDay : 1,
    ...(conditions.length === 0
      ? {}
      : { conditionPct: Math.min(...conditions) }),
    coveredAcres: Math.round(coveredAcres * 10_000) / 10_000,
  };
}

/** Extra crop-calendar days a protected structure keeps the season open. */
export function protectedSeasonExtensionDays(field: FieldState): number {
  const kind = field.protectedStructure?.kind;
  if (kind === undefined) return 0;
  return Math.round(
    (PROTECTED_STRUCTURES[kind]?.seasonExtensionDays ?? 0) *
      protectedCoverShare(field) *
      protectedStructureConditionFactor(field),
  );
}

/**
 * Monotonic protected-structure id for one build. Purpose: a sale followed by
 * a rebuild must not reuse an id that still appears in ledger memos. Owner:
 * engine protected cultivation. Sync: checks live structures, installed seam
 * records and every `PROTECTED-<year>-<seq>` token already in the ledger.
 */
export function nextProtectedStructureId(
  state: FarmState,
  clock: SimClock,
): string {
  const taken = new Set<string>();
  for (const structure of state.extendedSystems?.protectedStructures ?? []) {
    taken.add(structure.id);
  }
  for (const structure of state.structures) taken.add(structure.id);
  for (const posting of state.ledger.postings) {
    for (const match of posting.memo.matchAll(/PROTECTED-\d+-\d+/g)) {
      if (match[0] !== undefined) taken.add(match[0]);
    }
  }
  let sequence = 1;
  while (taken.has(`PROTECTED-${clock.yearIndex}-${sequence}`)) {
    sequence += 1;
  }
  return `PROTECTED-${clock.yearIndex}-${sequence}`;
}

/**
 * Clears every state representation of one sold protected structure.
 * Purpose: a sale must not leave a protected yield/frost benefit, a live
 * climate seam or a nightly energy charge behind. Owner: engine protected
 * cultivation. Sync: matches by the shared structure id written by
 * `buildProtectedStructure`; the field's cover and climate are removed together.
 */
export function clearProtectedStructureSeams(
  state: FarmState,
  structureId: string,
): FarmState {
  const installed = (state.extendedSystems?.protectedStructures ?? []).find(
    (structure) => structure.id === structureId,
  );
  if (installed === undefined) return state;
  const remainingStructures = (
    state.extendedSystems?.protectedStructures ?? []
  ).filter((structure) => structure.id !== structureId);
  const conditionByStructure = new Map<string, number>();
  for (const structure of remainingStructures) {
    const asset = state.structures.find(
      (candidate) => candidate.id === structure.id,
    );
    if (asset !== undefined) {
      conditionByStructure.set(structure.id, asset.condition);
    }
  }
  const fields = state.fields.map((field) => {
    if (field.id !== installed.fieldId) return field;
    const fieldStructures = remainingStructures.filter(
      (structure) => structure.fieldId === field.id,
    );
    const aggregate = aggregateFieldCover(
      field,
      fieldStructures,
      conditionByStructure,
    );
    const {
      protectedStructure: _cover,
      greenhouseClimate: _climate,
      ...rest
    } = field;
    void _cover;
    void _climate;
    return aggregate === undefined
      ? rest
      : { ...rest, protectedStructure: aggregate };
  });
  return {
    ...state,
    fields,
    extendedSystems: {
      ...state.extendedSystems,
      protectedStructures: remainingStructures,
    },
  };
}

/** Result of a protected-structure action. */
export type ProtectedResult =
  | { readonly ok: true; readonly state: FarmState; readonly costCents: number }
  | { readonly ok: false; readonly code: string };

/**
 * Builds a protected structure on a field. `acres` (optional) selects the
 * covered footprint; the legacy one-acre profile remains the default. Several
 * non-overlapping blocks of the same kind may share a field until the field's
 * acreage (or `MAX_PROTECTED_STRUCTURES`) is reached.
 */
export function buildProtectedStructure(
  state: FarmState,
  fieldId: string,
  kind: ProtectedStructureKind,
  clock: SimClock,
  acres?: number,
): ProtectedResult {
  const profile = PROTECTED_STRUCTURES[kind];
  if (profile === undefined) return { ok: false, code: 'UNKNOWN_PRODUCT' };
  const index = state.fields.findIndex((field) => field.id === fieldId);
  const field = state.fields[index];
  if (field === undefined) return { ok: false, code: 'UNKNOWN_FIELD' };
  if (fishPondForField(state, fieldId) !== undefined) {
    return { ok: false, code: 'FIELD_UNAVAILABLE' };
  }
  if (field.energyUse !== undefined) {
    return { ok: false, code: 'FIELD_IS_ENERGY_SITE' };
  }
  const requestedAcres = acres ?? profile.coveredAcres;
  if (!Number.isFinite(requestedAcres) || requestedAcres <= 0) {
    return { ok: false, code: 'INVALID_QUANTITY' };
  }
  const installed = state.extendedSystems?.protectedStructures ?? [];
  const fieldStructures = installed.filter(
    (structure) => structure.fieldId === fieldId,
  );
  if (
    fieldStructures.some((structure) => structure.kind !== kind) &&
    fieldStructures.length > 0
  ) {
    return { ok: false, code: 'STRUCTURE_KIND_CONFLICT' };
  }
  const existingAcres = fieldStructures.reduce(
    (total, structure) => total + protectedStructureAcres(structure),
    0,
  );
  const fieldAcres = Math.max(0, field.acres);
  if (existingAcres + requestedAcres > fieldAcres + 1e-9) {
    return { ok: false, code: 'FIELD_AREA_EXCEEDED' };
  }
  // The published structure cap is a pre-build gate: refuse before cash moves.
  if (installed.length >= MAX_PROTECTED_STRUCTURES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = protectedStructureCostCents(kind, requestedAcres);
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const structure: ProtectedStructureState = {
    id: nextProtectedStructureId(state, clock),
    fieldId,
    kind,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
    coveredAcres: Math.round(requestedAcres * 10_000) / 10_000,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Protected structure: ${profile.label} on ${fieldId}`,
    [
      { accountId: 'structures', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    protectedStructure: {
      kind,
      installedYearIndex:
        field.protectedStructure?.installedYearIndex ?? clock.yearIndex,
      installedDay: field.protectedStructure?.installedDay ?? clock.day,
      conditionPct: 100,
      coveredAcres: Math.round(existingAcres + requestedAcres),
    },
  };
  return {
    ok: true,
    costCents,
    state: {
      ...state,
      fields,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures: [
        ...state.structures,
        {
          id: structure.id,
          name: `${profile.label} on ${fieldId}`,
          capacity: requestedAcres,
          capacityUnit: 'acres',
          condition: 100,
          resaleValueCents: costCents,
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        protectedStructures: [...installed, structure],
      },
    },
  };
}

/**
 * Persists each field cover's condition from its owning structure row.
 * Purpose: the field seam is what every frost/yield/season consumer reads, so
 * it must carry the condition of the asset that provides the benefit. Owner:
 * engine protected cultivation. Sync: a structure row is authoritative; a
 * missing row or unchanged condition keeps field object identity.
 */
export function syncProtectedStructureConditions(state: FarmState): FarmState {
  const structures = state.extendedSystems?.protectedStructures ?? [];
  if (structures.length === 0) return state;
  const conditionByStructure = new Map<string, number>();
  for (const structure of structures) {
    const asset = state.structures.find(
      (candidate) => candidate.id === structure.id,
    );
    if (asset !== undefined) {
      conditionByStructure.set(structure.id, asset.condition);
    }
  }
  const conditionByField = new Map<string, number>();
  for (const structure of structures) {
    const asset = state.structures.find(
      (candidate) => candidate.id === structure.id,
    );
    if (asset === undefined) continue;
    const prior = conditionByField.get(structure.fieldId);
    conditionByField.set(
      structure.fieldId,
      prior === undefined ? asset.condition : Math.min(prior, asset.condition),
    );
  }
  if (conditionByField.size === 0 && conditionByStructure.size === 0) {
    return state;
  }
  let changed = false;
  const fields = state.fields.map((field) => {
    const cover = field.protectedStructure;
    if (cover === undefined) return field;
    const conditionPct = conditionByField.get(field.id);
    const fieldStructures = structures.filter(
      (structure) => structure.fieldId === field.id,
    );
    const aggregate = aggregateFieldCover(
      field,
      fieldStructures,
      conditionByStructure,
    );
    const nextCondition = conditionPct ?? cover.conditionPct;
    const nextCovered = aggregate?.coveredAcres ?? cover.coveredAcres;
    if (
      nextCondition === cover.conditionPct &&
      nextCovered === cover.coveredAcres
    ) {
      return field;
    }
    changed = true;
    return {
      ...field,
      protectedStructure: {
        ...cover,
        ...(nextCondition === undefined ? {} : { conditionPct: nextCondition }),
        ...(nextCovered === undefined ? {} : { coveredAcres: nextCovered }),
      },
    };
  });
  return changed ? { ...state, fields } : state;
}

/**
 * Syncs the field cover condition and charges one Night of protected-structure
 * energy. Purpose: a failed cover must not keep billing or keep its benefits.
 * Owner: engine protected cultivation. Sync: a climate-enabled cover prices
 * its mode-scaled energy in the greenhouse pass instead.
 */
export function advanceProtectedNight(state: FarmState): FarmState {
  const structures = state.extendedSystems?.protectedStructures ?? [];
  if (structures.length === 0) return state;
  const next = syncProtectedStructureConditions(state);
  const costCents = structures.reduce((total, structure) => {
    const field = next.fields.find(
      (candidate) => candidate.id === structure.fieldId,
    );
    // A climate-enabled cover prices its own mode-scaled energy at Night;
    // charging the flat rate as well would bill the same structure twice.
    if (field?.greenhouseClimate !== undefined) return total;
    if (field !== undefined && protectedStructureConditionFactor(field) <= 0) {
      return total;
    }
    return total + protectedStructureNightlyEnergyCents(structure);
  }, 0);
  if (costCents === 0) return next;
  // A short-cash farm still carries the utility bill: `payOrAccrue` pays from
  // cash and books any shortfall to accounts payable rather than skipping it.
  const ledger = payOrAccrue(
    next.ledger,
    next.clock,
    'Protected-structure energy',
    'utilities',
    costCents,
  );
  return {
    ...next,
    ledger,
    finance: {
      ...next.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}
