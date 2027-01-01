/**
 * Routine livestock husbandry procedures.
 *
 * Each procedure is a paid, skill-gated action with a small welfare benefit
 * and a seeded complication rate. Records are bounded on the herd, and absent
 * fields keep legacy herds byte-identical.
 */
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  careTaskClaimedThisTick,
  footTrimHandledThisDay,
  recordCareTask,
} from './care.ts';
import type { SimClock } from './clock.ts';
import { ORG_OWNER_ID } from './delegation.ts';
import { workerAvailable } from './labor.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { HERD_HOUSING_CAPS } from './livestock-constants.ts';
import { recordTreatment } from './livestock-health.ts';
import type { HusbandryProcedureRecord } from './state/herd-state.ts';
import type { FarmState } from './state/types.ts';

declare module './state/herd-state.ts' {
  interface HusbandryProcedureRecord {
    readonly followUpDueDay?: number;
    readonly withdrawalTicks?: number;
    readonly complicationCostCents?: number;
    readonly followUpCompletedDay?: number;
  }
  interface HerdState {
    readonly procedureSequence?: number;
  }
}

/**
 * Species kept as housed herds. Pen cleaning follows the shared care interval
 * (`care.ts#PEN_CLEANING_INTERVAL_DAYS`) for every housed species, so the
 * housing roster is the species authority instead of a second hand list.
 */
const HOUSED_SPECIES: readonly string[] = Object.keys(HERD_HOUSING_CAPS);

/**
 * Published routine procedures (provisional cost and complication bands) for
 * cattle/swine/sheep plus `tag_id`, which also admits poultry. Broiler
 * day-to-day work belongs to `SPECIES_CHORES` / `perform_species_chore`; add a
 * broiler procedure here only when a real paid intervention exists. Pen
 * cleaning is the exception: it follows the care interval for every housed
 * species.
 */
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
  pen_cleaning: {
    id: 'pen_cleaning',
    label: 'Clean housing pen (priced per head)',
    costCents: 1200,
    minSkill: 0.3,
    welfareDelta: 1,
    complicationRate: 0,
    allowedSpecies: HOUSED_SPECIES,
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

/** Owner capability for unattended routine husbandry. */
export const OWNER_ROUTINE_SKILL = 1;

/** Specialty and safety credential accepted for invasive procedures. */
export const ROUTINE_HUSBANDRY_SPECIALTY = 'stockperson';
export const ROUTINE_SAFETY_CERTIFICATION = 'livestock_safety';

/** Skill of the named operator from state, never from caller input. */
export function routineOperatorSkill(
  state: FarmState,
  operatorId: string,
): number {
  if (operatorId.length === 0 || operatorId === ORG_OWNER_ID) {
    return OWNER_ROUTINE_SKILL;
  }
  return (
    state.labour?.workers.find((worker) => worker.id === operatorId)?.skill ?? 0
  );
}

/**
 * True when a named operator may perform stock handling for the farm.
 * Purpose: shared gate for herd-work and species-chore tools so a hired hand
 * cannot bypass the stockperson specialty that chore binding enforces.
 * Owner: engine/routine-husbandry.ts. Sync: the owner/empty path stays exempt,
 * matching `routineOperatorSkill`; hired hands must be rested and specialised.
 */
export function stockOperatorQualified(
  state: FarmState,
  operatorId: string,
): boolean {
  if (operatorId.length === 0 || operatorId === ORG_OWNER_ID) return true;
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  if (worker === undefined || !workerAvailable(worker, worker.shiftHours)) {
    return false;
  }
  return (
    state.workerSeams?.some(
      (seam) =>
        seam.workerId === operatorId &&
        seam.specialty === ROUTINE_HUSBANDRY_SPECIALTY,
    ) === true
  );
}

/** True when the operator may perform invasive routine procedures. */
function routineProcedureQualified(
  state: FarmState,
  operatorId: string,
): boolean {
  if (operatorId.length === 0 || operatorId === ORG_OWNER_ID) return true;
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  if (worker === undefined) return false;
  if (!workerAvailable(worker, worker.shiftHours)) return false;
  if (worker.certifications?.includes(ROUTINE_SAFETY_CERTIFICATION))
    return true;
  return (
    state.workerSeams?.find((seam) => seam.workerId === operatorId)
      ?.specialty === ROUTINE_HUSBANDRY_SPECIALTY
  );
}

/**
 * True when the named operator is a known, employed and rested worker.
 * Purpose: routine procedures must respect the same crew-availability gate as
 * `stockOperatorQualified`. Unknown ids stay available here so the skill gate
 * still reports `SKILL_TOO_LOW` with its `train_worker` enabling tool.
 * Owner: engine/routine-husbandry.ts. Sync: owner/empty ids are exempt.
 */
function routineOperatorAvailable(
  state: FarmState,
  operatorId: string,
): boolean {
  if (operatorId.length === 0 || operatorId === ORG_OWNER_ID) return true;
  const worker = state.labour?.workers.find(
    (candidate) => candidate.id === operatorId,
  );
  if (worker === undefined) return true;
  return workerAvailable(worker, worker.shiftHours);
}

/**
 * Sequence encoded in a legacy procedure record id. The prefix is rebuilt from
 * the record's own persisted year/procedure, so a hyphenated herd id can never
 * shift the parsed suffix.
 */
function procedureSequenceFromId(
  record: HusbandryProcedureRecord,
  herdId: string,
): number {
  const prefix = `PROC-${record.yearIndex}-${herdId}-${record.procedureId}-`;
  if (!record.id.startsWith(prefix)) return 0;
  const suffix = record.id.slice(prefix.length);
  if (!/^\d+$/.test(suffix)) return 0;
  const value = Number(suffix);
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

/** Upper bound on retained procedure records per herd. */
export const MAX_PROCEDURES_PER_HERD = 20;

export const COMPLICATION_WITHDRAWAL_DAYS = 14;

/**
 * Outstanding complication follow-ups for one herd, earliest due first.
 * A follow-up is outstanding while a complicated record carries a
 * `followUpDueDay` and no `followUpCompletedDay` marker.
 */
export function outstandingProcedureFollowUps(
  records: readonly HusbandryProcedureRecord[] | undefined,
): readonly HusbandryProcedureRecord[] {
  return (records ?? [])
    .filter(
      (record) =>
        record.complication &&
        record.followUpDueDay !== undefined &&
        record.followUpCompletedDay === undefined,
    )
    .sort(
      (left, right) => (left.followUpDueDay ?? 0) - (right.followUpDueDay ?? 0),
    );
}

export function husbandryProcedureScore(
  records: readonly HusbandryProcedureRecord[] | undefined,
  day: number,
): number {
  const recent = (records ?? []).filter((record) => day - record.day <= 365);
  const clean = recent.filter((record) => !record.complication).length;
  const complications = recent.length - clean;
  const raw = 0.5 + clean * 0.05 - complications * 0.12;
  return Math.round(Math.max(0, Math.min(1, raw)) * 1000) / 1000;
}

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
  operatorId = '',
): ProcedureResult {
  const procedure = ROUTINE_PROCEDURES[procedureId];
  if (procedure === undefined) return { ok: false, code: 'UNKNOWN_PROCEDURE' };
  const index = state.livestock.findIndex((entry) => entry.id === herdId);
  const herd = state.livestock[index];
  if (herd === undefined) return { ok: false, code: 'UNKNOWN_HERD' };
  if (
    procedureId === 'pen_cleaning' &&
    careTaskClaimedThisTick(herd, procedureId, clock)
  ) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (procedureId === 'hoof_trim' && footTrimHandledThisDay(herd, clock)) {
    return { ok: false, code: 'PRECONDITION_FAILED' };
  }
  if (!procedureAllowsSpecies(procedureId, herd.speciesId)) {
    return { ok: false, code: 'SPECIES_NOT_ALLOWED' };
  }
  if (!routineOperatorAvailable(state, operatorId)) {
    return { ok: false, code: 'OPERATOR_NOT_QUALIFIED' };
  }
  if (operatorSkill < procedure.minSkill) {
    return { ok: false, code: 'SKILL_TOO_LOW' };
  }
  if (
    (procedureId === 'dehorn' || procedureId === 'castrate') &&
    !routineProcedureQualified(state, operatorId)
  ) {
    return { ok: false, code: 'OPERATOR_NOT_QUALIFIED' };
  }
  const records = herd.procedures ?? [];
  let highestSequence = herd.procedureSequence ?? 0;
  for (const record of records) {
    const value = procedureSequenceFromId(record, herdId);
    if (value > highestSequence) {
      highestSequence = value;
    }
  }
  const sequence = highestSequence + 1;
  const kept =
    records.length >= MAX_PROCEDURES_PER_HERD
      ? records.slice(records.length - MAX_PROCEDURES_PER_HERD + 1)
      : records;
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
    sequence,
  );
  const complication = draw < procedure.complicationRate;
  const complicationCostCents = complication
    ? Math.max(1, Math.round(costCents * 0.5))
    : 0;
  const withdrawalTicks = complication ? COMPLICATION_WITHDRAWAL_DAYS * 4 : 0;
  const treatment = complication
    ? recordTreatment(
        herdId,
        `routine:${procedureId}`,
        clock.ticks,
        withdrawalTicks,
        undefined,
        `proc-${clock.yearIndex}-${herdId}-${procedureId}-${sequence}`,
      )
    : undefined;
  const record: HusbandryProcedureRecord = {
    id: `PROC-${clock.yearIndex}-${herdId}-${procedureId}-${sequence}`,
    procedureId,
    yearIndex: clock.yearIndex,
    day: clock.day,
    complication,
    ...(complication
      ? {
          followUpDueDay: clock.day + COMPLICATION_WITHDRAWAL_DAYS,
          withdrawalTicks,
          complicationCostCents,
        }
      : {}),
  };
  let ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Routine husbandry: ${procedure.label} (${herdId})`,
    [
      { accountId: 'veterinary', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  if (complicationCostCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Routine husbandry complication: ${procedure.label} (${herdId})`,
      [
        {
          accountId: 'veterinary',
          direction: 'debit',
          amountCents: complicationCostCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: complicationCostCents,
        },
      ],
    );
  }
  const livestock = [...state.livestock];
  livestock[index] = {
    ...herd,
    procedures: [...kept, record],
    procedureSequence: sequence,
    ...(treatment === undefined
      ? {}
      : { treatments: [...(herd.treatments ?? []), treatment] }),
  };
  let next: FarmState = {
    ...state,
    livestock,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
  // These procedures also stamp the shared care ledger. Record the care task
  // first, then apply the procedure's own single health credit so one action
  // cannot be credited by both the procedure and the care-task delta.
  if (procedureId === 'pen_cleaning') {
    next = recordCareTask(next, herdId, 'pen_cleaning', clock);
  } else if (procedureId === 'hoof_trim') {
    next = recordCareTask(next, herdId, 'foot_trim', clock);
  }
  const settledHealth = Math.max(
    0,
    Math.min(
      100,
      (herd.healthPct ?? 100) + procedure.welfareDelta - (complication ? 5 : 0),
    ),
  );
  next = {
    ...next,
    livestock: next.livestock.map((candidate) =>
      candidate.id === herdId
        ? { ...candidate, healthPct: settledHealth }
        : candidate,
    ),
  };
  return { ok: true, complication, state: next };
}
