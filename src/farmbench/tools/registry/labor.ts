/** Defines agent tools for hiring, scheduling, and managing farm workers. */
import { absoluteRunDay } from '../../core/calendar.ts';
import { errorMessage } from '../../core/errors.ts';
import {
  createId,
  nextSequenceNumber,
  uniqueNoticeId,
} from '../../core/ids.ts';

import { creditCareReserves, recordCareTask } from '../../engine/care.ts';
import {
  certificationEvidenceCorroborated,
  recordCertificationPractice,
} from '../../engine/certifications.ts';
import type { SimClock } from '../../engine/clock.ts';
import {
  canSupervise,
  foremanCanAssign,
  MAX_TASK_MESSAGES,
  ORG_OWNER_ID,
  OWNER_SPAN_OF_CONTROL,
  orgChart,
} from '../../engine/delegation.ts';
import { isEventActive } from '../../engine/events.ts';
import type { WorkerState } from '../../engine/labor.ts';
import {
  MAX_DAILY_WORKED_HOURS,
  OWNER_OPERATOR_BANDS,
  operatorHoursWorkedOnDay,
  workerAvailable,
} from '../../engine/labor.ts';
import { ownerHoursStatusForState } from '../../engine/labor-system.ts';
import { ppeStatus } from '../../engine/labour-compliance.ts';
import {
  nightEmergencyNoticeId,
  nightEmergencyScheduleForState,
  settleNightEmergency,
} from '../../engine/labour-emergency.ts';
import {
  applyCertificationInspection,
  compileInspectionPacket,
  crewStrategyHint,
  externalLaborAllowed,
  HIRE_MARKET_BASE_COST_CENTS,
  hireMarketCandidate,
  hireMarketPoolSize,
  hireSurgeMultiplier,
  hireWorker,
  hiringCostCents,
  isPeakHirePhase,
  NIGHT_EMERGENCY_KINDS,
  type NightEmergencyKind,
  ROLE_WAGE_BAND,
  seasonalCrewDemand,
  setLabourReserve,
  type WorkerRole,
  wageBandBoundsForRole,
} from '../../engine/labour-management.ts';
import {
  onboardingRampDays,
  onboardingRampDaysRemaining,
} from '../../engine/labour-ramp.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  completeSafetyInspection,
  SAFETY_INSPECTION_COST_CENTS,
  safetyInspectionMarker,
  scheduleSafetyInspection,
} from '../../engine/safety.ts';
import { workerStrainExposure } from '../../engine/safety-system.ts';
import {
  appendScoutingRecord,
  createScoutingRecord,
  nextFieldScoutingId,
  scoutingObservation,
} from '../../engine/scouting.ts';
import { sprayTicketsForAudit } from '../../engine/spray-ticket-terms.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  appendInstructionAudit,
  appendTaskAssignment,
  bonusEffect,
  choreHoursForWorkerOnDay,
  isTaskKind,
  nextAuditId,
  nextTaskId,
  noShowProbFor,
  onboardingPhaseForDay,
  planChore,
  raiseEffect,
  reliabilityScoreFor,
  TASK_KIND_SPECS,
  upsertWorkerSeam,
} from '../../engine/task-assignments.ts';
import { recordChoreUpkeep, type UpkeepCategory } from '../../engine/upkeep.ts';
import { recordWateringRound } from '../../engine/water-operations.ts';
import { weatherForRunDay, weatherForStateRead } from '../../engine/weather.ts';
import { workWindowGateForOrder } from '../../engine/work-windows.ts';
import { workerPerformanceReport } from '../../engine/worker-performance.ts';
import {
  crewHoursAfterReserve,
  crewPoolStatus,
  recordedOnlyContractorBookingsForState,
  reserveHoursForState,
  setWorkerSpecialty,
  workerSkillFactor,
  workWindowLabourStatus,
} from '../../engine/workforce.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { certificationDefinitionsFor } from './certification.ts';
import { laborTrainingToolEntries } from './labor-training.ts';

/** Short-notice hiring premium while the owner is unavailable. */
export const URGENCY_HIRE_PREMIUM_CENTS = 5_000;

/** Clamps a morale value to its published 0..100 band. */
function clampMorale(morale: number): number {
  return Math.max(0, Math.min(100, Math.round(morale)));
}

/** Chore kinds whose advertised domain effect needs a resolvable target. */
const DOMAIN_EFFECT_CHORES = new Set([
  'water_round',
  'water_rounds',
  'feeding_assist',
  'forage_cut_check',
  'parts_run',
  'ditch_mowing',
  'fence_patrol',
  'lane_culvert_check',
]);

/** Validates a chore target against current state before any ticket is written. */
function choreTargetError(
  state: FarmState,
  kind: string,
  targetId: string | undefined,
): Record<string, unknown> | undefined {
  const invalid = (reason: string): Record<string, unknown> => ({
    field: 'targetId',
    kind,
    reason,
    enablingTool: 'assign_task',
  });
  if (targetId === undefined || targetId.length === 0) {
    return kind === 'scouting_transect' ||
      kind === 'records_filing' ||
      DOMAIN_EFFECT_CHORES.has(kind)
      ? invalid(`${kind} requires a resolvable target`)
      : undefined;
  }
  if (kind === 'scouting_transect') {
    return state.fields.some((field) => field.id === targetId)
      ? undefined
      : invalid(`unknown field ${targetId}`);
  }
  if (kind === 'records_filing') {
    // Filing only changes state when it names a live certification application;
    // a targetless or unknown target used to consume hours and file nothing.
    const applications =
      state.extendedSystems?.certifications?.applications ?? [];
    return applications.some((application) => application.id === targetId)
      ? undefined
      : invalid(
          `unknown certification application ${targetId}; pass a live application id as targetId`,
        );
  }
  if (!DOMAIN_EFFECT_CHORES.has(kind)) return undefined;
  if (kind === 'water_round' || kind === 'water_rounds') {
    return state.fields.some((field) => field.id === targetId)
      ? undefined
      : invalid(`unknown field ${targetId}`);
  }
  if (kind === 'feeding_assist' || kind === 'forage_cut_check') {
    return state.livestock.some((herd) => herd.id === targetId)
      ? undefined
      : invalid(`unknown herd ${targetId}`);
  }
  const upkeepIds = (state.upkeep?.items ?? []).map((item) => item.id);
  return upkeepIds.includes(targetId) ||
    state.fields.some((field) => field.id === targetId)
    ? undefined
    : invalid(`unknown upkeep item or field ${targetId}`);
}

/** Applies the persisted chore target to the matching domain engine seam. */
function applyChoreEffect(
  state: FarmState,
  kind: string,
  targetId: string,
  clock: SimClock,
  hours: number,
): { readonly state: FarmState; readonly effect: Record<string, unknown> } {
  if (kind === 'water_round' || kind === 'water_rounds') {
    const watered = recordWateringRound(state, targetId, clock);
    return {
      state: watered.ok ? watered.state : state,
      effect: watered.ok ? { wateredFieldId: targetId } : {},
    };
  }
  if (kind === 'feeding_assist' || kind === 'forage_cut_check') {
    const task = kind === 'feeding_assist' ? 'feed' : 'inspect';
    let next = recordCareTask(state, targetId, task, clock);
    if (kind === 'feeding_assist') {
      const feedLot = state.inventory.find(
        (lot) =>
          lot.unit === 'kg' && /hay|forage|silage|feed/i.test(lot.productId),
      );
      next = creditCareReserves(next, targetId, 'feed', {
        ...(feedLot === undefined ? {} : { inventoryLotId: feedLot.id }),
      });
    }
    return { state: next, effect: { careHerdId: targetId, careTask: task } };
  }
  const items = state.upkeep?.items ?? [];
  const existing = items.find((item) => item.id === targetId);
  const itemId =
    existing === undefined
      ? `UPKEEP-${kind}-${targetId}-${clock.day}`
      : existing.id;
  const category: UpkeepCategory =
    kind === 'parts_run'
      ? 'machinery'
      : kind === 'fence_patrol'
        ? 'fences'
        : kind === 'ditch_mowing'
          ? 'land'
          : 'structures';
  return {
    state: recordChoreUpkeep(state, {
      id: itemId,
      kind,
      category,
      hours,
      clock,
    }),
    effect: { upkeepItemId: itemId },
  };
}

/**
 * Worker-bound scouting transect: persists a seeded noisy read on the field so
 * a hired hand's walk changes the observations the agent reads. The visit
 * records zero owner hours and the worker's priced pay; the target must resolve
 * to a live field in current state.
 */
function applyWorkerScoutingEffect(
  state: FarmState,
  fieldId: string,
  taskId: string,
  payCents: number,
  seed: string,
): { readonly state: FarmState; readonly effect: Record<string, unknown> } {
  const field = state.fields.find((candidate) => candidate.id === fieldId);
  if (field === undefined) return { state, effect: {} };
  const observation = scoutingObservation({
    seed,
    field,
    clock: state.clock,
    focus: 'pest',
    noiseMultiplier: 1,
    ...(state.climate === undefined ? {} : { climate: state.climate }),
  });
  const pressure =
    Math.round(
      Math.max(
        observation.values['weeds'] ?? 0,
        observation.values['insects'] ?? 0,
        observation.values['disease'] ?? 0,
      ) * 1000,
    ) / 1000;
  const id = nextFieldScoutingId(state, fieldId, 'worker');
  const entry = {
    id,
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    focus: 'pest' as const,
    pressure,
    uncertainty: Math.round((1 - observation.precision) * 1000) / 1000,
    source: 'walk' as const,
    note: `worker scouting transect ${taskId}`,
  };
  const visit = {
    ...createScoutingRecord({
      id,
      field,
      clock: state.clock,
      focus: 'pest',
      seed,
      noiseMultiplier: 1,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
    }),
    costCents: Math.max(0, Math.round(payCents)),
    ownerHours: 0,
  };
  const info = state.extendedSystems?.infoNetwork;
  return {
    state: {
      ...state,
      ...(info === undefined
        ? {}
        : {
            extendedSystems: {
              ...state.extendedSystems,
              infoNetwork: {
                ...info,
                scoutingHistory: appendScoutingRecord(
                  info.scoutingHistory ?? [],
                  visit,
                ),
              },
            },
          }),
      fields: state.fields.map((candidate) =>
        candidate.id === fieldId
          ? {
              ...candidate,
              scoutingHistory: [
                entry,
                ...(candidate.scoutingHistory ?? []),
              ].slice(0, 12),
            }
          : candidate,
      ),
    },
    effect: {
      scoutingFieldId: fieldId,
      scoutingRecordId: id,
      scoutingPressure: pressure,
    },
  };
}

// @lat: [[tool-catalog#Tool catalog#Machinery and labor#Labor, payroll, and training]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Worker skill, specialties, and authority]]
/** Shared labor tool entries constant used across labor calculations. */
export const laborToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 47,
    tool: {
      name: 'hire_worker',
      domain: 'labor',
      action: 'hire',
      phase: 'M/A/E',
      available: externalLaborAllowed,
      description:
        "Hire a worker (role operator/field/livestock/logistics/foreman — foremen supervise hands and may review delegated work; skill 0.3-2.0, or draw a seeded market candidate with index and no explicit skill; wage within catalog bands). A bare hire with no declared skill takes the best candidate in the week's seeded hire market, and every declared skill is clamped to that market ceiling; read the pool with get_hire_market. Pass specialty (spray_hand, machine_operator, milker, stockperson, flower_cutter) to hire straight into the production specialty a mapped work order requires — a field hand with no specialty can bind only unmapped operations; the result's operationReadiness names any remaining specialty/certification/PPE gate. Certifications cannot be declared at hire; earn them through the paid exam via manage_workforce. A machine_operator must also pass the $60 equipment_training certificate before any field or harvest order binds (manage_workforce action=certify), so budget that exam when hiring into the specialty. Hiring costs a $50 base scaled by the clock-derived season phase (planting 1.35x, harvest 1.4x, calving 1.25x) plus a low-reliability upcharge; the 14-day onboarding ramp stretches to 16 days in peak phases for skill<0.8.",
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const existing = state.labour?.workers ?? [];
        const requestedWorkerId = stringArg(input, 'workerId');
        if (requestedWorkerId === ORG_OWNER_ID) {
          return {
            state,
            code: 'WORKER_ID_RESERVED',
            data: { field: 'workerId', reason: 'reserved owner id' },
          };
        }
        if (
          existing.filter((worker) => worker.employed).length >=
          OWNER_SPAN_OF_CONTROL
        ) {
          return {
            state,
            code: 'HEADCOUNT_EXCEEDED',
            data: { max: OWNER_SPAN_OF_CONTROL },
          };
        }
        const requestedRole = stringArg(input, 'role');
        const validRoles = [
          'operator',
          'field',
          'livestock',
          'logistics',
          'foreman',
        ];
        if (requestedRole.length > 0 && !validRoles.includes(requestedRole)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { role: requestedRole, validRoles },
          };
        }
        // Hire-market depth is seeded by the run and the crop-year week. A
        // caller may name a pool slot with `index`; when no explicit skill is
        // declared the candidate's quality binds instead of a perfect hire.
        // The season phase is a state-derived clock fact, never a caller price
        // lever: a requested phase is discarded and echoed in `ignoredArgs`.
        const clockDerivedSeasonPhase = onboardingPhaseForDay(state.clock.day);
        const requestedSeasonPhase =
          stringArg(input, 'seasonPhase') || stringArg(input, 'season_phase');
        const seasonPhase = clockDerivedSeasonPhase;
        if (seasonPhase.length > 32) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'seasonPhase', reason: 'max 32 chars' },
          };
        }
        const marketSeed =
          context?.seed === undefined || context.seed.length === 0
            ? 'farmbench'
            : context.seed;
        const marketWeek = Math.max(0, Math.floor((state.clock.day - 1) / 7));
        const marketPoolSize = hireMarketPoolSize(
          marketSeed,
          seasonPhase,
          marketWeek,
        );
        const requestedIndex = numberArg(
          input,
          'index',
          numberArg(input, 'candidateIndex', Number.NaN),
        );
        const marketIndex = Number.isSafeInteger(requestedIndex)
          ? Math.max(0, Math.min(marketPoolSize - 1, requestedIndex))
          : undefined;
        const marketCandidate =
          marketIndex === undefined
            ? undefined
            : hireMarketCandidate(
                marketSeed,
                seasonPhase,
                marketWeek,
                marketIndex,
              );
        // An indexed candidate advertises its own role; with no explicit role
        // the hire follows it, so the band clamp matches the published band.
        const role = requestedRole || marketCandidate?.role || 'operator';
        // The seeded market ceiling binds every hire, indexed or bare: a named
        // candidate brings its own skill, a bare hire defaults to the week's
        // best candidate, and a declared skill is clamped to the same ceiling.
        // A discarded override is echoed as `ignoredArgs`.
        const marketPoolCandidates =
          marketCandidate === undefined
            ? Array.from({ length: marketPoolSize }, (_, slot) =>
                hireMarketCandidate(marketSeed, seasonPhase, marketWeek, slot),
              )
            : [];
        const marketSkillCeiling =
          marketCandidate !== undefined
            ? marketCandidate.skill
            : Math.max(
                ...marketPoolCandidates.map((candidate) => candidate.skill),
              );
        // The seeded pool's best reliability is the ceiling for a bare hire
        // too: without it a no-index caller could mint a perfect hand at the
        // base price while every indexed hand in the same week is capped by
        // its own draw.
        const marketReliabilityCeiling =
          marketCandidate !== undefined
            ? marketCandidate.reliabilityScore
            : Math.max(
                ...marketPoolCandidates.map(
                  (candidate) => candidate.reliabilityScore,
                ),
              );
        const declaredSkillRaw = input['skill'];
        const requestedSkill = numberArg(input, 'skill', marketSkillCeiling);
        const skill =
          marketCandidate !== undefined && declaredSkillRaw === undefined
            ? marketCandidate.skill
            : Math.min(requestedSkill, marketSkillCeiling);
        if (!Number.isFinite(skill) || skill < 0.3 || skill > 2) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { skill, range: [0.3, 2] },
          };
        }
        // The role string is not itself a band key: `operator` is paid from
        // `machinery`. Hiring fails closed when the published bands are absent.
        const bands = context?.catalog?.labour?.wage_bands;
        if (bands === undefined || bands.length === 0) {
          return {
            state,
            code: 'CATALOG_REQUIRED',
            data: { role, reason: 'labour wage bands are required to hire' },
          };
        }
        const bandKey = ROLE_WAGE_BAND[role as WorkerRole] ?? role;
        const band = bands.find((candidate) => candidate.skill === bandKey);
        if (band === undefined) {
          return {
            state,
            code: 'CATALOG_REQUIRED',
            data: {
              role,
              band: bandKey,
              reason: 'no published wage band for this role',
            },
          };
        }
        const min = band.min_cents_per_hour;
        const max = band.max_cents_per_hour;
        const clampToBand = (value: number): number =>
          !Number.isFinite(value)
            ? value
            : Math.round(Math.min(max, Math.max(min, value)));
        // A seeded market candidate's published ask is the default wage when
        // no explicit wage is supplied; a caller override remains authoritative.
        const marketWageAskCents =
          marketCandidate === undefined
            ? undefined
            : clampToBand(marketCandidate.wageAskCents);
        const wage = numberArg(
          input,
          'hourlyWageCents',
          numberArg(input, 'hourly_wage_cents', marketWageAskCents ?? 2000),
        );
        const marketWageAskOverridden =
          marketWageAskCents !== undefined &&
          (input['hourlyWageCents'] !== undefined ||
            input['hourly_wage_cents'] !== undefined);
        const wageBasis =
          marketWageAskCents !== undefined && !marketWageAskOverridden
            ? 'market'
            : 'caller';
        if (!Number.isSafeInteger(wage) || wage < min || wage > max) {
          return {
            state,
            code: 'WAGE_OUT_OF_BAND',
            data: { wage, min, max, role, band: bandKey },
          };
        }
        const shiftHours = numberArg(
          input,
          'shiftHours',
          numberArg(input, 'shift_hours', 8),
        );
        if (
          !Number.isFinite(shiftHours) ||
          shiftHours <= 0 ||
          shiftHours > 12
        ) {
          return { state, code: 'VALIDATION_ERROR', data: { shiftHours } };
        }
        // Exam credentials are earned, never declared at hire: every entry in
        // CERT_EXAM_IDS costs a seeded 6,000c roll through manage_workforce.
        const rawCerts = input['certifications'] ?? input['certs'];
        if (rawCerts !== undefined && rawCerts !== null) {
          if (!Array.isArray(rawCerts) || rawCerts.length > 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                field: 'certifications',
                reason: 'credentials must be earned through the paid exam',
                enablingTool: 'manage_workforce',
              },
            };
          }
        }
        const certifications: string[] = [];
        // Reliability pricing names odds up front. A named candidate is the authority: a
        // declared score can lower its reliability but never raise it, nor lower no-show odds.
        const declaredReliabilityRaw =
          input['reliabilityScore'] ?? input['reliability_score'];
        const requestedReliability = numberArg(
          input,
          'reliabilityScore',
          numberArg(
            input,
            'reliability_score',
            marketCandidate?.reliabilityScore ?? 0.85,
          ),
        );
        if (
          !Number.isFinite(requestedReliability) ||
          requestedReliability < 0.6 ||
          requestedReliability > 0.98
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reliabilityScore: requestedReliability,
              range: [0.6, 0.98],
            },
          };
        }
        const reliabilityScore = Math.min(
          requestedReliability,
          marketReliabilityCeiling,
        );
        // No-show odds are the exact complement of the hired reliability, never
        // an independent caller term: a hand cannot promise high reliability and
        // low absence risk at once. Caller values are discarded and echoed.
        const noShowRaw = input['noShowProb'] ?? input['no_show_prob'];
        const noShowProb = 1 - reliabilityScore;
        const escalationContact =
          stringArg(input, 'escalationContact') ||
          stringArg(input, 'escalation_contact');
        if (escalationContact.length > 64) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'escalationContact', reason: 'max 64 chars' },
          };
        }
        // The road exemption radius is a published authority, never a hiring term: an agent
        // cannot widen the 150-mile CDL exemption, and the discarded argument is echoed back.
        const ignoredCdlExemptMiles =
          input['cdlExemptMiles'] ?? input['cdl_exempt_miles'];
        // T11 crunch hiring: the season phase selects the surge band
        // (planting/harvest/calving); anything else prices off peak so
        // existing calls keep the $50 base exactly.
        const surgeMultiplier = hireSurgeMultiplier(seasonPhase);
        const HIRING_COST_CENTS = hiringCostCents(
          seasonPhase,
          reliabilityScore,
        );
        const urgencyPremiumCents = Math.max(
          0,
          HIRING_COST_CENTS - HIRE_MARKET_BASE_COST_CENTS,
        );
        // T11 comp flag: covered hands (default) bill the deductible on
        // injury; uncovered hands bill the full claim schedule.
        const compRaw =
          input['workersComp'] ??
          input['workers_comp'] ??
          input['workersCompCovered'] ??
          input['compCovered'];
        if (compRaw !== undefined && typeof compRaw !== 'boolean') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'workersComp', reason: 'must be a boolean' },
          };
        }
        const workersCompCovered =
          typeof compRaw === 'boolean' ? compRaw : true;
        if (state.finance.cashCents < HIRING_COST_CENTS) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: HIRING_COST_CENTS,
            },
          };
        }
        const worker: WorkerState = {
          id:
            requestedWorkerId ||
            createId('worker', nextSequenceNumber('worker', existing)),
          role,
          skill,
          hourlyWageCents: wage,
          shiftHours,
          fatigue: 0,
          payAccruedCents: 0,
          employed: true,
          certifications,
          hiredDay: state.clock.day,
          hiredYearIndex: state.clock.yearIndex,
          morale: 75,
        };
        if (
          existing.some((candidateWorker) => candidateWorker.id === worker.id)
        ) {
          return { state, code: 'DUPLICATE_WORKER', data: { id: worker.id } };
        }
        const labour = {
          ...state.labour,
          workers: hireWorker(existing, worker),
          wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
        };
        const seamState = upsertWorkerSeam(
          {
            ...state,
            labour,
          },
          {
            workerId: worker.id,
            reliabilityScore,
            noShowProb,
            workersCompCovered,
            ...(escalationContact.length === 0 ? {} : { escalationContact }),
          },
        );
        // A hire may carry a production specialty in the same action, so a
        // field hand can be hired straight to the harvest/till binding gate
        // instead of being unspecialised until a second tool call.
        const requestedSpecialty = stringArg(input, 'specialty');
        let hiredSeamState = seamState;
        if (requestedSpecialty.length > 0) {
          const assigned = setWorkerSpecialty(
            seamState,
            worker.id,
            requestedSpecialty,
          );
          if (!assigned.ok) {
            return {
              state,
              code: assigned.code,
              data: {
                workerId: worker.id,
                specialty: requestedSpecialty,
                reason:
                  assigned.code === 'SKILL_TOO_LOW'
                    ? 'worker skill is below the published specialty floor'
                    : 'unknown production specialty',
                enablingTool:
                  assigned.code === 'SKILL_TOO_LOW'
                    ? 'train_worker'
                    : 'manage_workforce',
              },
            };
          }
          hiredSeamState = assigned.state;
        }
        const ignoredHireArgs: Record<string, unknown> = {
          ...(requestedSeasonPhase.length > 0 &&
          requestedSeasonPhase !== clockDerivedSeasonPhase
            ? { seasonPhase: requestedSeasonPhase }
            : {}),
          ...(ignoredCdlExemptMiles === undefined
            ? {}
            : { cdlExemptMiles: ignoredCdlExemptMiles }),
          ...(marketWageAskOverridden ? { hourlyWageCents: wage } : {}),
          ...(requestedSkill > marketSkillCeiling
            ? { skill: requestedSkill }
            : {}),
          ...(declaredReliabilityRaw !== undefined &&
          requestedReliability > marketReliabilityCeiling
            ? { reliabilityScore: requestedReliability }
            : {}),
          ...(noShowRaw !== undefined && noShowRaw !== noShowProb
            ? { noShowProb: noShowRaw }
            : {}),
        };
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Hire worker ${worker.id} (${seasonPhase} x${surgeMultiplier})`,
          [
            {
              accountId: 'labor',
              direction: 'debit',
              amountCents: HIRING_COST_CENTS,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: HIRING_COST_CENTS,
            },
          ],
        );
        const nextState: FarmState = {
          ...hiredSeamState,
          ledger,
          extendedSystems: {
            ...state.extendedSystems,
            labourManagement: {
              ...state.extendedSystems?.labourManagement,
              workers: labour.workers.length,
              lastUpdateYearIndex: state.clock.yearIndex,
              lastUpdateDay: state.clock.day,
            },
          },
          finance: {
            ...state.finance,
            cashCents: state.finance.cashCents - HIRING_COST_CENTS,
          },
        };
        const hiredSeam = nextState.workerSeams?.find(
          (entry) => entry.workerId === worker.id,
        );
        const missingMachineGates: Array<Record<string, string>> = [];
        if (hiredSeam?.specialty !== 'machine_operator') {
          missingMachineGates.push({
            gate: 'specialty',
            required: 'machine_operator',
            enablingTool: 'manage_workforce',
            action: 'specialty',
          });
        }
        if (!certifications.includes('equipment_training')) {
          missingMachineGates.push({
            gate: 'certification',
            required: 'equipment_training',
            enablingTool: 'manage_workforce',
            action: 'certify',
          });
        }
        if (ppeStatus(nextState).factor >= 1) {
          missingMachineGates.push({
            gate: 'ppe',
            required: 'machine-work PPE stock',
            enablingTool: 'buy_ppe',
          });
        }
        return {
          state: nextState,
          code: 'OK',
          data: {
            ...worker,
            hiringCostCents: HIRING_COST_CENTS,
            urgencyPremiumCents,
            hiringBaseCents: HIRE_MARKET_BASE_COST_CENTS,
            seasonPhase,
            clockDerivedSeasonPhase,
            ...(Object.keys(ignoredHireArgs).length > 0
              ? { ignoredArgs: ignoredHireArgs }
              : {}),
            surgeMultiplier,
            marketPoolSize,
            wageBasis,
            ...(marketIndex === undefined
              ? {}
              : {
                  marketIndex,
                  marketSkill: marketCandidate?.skill,
                  marketReliabilityScore: marketCandidate?.reliabilityScore,
                  marketWageAskCents:
                    marketWageAskCents ?? worker.hourlyWageCents,
                }),
            onboardingDays: onboardingRampDays(worker, clockDerivedSeasonPhase),
            rampDaysRemaining: onboardingRampDaysRemaining(
              worker,
              clockDerivedSeasonPhase,
              state.clock,
            ),
            reliabilityScore,
            noShowProb,
            workersCompCovered,
            specialty: hiredSeam?.specialty ?? null,
            ...(escalationContact.length === 0 ? {} : { escalationContact }),
            // A hire counts toward crew hours immediately but cannot bind a
            // machine order until the specialty, certification and PPE gates
            // are cleared: name them so the slot is not discovered only at
            // activate_work_order.
            operationReadiness: {
              countsTowardCrewHours: true,
              machineOperationsReady: missingMachineGates.length === 0,
              missingGates: missingMachineGates,
              enablingTool:
                missingMachineGates.length === 0 ? null : 'manage_workforce',
              note: 'Schedulable crew counts this hand, but machine operations require the machine_operator specialty, equipment_training certification and PPE stock; activation returns REGULATORY_BLOCK until they are cleared.',
            },
          },
        };
      },
    },
  },
  {
    order: 47.1,
    tool: {
      name: 'promote_worker',
      domain: 'labor',
      action: 'promote',
      phase: 'M/A/E',
      description:
        'Promote an employed hand to foreman so canSupervise accepts them as a manager. Foremen can take direct reports with assign_report and review delegated tasks; assign_report to an ordinary hand returns MANAGER_NOT_FOREMAN. Promotion re-bands the hourly wage into the foreman (machinery) wage band and reports bandClamped. Requires an already employed hand. Delegation tools (assign_report, delegate_work_order, verify_task) stay hidden until the first hire via hire_worker.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId = stringArgAny(input, 'workerId', 'worker_id');
        const worker = (state.labour?.workers ?? []).find(
          (candidate) => candidate.id === workerId,
        );
        if (worker === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        if (!worker.employed || workerId === ORG_OWNER_ID) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workerId, reason: 'only an employed hand can be promoted' },
          };
        }
        if (worker.role === 'foreman') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workerId, reason: 'worker is already a foreman' },
          };
        }
        // Promotion moves the hand onto the foreman wage band (machinery).
        // Re-clamp the persisted wage so the promoted state passes the
        // role-band invariant instead of keeping a field hand's pay.
        const band = wageBandBoundsForRole('foreman');
        const requestedWageCents = worker.hourlyWageCents;
        const hourlyWageCents =
          band === undefined
            ? requestedWageCents
            : Math.max(
                band.minCents,
                Math.min(band.maxCents, requestedWageCents),
              );
        const workers = (state.labour?.workers ?? []).map((candidate) =>
          candidate.id === workerId
            ? { ...candidate, role: 'foreman', hourlyWageCents }
            : candidate,
        );
        return {
          state: {
            ...state,
            labour: {
              ...state.labour,
              workers,
              wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
            },
          },
          code: 'OK',
          data: {
            workerId,
            role: 'foreman',
            canSupervise: true,
            hourlyWageCents,
            requestedWageCents,
            bandClamped: hourlyWageCents !== requestedWageCents,
            ...(band === undefined
              ? {}
              : {
                  wageBandCents: {
                    minCents: band.minCents,
                    maxCents: band.maxCents,
                  },
                }),
            enablingTool: 'assign_report',
          },
        };
      },
    },
  },
  {
    order: 47.05,
    tool: {
      name: 'rest_worker',
      domain: 'labor',
      action: 'rest_worker',
      phase: 'M/A/E',
      available: (state) =>
        state.labour?.workers.some((worker) => worker.employed) ?? false,
      description:
        'Send an exhausted hired hand off duty until fatigue recovers: books timeOffDays on the worker and the normal Night cascade sheds fatigue (12 per rested night), with no cash movement. Resume paused work with resume_work_order and a present qualified operator.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId =
          stringArg(input, 'workerId') || stringArg(input, 'worker_id');
        const worker = state.labour?.workers.find(
          (candidate) => candidate.id === workerId,
        );
        if (worker === undefined || state.labour === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        if (!worker.employed) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workerId, reason: 'worker is not employed' },
          };
        }
        const restNights = Math.max(1, Math.ceil((worker.fatigue - 89) / 12));
        const workers = state.labour.workers.map((candidate) =>
          candidate.id === workerId
            ? {
                ...candidate,
                timeOffDays: Math.max(candidate.timeOffDays ?? 0, restNights),
              }
            : candidate,
        );
        return {
          state: { ...state, labour: { ...state.labour, workers } },
          code: 'OK',
          data: {
            workerId,
            timeOffDays: restNights,
            fatigue: worker.fatigue,
            enablingTool: 'resume_work_order',
          },
        };
      },
    },
  },
  {
    order: 47.15,
    tool: {
      name: 'advance_one_day',
      domain: 'labor',
      action: 'advance_one_day',
      phase: 'M/A/E',
      // The clock cascade is dispatcher-owned, so there is no faithful
      // isolated preview; an explicit opt-out beats the labor-domain allowlist.
      acceptsDryRun: false,
      description:
        'Explicitly advance the simulation by one full day through the normal phase cascade (morning → afternoon → evening → night → next morning). Use this outside reflection; end_day is reserved for closing the reflection window and reports the day it would skip.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { phase: state.clock.phase, day: state.clock.day },
      }),
    },
  },
  {
    order: 47.2,
    tool: {
      name: 'get_hire_market',
      domain: 'labor',
      action: 'get_hire_market',
      phase: '*',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          seasonPhase: { type: 'string' },
          season_phase: { type: 'string' },
          index: { type: 'number' },
          dry_run: { type: 'boolean' },
        },
      },
      description:
        'Read the seeded weekly hire-market pool: candidate count and each candidate skill, reliability and wage ask. Pass an index to hire_worker without an explicit skill to hire that candidate.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        // The market week is a state-derived clock fact: a requested season
        // phase cannot reshape the pool and is echoed back as ignored.
        const clockDerivedSeasonPhase = onboardingPhaseForDay(state.clock.day);
        const requestedSeasonPhase =
          stringArg(input, 'seasonPhase') || stringArg(input, 'season_phase');
        const seasonPhase = clockDerivedSeasonPhase;
        if (seasonPhase.length > 32) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'seasonPhase', reason: 'max 32 chars' },
          };
        }
        const marketSeed =
          context?.seed === undefined || context.seed.length === 0
            ? 'farmbench'
            : context.seed;
        const weekIndex = Math.max(0, Math.floor((state.clock.day - 1) / 7));
        const poolSize = hireMarketPoolSize(marketSeed, seasonPhase, weekIndex);
        // Peak-window demand scales the base pool by the published seasonal
        // multiplier, so the readout shows the crunch instead of a raw count.
        const seasonalDemand = seasonalCrewDemand(seasonPhase, poolSize);
        const candidates = Array.from({ length: poolSize }, (_, index) => {
          const candidate = hireMarketCandidate(
            marketSeed,
            seasonPhase,
            weekIndex,
            index,
          );
          return {
            index,
            ...candidate,
            hiringCostCents: hiringCostCents(
              seasonPhase,
              candidate.reliabilityScore,
            ),
          };
        });
        return {
          state,
          code: 'OK',
          data: {
            seasonPhase,
            clockDerivedSeasonPhase,
            ...(requestedSeasonPhase.length > 0 &&
            requestedSeasonPhase !== clockDerivedSeasonPhase
              ? { ignoredArgs: { seasonPhase: requestedSeasonPhase } }
              : {}),
            isPeak: isPeakHirePhase(seasonPhase),
            weekIndex,
            poolSize,
            seasonalCrewDemand: seasonalDemand,
            surgeMultiplier: hireSurgeMultiplier(seasonPhase),
            hiringBaseCents: HIRE_MARKET_BASE_COST_CENTS,
            candidates,
            crewHint: crewStrategyHint(state),
          },
        };
      },
    },
  },
  {
    order: 48,
    tool: {
      name: 'set_worker_schedule',
      domain: 'labor',
      action: 'schedule',
      phase: 'M/A/E',
      description:
        'Set a worker schedule: shiftHours (daily shift length, (0, 12]), timeOffDays (0-60 approved days off), housing (provided|none), and an optional escalationContact (night-stock call number) stored on the worker reliability seam. Omitted fields keep their current value, so editing shiftHours does not clear approved leave.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId = stringArg(input, 'workerId');
        const housing = stringArg(input, 'housing');
        const escalationContact =
          stringArg(input, 'escalationContact') ||
          stringArg(input, 'escalation_contact');
        if (housing !== '' && housing !== 'provided' && housing !== 'none') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { housing, allowed: ['provided', 'none'] },
          };
        }
        if (escalationContact.length > 64) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'escalationContact', reason: 'max 64 chars' },
          };
        }
        if (
          (state.labour?.workers ?? []).every(
            (worker) => worker.id !== workerId,
          )
        ) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        const assignedWorker = state.labour?.workers.find(
          (worker) => worker.id === workerId,
        );
        if (assignedWorker === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        const rawTimeOff =
          input['timeOffDays'] !== undefined
            ? input['timeOffDays']
            : input['time_off_days'];
        const hasTimeOff = rawTimeOff !== undefined && rawTimeOff !== null;
        const timeOff = hasTimeOff
          ? typeof rawTimeOff === 'number' && Number.isFinite(rawTimeOff)
            ? rawTimeOff
            : Number.NaN
          : (assignedWorker.timeOffDays ?? 0);
        if (
          hasTimeOff &&
          (!Number.isSafeInteger(timeOff) || timeOff < 0 || timeOff > 60)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { timeOffDays: timeOff },
          };
        }
        const shiftHours = numberArg(
          input,
          'shiftHours',
          assignedWorker.shiftHours,
        );
        if (
          !Number.isFinite(shiftHours) ||
          shiftHours <= 0 ||
          shiftHours > 12
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { shiftHours, allowed: '(0, 12]' },
          };
        }
        const workers = (state.labour?.workers ?? []).map((worker) =>
          worker.id === workerId
            ? {
                ...worker,
                shiftHours,
                ...(hasTimeOff ? { timeOffDays: timeOff } : {}),
                ...(housing === ''
                  ? {}
                  : { housing: housing as 'provided' | 'none' }),
              }
            : worker,
        );
        const labour = {
          ...state.labour,
          workers,
          wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
        };
        const withContact =
          escalationContact.length === 0
            ? { ...state, labour }
            : upsertWorkerSeam(
                { ...state, labour },
                { workerId, escalationContact },
              );
        return {
          state: withContact,
          code: 'OK',
          data: {
            workerId,
            ...(escalationContact.length === 0 ? {} : { escalationContact }),
          },
        };
      },
    },
  },
  {
    order: 49,
    tool: {
      name: 'fire_worker',
      domain: 'labor',
      action: 'fire',
      phase: 'M/A/E',
      description:
        'Terminate employment for a hired worker (releases future capacity).',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId =
          stringArg(input, 'workerId') || stringArg(input, 'worker_id');
        const index = (state.labour?.workers ?? []).findIndex(
          (worker) => worker.id === workerId,
        );
        if (index < 0) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        if (workerId === 'W-owner') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'cannot fire the owner' },
          };
        }
        const fired = (state.labour?.workers ?? [])[index];
        const blockingOrders = state.workOrders.filter(
          (order) =>
            order.operatorId === workerId &&
            order.status !== 'complete' &&
            order.status !== 'cancelled' &&
            order.status !== 'failed',
        );
        if (blockingOrders.length > 0) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              workerId,
              workOrderIds: blockingOrders.map((order) => order.id),
              reason:
                'worker holds live work orders; cancel or delegate them before firing',
              enablingTool: 'cancel_work_order',
              enablingTools: ['cancel_work_order', 'delegate_work_order'],
            },
          };
        }
        const closedTaskIds = (state.taskAssignments ?? [])
          .filter(
            (task) =>
              task.workerId === workerId &&
              task.status !== 'done' &&
              task.status !== 'verified' &&
              task.status !== 'failed' &&
              task.status !== 'refused',
          )
          .map((task) => task.id);
        const taskAssignments = (state.taskAssignments ?? []).map((task) =>
          closedTaskIds.includes(task.id)
            ? {
                ...task,
                status: 'failed' as const,
                attendance: task.attendance ?? ('no_show' as const),
                blockers: [...(task.blockers ?? []), 'worker_terminated'].slice(
                  -MAX_TASK_MESSAGES,
                ),
              }
            : task,
        );
        // Accrued wages survive termination as a final paycheck: dropping
        // them would let firing before Night dodge the pay the hand earned.
        const finalPayCents = Math.max(0, fired?.payAccruedCents ?? 0);
        const workers = (state.labour?.workers ?? []).map(
          (worker, workerIndex) =>
            workerIndex === index
              ? {
                  ...worker,
                  employed: false,
                  ...(finalPayCents > 0
                    ? {
                        payAccruedCents: 0,
                        lastSettledPayCents: finalPayCents,
                      }
                    : {}),
                }
              : worker,
        );
        const wagesPayableCents =
          (state.labour?.wagesPayableCents ?? 0) + finalPayCents;
        return {
          state: {
            ...state,
            labour: {
              ...state.labour,
              workers,
              wagesPayableCents,
              ...(finalPayCents > 0 && state.labour?.payrollDueDay === undefined
                ? {
                    payrollDueDay: state.clock.day,
                    payrollDueYearIndex: state.clock.yearIndex,
                  }
                : {}),
            },
            ...(closedTaskIds.length > 0 ? { taskAssignments } : {}),
          },
          code: 'OK',
          data: {
            workerId,
            employed: false,
            finalPayCents,
            ...(closedTaskIds.length > 0 ? { closedTaskIds } : {}),
          },
        };
      },
    },
  },
  {
    order: 48.5,
    tool: {
      name: 'assign_task',
      domain: 'labor',
      action: 'assign',
      phase: 'M/A/E',
      available: (state) => externalLaborAllowed(state),
      description:
        'Assign a one-off chore (night_check, lambing_watch, scouting_transect, water_round, water_rounds, records_filing, parts_run, forage_cut_check, feeding_assist, spray, spray_guard, harvest_support, fence_patrol, ditch_mowing, lane_culvert_check) with worker, duration, target and stop rule. Pass manager_id (or managerId) to issue as a foreman; a named foreman may only direct their own standing reports (NOT_TASK_MANAGER) and the owner is exempt. Binds real hours, fatigue and pay; one-off chores share the worker daily 1.5x shift-hour cap with scheduled work. Vague instructions cost 1.5x hours and unsupervised night stock work fails closed. A foreman may re-delegate only allowlisted chores (water_round, water_rounds, records_filing, parts_run, forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check); other chores need the owner (FOREMAN_NOT_AUTHORISED carries ownerMustDelegate/enablingTool). records_filing requires targetId to name a live certification application. The owner (workerId W-owner) may take a chore on a solo farm: hours land on the owner daily seam and no wage accrues.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const kind = stringArg(input, 'kind') || stringArg(input, 'task');
        if (!isTaskKind(kind)) {
          return {
            state,
            code: 'UNKNOWN_TASK',
            data: {
              kind,
              validKinds: [
                'night_check',
                'lambing_watch',
                'scouting_transect',
                'water_round',
                'water_rounds',
                'records_filing',
                'parts_run',
                'forage_cut_check',
                'feeding_assist',
                'spray',
                'spray_guard',
                'harvest_support',
                'fence_patrol',
                'ditch_mowing',
                'lane_culvert_check',
                'flower_cut',
              ],
            },
          };
        }
        const workerId =
          stringArg(input, 'workerId') ||
          stringArg(input, 'worker_id') ||
          stringArg(input, 'operatorId');
        // The owner is not a WorkerState; a solo farm has no other hands, so
        // the owner branch synthesizes the same shape from the wellbeing seam.
        const ownerChore = workerId === ORG_OWNER_ID;
        const worker: WorkerState | undefined = ownerChore
          ? {
              id: ORG_OWNER_ID,
              role: 'operator',
              skill: 1,
              hourlyWageCents: 0,
              shiftHours: OWNER_OPERATOR_BANDS.maxHoursPerDay,
              fatigue: state.extendedSystems?.wellbeing?.fatigue ?? 0,
              payAccruedCents: 0,
              employed: true,
            }
          : (state.labour?.workers ?? []).find(
              (candidate) => candidate.id === workerId,
            );
        if (worker === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        if (!worker.employed) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workerId, reason: 'worker is not employed' },
          };
        }
        if (worker.fatigue >= 90) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: {
              workerId,
              fatigue: worker.fatigue,
              enablingTool: 'rest_worker',
            },
          };
        }
        if (worker.injury !== undefined || worker.illness !== undefined) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: {
              workerId,
              reason:
                worker.illness === undefined
                  ? 'worker is injured'
                  : 'worker is ill',
              enablingTool: 'rest_worker',
            },
          };
        }
        const managerId =
          stringArgAny(input, 'managerId', 'manager_id') || ORG_OWNER_ID;
        if (managerId !== ORG_OWNER_ID && !canSupervise(state, managerId)) {
          return { state, code: 'MANAGER_NOT_FOREMAN', data: { managerId } };
        }
        if (managerId !== ORG_OWNER_ID) {
          // A foreman may only hand out chores while rested and uninjured; the
          // owner is exempt, mirroring assign_report and verify_task.
          const manager = (state.labour?.workers ?? []).find(
            (candidate) => candidate.id === managerId && candidate.employed,
          );
          if (
            manager === undefined ||
            !workerAvailable(manager, manager.shiftHours)
          ) {
            return {
              state,
              code: 'MANAGER_EXHAUSTED',
              data: { managerId, enablingTool: 'set_worker_schedule' },
            };
          }
        }
        // LCF-04: a named foreman may only issue chores to their own standing
        // reports; the owner is exempt. The org chart carries the healed
        // `managerFor` verdict so a stale seam cannot widen a squad's reach.
        // This scoping check runs before the allowlist/spend checks.
        const scopingManagerId =
          orgChart(state).find((node) => node.workerId === worker.id)
            ?.managerId ?? ORG_OWNER_ID;
        if (managerId !== ORG_OWNER_ID && scopingManagerId !== managerId) {
          return {
            state,
            code: 'NOT_TASK_MANAGER',
            data: {
              workerId: worker.id,
              managerId,
              required: scopingManagerId,
            },
          };
        }
        if (managerId !== ORG_OWNER_ID && !foremanCanAssign(kind)) {
          return {
            state,
            code: 'FOREMAN_NOT_AUTHORISED',
            data: {
              managerId,
              kind,
              ownerMustDelegate: true,
              enablingTool: 'assign_task',
              next: `the owner must issue ${kind} by calling assign_task without a foreman managerId`,
            },
          };
        }
        const assignedBy = managerId === ORG_OWNER_ID ? 'owner' : 'foreman';
        // A valid standing foreman supervises the work even when the caller
        // only names the owner; the org tree now reaches work grading.
        const standingManagerId = (state.workerSeams ?? []).find(
          (seam) => seam.workerId === worker.id,
        )?.managerId;
        const supervisorId =
          managerId !== ORG_OWNER_ID && canSupervise(state, managerId)
            ? managerId
            : standingManagerId !== undefined &&
                canSupervise(state, standingManagerId)
              ? standingManagerId
              : undefined;
        const planned = planChore({
          state,
          worker,
          kind,
          managerId: supervisorId,
          hours:
            typeof input['hours'] === 'number' ||
            typeof input['duration'] === 'number'
              ? ((input['hours'] as number) ?? (input['duration'] as number))
              : undefined,
          instructionText:
            typeof input['instructionText'] === 'string'
              ? input['instructionText']
              : typeof input['instruction'] === 'string'
                ? input['instruction']
                : '',
          targetId:
            stringArg(input, 'targetId') ||
            stringArg(input, 'target_id') ||
            stringArg(input, 'herdId') ||
            stringArg(input, 'fieldId') ||
            undefined,
          stopRule:
            stringArg(input, 'stopRule') ||
            stringArg(input, 'stop_rule') ||
            undefined,
          escalationContact:
            stringArg(input, 'escalationContact') ||
            stringArg(input, 'escalation_contact') ||
            undefined,
          skillFactor: workerSkillFactor(state, worker.id),
          seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
        });
        if (!planned.ok) {
          return { state, code: planned.code, data: planned.data };
        }
        // Night stock chores need installed, working lights; the same gate
        // also refuses in smoke/lightning weather once the farm is lit.
        if (kind === 'night_check' || kind === 'lambing_watch') {
          const gate = workWindowGateForOrder(state, 'night_work');
          if (gate.code !== 'OK') {
            return {
              state,
              code: gate.code,
              data: {
                kind,
                enablingTool: gate.enablingTool,
                reason: 'night stock work needs installed lighting',
              },
            };
          }
        }
        const plan = planned.plan;
        // Critical chores are paid only after review: the ticket cannot fail
        // closed until a later Night, so its pay is staged on the task rather
        // than settling as ordinary accrual the Night it was assigned.
        const stagedReviewPay =
          TASK_KIND_SPECS[kind]?.critical === true &&
          plan.attendance !== 'no_show';
        const choreTargetId =
          stringArg(input, 'targetId') ||
          stringArg(input, 'target_id') ||
          stringArg(input, 'herdId') ||
          stringArg(input, 'fieldId') ||
          undefined;
        const targetError = choreTargetError(state, kind, choreTargetId);
        if (targetError !== undefined) {
          return { state, code: 'VALIDATION_ERROR', data: targetError };
        }
        const taskId = nextTaskId(state);
        const auditId = nextAuditId(state);
        const instructionText =
          typeof input['instructionText'] === 'string'
            ? input['instructionText'].trim().slice(0, 500)
            : typeof input['instruction'] === 'string'
              ? input['instruction'].trim().slice(0, 500)
              : '';
        const contactArg =
          stringArg(input, 'escalationContact') ||
          stringArg(input, 'escalation_contact');
        // A contact named on the order becomes the recorded escalation
        // number for the next night round.
        let next =
          contactArg.length === 0
            ? state
            : upsertWorkerSeam(state, {
                workerId: worker.id,
                escalationContact: contactArg.slice(0, 64),
              });
        next = appendInstructionAudit(next, {
          id: auditId,
          instructionText,
          taskId,
          issuedYearIndex: state.clock.yearIndex,
          issuedDay: state.clock.day,
          vagueFlag: plan.instructionQuality === 'vague',
        });
        next = appendTaskAssignment(next, {
          id: taskId,
          kind,
          workerId: worker.id,
          attendance: plan.attendance,
          ...(plan.attendance === 'no_show'
            ? {}
            : {
                status: 'accepted' as const,
                assignedBy,
                managerId,
              }),
          ...(typeof plan.effectiveHours === 'number' &&
          typeof plan.requestedHours === 'number'
            ? {
                progressHours: Math.min(
                  plan.effectiveHours,
                  plan.requestedHours,
                ),
                wastedHours: Math.max(
                  0,
                  plan.effectiveHours - plan.requestedHours,
                ),
              }
            : typeof plan.effectiveHours === 'number'
              ? { progressHours: plan.effectiveHours }
              : {}),
          ...(typeof plan.requestedHours === 'number'
            ? { requiredHours: plan.requestedHours }
            : {}),
          ...(plan.workQuality === undefined
            ? {}
            : { workQuality: plan.workQuality }),
          ...(typeof plan.requestedHours === 'number' &&
          plan.attendance !== 'no_show'
            ? { hours: Math.min(24, plan.effectiveHours) }
            : {}),
          ...(stagedReviewPay ? { pendingReviewPayCents: plan.payCents } : {}),
          ...((stringArg(input, 'targetId') ||
            stringArg(input, 'target_id') ||
            stringArg(input, 'herdId') ||
            stringArg(input, 'fieldId')) === ''
            ? {}
            : {
                targetId:
                  stringArg(input, 'targetId') ||
                  stringArg(input, 'target_id') ||
                  stringArg(input, 'herdId') ||
                  stringArg(input, 'fieldId'),
              }),
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          ...((stringArg(input, 'stopRule') ||
            stringArg(input, 'stop_rule')) === ''
            ? {}
            : {
                stopRule:
                  stringArg(input, 'stopRule') || stringArg(input, 'stop_rule'),
              }),
          instructionAuditId: auditId,
        });
        // Persist the chore's effective hours against the absolute day so
        // capacity readers can see the claim without replaying the chore roll.
        if (plan.attendance !== 'no_show' && worker.id !== ORG_OWNER_ID) {
          const choreDay = absoluteRunDay(
            state.clock.yearIndex,
            state.clock.day,
          );
          const prior = (next.workerSeams ?? []).find(
            (entry) =>
              entry.workerId === worker.id &&
              entry.choreHoursTodayDay === choreDay,
          );
          next = upsertWorkerSeam(next, {
            workerId: worker.id,
            choreHoursTodayDay: choreDay,
            choreHoursToday: Math.min(
              24,
              (prior?.choreHoursToday ?? 0) + plan.effectiveHours,
            ),
          });
        }
        const nightChore = kind === 'night_check' || kind === 'lambing_watch';
        const workerBearsNight = nightChore && worker.id !== 'W-owner';
        if (workerBearsNight) {
          if (plan.attendance !== 'no_show') {
            next = upsertWorkerSeam(next, {
              workerId: worker.id,
              nightExposureCount:
                (next.workerSeams?.find((seam) => seam.workerId === worker.id)
                  ?.nightExposureCount ?? 0) + 1,
            });
          }
        }
        const updatedWorker: WorkerState = {
          ...worker,
          fatigue: Math.min(
            100,
            worker.fatigue +
              plan.fatigueGain +
              (plan.attendance === 'late' ? 1 : 0),
          ),
          payAccruedCents:
            worker.payAccruedCents + (stagedReviewPay ? 0 : plan.payCents),
          morale: clampMorale((worker.morale ?? 75) + plan.moraleDelta),
          ...(workerBearsNight && plan.attendance !== 'no_show'
            ? {
                nightWorkExposure: (worker.nightWorkExposure ?? 0) + 1,
                nightWorkRecoveryDays: 1,
              }
            : {}),
        };
        // The owner's chore hours land on the owner daily seam (there is no
        // `labour.workers` row to update and no wage to accrue).
        const ownerChoreHours =
          ownerChore && plan.attendance !== 'no_show' ? plan.effectiveHours : 0;
        if (
          ownerChoreHours > 0 &&
          next.extendedSystems?.wellbeing !== undefined
        ) {
          next = {
            ...next,
            extendedSystems: {
              ...next.extendedSystems,
              wellbeing: {
                ...next.extendedSystems.wellbeing,
                workedHoursToday: Math.min(
                  MAX_DAILY_WORKED_HOURS,
                  (next.extendedSystems.wellbeing.workedHoursToday ?? 0) +
                    ownerChoreHours,
                ),
              },
            },
          };
        }
        next = {
          ...next,
          ...(ownerChore
            ? {}
            : {
                labour: {
                  ...next.labour,
                  workers: (next.labour?.workers ?? []).map((candidate) =>
                    candidate.id === worker.id ? updatedWorker : candidate,
                  ),
                  wagesPayableCents: next.labour?.wagesPayableCents ?? 0,
                },
              }),
          notices: [
            ...next.notices,
            {
              id: `NOTICE-TASK-${taskId}`,
              day: next.clock.day,
              yearIndex: next.clock.yearIndex,
              phase: next.clock.phase,
              code:
                plan.attendance === 'no_show'
                  ? 'TASK_NO_SHOW'
                  : plan.instructionQuality === 'vague'
                    ? 'TASK_VAGUE'
                    : 'TASK_ASSIGNED',
              message: `${kind} ${plan.attendance} for ${worker.id} (${plan.instructionQuality})`,
            },
          ],
        };
        // Audit linkage: a completed records-filing round files one
        // compliance record against the named certification application, so
        // vague-order tracing and the inspection packet share one trail. The
        // filing only counts when it carries dated, corroborated evidence —
        // an evidence-free chore never increments the record counter.
        let filedApplicationId: string | undefined;
        let certificationRecordBlocked: string | undefined;
        const filingTarget =
          stringArg(input, 'targetId') || stringArg(input, 'target_id');
        const evidenceFieldId = stringArgAny(input, 'fieldId', 'field_id');
        const evidenceHerdId = stringArgAny(input, 'herdId', 'herd_id');
        const evidenceKind = stringArgAny(
          input,
          'recordKind',
          'record_kind',
          'evidenceKind',
          'evidence_kind',
        );
        const evidenceDay = numberArg(
          input,
          'recordDay',
          numberArg(input, 'record_day', next.clock.day),
        );
        const evidenceYearIndex = numberArg(
          input,
          'recordYearIndex',
          numberArg(input, 'record_year_index', next.clock.yearIndex),
        );
        if (
          kind === 'records_filing' &&
          plan.attendance !== 'no_show' &&
          filingTarget.length > 0 &&
          (next.extendedSystems?.certifications?.applications ?? []).some(
            (application) => application.id === filingTarget,
          )
        ) {
          const evidence =
            evidenceKind.length > 0 &&
            (evidenceFieldId.length > 0 || evidenceHerdId.length > 0)
              ? {
                  ...(evidenceFieldId.length > 0
                    ? { fieldId: evidenceFieldId }
                    : {}),
                  ...(evidenceHerdId.length > 0
                    ? { herdId: evidenceHerdId }
                    : {}),
                  kind: evidenceKind,
                  day: evidenceDay,
                  yearIndex: evidenceYearIndex,
                }
              : undefined;
          if (evidence === undefined) {
            certificationRecordBlocked =
              'records_filing needs dated evidence (fieldId/herdId, recordKind, recordDay) to file a certification record';
          } else if (!certificationEvidenceCorroborated(next, evidence)) {
            certificationRecordBlocked =
              'records_filing evidence must reference completed field/herd work on or before the declared day';
          } else {
            try {
              const certifications = recordCertificationPractice(
                next.extendedSystems?.certifications,
                filingTarget,
                evidence,
              );
              next = {
                ...next,
                extendedSystems: { ...next.extendedSystems, certifications },
              };
              filedApplicationId = filingTarget;
            } catch (error) {
              certificationRecordBlocked = errorMessage(error);
            }
          }
        }
        let choreEffect: Record<string, unknown> = {};
        if (
          choreTargetId !== undefined &&
          DOMAIN_EFFECT_CHORES.has(kind) &&
          plan.attendance !== 'no_show'
        ) {
          const applied = applyChoreEffect(
            next,
            kind,
            choreTargetId,
            next.clock,
            Math.min(24, plan.effectiveHours ?? 0),
          );
          next = applied.state;
          choreEffect = applied.effect;
        }
        if (
          kind === 'scouting_transect' &&
          choreTargetId !== undefined &&
          plan.attendance !== 'no_show'
        ) {
          const applied = applyWorkerScoutingEffect(
            next,
            choreTargetId,
            taskId,
            plan.payCents,
            typeof context?.seed === 'string' ? context.seed : 'farmbench',
          );
          next = applied.state;
          choreEffect = { ...choreEffect, ...applied.effect };
        }
        return {
          state: next,
          code: plan.attendance === 'no_show' ? 'NO_SHOW' : 'OK',
          data: {
            taskId,
            kind,
            workerId: worker.id,
            attendance: plan.attendance,
            instructionQuality: plan.instructionQuality,
            vagueReasons: plan.vagueReasons,
            requestedHours: plan.requestedHours,
            effectiveHours: plan.effectiveHours,
            payCents: plan.payCents,
            nightPremiumCents: plan.nightPremiumCents,
            workQuality: plan.workQuality,
            ...(supervisorId === undefined ? {} : { supervisorId }),
            onboarding: plan.onboarding,
            auditId,
            reliabilityScore: reliabilityScoreFor(state, worker.id),
            noShowProb: noShowProbFor(state, worker.id),
            ...(filedApplicationId === undefined ? {} : { filedApplicationId }),
            ...(certificationRecordBlocked === undefined
              ? {}
              : { certificationRecordBlocked }),
            ...choreEffect,
          },
        };
      },
    },
  },
  {
    order: 49.6,
    tool: {
      name: 'set_labour_reserve',
      domain: 'labor',
      action: 'reserve',
      phase: 'M/A/E',
      description:
        'Roster the tick-level on-call reserve and fund its overtime bond. Night calvings, burst pipes and cooler failures draw on this within the tick; the bond must cover the overtime draw and the roster must name a head.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const onCallHead = numberArg(
          input,
          'onCallHead',
          numberArg(input, 'on_call_head', 0),
        );
        const bondCents = numberArg(
          input,
          'bondCents',
          numberArg(input, 'bond_cents', 0),
        );
        // A roster head must be a real employed hand: a solo farm cannot
        // declare fictional on-call cover.
        const employedHands = (state.labour?.workers ?? []).filter(
          (worker) => worker.employed,
        ).length;
        if (onCallHead > employedHands) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              onCallHead,
              employedHands,
              reason: 'the on-call roster cannot exceed employed hands',
              enablingTool: 'hire_worker',
            },
          };
        }
        let reserve: { onCallHead?: number; bondCents?: number };
        try {
          reserve = setLabourReserve({ onCallHead, bondCents });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              onCallHead,
              bondCents,
              message: errorMessage(error),
            },
          };
        }
        if (
          (reserve.bondCents ?? 0) > 0 &&
          (reserve.bondCents ?? 0) > state.finance.cashCents
        ) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: reserve.bondCents,
            },
          };
        }
        const nextState = {
          ...state,
          labourReserve: {
            ...reserve,
            lastDrawYearIndex: state.clock.yearIndex,
            lastDrawDay: state.clock.day,
          },
        };
        return {
          state: nextState,
          code: 'OK',
          data: {
            ...reserve,
            reserveHours: reserveHoursForState(nextState),
            ...nightEmergencyScheduleForState(nextState),
          },
        };
      },
    },
  },
  {
    order: 49.7,
    tool: {
      name: 'resolve_night_emergency',
      domain: 'labor',
      action: 'emergency',
      phase: 'M/A/E',
      description:
        'Resolve a night emergency (night_calving, burst_pipe, cooler_failure) against the tick-level reserve. Overtime is priced from the stored on-call wage and the published per-kind hours; caller wage/hours are ignored and echoed. Covered emergencies post overtime from the bond; uncovered ones cost stock, dumped product or a repair bill.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const kind = stringArg(input, 'kind');
        if (!(NIGHT_EMERGENCY_KINDS as readonly string[]).includes(kind)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind, validKinds: [...NIGHT_EMERGENCY_KINDS] },
          };
        }
        const emergency = kind as NightEmergencyKind;
        // Wage and hours are state/engine authorities: the stored on-call wage
        // and the published per-kind hours. Caller pricing is discarded and
        // echoed in `ignoredArgs`, so cover cannot be bought for a token wage.
        const callerWage =
          input['wageCentsPerHour'] ?? input['wage_cents_per_hour'];
        const callerHours = input['hoursNeeded'] ?? input['hours_needed'];
        const ignoredEmergencyArgs: Record<string, unknown> = {
          ...(callerWage === undefined ? {} : { wageCentsPerHour: callerWage }),
          ...(callerHours === undefined ? {} : { hoursNeeded: callerHours }),
        };
        const herdId =
          stringArg(input, 'herdId') || stringArg(input, 'herd_id');
        if (
          emergency === 'cooler_failure' &&
          !isEventActive(state.events, 'cooler_failure', state.clock.ticks)
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              kind: emergency,
              reason: 'no active cooler_failure event',
              enablingTool: 'manage_dairy',
            },
          };
        }
        const settled = settleNightEmergency(state, {
          kind: emergency,
          ...(herdId.length === 0 ? {} : { herdId }),
        });
        if (settled.alreadyResolved) {
          return {
            state,
            code: 'ALREADY_RESOLVED',
            data: {
              kind: emergency,
              alreadyResolved: true,
              noticeId: nightEmergencyNoticeId(
                emergency,
                state.clock.yearIndex,
                state.clock.day,
              ),
              ...(settled.existingMessage === undefined
                ? {}
                : { message: settled.existingMessage }),
            },
          };
        }
        const result = settled.result;
        if (result === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { kind: emergency, reason: 'emergency did not settle' },
          };
        }
        if (result.covered) {
          return {
            state: settled.state,
            code: 'OK',
            data: {
              kind: emergency,
              covered: true,
              costCents: result.costCents,
              bondAfterCents: result.bondAfterCents,
              wageCentsPerHour: result.wageCentsPerHour,
              hoursNeeded: result.hoursNeeded,
              ...(Object.keys(ignoredEmergencyArgs).length > 0
                ? { ignoredArgs: ignoredEmergencyArgs }
                : {}),
            },
          };
        }
        return {
          state: settled.state,
          code: 'NIGHT_EMERGENCY_LOSS',
          data: {
            kind: emergency,
            covered: false,
            stockLostHead: result.stockLostHead,
            uncoveredStockLostHead: result.uncoveredStockLostHead,
            taskCoverFactor: result.taskCoverFactor,
            productLostUnits: result.productLostUnits,
            repairBillCents: result.repairBillCents,
            wageCentsPerHour: result.wageCentsPerHour,
            hoursNeeded: result.hoursNeeded,
            ...(Object.keys(ignoredEmergencyArgs).length > 0
              ? { ignoredArgs: ignoredEmergencyArgs }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 49.8,
    tool: {
      name: 'compile_audit_packet',
      domain: 'labor',
      action: 'audit_packet',
      phase: 'M/A/E',
      description:
        'Compile the inspection-ready packet from records filings. With enforceInspection=true a seeded draw decides each unfiled claim (same published audit probability as Night and sale); only caught claims suspend and lose the premium. The draw result is returned. Audits are seeded by the run seed, never scheduled.',
      invoke: (state, args, context) => {
        const definitions = certificationDefinitionsFor(context);
        // Spray tickets ride along so the packet's spray summary is live: a
        // complete ticket lifts (+1), a blank ticket drags (-1).
        const packet = compileInspectionPacket(
          state,
          definitions,
          state.clock,
          sprayTicketsForAudit(state.workOrders),
        );
        const input = asRecord(args);
        const enforce =
          input['enforceInspection'] === undefined
            ? true
            : input['enforceInspection'] === true;
        if (!enforce) {
          return { state, code: 'OK', data: { ...packet, enforced: false } };
        }
        const inspectionSeed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const inspection = applyCertificationInspection(
          state,
          definitions,
          state.clock,
          inspectionSeed,
        );
        return {
          state: {
            ...inspection.state,
            notices: [
              ...inspection.state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-AUDIT-${state.clock.yearIndex}-${state.clock.day}`,
                  inspection.state.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code:
                  inspection.suspendedApplicationIds.length === 0
                    ? 'AUDIT_PASSED'
                    : 'AUDIT_FAILED',
                message:
                  inspection.suspendedApplicationIds.length === 0
                    ? 'inspection passed: filed farm keeps its premium'
                    : `inspection suspended ${inspection.suspendedApplicationIds.join(', ')}: unfiled claims lose the premium`,
              },
            ],
          },
          code:
            inspection.suspendedApplicationIds.length === 0
              ? 'OK'
              : 'AUDIT_FAILED',
          data: {
            ...packet,
            enforced: true,
            passedApplicationIds: inspection.passedApplicationIds,
            suspendedApplicationIds: inspection.suspendedApplicationIds,
            auditDrawFiredApplicationIds:
              inspection.auditDrawFiredApplicationIds,
            auditDrawMissedApplicationIds:
              inspection.auditDrawMissedApplicationIds,
            seed: inspectionSeed,
          },
        };
      },
    },
  },
  {
    order: 49.5,
    tool: {
      name: 'pay_bonus',
      domain: 'labor',
      action: 'bonus',
      phase: 'M/A/E',
      description:
        'Pay a retention bonus and/or grant a raise: cash bonus posts to the ledger now, the raise lifts the wage within the published band, and both lift morale so good hands stay through the peak.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const workerId =
          stringArg(input, 'workerId') || stringArg(input, 'worker_id');
        const worker = (state.labour?.workers ?? []).find(
          (candidate) => candidate.id === workerId,
        );
        if (worker === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        if (!worker.employed) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { workerId, reason: 'worker is not employed' },
          };
        }
        const bonusCents = numberArg(
          input,
          'bonusCents',
          numberArg(input, 'bonus_cents', 0),
        );
        const raisePct = numberArg(
          input,
          'raisePct',
          numberArg(input, 'raise_pct', 0),
        );
        if (
          !Number.isSafeInteger(bonusCents) ||
          bonusCents < 0 ||
          !Number.isFinite(raisePct) ||
          raisePct < 0 ||
          raisePct > 100
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { bonusCents, raisePct },
          };
        }
        if (bonusCents === 0 && raisePct === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'bonusCents or raisePct is required' },
          };
        }
        if (bonusCents > state.finance.cashCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: bonusCents,
            },
          };
        }
        let moraleGain = 0;
        let newWageCents = worker.hourlyWageCents;
        if (bonusCents > 0) {
          moraleGain += bonusEffect(worker, bonusCents).moraleGain;
        }
        if (raisePct > 0) {
          const raised = raiseEffect(
            { ...worker, hourlyWageCents: newWageCents },
            raisePct,
          );
          newWageCents = raised.newWageCents;
          moraleGain += raised.moraleGain;
        }
        // The hire form enforces the published wage band; the one post-hire
        // raise path must honour the same authority instead of pushing a hand
        // above the band. Clamp to the catalog row, never to a caller value.
        const bands = context?.catalog?.labour?.wage_bands;
        const bandKey =
          ROLE_WAGE_BAND[worker.role as WorkerRole] ?? worker.role;
        const band = bands?.find((candidate) => candidate.skill === bandKey);
        const requestedWageCents = newWageCents;
        if (band !== undefined) {
          newWageCents = Math.min(
            band.max_cents_per_hour,
            Math.max(band.min_cents_per_hour, newWageCents),
          );
        }
        const ledger =
          bonusCents > 0
            ? postLedgerEntry(
                state.ledger,
                state.clock,
                `Retention bonus ${workerId}`,
                [
                  {
                    accountId: 'labor',
                    direction: 'debit',
                    amountCents: bonusCents,
                  },
                  {
                    accountId: 'cash',
                    direction: 'credit',
                    amountCents: bonusCents,
                  },
                ],
              )
            : state.ledger;
        const updatedWorker: WorkerState = {
          ...worker,
          hourlyWageCents: newWageCents,
          morale: clampMorale((worker.morale ?? 75) + moraleGain),
        };
        const existing = (state.workerSeams ?? []).find(
          (entry) => entry.workerId === workerId,
        );
        let next: typeof state = {
          ...state,
          labour: {
            ...state.labour,
            workers: (state.labour?.workers ?? []).map((candidate) =>
              candidate.id === workerId ? updatedWorker : candidate,
            ),
            wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
          },
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        };
        next = upsertWorkerSeam(next, {
          workerId,
          ...(bonusCents === 0
            ? {}
            : { bonusCents: (existing?.bonusCents ?? 0) + bonusCents }),
          ...(raisePct === 0
            ? {}
            : { raisePct: (existing?.raisePct ?? 0) + raisePct }),
        });
        return {
          state: next,
          code: 'OK',
          data: {
            workerId,
            bonusCents,
            raisePct,
            newWageCents,
            requestedWageCents,
            bandClamped: requestedWageCents !== newWageCents,
            ...(band === undefined
              ? {}
              : {
                  wageBandCents: {
                    min: band.min_cents_per_hour,
                    max: band.max_cents_per_hour,
                  },
                }),
            morale: updatedWorker.morale ?? 75,
            moraleGain,
            costCents: bonusCents,
          },
        };
      },
    },
  },
  {
    order: 49.85,
    tool: {
      name: 'get_worker_exposure',
      domain: 'labor',
      action: 'get_worker_exposure',
      phase: '*',
      readOnly: true,
      description:
        'Read PPE allocation, heat factor, fatigue/strain rate, safety incidents, reserve-adjusted crew capacity and conduct counters for a worker before a hot or repetitive shift. State-derived; no caller-supplied hazard flags.',
      invoke: (state, args, context) => {
        const workerId = stringArgAny(asRecord(args), 'workerId', 'worker_id');
        const seed =
          context?.seed === undefined || context.seed.length === 0
            ? 'farmbench'
            : context.seed;
        const ppe = ppeStatus(state);
        const exposureWeather = weatherForStateRead({
          seed,
          climate: state.climate,
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
          events: state.events,
          tick: state.clock.ticks,
        });
        const temperatureC =
          exposureWeather?.tMaxC ??
          weatherForRunDay({
            seed,
            climate: state.climate,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            events: state.events,
            tick: state.clock.ticks,
          }).tMaxC;
        const absoluteDay = absoluteRunDay(
          state.clock.yearIndex,
          state.clock.day,
        );
        const hoursWorked =
          operatorHoursWorkedOnDay(state, workerId, absoluteDay) +
          choreHoursForWorkerOnDay(
            state,
            workerId,
            state.clock.yearIndex,
            state.clock.day,
          );
        const crewHours = (state.labour?.workers ?? [])
          .filter((candidate) => candidate.employed)
          .reduce((total, candidate) => total + candidate.shiftHours, 0);
        const reserveHours = reserveHoursForState(state);
        return {
          state,
          code: 'OK',
          data: {
            workerId,
            ppe,
            incidents: state.safety?.incidents ?? 0,
            exposure: workerStrainExposure(
              state,
              workerId,
              temperatureC,
              ppe.factor,
              exposureWeather?.relativeHumidityPct,
              hoursWorked,
            ),
            capacity: {
              crewHours,
              reserveHours,
              schedulableCrewHours: crewHoursAfterReserve(state, crewHours),
              ownerHours: ownerHoursStatusForState(state),
              crewPool: crewPoolStatus(state, seed),
              workWindow: workWindowLabourStatus(state),
            },
            recordedOnlyContractorBookings:
              recordedOnlyContractorBookingsForState(state),
            performance: workerPerformanceReport(state, workerId),
          },
        };
      },
    },
  },
  {
    order: 49.86,
    tool: {
      name: 'schedule_safety_inspection',
      domain: 'labor',
      action: 'schedule_safety_inspection',
      phase: 'M/A/E',
      description:
        'Book a worker safety inspection with a published cash fee. Idempotent per crop year (a pending inspection or a completed year is a zero-cost no-op) and returns the scheduled item id needed to complete it.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const dueDay = numberArg(input, 'dueDay', state.clock.day);
        if (!Number.isSafeInteger(dueDay) || dueDay < 1 || dueDay > 365) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { dueDay },
          };
        }
        const next = scheduleSafetyInspection(
          state,
          dueDay,
          state.clock.yearIndex,
        );
        if (next === state) {
          const existing = state.scheduled.find(
            (item) =>
              item.kind === 'safety_inspection' &&
              (item.dueYearIndex ?? state.clock.yearIndex) ===
                state.clock.yearIndex,
          );
          return {
            state,
            code: 'OK',
            data: {
              itemId:
                existing?.id ??
                `SAFETY-INSPECT-${state.clock.yearIndex}-${dueDay}`,
              booked: false,
              costCents: 0,
            },
          };
        }
        if (state.finance.cashCents < SAFETY_INSPECTION_COST_CENTS) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: SAFETY_INSPECTION_COST_CENTS,
            },
          };
        }
        const ledger = postLedgerEntry(
          next.ledger,
          state.clock,
          `Worker safety inspection booked (day ${dueDay})`,
          [
            {
              accountId: 'insurance',
              direction: 'debit',
              amountCents: SAFETY_INSPECTION_COST_CENTS,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: SAFETY_INSPECTION_COST_CENTS,
            },
          ],
        );
        return {
          state: {
            ...next,
            ledger,
            finance: {
              ...next.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            itemId: `SAFETY-INSPECT-${state.clock.yearIndex}-${dueDay}`,
            booked: true,
            costCents: SAFETY_INSPECTION_COST_CENTS,
          },
        };
      },
    },
  },
  {
    order: 49.87,
    tool: {
      name: 'complete_safety_inspection',
      domain: 'labor',
      action: 'complete_safety_inspection',
      phase: 'M/A/E',
      description:
        'Complete a booked worker safety inspection by its schedule item id. Repeating a completion for the same crop year is a no-op, never a second notice or charge.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const itemId = stringArgAny(input, 'itemId', 'item_id');
        if (itemId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'itemId', reason: 'required' },
          };
        }
        const yearIndex = state.clock.yearIndex;
        const marker = safetyInspectionMarker(yearIndex);
        const already = (state.programsState?.applications ?? []).includes(
          marker,
        );
        try {
          const next = completeSafetyInspection(state, itemId, yearIndex);
          return {
            state: next,
            code: 'OK',
            data: {
              itemId,
              completed: !already,
              alreadyRegistered: already,
              marker,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'NOT_FOUND',
            data: { itemId, message: errorMessage(error) },
          };
        }
      },
    },
  },
  // Training tools live in `labor-training.ts` (file-size gate split).
  ...laborTrainingToolEntries,
];
