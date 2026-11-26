/** Defines agent tools for hiring, scheduling, and managing farm workers. */
import { errorMessage } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';

import { recordCertificationPractice } from '../../engine/certifications.ts';
import {
  canSupervise,
  foremanCanAssign,
  ORG_OWNER_ID,
} from '../../engine/delegation.ts';
import type { WorkerState } from '../../engine/labor.ts';
import { ppeStatus } from '../../engine/labour-compliance.ts';
import {
  applyCertificationInspection,
  compileInspectionPacket,
  crewStrategyHint,
  externalLaborAllowed,
  HIRE_MARKET_BASE_COST_CENTS,
  hireMarketCandidate,
  hireMarketPoolSize,
  hireSurgeMultiplier,
  hiringCostCents,
  isPeakHirePhase,
  NIGHT_EMERGENCY_HOURS,
  NIGHT_EMERGENCY_KINDS,
  type NightEmergencyKind,
  resolveNightEmergency,
  setLabourReserve,
} from '../../engine/labour-management.ts';
import {
  onboardingRampDays,
  onboardingRampDaysRemaining,
} from '../../engine/labour-ramp.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { resolveOwnerExposure } from '../../engine/owner-exposure.ts';
import {
  completeSafetyInspection,
  SAFETY_INSPECTION_COST_CENTS,
  safetyInspectionMarker,
  scheduleSafetyInspection,
} from '../../engine/safety.ts';
import { workerStrainExposure } from '../../engine/safety-system.ts';
import {
  appendInstructionAudit,
  appendTaskAssignment,
  bonusEffect,
  isTaskKind,
  nextAuditId,
  nextTaskId,
  noShowProbFor,
  onboardingPhaseForDay,
  planChore,
  raiseEffect,
  reliabilityScoreFor,
  unattendedLossCoverFactor,
  upsertWorkerSeam,
} from '../../engine/task-assignments.ts';
import { dailyWeather } from '../../engine/weather.ts';
import {
  isOwnerUnavailable,
  ownerRecoveryGuidance,
} from '../../engine/wellbeing-system.ts';
import { workerPerformanceReport } from '../../engine/worker-performance.ts';
import {
  CERT_EXAM_IDS,
  crewHoursAfterReserve,
  reserveHoursForState,
  workerSkillFactor,
} from '../../engine/workforce.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { laborTrainingToolEntries } from './labor-training.ts';

/** Short-notice hiring premium while the owner is unavailable. */
export const URGENCY_HIRE_PREMIUM_CENTS = 5_000;

/** Clamps a morale value to its published 0..100 band. */
function clampMorale(morale: number): number {
  return Math.max(0, Math.min(100, Math.round(morale)));
}

// @lat: [[tool-catalog#Tool catalog#Machinery and labor]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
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
        'Hire a worker (role operator/field/livestock/logistics/foreman — foremen supervise hands and may review delegated work; skill 0.3-2.0, or draw a seeded market candidate with index and no explicit skill; wage within catalog bands; optional certifications like sprayer_applicator, cdl, equipment_training). $50 hiring cost, 14-day onboarding ramp for skill<0.8.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const existing = state.labour?.workers ?? [];
        if (existing.filter((worker) => worker.employed).length >= 10) {
          return { state, code: 'HEADCOUNT_EXCEEDED', data: { max: 10 } };
        }
        const role = stringArg(input, 'role') || 'operator';
        const validRoles = [
          'operator',
          'field',
          'livestock',
          'logistics',
          'foreman',
        ];
        if (!validRoles.includes(role)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { role, validRoles },
          };
        }
        // Hire-market depth is seeded by the run and the crop-year week. A
        // caller may name a pool slot with `index`; when no explicit skill is
        // declared the candidate's quality binds instead of a perfect hire.
        const clockDerivedSeasonPhase = onboardingPhaseForDay(state.clock.day);
        const requestedSeasonPhase =
          stringArg(input, 'seasonPhase') || stringArg(input, 'season_phase');
        const seasonPhase = requestedSeasonPhase || clockDerivedSeasonPhase;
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
        const requestedIndex = numberArg(input, 'index', Number.NaN);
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
        const skill =
          marketCandidate !== undefined && input['skill'] === undefined
            ? marketCandidate.skill
            : numberArg(input, 'skill', 1);
        if (!Number.isFinite(skill) || skill < 0.3 || skill > 2) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { skill, range: [0.3, 2] },
          };
        }
        const wage = numberArg(
          input,
          'hourlyWageCents',
          numberArg(input, 'hourly_wage_cents', 2000),
        );
        // Validate against the widest catalog band (1500-3200) when catalog is present.
        const bands = context?.catalog?.labour?.wage_bands;
        if (bands !== undefined) {
          const min = Math.min(...bands.map((band) => band.min_cents_per_hour));
          const max = Math.max(...bands.map((band) => band.max_cents_per_hour));
          if (!Number.isSafeInteger(wage) || wage < min || wage > max) {
            return {
              state,
              code: 'WAGE_OUT_OF_BAND',
              data: { wage, min, max },
            };
          }
        } else if (!Number.isSafeInteger(wage) || wage <= 0 || wage > 10000) {
          return { state, code: 'VALIDATION_ERROR', data: { wage } };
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
        const rawCerts = input['certifications'] ?? input['certs'];
        const certifications: string[] = Array.isArray(rawCerts)
          ? rawCerts.filter((c): c is string => typeof c === 'string')
          : [];
        // Credentials declared at hire must come from the seeded exam
        // vocabulary; a caller cannot invent an arbitrary certification.
        if (
          certifications.some(
            (cert) => !(CERT_EXAM_IDS as readonly string[]).includes(cert),
          )
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'certifications',
              validCertifications: [...CERT_EXAM_IDS],
              enablingTool: 'manage_workforce',
            },
          };
        }
        // Reliability pricing: cheap-but-unreliable hires name their odds up
        // front; the seam records them instead of hiding them in morale.
        const reliabilityScore =
          marketCandidate !== undefined &&
          input['reliabilityScore'] === undefined &&
          input['reliability_score'] === undefined
            ? marketCandidate.reliabilityScore
            : numberArg(
                input,
                'reliabilityScore',
                numberArg(input, 'reliability_score', 0.85),
              );
        if (
          !Number.isFinite(reliabilityScore) ||
          reliabilityScore < 0.6 ||
          reliabilityScore > 0.98
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reliabilityScore, range: [0.6, 0.98] },
          };
        }
        const noShowRaw =
          input['noShowProb'] ?? input['no_show_prob'] ?? 1 - reliabilityScore;
        const noShowProb =
          typeof noShowRaw === 'number' ? noShowRaw : 1 - reliabilityScore;
        if (
          !Number.isFinite(noShowProb) ||
          noShowProb < 0 ||
          noShowProb > 0.4
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { noShowProb, range: [0, 0.4] },
          };
        }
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
        const cdlExemptMiles = numberArg(
          input,
          'cdlExemptMiles',
          numberArg(input, 'cdl_exempt_miles', Number.NaN),
        );
        if (
          Number.isFinite(cdlExemptMiles) &&
          (cdlExemptMiles < 0 || cdlExemptMiles > 1000)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'cdlExemptMiles' },
          };
        }
        // T11 crunch hiring: the season phase selects the surge band
        // (planting/harvest/calving); anything else prices off peak so
        // existing calls keep the $50 base exactly.
        const surgeMultiplier = hireSurgeMultiplier(seasonPhase);
        // Short-notice cover while the owner is out costs a premium. This is
        // the priced workaround that makes an owner injury survivable but
        // expensive; it is zero for the normal path.
        const urgencyPremiumCents = isOwnerUnavailable(
          state.extendedSystems?.ownerInjury,
          state.extendedSystems?.ownerLifecycle,
        )
          ? URGENCY_HIRE_PREMIUM_CENTS
          : 0;
        const HIRING_COST_CENTS =
          hiringCostCents(seasonPhase, reliabilityScore) + urgencyPremiumCents;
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
            data: { requiredCents: HIRING_COST_CENTS },
          };
        }
        const worker: WorkerState = {
          id: stringArg(input, 'workerId') || `W-${existing.length + 1}`,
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
          workers: [...existing, worker],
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
            ...(Number.isFinite(cdlExemptMiles) ? { cdlExemptMiles } : {}),
          },
        );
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
        return {
          state: {
            ...seamState,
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
          },
          code: 'OK',
          data: {
            ...worker,
            hiringCostCents: HIRING_COST_CENTS,
            urgencyPremiumCents,
            hiringBaseCents: HIRE_MARKET_BASE_COST_CENTS,
            seasonPhase,
            clockDerivedSeasonPhase,
            ...(requestedSeasonPhase.length > 0 &&
            requestedSeasonPhase !== clockDerivedSeasonPhase
              ? { ignoredArgs: { seasonPhase: requestedSeasonPhase } }
              : {}),
            surgeMultiplier,
            marketPoolSize,
            ...(marketIndex === undefined
              ? {}
              : {
                  marketIndex,
                  marketSkill: marketCandidate?.skill,
                  marketReliabilityScore: marketCandidate?.reliabilityScore,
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
            ...(escalationContact.length === 0 ? {} : { escalationContact }),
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
        'Promote an employed hand to foreman so canSupervise accepts them as a manager. Foremen can take direct reports with assign_report and review delegated tasks; assign_report to an ordinary hand returns MANAGER_NOT_FOREMAN. Requires an already employed hand. Delegation tools (assign_report, delegate_work_order, verify_task) stay hidden until the first hire via hire_worker.',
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
        const workers = (state.labour?.workers ?? []).map((candidate) =>
          candidate.id === workerId
            ? { ...candidate, role: 'foreman' }
            : candidate,
        );
        return {
          state: {
            ...state,
            labour: {
              workers,
              wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
            },
          },
          code: 'OK',
          data: {
            workerId,
            role: 'foreman',
            canSupervise: true,
            enablingTool: 'assign_report',
          },
        };
      },
    },
  },
  {
    order: 47.1,
    tool: {
      name: 'rest_until_fit',
      domain: 'labor',
      action: 'rest_until_fit',
      phase: 'M/A/E',
      available: (state) =>
        isOwnerUnavailable(
          state.extendedSystems?.ownerInjury,
          state.extendedSystems?.ownerLifecycle,
        ),
      description:
        'Recover from an owner injury without hiring anyone: rests through the published recovery nights using the normal night cascade while owner-operated work orders stay paused, and wakes when the owner is fit again (or when a critical alert or the run horizon intervenes). Available only while the owner is unavailable.',
      invoke: (state) => {
        const guidance = ownerRecoveryGuidance(state);
        return {
          state,
          code: 'OK',
          data: {
            ...guidance,
            message: `Resting until owner recovery (${guidance.owner.recoveryDaysRemaining} nights remaining)`,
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
        const clockDerivedSeasonPhase = onboardingPhaseForDay(state.clock.day);
        const requestedSeasonPhase =
          stringArg(input, 'seasonPhase') || stringArg(input, 'season_phase');
        const seasonPhase = requestedSeasonPhase || clockDerivedSeasonPhase;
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
        const candidates = Array.from({ length: poolSize }, (_, index) => ({
          index,
          ...hireMarketCandidate(marketSeed, seasonPhase, weekIndex, index),
        }));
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
        'Set a worker schedule. Accepts an optional escalationContact (night-stock call number) stored on the worker reliability seam.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId = stringArg(input, 'workerId');
        const timeOff = numberArg(input, 'timeOffDays', 0);
        const housing = stringArg(input, 'housing');
        const escalationContact =
          stringArg(input, 'escalationContact') ||
          stringArg(input, 'escalation_contact');
        if (!Number.isSafeInteger(timeOff) || timeOff < 0 || timeOff > 60) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { timeOffDays: timeOff },
          };
        }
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
        const workers = (state.labour?.workers ?? []).map((worker) =>
          worker.id === workerId
            ? {
                ...worker,
                shiftHours: numberArg(input, 'shiftHours', worker.shiftHours),
                ...(timeOff > 0 ? { timeOffDays: timeOff } : {}),
                ...(housing === ''
                  ? {}
                  : { housing: housing as 'provided' | 'none' }),
              }
            : worker,
        );
        const withContact =
          escalationContact.length === 0
            ? {
                ...state,
                labour: {
                  workers,
                  wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
                },
              }
            : upsertWorkerSeam(
                {
                  ...state,
                  labour: {
                    workers,
                    wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
                  },
                },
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
        const workers = (state.labour?.workers ?? []).map(
          (worker, workerIndex) =>
            workerIndex === index ? { ...worker, employed: false } : worker,
        );
        return {
          state: {
            ...state,
            labour: {
              workers,
              wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
            },
          },
          code: 'OK',
          data: { workerId, employed: false },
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
      available: (state) =>
        externalLaborAllowed(state) &&
        (state.labour?.workers.some((worker) => worker.employed) ?? false),
      description:
        'Assign a one-off chore (night_check, lambing_watch, scouting_transect, water_round, water_rounds, records_filing, parts_run, forage_cut_check, feeding_assist, spray_guard, harvest_support, fence_patrol, ditch_mowing, lane_culvert_check) with worker, duration, target and stop rule. Binds real hours, fatigue and pay; vague instructions cost 1.5x hours and unsupervised night stock work fails closed. A foreman may re-delegate only allowlisted chores (water_round, water_rounds, records_filing, parts_run, forage_cut_check, feeding_assist, fence_patrol, ditch_mowing, lane_culvert_check); other chores need the owner (FOREMAN_NOT_AUTHORISED). Available only after the first hire.',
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
                'spray_guard',
                'harvest_support',
                'fence_patrol',
                'ditch_mowing',
                'lane_culvert_check',
              ],
            },
          };
        }
        const workerId =
          stringArg(input, 'workerId') ||
          stringArg(input, 'worker_id') ||
          stringArg(input, 'operatorId');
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
        if (worker.fatigue >= 90) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: { workerId, fatigue: worker.fatigue },
          };
        }
        if (worker.injury !== undefined) {
          return {
            state,
            code: 'OPERATOR_EXHAUSTED',
            data: { workerId, reason: 'worker is injured' },
          };
        }
        const managerId =
          stringArgAny(input, 'managerId', 'manager_id') || ORG_OWNER_ID;
        if (managerId !== ORG_OWNER_ID && !canSupervise(state, managerId)) {
          return { state, code: 'MANAGER_NOT_FOREMAN', data: { managerId } };
        }
        if (managerId !== ORG_OWNER_ID && !foremanCanAssign(kind)) {
          return {
            state,
            code: 'FOREMAN_NOT_AUTHORISED',
            data: { managerId, kind },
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
        const plan = planned.plan;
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
        if (kind === 'night_check' || kind === 'lambing_watch') {
          const guarded =
            plan.instructionQuality === 'specific' &&
            (contactArg.length > 0 || worker.skill >= 0.8);
          next = resolveOwnerExposure(
            next,
            {
              id: `EXPOSURE-NIGHT-${taskId}`,
              kind: 'night_work',
              guarded,
              sourceId: taskId,
            },
            state.clock,
          );
        }
        const updatedWorker: WorkerState = {
          ...worker,
          fatigue: Math.min(
            100,
            worker.fatigue +
              plan.fatigueGain +
              (plan.attendance === 'late' ? 1 : 0),
          ),
          payAccruedCents: worker.payAccruedCents + plan.payCents,
          morale: clampMorale((worker.morale ?? 75) + plan.moraleDelta),
        };
        next = {
          ...next,
          labour: {
            workers: (next.labour?.workers ?? []).map((candidate) =>
              candidate.id === worker.id ? updatedWorker : candidate,
            ),
            wagesPayableCents: next.labour?.wagesPayableCents ?? 0,
          },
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
        // vague-order tracing and the inspection packet share one trail.
        let filedApplicationId: string | undefined;
        const filingTarget =
          stringArg(input, 'targetId') ||
          stringArg(input, 'target_id') ||
          stringArg(input, 'herdId') ||
          stringArg(input, 'fieldId');
        if (
          kind === 'records_filing' &&
          plan.attendance !== 'no_show' &&
          filingTarget.length > 0 &&
          (next.extendedSystems?.certifications?.applications ?? []).some(
            (application) => application.id === filingTarget,
          )
        ) {
          try {
            const certifications = recordCertificationPractice(
              next.extendedSystems?.certifications,
              filingTarget,
            );
            next = {
              ...next,
              extendedSystems: { ...next.extendedSystems, certifications },
            };
            filedApplicationId = filingTarget;
          } catch {
            filedApplicationId = undefined;
          }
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
            workQuality: plan.workQuality,
            ...(supervisorId === undefined ? {} : { supervisorId }),
            onboarding: plan.onboarding,
            auditId,
            reliabilityScore: reliabilityScoreFor(state, worker.id),
            noShowProb: noShowProbFor(state, worker.id),
            ...(filedApplicationId === undefined ? {} : { filedApplicationId }),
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
            data: { requiredCents: reserve.bondCents },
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
        'Resolve a night emergency (night_calving, burst_pipe, cooler_failure) against the tick-level reserve. Covered emergencies post overtime from the bond; uncovered ones cost stock, dumped product or a repair bill.',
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
        const wageCentsPerHour = numberArg(
          input,
          'wageCentsPerHour',
          numberArg(input, 'wage_cents_per_hour', 2000),
        );
        if (!Number.isSafeInteger(wageCentsPerHour) || wageCentsPerHour <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { wageCentsPerHour },
          };
        }
        const hoursNeeded = numberArg(
          input,
          'hoursNeeded',
          numberArg(input, 'hours_needed', NIGHT_EMERGENCY_HOURS[emergency]),
        );
        if (!Number.isFinite(hoursNeeded) || hoursNeeded <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { hoursNeeded },
          };
        }
        const herdId =
          stringArg(input, 'herdId') || stringArg(input, 'herd_id');
        const outcome = resolveNightEmergency({
          kind: emergency,
          hoursNeeded,
          wageCentsPerHour,
          onCallHead: state.labourReserve?.onCallHead,
          bondCents: state.labourReserve?.bondCents,
        });
        const priorOnCallHead = state.labourReserve?.onCallHead;
        const reserve = {
          ...(priorOnCallHead === undefined
            ? {}
            : { onCallHead: priorOnCallHead }),
          bondCents: outcome.bondAfterCents,
          lastDrawYearIndex: state.clock.yearIndex,
          lastDrawDay: state.clock.day,
        };
        if (outcome.covered) {
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Night emergency ${emergency} covered by reserve`,
            [
              {
                accountId: 'labor',
                direction: 'debit',
                amountCents: outcome.costCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: outcome.costCents,
              },
            ],
          );
          return {
            state: {
              ...state,
              labourReserve: reserve,
              ledger,
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
              notices: [
                ...state.notices,
                {
                  id: `NOTICE-EMERGENCY-${state.clock.yearIndex}-${state.clock.day}-${emergency}`,
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                  phase: state.clock.phase,
                  code: 'NIGHT_EMERGENCY_COVERED',
                  message: outcome.note,
                },
              ],
            },
            code: 'OK',
            data: {
              kind: emergency,
              covered: true,
              costCents: outcome.costCents,
              bondAfterCents: outcome.bondAfterCents,
            },
          };
        }
        // Uncovered: the emergency costs stock or product within the tick.
        // Provisional task-cover odds: same-day night/lambing cover
        // halves unattended night-calving loss; logged in the response.
        const lossCoverFactor =
          emergency === 'night_calving'
            ? unattendedLossCoverFactor(
                state,
                state.clock.yearIndex,
                state.clock.day,
              )
            : 1;
        const coveredStockLostHead =
          emergency === 'night_calving'
            ? Math.floor(outcome.stockLostHead * lossCoverFactor)
            : outcome.stockLostHead;
        let next = {
          ...state,
          labourReserve: reserve,
          notices: [
            ...state.notices,
            {
              id: `NOTICE-EMERGENCY-${state.clock.yearIndex}-${state.clock.day}-${emergency}`,
              day: state.clock.day,
              yearIndex: state.clock.yearIndex,
              phase: state.clock.phase,
              code: 'NIGHT_EMERGENCY_LOSS',
              message: outcome.note,
            },
          ],
        };
        if (emergency === 'night_calving' && outcome.stockLostHead > 0) {
          // Eyes save stock: same-day night/lambing
          // cover halves the unattended-loss odds at this call site only.
          const target =
            (herdId.length > 0
              ? next.livestock.find((herd) => herd.id === herdId)
              : undefined) ?? next.livestock.find((herd) => herd.head > 0);
          if (target !== undefined) {
            const lost = Math.min(coveredStockLostHead, target.head);
            next = {
              ...next,
              livestock: next.livestock.map((herd) =>
                herd.id === target.id
                  ? {
                      ...herd,
                      head: herd.head - lost,
                      valueCents: Math.max(
                        0,
                        target.head <= 0
                          ? herd.valueCents
                          : Math.round(
                              (herd.valueCents * (target.head - lost)) /
                                target.head,
                            ),
                      ),
                    }
                  : herd,
              ),
            };
          }
        }
        if (emergency === 'cooler_failure' && outcome.productLostUnits > 0) {
          next = {
            ...next,
            livestock: next.livestock.map((herd) =>
              herd.speciesId === 'dairy_cow'
                ? { ...herd, productUnits: 0 }
                : herd,
            ),
          };
        }
        if (emergency === 'burst_pipe' && outcome.repairBillCents > 0) {
          const ledger = postLedgerEntry(
            next.ledger,
            next.clock,
            'Burst pipe repair after uncovered night emergency',
            [
              {
                accountId: 'repairs',
                direction: 'debit',
                amountCents: outcome.repairBillCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: outcome.repairBillCents,
              },
            ],
          );
          next = {
            ...next,
            ledger,
            finance: {
              ...next.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
        }
        return {
          state: next,
          code: 'NIGHT_EMERGENCY_LOSS',
          data: {
            kind: emergency,
            covered: false,
            stockLostHead: coveredStockLostHead,
            uncoveredStockLostHead: outcome.stockLostHead,
            taskCoverFactor: lossCoverFactor,
            productLostUnits: outcome.productLostUnits,
            repairBillCents: outcome.repairBillCents,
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
        'Compile the inspection-ready packet from records filings and run the deterministic inspection: filed farms keep their certification premium, unfiled claims suspend and lose it.',
      invoke: (state, args, context) => {
        const definitions =
          context?.catalog?.certifications.certifications ?? [];
        const packet = compileInspectionPacket(state, definitions, state.clock);
        const input = asRecord(args);
        const enforce =
          input['enforceInspection'] === undefined
            ? true
            : input['enforceInspection'] === true;
        if (!enforce) {
          return { state, code: 'OK', data: { ...packet, enforced: false } };
        }
        const inspection = applyCertificationInspection(
          state,
          definitions,
          state.clock,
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
        'Pay a retention bonus and/or grant a raise: cash bonus posts to the ledger now, the raise lifts the wage, and both lift morale so good hands stay through the peak.',
      invoke: (state, args) => {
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
            data: { requiredCents: bonusCents },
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
        const temperatureC = dailyWeather(seed, state.clock.day).tMaxC;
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
            ),
            capacity: {
              crewHours,
              reserveHours,
              schedulableCrewHours: crewHoursAfterReserve(state, crewHours),
            },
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
        'Book a worker safety inspection with a published cash fee. Idempotent per year/day and returns the scheduled item id needed to complete it.',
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
        if (state.finance.cashCents < SAFETY_INSPECTION_COST_CENTS) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: SAFETY_INSPECTION_COST_CENTS },
          };
        }
        const next = scheduleSafetyInspection(
          state,
          dueDay,
          state.clock.yearIndex,
        );
        if (next === state) {
          return {
            state,
            code: 'OK',
            data: {
              itemId: `SAFETY-INSPECT-${state.clock.yearIndex}-${dueDay}`,
              booked: false,
              costCents: 0,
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
