/** Tools for preventive herd-health schedules and diagnostics. */
import { ORG_OWNER_ID } from '../../engine/delegation.ts';
import {
  dueHealthTasks,
  healthProgrammeCoverageDetail,
  isHealthTaskKind,
  runHealthDiagnostic,
  scheduleHealthProgramme,
} from '../../engine/herd-health-programme.ts';
import { workerAvailable } from '../../engine/labor.ts';
import { routineOperatorSkill } from '../../engine/routine-husbandry.ts';
import { vaccineEfficacy } from '../../engine/vaccine-efficacy.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[livestock-systems#Livestock systems#Preventive herd health]]
/** Tool entries for the optional preventive-health surface. */
export const herdHealthToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 94.1,
    tool: {
      name: 'schedule_health_programme',
      domain: 'livestock',
      action: 'schedule_health_programme',
      phase: 'M/A/E',
      description:
        'Add or reschedule one preventive-health task (vaccinate, preg_check, lameness_score, fec or scc) on a herd. Scheduling is free; diagnostics are paid and skill-gated.',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const kind = stringArgAny(input, 'kind', 'task');
        if (!isHealthTaskKind(kind)) {
          return { state, code: 'UNKNOWN_TASK', data: { herdId, kind } };
        }
        const pathogen = stringArgAny(input, 'pathogen');
        const result = scheduleHealthProgramme(
          state,
          herdId,
          kind,
          state.clock,
          pathogen.length === 0 ? {} : { pathogen },
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: result.data }
          : { state, code: result.code, data: { herdId, kind } };
      },
    },
  },
  {
    order: 94.2,
    tool: {
      name: 'run_herd_diagnostic',
      domain: 'livestock',
      action: 'run_herd_diagnostic',
      phase: 'M/A/E',
      description:
        'Run one scheduled herd-health diagnostic or vaccination. Charges the veterinary account, requires operator skill, and records a bounded noisy result.',
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const kind = stringArgAny(input, 'kind', 'task');
        if (!isHealthTaskKind(kind)) {
          return { state, code: 'UNKNOWN_TASK', data: { herdId, kind } };
        }
        const operatorId = stringArgAny(input, 'operatorId', 'operator_id');
        const namedWorker =
          operatorId.length > 0 && operatorId !== ORG_OWNER_ID
            ? state.labour?.workers.find((worker) => worker.id === operatorId)
            : undefined;
        if (
          namedWorker !== undefined &&
          (!workerAvailable(namedWorker, namedWorker.shiftHours) ||
            state.workerSeams?.find((seam) => seam.workerId === operatorId)
              ?.specialty !== 'stockperson')
        ) {
          return {
            state,
            code: 'OPERATOR_NOT_QUALIFIED',
            data: {
              operatorId,
              herdId,
              kind,
              enablingTool: 'manage_workforce',
            },
          };
        }
        const skill = routineOperatorSkill(state, operatorId);
        const pathogen = stringArgAny(input, 'pathogen');
        const pathogenIgnored = pathogen.length > 0 && kind !== 'vaccinate';
        const ignoredArgs = [
          ...(input['operatorSkill'] === undefined ? [] : ['operatorSkill']),
          ...(pathogenIgnored ? ['pathogen'] : []),
        ];
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const result = runHealthDiagnostic(
          state,
          herdId,
          kind,
          skill,
          state.clock,
          seed,
          {
            allowEarly: input['allowEarly'] === true,
            ...(pathogen.length === 0 || pathogenIgnored ? {} : { pathogen }),
            ...(namedWorker?.certifications === undefined
              ? {}
              : { certifications: namedWorker.certifications }),
          },
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                ...result.data,
                ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
              },
            }
          : {
              state,
              code: result.code,
              data: {
                herdId,
                kind,
                ...(result.nextDueDay === undefined
                  ? {}
                  : { nextDueDay: result.nextDueDay }),
                ...(result.nextDueYearIndex === undefined
                  ? {}
                  : { nextDueYearIndex: result.nextDueYearIndex }),
                ...(result.nextDueDate === undefined
                  ? {}
                  : { nextDueDate: result.nextDueDate }),
                ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
              },
            };
      },
    },
  },
  {
    order: 94.3,
    tool: {
      name: 'get_herd_health_status',
      domain: 'livestock',
      action: 'get_herd_health_status',
      phase: '*',
      readOnly: true,
      description:
        "Report one herd's scheduled health tasks, results, overdue work and programme coverage. Read-only. Defaults to the first owned herd.",
      available: (state) => state.livestock.length > 0,
      prerequisite: 'livestock',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedHerdId = stringArgAny(input, 'herdId', 'herd_id');
        const herdId = requestedHerdId || state.livestock[0]?.id || '';
        const herd = state.livestock.find((item) => item.id === herdId);
        const tasks = herd?.healthProgramme?.tasks ?? [];
        const vaccinateTask = tasks.find((task) => task.kind === 'vaccinate');
        const coverage =
          herd === undefined
            ? { coveragePct: 0, completedKinds: [], missingKinds: [] }
            : healthProgrammeCoverageDetail(herd, state.clock);
        return {
          state,
          code: 'OK',
          data: {
            herdId,
            // A default must be visible: with several herds, name the choice
            // and the alternatives instead of silently reading the first.
            ...(requestedHerdId.length === 0 && state.livestock.length > 1
              ? {
                  defaultedToFirstHerd: true,
                  herdIds: state.livestock.map((item) => item.id),
                }
              : {}),
            tasks,
            due: dueHealthTasks(state).filter((task) => task.herdId === herdId),
            coveragePct: coverage.coveragePct,
            completedKinds: coverage.completedKinds,
            missingKinds: coverage.missingKinds,
            // The cold-chain signal that gates a vaccination stays visible even
            // when the programme claims 100% coverage.
            vaccineEfficacy: vaccineEfficacy(state),
            ...(vaccinateTask?.result === undefined
              ? {}
              : { vaccineEffective: vaccinateTask.result === 1 }),
          },
        };
      },
    },
  },
];
