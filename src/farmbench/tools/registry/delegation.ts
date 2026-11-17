/** Agent tools for the supervisor hierarchy and delegated-task lifecycle. */
import {
  assignReport,
  ORG_OWNER_ID,
  orgChart,
  verifyTask,
} from '../../engine/delegation.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Machinery and labor]]
/** Hierarchy and task-lifecycle tool entries. */
export const delegationToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 112,
    tool: {
      name: 'assign_report',
      domain: 'labor',
      action: 'assign_report',
      phase: 'M/A/E',
      description:
        'Place an employed hand under a hired foreman or back under the owner. Managers must be foremen; each manager has a bounded span of control.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId =
          stringArg(input, 'workerId') || stringArg(input, 'worker_id');
        const managerId =
          stringArg(input, 'managerId') ||
          stringArg(input, 'manager_id') ||
          ORG_OWNER_ID;
        const result = assignReport(state, workerId, managerId);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { workerId, managerId },
            }
          : { state, code: result.code, data: { workerId, managerId } };
      },
    },
  },
  {
    order: 113,
    tool: {
      name: 'verify_task',
      domain: 'labor',
      action: 'verify_task',
      phase: 'M/A/E',
      description:
        'Review a delegated lifecycle task as ok or bad. Only the owner or the task foreman may review; critical unreviewed work fails closed at Night.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const taskId =
          stringArg(input, 'taskId') || stringArg(input, 'task_id');
        const outcome = stringArg(input, 'outcome') === 'bad' ? 'bad' : 'ok';
        const reviewerId =
          stringArg(input, 'reviewerId') ||
          stringArg(input, 'reviewer_id') ||
          ORG_OWNER_ID;
        const result = verifyTask(state, taskId, outcome, reviewerId);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { taskId, outcome, reviewerId },
            }
          : { state, code: result.code, data: { taskId } };
      },
    },
  },
  {
    order: 114,
    tool: {
      name: 'get_org_chart',
      domain: 'labor',
      action: 'get_org_chart',
      phase: '*',
      description:
        'Report the standing supervisor tree: owner, foremen, hands, each worker manager and direct reports.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { nodes: orgChart(state) },
      }),
    },
  },
  {
    order: 115,
    tool: {
      name: 'get_task_queue',
      domain: 'labor',
      action: 'get_task_queue',
      phase: '*',
      description:
        'Report delegated task lifecycle state: status, assignedBy, manager, progress and review outcome. One-day legacy tickets are omitted.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const status = stringArg(input, 'status') || undefined;
        const tasks = (state.taskAssignments ?? [])
          .filter(
            (task) =>
              task.status !== undefined &&
              (status === undefined || task.status === status),
          )
          .slice(-50);
        return { state, code: 'OK', data: { tasks } };
      },
    },
  },
];
