/** Agent tool for standing rosters, specialties, authority and exams. */
// @lat: [[machinery-labor#Worker skill, authority, and standing rosters]]
import { isCareTask } from '../../engine/care.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  advanceStandingDuties,
  attemptCertification,
  isWorkerSpecialtyId,
  runDutyRound,
  setSpendLimit,
  setStandingDuty,
  setWorkerSpecialty,
  standingDutiesFor,
  standingDutyAlerts,
  WORKER_SPECIALTIES,
  withinSpendAuthority,
  workerSkillFactor,
} from '../../engine/workforce.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

export { advanceStandingDuties, withinSpendAuthority, workerSkillFactor };

/** Single entry point for the workforce-depth domain. */
export const workforceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 98.1,
    tool: {
      name: 'manage_workforce',
      domain: 'labor',
      action: 'manage_workforce',
      phase: 'M/A/E',
      description:
        'Workforce depth: book a standing care duty with a rotation, complete a manual round, read roster gaps, set a foreman spending limit, assign a production specialty, or pay for a seeded certification exam.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: { seed?: string },
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        switch (action) {
          case 'roster': {
            const task = stringArgAny(input, 'task', 'chore', 'duty');
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const rawAssignees = input['assignees'];
            const assignees = Array.isArray(rawAssignees)
              ? rawAssignees.map((item) => String(item))
              : [stringArgAny(input, 'workerId', 'worker_id')];
            const intervalDays = numberArg(input, 'intervalDays', 1);
            if (!isCareTask(task)) {
              return { state, code: 'VALIDATION_ERROR', data: { task } };
            }
            const result = setStandingDuty(
              state,
              task,
              assignees,
              intervalDays,
              state.clock,
              herdId.length === 0 ? undefined : herdId,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id, assignees },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { task, herdId },
                };
          }
          case 'run_round': {
            const dutyId = stringArgAny(input, 'dutyId', 'duty_id');
            const workerId = stringArgAny(input, 'workerId', 'worker_id');
            const result = runDutyRound(state, dutyId, workerId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { dutyId, workerId },
                };
          }
          case 'gaps': {
            const roster = standingDutiesFor(state);
            return {
              state,
              code: 'OK' as const,
              data: {
                duties: (roster?.duties ?? []).map((duty) => ({
                  id: duty.id,
                  task: duty.task,
                  assignees: [...duty.assignees],
                  intervalDays: duty.intervalDays,
                  lastDoneDay: duty.lastDoneDay,
                })),
                completions: roster?.completions.length ?? 0,
                overdue: standingDutyAlerts(state).map((alert) => alert.id),
              },
            };
          }
          case 'spend_limit': {
            const workerId = stringArgAny(input, 'workerId', 'worker_id');
            const limitCents = numberArg(input, 'limitCents', -1);
            const result = setSpendLimit(state, workerId, limitCents);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { workerId, limitCents },
                }
              : { state: result.state, code: result.code, data: { workerId } };
          }
          case 'specialty': {
            const workerId = stringArgAny(input, 'workerId', 'worker_id');
            const specialty = stringArgAny(input, 'specialty');
            const result = setWorkerSpecialty(state, workerId, specialty);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    workerId,
                    specialty,
                    minSkill: isWorkerSpecialtyId(specialty)
                      ? WORKER_SPECIALTIES[specialty].minSkill
                      : null,
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { workerId, specialty },
                };
          }
          case 'certify': {
            const workerId = stringArgAny(input, 'workerId', 'worker_id');
            const certification = stringArgAny(input, 'certification', 'cert');
            const result = attemptCertification(
              state,
              workerId,
              certification,
              state.clock,
              seed,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { workerId, certification },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { workerId, certification },
                };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
