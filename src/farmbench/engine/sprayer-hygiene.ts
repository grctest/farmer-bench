/**
 * Sprayer hygiene: cross-load residue, priced cleanout, rinsate disposal,
 * pollinator notice and pesticide storage. All state lives on one optional
 * seam: with no registered sprayer the changeover gate is a no-op and spray
 * behavior stays bit-identical (residue is written only for registered machines).
 */
import type { UnknownRecord } from 'type-fest';
import { bernoulli, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { machineDelivered } from './machinery.ts';
import { PRODUCT_MODE, productMode } from './spray-product-mode.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Hygiene seam and records]]
// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover]]
export { PRODUCT_MODE, productMode };

/** Upper bounds on retained hygiene records. */
export const MAX_SPRAYER_MACHINES = 12;
export const MAX_RINSATE_RECORDS = 24;
export const MAX_BOOM_SPILL_RECORDS = 24;
export const MAX_POLLINATOR_NOTICES = 12;
export const MAX_STORAGE_RECORDS = 24;

/** Priced cleanout: labour hours, water litres and disposal fee. */
export const CLEANOUT_LABOUR_HOURS = 0.5;
export const CLEANOUT_WATER_LITRES = 200;
export const CLEANOUT_COST_CENTS = 4_000;
export const PESTICIDE_STORAGE_CENTS_PER_L = 1_200;
export const STORAGE_EFFICACY_HALF_LIFE_DAYS = 180;
export const RINSATE_DISPOSAL_COST_CENTS = 1_500;
export const ILLEGAL_RINSATE_FINE_CENTS = 25_000;
export const RINSATE_DETECTION_PROBABILITY = 0.25;
export const POLLINATOR_NOTICE_VALID_DAYS = 30;

// @lat: [[crop-operations#Crop operations#Field spray efficacy and over-application]]
/** Bounded contamination efficacy debit from an unclean changeover. */
export const CONTAMINATION_EFFICACY_CAP = 0.2;

/** One registered sprayer's residue state. */
export interface SprayerResidueRecord {
  readonly machineId: string;
  readonly residueProductId?: string | undefined;
  readonly residueMode?: string | undefined;
  readonly loggedYearIndex?: number | undefined;
  readonly loggedDay?: number | undefined;
  readonly lastCleanoutYearIndex?: number | undefined;
  readonly lastCleanoutDay?: number | undefined;
}

/** One bounded rinsate disposal record. */
export interface RinsateRecord {
  readonly id: string;
  readonly machineId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly legal: boolean;
  readonly detected: boolean;
  readonly costCents: number;
  readonly fineCents: number;
}

/** One beekeeper notification. */
export interface PollinatorNoticeRecord {
  readonly id: string;
  readonly fieldId: string;
  readonly apiaryId: string;
  readonly yearIndex: number;
  readonly day: number;
  /**
   * Spray order this notice authorises, once one is booked on the field.
   * A bound notice covers only that order; an unbound legacy notice keeps the
   * field/date window as its fallback.
   */
  readonly sprayOrderId?: string;
}

/** One bounded boom-spill release with per machine/field containment state. */
export interface BoomSpillRecord {
  readonly id: string;
  readonly machineId: string;
  readonly fieldId: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly contained: boolean;
  readonly containedYearIndex?: number | undefined;
  readonly containedDay?: number | undefined;
}

/** One bounded stored pesticide lot, linked to the inventory lot it describes. */
export interface PesticideStorageRecord {
  readonly productId: string;
  readonly lotId: string;
  readonly quantityL: number;
  readonly expiryYearIndex: number;
  readonly expiryDay: number;
  readonly storedYearIndex: number;
  readonly storedDay: number;
}

/** Optional farm-level sprayer hygiene state. */
export interface SprayerHygieneState {
  readonly machines: readonly SprayerResidueRecord[];
  readonly rinsate: readonly RinsateRecord[];
  readonly notices: readonly PollinatorNoticeRecord[];
  readonly storage: readonly PesticideStorageRecord[];
  /** Bounded boom-spill releases; absent on seams written before the boom seam. */
  readonly boomSpills?: readonly BoomSpillRecord[];
  readonly contaminationByField: Readonly<Record<string, number>>;
  /** Per-machine debits: machineId -> fieldId -> efficacy debit. */
  readonly contaminationByMachine?: Readonly<
    Record<string, Readonly<Record<string, number>>>
  >;
}

/** Augmentation: hygiene state is optional and canonically omitted. */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly sprayerHygiene?: SprayerHygieneState;
  }
}

/** Result of a hygiene action. */
export type HygieneResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly data: {
        readonly id: string;
        readonly costCents: number;
        /** True when the machine was already clean and nothing was charged. */
        readonly alreadyClean?: boolean;
      };
    }
  | { readonly ok: false; readonly code: string };

/** Returns the retained hygiene state, or undefined when absent. */
export function hygieneFor(state: FarmState): SprayerHygieneState | undefined {
  return state.extendedSystems?.sprayerHygiene;
}

/**
 * True when an apiary id resolves to a live colony on the farm. A notice for a
 * typo/departed apiary must never count as spray coverage, so every notice read
 * goes through this one identity check.
 */
export function noticeApiaryActive(
  state: FarmState,
  apiaryId: string,
): boolean {
  if (typeof apiaryId !== 'string' || apiaryId.length === 0) return false;
  return state.apiary.some(
    (entry) =>
      entry.colony.id === apiaryId &&
      entry.colony.population > 0 &&
      entry.colony.healthPct > 0,
  );
}

/** True when a machine id has been registered into the hygiene domain. */
export function isSprayerMachineRegistered(
  state: FarmState,
  machineId: string,
): boolean {
  return (
    hygieneFor(state)?.machines.some(
      (machine) => machine.machineId === machineId,
    ) ?? false
  );
}

/**
 * Drops a sold machine from the hygiene seam: its registration, residue record
 * and per-machine contamination. Purpose: a hygiene record (and its cap slot)
 * must not outlive the asset it describes. Owner: the machinery sale calls
 * this; hygiene owns the shape. A machine with no record leaves state identity
 * unchanged so unrelated sales stay byte-identical.
 */
export function releaseSprayerRegistration(
  state: FarmState,
  machineId: string,
): FarmState {
  const current = hygieneFor(state);
  if (current === undefined) return state;
  const machines = current.machines.filter(
    (machine) => machine.machineId !== machineId,
  );
  if (machines.length === current.machines.length) return state;
  const contaminationByMachine = Object.fromEntries(
    Object.entries(current.contaminationByMachine ?? {}).filter(
      ([id]) => id !== machineId,
    ),
  );
  return withHygiene(state, {
    ...current,
    machines,
    contaminationByMachine,
  });
}

/** Replaces the hygiene seam while preserving all other extended seams. */
function withHygiene(
  state: FarmState,
  hygiene: SprayerHygieneState,
): FarmState {
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, sprayerHygiene: hygiene },
  };
}

/** Posts a balanced cost to crop_protection and cash. */
function pay(
  state: FarmState,
  clock: SimClock,
  costCents: number,
  memo: string,
): FarmState {
  if (costCents <= 0) return state;
  const ledger = postLedgerEntry(state.ledger, clock, memo, [
    {
      accountId: 'crop_protection',
      direction: 'debit',
      amountCents: costCents,
    },
    { accountId: 'cash', direction: 'credit', amountCents: costCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/** Registers a sprayer into the opt-in hygiene domain. */
export function registerSprayer(
  state: FarmState,
  machineId: string,
  clock: SimClock,
): HygieneResult {
  if (machineId.length === 0) return { ok: false, code: 'VALIDATION_ERROR' };
  const deliveredMachine = state.machinery.machines.find(
    (candidate) => candidate.machineId === machineId,
  );
  if (deliveredMachine === undefined) {
    return { ok: false, code: 'MACHINE_NOT_FOUND' };
  }
  if (!machineDelivered(deliveredMachine, clock.yearIndex, clock.day)) {
    return { ok: false, code: 'MACHINE_NOT_DELIVERED' };
  }
  // Hygiene records attach residue, changeover and containment to a machine,
  // so only a spray-capable machine may be registered. This is the same
  // equipment-id test the spray and winter lay-up paths use; a combine or
  // grain truck would otherwise consume the 12-machine record cap.
  if (deliveredMachine.equipmentId?.includes('sprayer') !== true) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const current = hygieneFor(state);
  const machines = current?.machines ?? [];
  if (machines.some((machine) => machine.machineId === machineId)) {
    return { ok: false, code: 'ALREADY_REGISTERED' };
  }
  if (machines.length >= MAX_SPRAYER_MACHINES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  return {
    ok: true,
    state: withHygiene(state, {
      // Preserve every optional field on the existing seam: a second
      // registration must not erase boom spills or per-machine contamination.
      ...(current ?? {
        rinsate: [],
        notices: [],
        storage: [],
        contaminationByField: {},
      }),
      machines: [...machines, { machineId }],
    }),
    data: { id: machineId, costCents: 0 },
  };
}

/**
 * Writes residue for a sprayer. The machine is auto-registered on first use so
 * hygiene is never opt-in; a non-spray or undelivered machine still fails
 * closed through `registerSprayer`.
 */
export function recordSprayResidue(
  state: FarmState,
  machineId: string,
  productId: string,
  clock: SimClock,
): FarmState {
  const current = hygieneFor(state);
  const index =
    current?.machines.findIndex((machine) => machine.machineId === machineId) ??
    -1;
  if (current === undefined || index < 0) {
    const registered = registerSprayer(state, machineId, clock);
    return registered.ok
      ? recordSprayResidue(registered.state, machineId, productId, clock)
      : state;
  }
  const machines = [...current.machines];
  machines[index] = {
    ...(machines[index] as SprayerResidueRecord),
    residueProductId: productId,
    residueMode: productMode(productId),
    loggedYearIndex: clock.yearIndex,
    loggedDay: clock.day,
  };
  return withHygiene(state, { ...current, machines });
}

/** Structured changeover refusal coupling the persisted residue record to its gate. */
export interface SprayChangeoverRefusal {
  readonly code: 'UNCLEANED_CHANGEOVER';
  readonly enablingTool: 'manage_sprayer clean';
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Spray tools and settlement]]
/**
 * Single refusal authority for every spray outlet: the persisted tank-residue
 * record decides, and the resolving cleanout tool rides along. Purpose: no
 * weaker outlet (advisory preview, unregistered-machine booking, settlement
 * writer) may observe or clear a different residue truth than this gate.
 * Owner: sprayer hygiene; Sync: `changeoverReason` is the code-only projection.
 */
export function sprayChangeoverRefusal(
  state: FarmState,
  machineId: string,
  productId: string,
): SprayChangeoverRefusal | undefined {
  return changeoverReason(state, machineId, productId) === undefined
    ? undefined
    : { code: 'UNCLEANED_CHANGEOVER', enablingTool: 'manage_sprayer clean' };
}

/** Returns an incompatible changeover reason, or undefined when the spray is clean. */
export function changeoverReason(
  state: FarmState,
  machineId: string,
  productId: string,
): string | undefined {
  const machine = hygieneFor(state)?.machines.find(
    (item) => item.machineId === machineId,
  );
  if (machine?.residueMode === undefined) return undefined;
  const incoming = productMode(productId);
  if (incoming === undefined || incoming === machine.residueMode)
    return undefined;
  return 'UNCLEANED_CHANGEOVER';
}

/**
 * Rolls a bounded contamination event for an unclean-changeover override.
 * A failed roll adds a small efficacy debit on the target field; the cap keeps
 * the hazard cheap-to-ignore but tail-risky rather than catastrophic.
 */
export function recordContamination(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  seed: string,
  machineId?: string,
): FarmState {
  const current = hygieneFor(state);
  if (current === undefined) return state;
  const coordinate = `contamination:${machineId ?? 'unassigned'}:${fieldId}`;
  const hit = bernoulli(0.45, seed, 'spray.hygiene', clock.day, coordinate, 0);
  if (!hit) return state;
  const factor =
    0.06 + uniform(seed, 'spray.hygiene', clock.day, coordinate, 1) * 0.08;
  const byMachine = current.contaminationByMachine ?? {};
  const machineFields =
    machineId === undefined ? {} : (byMachine[machineId] ?? {});
  const machineDebit = Math.min(
    CONTAMINATION_EFFICACY_CAP,
    (machineFields[fieldId] ?? 0) + factor,
  );
  const nextMachineMap =
    machineId === undefined
      ? byMachine
      : {
          ...byMachine,
          [machineId]: { ...machineFields, [fieldId]: machineDebit },
        };
  const fieldDebit = Math.min(
    CONTAMINATION_EFFICACY_CAP,
    (current.contaminationByField[fieldId] ?? 0) + factor,
  );
  return withHygiene(state, {
    ...current,
    contaminationByField: {
      ...current.contaminationByField,
      [fieldId]: fieldDebit,
    },
    contaminationByMachine: nextMachineMap,
  });
}

/**
 * Returns the bounded efficacy debit from a recorded contamination event.
 * When a machineId is supplied only that machine's debit applies, so cleaning
 * one sprayer cannot erase another machine's field contamination.
 */
export function contaminationFactor(
  state: FarmState,
  fieldId: string,
  machineId?: string,
): number {
  const hygiene = hygieneFor(state);
  if (hygiene === undefined) return 0;
  const value =
    machineId === undefined
      ? (hygiene.contaminationByField[fieldId] ?? 0)
      : (hygiene.contaminationByMachine?.[machineId]?.[fieldId] ?? 0);
  return Math.max(0, Math.min(CONTAMINATION_EFFICACY_CAP, value));
}

/**
 * Dedicated refusal for severe uncleaned-changeover residue: above the
 * published threshold every outlet refuses with this code instead of granting
 * a premium through a weaker path. Sub-threshold residue stays dockage-only,
 * and no outlet may clear the stamp with a caller label.
 */
export const RESIDUE_REFUSAL = 'RESIDUE_REFUSAL' as const;

/**
 * Strict threshold: a residue debit above this share refuses the lot. It sits
 * below the `CONTAMINATION_EFFICACY_CAP` so a severe recorded debit can reach
 * the refusal instead of being swallowed by the efficacy clamp.
 */
export const RESIDUE_REFUSAL_THRESHOLD = 0.1;

/** Caller keys that cannot clear or relabel a persisted spray residue. */
export const SPRAY_RESIDUE_OVERRIDE_KEYS: readonly string[] = [
  'residuePct',
  'residueShare',
  'residueCleared',
  'residueOverride',
  'sprayResidueOverride',
  'machineIdOverride',
  'cleanedNow',
];

/** Structured input to the uniform spray-residue refusal gate. */
export interface SprayResidueRefusalInput {
  readonly fieldId: string;
  readonly machineId?: string;
  readonly productId?: string;
  readonly overrides?: UnknownRecord;
}

/** A coded residue refusal consumed by every outlet gate. */
export interface SprayResidueRefusal {
  readonly code: typeof RESIDUE_REFUSAL;
  readonly reason: string;
  readonly enablingTool: 'manage_sprayer clean';
  readonly residueShare: number;
  readonly ignoredArgs: readonly string[];
}

/**
 * Uniform residue refusal: a persisted residue debit strictly above the
 * threshold, or an uncleaned changeover into an incompatible mode, is refused
 * at every outlet with the same code and resolving tool. Owner: sprayer
 * hygiene. Sync: reads only `contaminationFactor`/`changeoverReason`; caller
 * residue keys are ignored and echoed, never applied.
 */
export function sprayResidueRefusal(
  state: FarmState,
  input: SprayResidueRefusalInput,
): SprayResidueRefusal | undefined {
  const residueShare = Math.max(
    0,
    Math.min(1, contaminationFactor(state, input.fieldId, input.machineId)),
  );
  const uncleaned =
    input.productId !== undefined &&
    changeoverReason(state, input.machineId ?? '', input.productId) !==
      undefined;
  if (residueShare <= RESIDUE_REFUSAL_THRESHOLD && !uncleaned) {
    return undefined;
  }
  const ignoredArgs = SPRAY_RESIDUE_OVERRIDE_KEYS.filter(
    (key) => input.overrides?.[key] !== undefined,
  );
  return {
    code: RESIDUE_REFUSAL,
    reason:
      residueShare > RESIDUE_REFUSAL_THRESHOLD
        ? 'uncleaned changeover residue exceeds the refusal threshold'
        : 'uncleaned changeover into an incompatible product mode',
    enablingTool: 'manage_sprayer clean',
    residueShare,
    ignoredArgs,
  };
}

/**
 * Lot-level outlet projection of `sprayResidueRefusal`: a lot harvested from a
 * field with a severe residue debit refuses every consumption outlet with the
 * same code and cleanout tool.
 */
export function lotSprayResidueRefusal(
  state: FarmState,
  lot: { readonly fieldId?: string | undefined },
): SprayResidueRefusal | undefined {
  if (lot.fieldId === undefined || lot.fieldId.length === 0) return undefined;
  return sprayResidueRefusal(state, { fieldId: lot.fieldId });
}

/** Deterministic boom-spill record id: one id per machine, field and day. */
export function boomSpillRecordId(
  clock: SimClock,
  machineId: string,
  fieldId: string,
): string {
  return `BOOMSPILL-${clock.yearIndex}-${clock.day}-${machineId}-${fieldId}`;
}

/**
 * Records a boom-spill release on the hygiene seam. A no-op for absent seams
 * or unregistered machines; a replay of the same machine/field/day returns
 * the state unchanged so the release is never double-recorded.
 */
export function recordBoomSpill(
  state: FarmState,
  machineId: string,
  fieldId: string,
  clock: SimClock,
): FarmState {
  const current = hygieneFor(state);
  if (current === undefined) return state;
  if (!current.machines.some((machine) => machine.machineId === machineId)) {
    return state;
  }
  const id = boomSpillRecordId(clock, machineId, fieldId);
  const spills = current.boomSpills ?? [];
  if (spills.some((spill) => spill.id === id)) return state;
  const record: BoomSpillRecord = {
    id,
    machineId,
    fieldId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    contained: false,
  };
  return withHygiene(state, {
    ...current,
    boomSpills: [...spills, record].slice(-MAX_BOOM_SPILL_RECORDS),
  });
}

/**
 * Marks a boom-spill release contained. Missing or already-contained records
 * leave the state unchanged so containment posts once per release.
 */
export function containBoomSpill(
  state: FarmState,
  machineId: string,
  fieldId: string,
  clock: SimClock,
): FarmState {
  const current = hygieneFor(state);
  if (current === undefined) return state;
  const id = boomSpillRecordId(clock, machineId, fieldId);
  const spills = current.boomSpills ?? [];
  const spill = spills.find((candidate) => candidate.id === id);
  if (spill === undefined || spill.contained) return state;
  return withHygiene(state, {
    ...current,
    boomSpills: spills.map((candidate) =>
      candidate.id === id
        ? {
            ...candidate,
            contained: true,
            containedYearIndex: clock.yearIndex,
            containedDay: clock.day,
          }
        : candidate,
    ),
  });
}

/**
 * True when every recorded boom-spill release for a machine/field pair is
 * contained. A pair with no release on record reads clean, so runs that never
 * spill are unchanged.
 */
export function boomSpillContained(
  state: FarmState,
  machineId: string,
  fieldId: string,
): boolean {
  const spills = (hygieneFor(state)?.boomSpills ?? []).filter(
    (spill) => spill.machineId === machineId && spill.fieldId === fieldId,
  );
  return spills.length === 0 || spills.every((spill) => spill.contained);
}

/**
 * Deterministic, state-derived residue-test roll keyed only by lot id, seed
 * and day. Every read of the same lot returns the same test, so a pre-sale
 * preview and the settlement gate cannot disagree.
 */
export function residueTestFromLot(
  lotId: string,
  seed: string,
  day: number,
  detectionProbability = 0.25,
): { readonly detected: boolean; readonly probability: number } {
  if (
    !Number.isFinite(detectionProbability) ||
    detectionProbability < 0 ||
    detectionProbability > 1
  ) {
    throw new RangeError('detection probability must be between 0 and 1');
  }
  return {
    detected: bernoulli(
      detectionProbability,
      seed,
      'spray.hygiene',
      day,
      `residue-test:${lotId}`,
      0,
    ),
    probability: detectionProbability,
  };
}

/** Deterministic rinsate record id: one disposal per machine and day. */
export function rinsateRecordIdFor(clock: SimClock, machineId: string): string {
  return `RINSE-${clock.yearIndex}-${clock.day}-${machineId}`;
}

/**
 * Single helper that strips tank residue from one machine record. Shared by
 * the priced cleanout and legal rinsate disposal so clearing machine A's tank
 * can never erase machine B's residue: both paths map over the machine list
 * and only the named machine's record is rewritten.
 */
function withoutMachineResidue(
  machine: SprayerResidueRecord,
): SprayerResidueRecord {
  const {
    residueProductId: _residueProductId,
    residueMode: _residueMode,
    loggedYearIndex: _loggedYearIndex,
    loggedDay: _loggedDay,
    ...rest
  } = machine;
  return rest;
}

/** Clears residue and charges the priced cleanout. */
export function cleanSprayer(
  state: FarmState,
  machineId: string,
  clock: SimClock,
): HygieneResult {
  const current = hygieneFor(state);
  const index = current?.machines.findIndex(
    (machine) => machine.machineId === machineId,
  );
  if (current === undefined || index === undefined || index < 0) {
    return { ok: false, code: 'NOT_FOUND' };
  }
  const record = current.machines[index] as SprayerResidueRecord;
  const contamination = current.contaminationByMachine?.[machineId] ?? {};
  const hasContamination = Object.values(contamination).some(
    (value) => Number.isFinite(value) && value > 0,
  );
  // An already-clean sprayer has no tank residue and no field contamination:
  // charging the full cleanout for a no-op would price work that did not happen.
  if (
    record.residueProductId === undefined &&
    record.residueMode === undefined &&
    !hasContamination
  ) {
    return {
      ok: true,
      state,
      data: { id: machineId, costCents: 0, alreadyClean: true },
    };
  }
  if (state.finance.cashCents < CLEANOUT_COST_CENTS) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const machines = [...current.machines];
  machines[index] = {
    ...withoutMachineResidue(machines[index] as SprayerResidueRecord),
    lastCleanoutYearIndex: clock.yearIndex,
    lastCleanoutDay: clock.day,
  };
  const previousByMachine = current.contaminationByMachine ?? {};
  const cleanedFields: Readonly<Record<string, number>> =
    previousByMachine[machineId] ?? {};
  const nextByMachine: Record<string, Readonly<Record<string, number>>> = {
    ...previousByMachine,
    [machineId]: {},
  };
  const remainingByField: Record<string, number> = {
    ...current.contaminationByField,
  };
  for (const fieldId of Object.keys(cleanedFields)) {
    let strongest = 0;
    for (const [otherMachine, fields] of Object.entries(nextByMachine)) {
      if (otherMachine === machineId) continue;
      strongest = Math.max(strongest, fields[fieldId] ?? 0);
    }
    remainingByField[fieldId] = strongest;
  }
  const updated: SprayerHygieneState = {
    ...current,
    machines,
    contaminationByField: remainingByField,
    contaminationByMachine: nextByMachine,
  };
  const paid = pay(
    withHygiene(state, updated),
    clock,
    CLEANOUT_COST_CENTS,
    `Sprayer cleanout: ${machineId}`,
  );
  const withHours = debitCleanoutHours(paid);
  return {
    ok: true,
    state: withHours,
    data: {
      id: machineId,
      costCents: CLEANOUT_COST_CENTS,
      labourHours: CLEANOUT_LABOUR_HOURS,
      waterLitres: CLEANOUT_WATER_LITRES,
    },
  };
}

/** Charges the cleanout's owner labour hours and water draw to the farm. */
function debitCleanoutHours(state: FarmState): FarmState {
  const wellbeing = state.extendedSystems?.wellbeing;
  const hours =
    wellbeing === undefined
      ? undefined
      : Math.min(24, (wellbeing.workedHoursToday ?? 0) + CLEANOUT_LABOUR_HOURS);
  let next =
    wellbeing === undefined || hours === undefined
      ? state
      : {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            wellbeing: { ...wellbeing, workedHoursToday: hours },
          },
        };
  const rights = next.water?.rights;
  if (rights === undefined || rights.length === 0) return next;
  let remainingMl = CLEANOUT_WATER_LITRES / 1_000_000;
  const debitedRights = rights.map((right) => {
    if (remainingMl <= 1e-12) return right;
    const room = Math.max(0, right.annualLimitMl - right.usedMl);
    const take = Math.min(room, remainingMl);
    if (take <= 0) return right;
    remainingMl -= take;
    return { ...right, usedMl: right.usedMl + take };
  });
  next = { ...next, water: { ...next.water, rights: debitedRights } };
  return next;
}

/**
 * Clears a sprayer's retained boom residue when the winter lay-up posts its
 * drain/cleanout charge. Purpose: residue must not survive the year boundary
 * just because the machine was stored. Owner: sprayer hygiene; the Night
 * lay-up pass is the caller. Sync: mirrors `cleanSprayer` field removal but
 * leaves cash posting to the lay-up effect so the drain is charged once.
 */
export function drainSprayerForLayUp(
  state: FarmState,
  machineId: string,
  clock: SimClock,
): FarmState {
  const current = hygieneFor(state);
  if (current === undefined) return state;
  const index = current.machines.findIndex(
    (machine) => machine.machineId === machineId,
  );
  if (index < 0) return state;
  const machine = current.machines[index];
  if (machine?.residueProductId === undefined) return state;
  const machines = [...current.machines];
  machines[index] = {
    ...withoutMachineResidue(machines[index] as SprayerResidueRecord),
    lastCleanoutYearIndex: clock.yearIndex,
    lastCleanoutDay: clock.day,
  };
  const previousByMachine = current.contaminationByMachine ?? {};
  const clearedFields = previousByMachine[machineId] ?? {};
  const nextByMachine: Record<string, Readonly<Record<string, number>>> = {
    ...previousByMachine,
    [machineId]: {},
  };
  const remainingByField: Record<string, number> = {
    ...current.contaminationByField,
  };
  for (const fieldId of Object.keys(clearedFields)) {
    let strongest = 0;
    for (const [otherMachine, fields] of Object.entries(nextByMachine)) {
      if (otherMachine === machineId) continue;
      strongest = Math.max(strongest, fields[fieldId] ?? 0);
    }
    remainingByField[fieldId] = strongest;
  }
  return withHygiene(state, {
    ...current,
    machines,
    contaminationByField: remainingByField,
    contaminationByMachine: nextByMachine,
  });
}

/** Records legal or illegal rinsate disposal with a seeded detection roll. */
export function disposeRinsate(
  state: FarmState,
  machineId: string,
  legal: boolean,
  clock: SimClock,
  seed: string,
): HygieneResult {
  const current = hygieneFor(state);
  if (current === undefined) return { ok: false, code: 'NOT_FOUND' };
  if (!current.machines.some((machine) => machine.machineId === machineId)) {
    return { ok: false, code: 'NOT_FOUND' };
  }
  // Idempotency guard: one disposal per machine and day. A replayed legal
  // disposal returns ALREADY_CONTAINED instead of charging twice or clearing
  // another machine's residue again; per-machine isolation comes from the id.
  const id = rinsateRecordIdFor(clock, machineId);
  if (current.rinsate.some((record) => record.id === id)) {
    return { ok: false, code: 'ALREADY_CONTAINED' };
  }
  // FIFO: the ledger keeps the durable history, so the oldest disposal record
  // is dropped below instead of bricking legal rinsate for the rest of the
  // run. The id guard above still prevents a same-day replay.
  const detected =
    !legal &&
    bernoulli(
      RINSATE_DETECTION_PROBABILITY,
      seed,
      'spray.hygiene',
      clock.day,
      'rinsate',
      0,
    );
  const fineCents = detected ? ILLEGAL_RINSATE_FINE_CENTS : 0;
  const costCents = RINSATE_DISPOSAL_COST_CENTS;
  if (state.finance.cashCents < costCents + fineCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const record: RinsateRecord = {
    id,
    machineId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    legal,
    detected,
    costCents,
    fineCents,
  };
  // A legal disposal drains that machine's tank, so its residue record clears
  // through the shared per-machine helper; other machines keep their residue
  // and the changeover gate keeps refusing for them. Illegal disposal leaves
  // the residue (and the pending refusal) in place.
  const machines = legal
    ? current.machines.map((machine) =>
        machine.machineId === machineId
          ? withoutMachineResidue(machine)
          : machine,
      )
    : current.machines;
  const paid = pay(
    withHygiene(state, {
      ...current,
      machines,
      rinsate: [...current.rinsate, record].slice(-MAX_RINSATE_RECORDS),
    }),
    clock,
    costCents + fineCents,
    `Rinsate disposal: ${machineId}`,
  );
  return {
    ok: true,
    state: paid,
    data: { id, costCents: costCents + fineCents },
  };
}

/** Records a beekeeper notification before a bloom spray. */
export function notifyPollinators(
  state: FarmState,
  fieldId: string,
  apiaryId: string,
  clock: SimClock,
  sprayOrderId?: string,
): HygieneResult {
  // A pure beekeeper notice needs no registered machine: create the hygiene
  // seam on demand instead of refusing until an unrelated sprayer exists.
  const current = hygieneFor(state) ?? emptyHygieneState();
  if (state.fields.every((field) => field.id !== fieldId)) {
    return { ok: false, code: 'UNKNOWN_FIELD' };
  }
  if (!noticeApiaryActive(state, apiaryId)) {
    return { ok: false, code: 'UNKNOWN_APIARY' };
  }
  // FIFO with expiry: a notice past its published validity is useless, and the
  // oldest live notice is dropped so a new bloom spray stays coordinable.
  const nowOrdinal = clock.yearIndex * 365 + clock.day;
  const liveNotices = current.notices.filter(
    (notice) =>
      nowOrdinal >= notice.yearIndex * 365 + notice.day &&
      nowOrdinal - (notice.yearIndex * 365 + notice.day) <=
        POLLINATOR_NOTICE_VALID_DAYS,
  );
  const nextNoticeSuffix =
    liveNotices.reduce((max, notice) => {
      const suffix = Number(notice.id.split('-').at(-1));
      return Number.isFinite(suffix) ? Math.max(max, suffix) : max;
    }, -1) + 1;
  const id = `POLL-${clock.yearIndex}-${clock.day}-${fieldId}-${nextNoticeSuffix}`;
  const record: PollinatorNoticeRecord = {
    id,
    fieldId,
    apiaryId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    ...(sprayOrderId === undefined || sprayOrderId.length === 0
      ? {}
      : { sprayOrderId }),
  };
  return {
    ok: true,
    state: withHygiene(state, {
      ...current,
      notices: [...liveNotices, record].slice(-MAX_POLLINATOR_NOTICES),
    }),
    data: { id, costCents: 0 },
  };
}

/** Empty hygiene seam used when a notice precedes any machine registration. */
function emptyHygieneState(): SprayerHygieneState {
  return {
    machines: [],
    rinsate: [],
    notices: [],
    storage: [],
    contaminationByField: {},
  };
}

/**
 * Binds the oldest live unbound notice for a field to the spray order it
 * authorises. Returns the state unchanged when no such notice exists, so the
 * absence of coordination never creates a seam.
 */
export function bindPollinatorNoticeToOrder(
  state: FarmState,
  fieldId: string,
  sprayOrderId: string,
  clock: SimClock,
): FarmState {
  const current = hygieneFor(state);
  if (current === undefined) return state;
  const nowOrdinal = clock.yearIndex * 365 + clock.day;
  let boundId: string | undefined;
  const notices = current.notices.map((notice) => {
    if (boundId !== undefined) return notice;
    if (
      notice.fieldId !== fieldId ||
      notice.sprayOrderId !== undefined ||
      !noticeApiaryActive(state, notice.apiaryId)
    ) {
      return notice;
    }
    const noticeOrdinal = notice.yearIndex * 365 + notice.day;
    if (
      nowOrdinal < noticeOrdinal ||
      nowOrdinal - noticeOrdinal > POLLINATOR_NOTICE_VALID_DAYS
    ) {
      return notice;
    }
    boundId = notice.id;
    return { ...notice, sprayOrderId };
  });
  if (boundId === undefined) return state;
  return withHygiene(state, { ...current, notices });
}

/** Upper bound on a stored pesticide's declared shelf life (days). */
export const MAX_SHELF_LIFE_DAYS = 730;

/**
 * Records storage metadata for a pesticide lot the farm already owns. The
 * inventory lot is the purchase truth: quantity is derived from it (never
 * conjured), the product must match, and a lot can be stored once. Shelf life
 * is an absolute-day span so a late-year lot keeps its full window.
 */
export function inventoryPesticide(
  state: FarmState,
  productId: string,
  quantityL: number,
  shelfLifeDays: number,
  clock: SimClock,
  _unitCostCentsPerL?: number,
  lotId?: string,
): HygieneResult {
  const current = hygieneFor(state);
  if (current === undefined) return { ok: false, code: 'NOT_FOUND' };
  if (productMode(productId) === undefined) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  if (lotId === undefined || lotId.length === 0) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) return { ok: false, code: 'UNKNOWN_LOT' };
  if (lot.productId !== productId || lot.unit !== 'L' || lot.quantity <= 0) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  if (current.storage.some((record) => record.lotId === lotId)) {
    return { ok: false, code: 'ALREADY_CONTAINED' };
  }
  // A caller may name a share of the lot; it can never exceed the lot's real
  // quantity, and an omitted quantity derives the full lot from inventory.
  const requested =
    Number.isFinite(quantityL) && quantityL > 0 ? quantityL : lot.quantity;
  if (
    !Number.isFinite(requested) ||
    requested <= 0 ||
    requested > lot.quantity + 1e-9
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const quantity = Math.floor(requested * 1000) / 1000;
  if (!Number.isFinite(shelfLifeDays) || shelfLifeDays < 1) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const shelfDays = Math.min(
    MAX_SHELF_LIFE_DAYS,
    Math.max(1, Math.floor(shelfLifeDays)),
  );
  const expiryOrdinal = clock.yearIndex * 365 + clock.day + shelfDays;
  const record: PesticideStorageRecord = {
    productId,
    lotId,
    quantityL: quantity,
    expiryYearIndex: Math.floor((expiryOrdinal - 1) / 365),
    expiryDay: ((expiryOrdinal - 1) % 365) + 1,
    storedYearIndex: clock.yearIndex,
    storedDay: clock.day,
  };
  // FIFO: the oldest storage record is dropped at the cap instead of bricking
  // new stock; the inventory lot itself remains the durable purchase history.
  return {
    ok: true,
    state: withHygiene(state, {
      ...current,
      storage: [...current.storage, record].slice(-MAX_STORAGE_RECORDS),
    }),
    data: { id: lotId, costCents: 0 },
  };
}

/** Days of validity left on the newest live notice for a field, else null. */
export function pollinatorNoticeDaysRemaining(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
): number | null {
  const now = clock.yearIndex * 365 + clock.day;
  let remaining: number | null = null;
  for (const notice of hygieneFor(state)?.notices ?? []) {
    if (notice.fieldId !== fieldId) continue;
    if (!noticeApiaryActive(state, notice.apiaryId)) continue;
    const age = now - (notice.yearIndex * 365 + notice.day);
    if (age < 0 || age > POLLINATOR_NOTICE_VALID_DAYS) continue;
    const days = POLLINATOR_NOTICE_VALID_DAYS - age;
    remaining = remaining === null ? days : Math.max(remaining, days);
  }
  return remaining;
}

/** True when a field notice was live on every listed application ordinal. */
export function pollinatorNoticeCoveredOrdinals(
  state: FarmState,
  fieldId: string,
  ordinals: readonly number[],
): boolean {
  if (ordinals.length === 0) return false;
  const notices = (hygieneFor(state)?.notices ?? []).filter(
    (notice) =>
      notice.fieldId === fieldId && noticeApiaryActive(state, notice.apiaryId),
  );
  return ordinals.every((ordinal) =>
    notices.some((notice) => {
      const noticeOrdinal = notice.yearIndex * 365 + notice.day;
      return (
        ordinal >= noticeOrdinal &&
        ordinal - noticeOrdinal <= POLLINATOR_NOTICE_VALID_DAYS
      );
    }),
  );
}

/** True when an in-date beekeeper notice covers this field. */
export function pollinatorNoticeActive(
  state: FarmState,
  fieldId: string,
  clock: SimClock,
  sprayOrderId?: string,
): boolean {
  const now = clock.yearIndex * 365 + clock.day;
  return (
    hygieneFor(state)?.notices.some(
      (notice) =>
        notice.fieldId === fieldId &&
        // A notice only covers the field while its apiary still exists and is
        // live; a typo or departed colony never grants bloom-spray coverage.
        noticeApiaryActive(state, notice.apiaryId) &&
        // Absolute-day window: a notice posted late in the year stays valid
        // into the next one until its published validity expires.
        now >= notice.yearIndex * 365 + notice.day &&
        now - (notice.yearIndex * 365 + notice.day) <=
          POLLINATOR_NOTICE_VALID_DAYS &&
        // A bound notice authorises only its own order; an unbound legacy
        // notice keeps the field/date window as its fallback.
        (sprayOrderId === undefined ||
          notice.sprayOrderId === undefined ||
          notice.sprayOrderId === sprayOrderId),
    ) ?? false
  );
}

/** Settled efficacy from stored-stock shelf life and field contamination. */
export function sprayEfficacyMultiplier(
  state: FarmState,
  productId: string,
  fieldId: string,
  clock: SimClock,
  machineId?: string,
): number {
  return (
    Math.round(
      storageEfficacyFactor(state, productId, clock) *
        (1 - contaminationFactor(state, fieldId, machineId)) *
        1000,
    ) / 1000
  );
}

export function storageEfficacyFactor(
  state: FarmState,
  productId: string,
  clock: SimClock,
): number {
  // Advisory only: aged/expired stock degrades settled spray efficacy through
  // `sprayEfficacyMultiplier`, never as a hard gate. A factor below 1 warns
  // the agent to rotate stock or accept reduced efficacy; it does not refuse
  // the spray.
  const records = (hygieneFor(state)?.storage ?? []).filter(
    (item) => item.productId === productId,
  );
  if (records.length === 0) return 1;
  const now = clock.yearIndex * 365 + clock.day;
  let weighted = 0;
  let total = 0;
  for (const record of records) {
    // Only stock still on hand contributes: a consumed lot must not keep
    // penalising freshly purchased product of the same chemical.
    const lot = state.inventory.find((item) => item.id === record.lotId);
    if (lot === undefined || lot.quantity <= 0) continue;
    const expiry = record.expiryYearIndex * 365 + record.expiryDay;
    const factor =
      now <= expiry
        ? 1
        : Math.max(0.5, 1 - (now - expiry) / STORAGE_EFFICACY_HALF_LIFE_DAYS);
    weighted += factor * lot.quantity;
    total += lot.quantity;
  }
  return total > 0 ? Math.round((weighted / total) * 1000) / 1000 : 1;
}

/** Outstanding hygiene work needing attention. */
export function sprayerHygieneAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
}[] {
  const current = hygieneFor(state);
  if (current === undefined) return [];
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
    enablingTool: string;
  }[] = [];
  for (const machine of current.machines) {
    if (machine.residueProductId !== undefined) {
      alerts.push({
        id: `sprayerhygiene:${machine.machineId}`,
        kind: 'event',
        message: `Sprayer ${machine.machineId} carries ${machine.residueProductId} residue`,
        severity: 'medium',
        enablingTool: 'manage_sprayer clean',
      });
    }
  }
  for (const spill of current.boomSpills ?? []) {
    if (!spill.contained) {
      alerts.push({
        id: `sprayerhygiene:boomspill:${spill.id}`,
        kind: 'event',
        message: `Uncontained boom spill on ${spill.fieldId} (${spill.machineId})`,
        severity: 'high',
        enablingTool: 'manage_sprayer contain_spill',
      });
    }
  }
  for (const item of current.storage) {
    const now = state.clock.yearIndex * 365 + state.clock.day;
    if (now > item.expiryYearIndex * 365 + item.expiryDay) {
      alerts.push({
        id: `sprayerhygiene:expired:${item.productId}`,
        kind: 'event',
        message: `Stored ${item.productId} is past expiry`,
        severity: 'medium',
        enablingTool: 'manage_sprayer inventory',
      });
    }
  }
  return alerts;
}
