/** Defines agent tools for hiring, scheduling, and managing farm workers. */

import type { WorkerState } from '../../engine/labor.ts';
import { post } from '../../engine/ledger.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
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
        const workers = (state.labour?.workers ?? []).map((worker) =>
          worker.id === workerId
            ? {
                ...worker,
                shiftHours: numberArg(input, 'shiftHours', worker.shiftHours),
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
];
