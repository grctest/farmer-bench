/**
 * Routine livestock husbandry procedures.
 *
 * Each procedure is a paid, skill-gated action with a small welfare benefit
 * and a seeded complication rate. Records are bounded on the herd, and absent
 * fields keep legacy herds byte-identical.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import type { SimClock } from './clock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { HusbandryProcedureRecord } from './state/herd-state.ts';
import type { FarmState } from './state/types.ts';

/** Published routine procedures (provisional cost and complication bands). */
// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry]]
export const ROUTINE_PROCEDURES = {
  dehorn: {
    id: 'dehorn',
    label: 'Dehorn / disbud',
    costCents: 2200,
    minSkill: 0.6,
    welfareDelta: 1,
    complicationRate: 0.06,
    allowedSpecies: ['beef_cow_calf', 'dairy_cow', 'feedlot'],
  },
  castrate: {
    id: 'castrate',
    label: 'Castrate',
    costCents: 1800,
    minSkill: 0.5,
    welfareDelta: 1,
    complicationRate: 0.08,
    allowedSpecies: ['beef_cow_calf', 'dairy_cow', 'feedlot', 'swine', 'sheep'],
  },
  tag_id: {
    id: 'tag_id',
    label: 'Apply ear ID tags',
    costCents: 600,
    minSkill: 0.3,
    welfareDelta: 0,
    complicationRate: 0.01,
    allowedSpecies: [
      'beef_cow_calf',
      'dairy_cow',
      'feedlot',
      'swine',
      'sheep',
      'layer',
      'broiler',
    ],
  },
  hoof_trim: {
    id: 'hoof_trim',
    label: 'Trim hooves',
    costCents: 1400,
    minSkill: 0.6,
    welfareDelta: 2,
    complicationRate: 0.04,
    allowedSpecies: ['beef_cow_calf', 'dairy_cow', 'feedlot', 'sheep'],
  },
  dental: {
    id: 'dental',
    label: 'Dental check',
    costCents: 900,
    minSkill: 0.7,
    welfareDelta: 1,
    complicationRate: 0.03,
    allowedSpecies: ['beef_cow_calf', 'dairy_cow', 'feedlot', 'sheep'],
  },
} as const;

/** One routine procedure id. */
export type RoutineProcedureId = keyof typeof ROUTINE_PROCEDURES;

/** Species for which a routine procedure is a real, chargeable intervention. */
export function procedureAllowsSpecies(
  procedureId: RoutineProcedureId,
  speciesId: string,
): boolean {
  const procedure = ROUTINE_PROCEDURES[procedureId];
  if (procedure === undefined) return false;
  return (procedure.allowedSpecies as readonly string[]).includes(speciesId);
}

/** Upper bound on retained procedure records per herd. */
export const MAX_PROCEDURES_PER_HERD = 20;

/** True when a string names a published routine procedure. */
export function isRoutineProcedure(value: string): value is RoutineProcedureId {
  return Object.hasOwn(ROUTINE_PROCEDURES, value);
}

/** Result of a routine procedure. */
export type ProcedureResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly complication: boolean;
    }
  | { readonly ok: false; readonly code: string };

/** Performs one routine procedure on a herd, posting cost and welfare change. */
export function applyRoutineProcedure(
  state: FarmState,
  herdId: string,
  procedureId: RoutineProcedureId,
  operatorSkill: number,
  clock: SimClock,
  seed: string,
): ProcedureResult {
  const procedure = ROUTINE_PROCEDURES[procedureId];
  if (procedure === undefined) return { ok: false, code: 'UNKNOWN_PROCEDURE' };
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  const herd = state.livestock[index];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  if (!procedureAllowsSpecies(procedureId, herd.speciesId)) {
    return { ok: false, code: 'SPECIES_NOT_ALLOWED' };
  }
  if (operatorSkill < procedure.minSkill) {
    return { ok: false, code: 'SKILL_TOO_LOW' };
  }
  const records = herd.procedures ?? [];
  if (records.length >= MAX_PROCEDURES_PER_HERD) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = Math.max(
    1,
    Math.round(procedure.costCents * Math.max(1, herd.head)),
  );
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const draw = uniform(
    seed,
    'husbandry.routine',
    clock.day,
    rngPhaseCoordinate(clock.yearIndex, 'night', 'routine', herdId),
    records.length + 1,
  );
  const complication = draw < procedure.complicationRate;
  const record: HusbandryProcedureRecord = {
    id: `PROC-${clock.yearIndex}-${records.length + 1}`,
    procedureId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    complication,
  };
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Routine husbandry: ${procedure.label} (${herdId})`,
    [
      { accountId: 'veterinary', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    procedures: [...records, record],
    healthPct: Math.max(
      0,
      Math.min(
        100,
        (herd.healthPct ?? 100) +
          procedure.welfareDelta -
          (complication ? 5 : 0),
      ),
    ),
  };
  return {
    ok: true,
    complication,
    state: {
      ...state,
      livestock,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
  };
}
