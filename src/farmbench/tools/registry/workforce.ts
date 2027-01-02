/** Agent tool for standing rosters, specialties, authority and exams. */
import { externalLaborAllowed } from '../../engine/labour-management.ts';
import { operatorQualifiedForOperation } from '../../engine/scheduler/index.ts';
import { WORK_ORDER_OPERATIONS } from '../../engine/scheduler/work-orders.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  advanceStandingDuties,
  attemptCertification,
  isStandingDutyTask,
  isWorkerSpecialtyId,
  runDutyRound,
  STANDING_DUTY_TASKS,
  setMachineryStandingDuty,
  setSpendLimit,
  setSprayStandingDuty,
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
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';
import { laborToolEntries } from './labor.ts';

// @lat: [[machinery-labor#Machinery, labor, and stores#Worker skill, authority, and standing rosters#Worker skill, specialties, and authority]]
export { advanceStandingDuties, withinSpendAuthority, workerSkillFactor };

/** Single entry point for the workforce-depth domain. */
export const workforceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 98.1,
    tool: {
      name: 'manage_workforce',
      domain: 'labor',
      action: 'manage_workforce',
      actions: [
        'hire',
        'roster',
        'spray_duty',
        'field_duty',
        'run_round',
        'gaps',
        'spend_limit',
        'specialty',
        'status',
        'certify',
      ],
      phase: 'M/A/E',
      description:
        'Workforce depth: hire a hand (optionally with a production specialty in the same action — use specialty spray_hand for crop protection or machine_operator for field and harvest machinery), book a standing care duty with a rotation (pass herd_id for a real care-ledger effect; without herd_id it is a labour reservation only), book a spray standing duty (action=spray_duty) that reserves certified spray hands, book a machinery field duty (action=field_duty) that rosters a machine_operator on a day cadence with the same attendance roll and day-scoped hours, complete a manual round, read roster gaps, set or clear a worker spending limit (action=spend_limit with limit_cents, or clear=true to remove it), assign a production specialty, read a worker status, or pay for a seeded certification exam.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: ToolInvocationContext,
      ): ToolInvocationResult => {
        const input = asRecord(args);
        const action = stringArgAny(input, 'action', 'verb');
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        switch (action) {
          case 'hire': {
            if (!externalLaborAllowed(state)) {
              return {
                state,
                code: 'EXTERNAL_LABOR_DISABLED',
                data: {
                  tool: 'manage_workforce',
                  action,
                  reason: 'EXTERNAL_LABOR_DISABLED',
                },
              };
            }
            // Reuse the priced hire handler so both entry points share the
            // market draw, wage band, ledger posting and seam writes. An
            // optional specialty makes this a single-action hire-to-role flow.
            const hireEntry = laborToolEntries.find(
              (entry) => entry.tool.name === 'hire_worker',
            );
            if (hireEntry === undefined) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { action, reason: 'hire_worker is not registered' },
              };
            }
            const hired = hireEntry.tool.invoke(state, args, context);
            if (hired.code !== 'OK') return hired;
            const specialty = stringArgAny(input, 'specialty');
            if (specialty.length === 0) return hired;
            const hiredData = asRecord(hired.data);
            const workerId =
              stringArgAny(input, 'workerId', 'worker_id') ||
              (typeof hiredData['id'] === 'string' ? hiredData['id'] : '');
            const assigned = setWorkerSpecialty(
              hired.state,
              workerId,
              specialty,
            );
            return assigned.ok
              ? {
                  state: assigned.state,
                  code: 'OK' as const,
                  data: { ...hiredData, specialty },
                }
              : {
                  // A rejected combined hire+specialty must not leave the
                  // worker or its cash charge behind: return the pre-hire state.
                  state,
                  code: assigned.code,
                  data: { workerId, specialty },
                };
          }
          case 'roster': {
            const task = stringArgAny(input, 'task', 'chore', 'duty');
            const herdId = stringArgAny(input, 'herdId', 'herd_id');
            const rawAssignees = input['assignees'];
            const assignees = Array.isArray(rawAssignees)
              ? rawAssignees.map((item) => String(item))
              : [stringArgAny(input, 'workerId', 'worker_id')];
            const intervalDays = numberArg(input, 'intervalDays', 1);
            if (!isStandingDutyTask(task)) {
              return {
                state,
                code: 'VALIDATION_ERROR',
                data: { task, allowedTasks: STANDING_DUTY_TASKS },
              };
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
                  data: {
                    id: result.data.id,
                    assignees,
                    careScope: result.data.careScope ?? 'herd',
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    task,
                    herdId,
                    ...(result.data?.enablingTool === undefined
                      ? {}
                      : { enablingTool: result.data.enablingTool }),
                  },
                };
          }
          case 'spray_duty': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const rawAssignees = input['assignees'];
            const assignees = Array.isArray(rawAssignees)
              ? rawAssignees.map((item) => String(item))
              : [stringArgAny(input, 'workerId', 'worker_id')];
            const intervalDays = numberArg(input, 'intervalDays', 1);
            const result = setSprayStandingDuty(
              state,
              assignees,
              intervalDays,
              state.clock,
              fieldId.length === 0 ? undefined : fieldId,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id, assignees, intervalDays },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    fieldId,
                    assignees,
                    ...(result.data?.enablingTool === undefined
                      ? {}
                      : { enablingTool: result.data.enablingTool }),
                  },
                };
          }
          case 'field_duty': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const rawAssignees = input['assignees'];
            const assignees = Array.isArray(rawAssignees)
              ? rawAssignees.map((item) => String(item))
              : [stringArgAny(input, 'workerId', 'worker_id')];
            const intervalDays = numberArg(input, 'intervalDays', 1);
            const result = setMachineryStandingDuty(
              state,
              assignees,
              intervalDays,
              state.clock,
              fieldId.length === 0 ? undefined : fieldId,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: { id: result.data.id, assignees, intervalDays },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    fieldId,
                    assignees,
                    ...(result.data?.enablingTool === undefined
                      ? {}
                      : { enablingTool: result.data.enablingTool }),
                  },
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
                  data: {
                    id: result.data.id,
                    careScope: result.data.careScope ?? 'herd',
                  },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: {
                    dutyId,
                    workerId,
                    ...(result.data?.enablingTool === undefined
                      ? {}
                      : { enablingTool: result.data.enablingTool }),
                  },
                };
          }
          case 'gaps': {
            const roster = standingDutiesFor(state);
            const sprayRoster = state.extendedSystems?.sprayStandingDuties;
            const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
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
                // Spray rosters publish their publishable field and due state
                // so a starved spray duty is visible in the same readout.
                sprayDuties: (sprayRoster?.duties ?? []).map((duty) => ({
                  id: duty.id,
                  fieldId: duty.fieldId ?? null,
                  assignees: [...duty.assignees],
                  intervalDays: duty.intervalDays,
                  lastDoneDay: duty.lastDoneDay,
                  due:
                    nowOrdinal -
                      (duty.lastDoneYearIndex * 365 + duty.lastDoneDay) >=
                    duty.intervalDays,
                })),
                sprayCompletions: (sprayRoster?.completions ?? []).length,
              },
            };
          }
          case 'spend_limit': {
            const workerId = stringArgAny(input, 'workerId', 'worker_id');
            const rawLimit =
              input['limitCents'] !== undefined
                ? input['limitCents']
                : input['limit_cents'];
            const clearRequested =
              input['clear'] === true ||
              input['clearSpendLimit'] === true ||
              input['clear_spend_limit'] === true;
            const hasLimit = rawLimit !== undefined && rawLimit !== null;
            const limitCents = !hasLimit
              ? null
              : typeof rawLimit === 'number' && Number.isFinite(rawLimit)
                ? rawLimit
                : -1;
            const result = setSpendLimit(
              state,
              workerId,
              clearRequested ? null : limitCents,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: {
                    workerId,
                    limitCents: clearRequested || !hasLimit ? null : limitCents,
                    cleared: clearRequested || !hasLimit,
                  },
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
          case 'status': {
            const workerId = stringArgAny(input, 'workerId', 'worker_id');
            const worker = state.labour?.workers.find(
              (candidate) => candidate.id === workerId,
            );
            if (worker === undefined) {
              return { state, code: 'UNKNOWN_WORKER', data: { workerId } };
            }
            const seam = state.workerSeams?.find(
              (entry) => entry.workerId === workerId,
            );
            const specialty = seam?.specialty;
            return {
              state,
              code: 'OK' as const,
              data: {
                workerId,
                specialty: specialty ?? null,
                minSkill:
                  specialty !== undefined && isWorkerSpecialtyId(specialty)
                    ? WORKER_SPECIALTIES[specialty].minSkill
                    : null,
                skill: worker.skill,
                certAttempts: seam?.certAttempts ?? 0,
                fatigue: worker.fatigue,
                hireDay: worker.hiredDay ?? null,
                hourlyWageCents: worker.hourlyWageCents,
                shiftHours: worker.shiftHours,
                certifications: [...(worker.certifications ?? [])],
                spendLimitCents: seam?.spendLimitCents ?? null,
                qualifiedOperations: WORK_ORDER_OPERATIONS.filter((operation) =>
                  operatorQualifiedForOperation(state, workerId, operation),
                ),
              },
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
                  data: { workerId, certification, ...result.data },
                }
              : {
                  state: result.state,
                  code: result.code,
                  data: { workerId, certification, ...result.data },
                };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
