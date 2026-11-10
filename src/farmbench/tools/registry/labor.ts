/** Defines agent tools for hiring, scheduling, and managing farm workers. */

import type { WorkerState } from '../../engine/labor.ts';
import {
  MAX_WORKER_SKILL,
  TRAINING_COST_CENTS,
  trainWorker,
} from '../../engine/labour-management.ts';
import { accountBalanceCents, post } from '../../engine/ledger.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

export const laborToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 47,
    tool: {
      name: 'hire_worker',
      domain: 'labor',
      action: 'hire',
      phase: 'M/A/E',
      description:
        'Hire a worker (role operator/field/livestock/logistics; skill 0.3-2.0; wage within catalog bands; optional certifications like sprayer_applicator, cdl, equipment_training). $50 hiring cost, 14-day onboarding ramp for skill<0.8.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const existing = state.labour?.workers ?? [];
        if (existing.filter((w) => w.employed).length >= 10) {
          return { state, code: 'HEADCOUNT_EXCEEDED', data: { max: 10 } };
        }
        const role = stringArg(input, 'role') || 'operator';
        const validRoles = ['operator', 'field', 'livestock', 'logistics'];
        if (!validRoles.includes(role)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { role, validRoles },
          };
        }
        const skill = numberArg(input, 'skill', 1);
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
          const min = Math.min(...bands.map((b) => b.min_cents_per_hour));
          const max = Math.max(...bands.map((b) => b.max_cents_per_hour));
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
        const rawCerts = (input.certifications ?? input.certs) as unknown;
        const certifications: string[] = Array.isArray(rawCerts)
          ? rawCerts.filter((c): c is string => typeof c === 'string')
          : [];
        const HIRING_COST_CENTS = 5000;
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
        if (existing.some((w) => w.id === worker.id)) {
          return { state, code: 'DUPLICATE_WORKER', data: { id: worker.id } };
        }
        const labour = {
          workers: [...existing, worker],
          wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
        };
        const ledger = post(
          state.ledger,
          state.clock,
          `Hire worker ${worker.id}`,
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
            ...state,
            labour,
            ledger,
            m7: {
              ...state.m7,
              labourManagement: {
                ...state.m7?.labourManagement,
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
            onboardingDays: skill >= 0.8 ? 0 : 14,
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
      description: 'Set a worker schedule.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId = stringArg(input, 'workerId');
        const timeOff = numberArg(input, 'timeOffDays', 0);
        const housing = stringArg(input, 'housing');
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
        return {
          state: {
            ...state,
            labour: {
              workers,
              wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
            },
          },
          code: 'OK',
          data: { workerId },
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
          (w) => w.id === workerId,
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
        const workers = (state.labour?.workers ?? []).map((w, i) =>
          i === index ? { ...w, employed: false } : w,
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
    order: 95,
    tool: {
      name: 'train_worker',
      domain: 'labor',
      action: 'train',
      phase: 'M/A/E',
      description:
        'Train a hired worker: $125 cost, +0.1 skill (cap 2.0), and optionally earns a named certification. Competence is earned rather than assumed at hire.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId = stringArgAny(input, 'workerId', 'worker_id');
        const workers = state.labour?.workers ?? [];
        const worker = workers.find((candidate) => candidate.id === workerId);
        if (worker === undefined) {
          return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
        }
        if (!worker.employed) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'worker is not employed' },
          };
        }
        if (worker.skill >= MAX_WORKER_SKILL) {
          return {
            state,
            code: 'SKILL_CAPPED',
            data: { workerId, skill: worker.skill, max: MAX_WORKER_SKILL },
          };
        }
        if (state.finance.cashCents < TRAINING_COST_CENTS) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: TRAINING_COST_CENTS },
          };
        }
        const certification = stringArgAny(input, 'certification', 'cert');
        const trained = trainWorker(worker, {
          ...(certification.length === 0 ? {} : { certification }),
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        });
        const ledger = post(
          state.ledger,
          state.clock,
          `Train worker ${workerId}`,
          [
            {
              accountId: 'professional_fees',
              direction: 'debit',
              amountCents: TRAINING_COST_CENTS,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: TRAINING_COST_CENTS,
            },
          ],
        );
        return {
          state: {
            ...state,
            labour: {
              workers: workers.map((candidate) =>
                candidate.id === workerId ? trained : candidate,
              ),
              wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
            },
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          },
          code: 'OK',
          data: {
            workerId,
            skill: trained.skill,
            certifications: trained.certifications ?? [],
            costCents: TRAINING_COST_CENTS,
          },
        };
      },
    },
  },
];
