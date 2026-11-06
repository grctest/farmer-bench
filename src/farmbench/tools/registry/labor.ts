/** Defines agent tools for hiring, scheduling, and managing farm workers. */
import type { WorkerState } from '../../engine/labor.ts';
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
      description: 'Hire a worker.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const worker: WorkerState = {
          id:
            stringArg(input, 'workerId') ||
            `W-${(state.labour?.workers.length ?? 0) + 1}`,
          role: stringArg(input, 'role') || 'operator',
          skill: numberArg(input, 'skill', 1),
          hourlyWageCents: numberArg(input, 'hourlyWageCents', 2000),
          shiftHours: numberArg(input, 'shiftHours', 8),
          fatigue: 0,
          payAccruedCents: 0,
          employed: true,
        };
        const labour = {
          workers: [...(state.labour?.workers ?? []), worker],
          wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
        };
        return {
          state: { ...state, labour },
          code: 'OK',
          data: worker,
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
];
