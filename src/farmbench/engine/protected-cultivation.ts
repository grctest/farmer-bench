/**
 * Protected cultivation: greenhouses, high tunnels, nurseries and cold frames.
 *
 * Structures are capital assets recorded on the field and as structures (so
 * NAV applies). They raise field quality through a published multiplier and
 * charge a nightly energy cost; they do not reveal hidden weather truth.
 */
import type { SimClock } from './clock.ts';
import { fishPondForField } from './animal-enterprises.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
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

/** Extra degrees against frost kill inside a protected structure. */
export function frostBufferC(field: FieldState): number {
  const kind = field.protectedStructure?.kind;
  if (kind === undefined) return 0;
  return FROST_BUFFER_C[kind] ?? 0;
}

/** Covered acres of one installed structure, zero on open ground. */
export function protectedCoverAcres(field: FieldState): number {
  const kind = field.protectedStructure?.kind;
  return kind === undefined
    ? 0
    : (PROTECTED_STRUCTURES[kind]?.coveredAcres ?? 0);
}

/** Price one structure by its covered footprint, not by the whole field. */
export function protectedStructureCostCents(
  kind: ProtectedStructureKind,
): number {
  const profile = PROTECTED_STRUCTURES[kind];
  return Math.max(
    1,
    Math.round(profile.coveredAcres * profile.capitalCentsPerAcre),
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
  return kind === undefined
    ? 1
    : (PROTECTED_STRUCTURES[kind]?.yieldMultiplier ?? 1);
}

/** True when the field is already protected. */
function hasProtectedStructure(field: FieldState): boolean {
  return field.protectedStructure !== undefined;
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
  const fields = state.fields.map((field) => {
    if (field.id !== installed.fieldId) return field;
    const {
      protectedStructure: _cover,
      greenhouseClimate: _climate,
      ...rest
    } = field;
    void _cover;
    void _climate;
    return rest;
  });
  return {
    ...state,
    fields,
    extendedSystems: {
      ...state.extendedSystems,
      protectedStructures: (
        state.extendedSystems?.protectedStructures ?? []
      ).filter((structure) => structure.id !== structureId),
    },
  };
}

/** Result of a protected-structure action. */
export type ProtectedResult =
  | { readonly ok: true; readonly state: FarmState; readonly costCents: number }
  | { readonly ok: false; readonly code: string };

/** Builds a protected structure on a field. */
export function buildProtectedStructure(
  state: FarmState,
  fieldId: string,
  kind: ProtectedStructureKind,
  clock: SimClock,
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
  if (hasProtectedStructure(field)) {
    return { ok: false, code: 'ALREADY_PROTECTED' };
  }
  const costCents = protectedStructureCostCents(kind);
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const structure: ProtectedStructureState = {
    id: nextProtectedStructureId(state, clock),
    fieldId,
    kind,
    installedYearIndex: clock.yearIndex,
    installedDay: clock.day,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Protected structure: ${profile.label} on ${fieldId}`,
    [
      { accountId: 'equipment', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const fields = [...state.fields];
  fields[index] = {
    ...field,
    protectedStructure: {
      kind,
      installedYearIndex: clock.yearIndex,
      installedDay: clock.day,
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
          capacity: profile.coveredAcres,
          capacityUnit: 'acres',
          condition: 100,
          resaleValueCents: costCents,
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        protectedStructures: [
          ...(state.extendedSystems?.protectedStructures ?? []),
          structure,
        ],
      },
    },
  };
}

/** Charges one Night of protected-structure energy. */
export function advanceProtectedNight(state: FarmState): FarmState {
  const structures = state.extendedSystems?.protectedStructures ?? [];
  if (structures.length === 0) return state;
  const costCents = structures.reduce(
    (total, structure) =>
      total + (PROTECTED_STRUCTURES[structure.kind]?.energyCentsPerNight ?? 0),
    0,
  );
  if (costCents === 0 || state.finance.cashCents < costCents) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Protected-structure energy',
    [
      { accountId: 'utilities', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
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
