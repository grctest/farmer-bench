/** Agent tools for the supervisor hierarchy and delegated-task lifecycle. */
import {
  assignReport,
  delegateWorkOrder,
  delegationView,
  ORG_OWNER_ID,
  orgChart,
  refuseTask,
  reinstructTask,
  reportTaskBlocker,
  requestTaskClarification,
  verifyTask,
} from '../../engine/delegation.ts';
import { externalLaborAllowed } from '../../engine/labour-management.ts';
import { operatorQualifiedForOperation } from '../../engine/scheduler/index.ts';
import { FOUNDATION_BOUNDS } from '../../engine/state/foundation-seams.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Machinery and labor#Delegation and supervision]]
/** Hierarchy and task-lifecycle tool entries. */
export const delegationToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 112,
    tool: {
      name: 'assign_report',
      domain: 'labor',
      action: 'assign_report',
      phase: 'M/A/E',
      available: (state) =>
        state.labour?.workers.some((worker) => worker.employed) ?? false,
      description:
        'Place an employed hand under a hired foreman or back under the owner. Managers must be foremen; each manager has a bounded span of control. Requires a hired worker first (hire_worker); delegation tools stay hidden until then.',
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
          : {
              state,
              code: result.code,
              data: {
                workerId,
                managerId,
                ...(result.code === 'MANAGER_EXHAUSTED'
                  ? { enablingTool: 'set_worker_schedule' }
                  : {}),
              },
            };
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
      available: (state) =>
        state.labour?.workers.some((worker) => worker.employed) ?? false,
      description:
        'Review a delegated lifecycle task or a bound work order (haul, harvest, till, spray, plant, irrigate_run, ...) as ok or bad. The owner may always review; a foreman needs an explicit set_autonomy_policy grant and must be rested. Critical unreviewed work fails closed at Night.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const taskId =
          stringArg(input, 'taskId') || stringArg(input, 'task_id');
        const rawOutcome = stringArg(input, 'outcome');
        if (rawOutcome !== 'ok' && rawOutcome !== 'bad') {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'outcome must be "ok" or "bad"' },
          };
        }
        const outcome = rawOutcome;
        const explicitReviewer =
          stringArg(input, 'reviewerId') ||
          stringArg(input, 'reviewer_id') ||
          undefined;
        // A review is the owner's act unless a reviewer is explicitly named;
        // falling back to the task's manager silently widened authority.
        const reviewerId = explicitReviewer ?? ORG_OWNER_ID;
        const result = verifyTask(state, taskId, outcome, reviewerId);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { taskId, outcome, reviewerId },
            }
          : {
              state,
              code: result.code,
              data: {
                taskId,
                ...(result.code === 'FOREMAN_NOT_AUTHORISED' ||
                result.code === 'AUTONOMY_POLICY_BLOCKED'
                  ? { reviewerId, enablingTool: 'set_autonomy_policy' }
                  : result.code === 'MANAGER_EXHAUSTED'
                    ? { reviewerId, enablingTool: 'set_worker_schedule' }
                    : {}),
              },
            };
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
        'Report the standing supervisor tree: owner, foremen, hands, each worker manager and direct reports. Read-only; assign_report, delegate_work_order and verify_task appear only after the first hire (hire_worker). Foremen may only re-delegate chores on the published allowlist (e.g. ditch_mowing); most critical chores require the owner.',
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
        'Report delegated task lifecycle state: status, assignedBy, manager, progress and review outcome. One-day legacy tickets are omitted. Read-only; the write-side lifecycle tools unlock after the first hire (hire_worker).',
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
        const used = (state.taskAssignments ?? []).length;
        const limit = FOUNDATION_BOUNDS.maxTaskAssignments;
        return {
          state,
          code: 'OK',
          data: {
            tasks,
            supervisors: delegationView(state).supervisors,
            taskLedger: {
              used,
              limit,
              remaining: Math.max(0, limit - used),
            },
          },
        };
      },
    },
  },
  {
    order: 116,
    tool: {
      name: 'report_task_blocker',
      domain: 'labor',
      action: 'report_task_blocker',
      phase: 'M/A/E',
      available: (state) =>
        state.labour?.workers.some((worker) => worker.employed) ?? false,
      description:
        'Report a blocker on a delegated task. The bounded note stays visible to the manager in the task queue.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const taskId = stringArgAny(input, 'taskId', 'task_id');
        const next = reportTaskBlocker(
          state,
          taskId,
          stringArgAny(input, 'note'),
        );
        return {
          state: next,
          code: next === state ? 'UNKNOWN_TASK' : 'OK',
          data: { taskId },
        };
      },
    },
  },
  {
    order: 117,
    tool: {
      name: 'request_task_clarification',
      domain: 'labor',
      action: 'request_task_clarification',
      phase: 'M/A/E',
      available: (state) =>
        state.labour?.workers.some((worker) => worker.employed) ?? false,
      description:
        'Ask for clarification on a delegated task; the question is recorded as a blocker until a manager re-instructs.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const taskId = stringArgAny(input, 'taskId', 'task_id');
        const question = stringArgAny(input, 'question');
        if (question.trim().length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'question' },
          };
        }
        const next = requestTaskClarification(state, taskId, question);
        return {
          state: next,
          code: next === state ? 'UNKNOWN_TASK' : 'OK',
          data: { taskId },
        };
      },
    },
  },
  {
    order: 118,
    tool: {
      name: 'refuse_task',
      domain: 'labor',
      action: 'refuse_task',
      phase: 'M/A/E',
      available: (state) =>
        state.labour?.workers.some((worker) => worker.employed) ?? false,
      description:
        'Refuse unsafe delegated work with a reason. The task holds until a manager re-instructs it.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const taskId = stringArgAny(input, 'taskId', 'task_id');
        const reason = stringArgAny(input, 'reason');
        if (reason.trim().length === 0) {
          return { state, code: 'VALIDATION_ERROR', data: { field: 'reason' } };
        }
        const next = refuseTask(state, taskId, reason);
        return {
          state: next,
          code: next === state ? 'UNKNOWN_TASK' : 'OK',
          data: { taskId },
        };
      },
    },
  },
  {
    order: 119,
    tool: {
      name: 'reinstruct_task',
      domain: 'labor',
      action: 'reinstruct_task',
      phase: 'M/A/E',
      available: (state) =>
        state.labour?.workers.some((worker) => worker.employed) ?? false,
      description:
        'Re-instruct a refused or blocked task with specific wording; instruction quality is scored again and audited.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const taskId = stringArgAny(input, 'taskId', 'task_id');
        const managerId =
          stringArgAny(input, 'managerId', 'manager_id') || ORG_OWNER_ID;
        const result = reinstructTask(
          state,
          taskId,
          stringArgAny(input, 'instructionText', 'instruction'),
          managerId,
        );
        return result.ok
          ? { state: result.state, code: 'OK', data: { taskId, managerId } }
          : { state, code: result.code, data: { taskId } };
      },
    },
  },
  {
    order: 120,
    tool: {
      name: 'delegate_work_order',
      domain: 'labor',
      action: 'delegate_work_order',
      phase: 'M/A/E',
      available: (state) =>
        externalLaborAllowed(state) &&
        (state.labour?.workers.some((worker) => worker.employed) ?? false),
      description:
        'Hand a queued or proposed work order to a qualified hired hand under the owner or a foreman; a proposed order becomes queued for dispatch. A foreman may delegate every published work-order operation except the foreman blocklist (spray, harvest); those need the owner and return FOREMAN_NOT_AUTHORISED with ownerMustDelegate. Requires an employed, qualified and rested worker and a work order id; fatigue or injury returns OPERATOR_EXHAUSTED with rest guidance, while illness returns OPERATOR_EXHAUSTED with reassignment guidance. An order whose estimated cost exceeds the hand or manager authority returns APPROVAL_REQUIRED with enablingTool manage_workforce action=spend_limit. The scheduler still owns progress, fuel and wear, and emits a reassignment notice if the chosen hand is unavailable.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const orderId = stringArgAny(input, 'workOrderId', 'work_order_id');
        const workerId = stringArgAny(input, 'workerId', 'worker_id');
        const managerId =
          stringArgAny(input, 'managerId', 'manager_id') || ORG_OWNER_ID;
        const orderStatus = state.workOrders.find(
          (candidate) => candidate.id === orderId,
        )?.status;
        const pausedOrder = orderStatus?.startsWith('paused_') === true;
        const result = delegateWorkOrder(
          state,
          orderId,
          workerId,
          managerId,
          (candidate, operation, order) =>
            operatorQualifiedForOperation(state, candidate, operation, order),
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: { orderId, workerId, managerId },
            }
          : {
              state,
              code: result.code,
              data: {
                orderId,
                workerId,
                managerId,
                reason: result.code,
                ...(result.data ?? {}),
                ...(result.code === 'UNKNOWN_WORK_ORDER'
                  ? { enablingTool: 'get_work_orders' }
                  : result.code === 'WORK_ORDER_NOT_QUEUED'
                    ? {
                        orderStatus,
                        ...(pausedOrder
                          ? {
                              enablingTool: 'resume_work_order',
                              message: `work order is ${orderStatus}; hand it to ${workerId} with delegate_work_order, then resume_work_order`,
                            }
                          : orderStatus === 'reserved'
                            ? { enablingTool: 'activate_work_order' }
                            : {}),
                      }
                    : result.code === 'MANAGER_EXHAUSTED'
                      ? { enablingTool: 'set_worker_schedule' }
                      : result.code === 'OPERATOR_EXHAUSTED'
                        ? {
                            enablingTool:
                              typeof result.data?.['enablingTool'] === 'string'
                                ? (result.data['enablingTool'] as string)
                                : 'rest_worker',
                          }
                        : result.code === 'OPERATOR_NOT_QUALIFIED'
                          ? { enablingTool: 'manage_workforce' }
                          : result.code === 'APPROVAL_REQUIRED'
                            ? {
                                enablingTool: 'manage_workforce',
                                argument: 'action=spend_limit',
                                workerId:
                                  typeof result.data?.['approverId'] ===
                                  'string'
                                    ? (result.data['approverId'] as string)
                                    : managerId,
                              }
                            : {}),
              },
            };
      },
    },
  },
  {
    order: 120.5,
    tool: {
      name: 'get_delegation_status',
      domain: 'delegation',
      action: 'get_status',
      phase: '*',
      readOnly: true,
      description:
        'Report persisted manager-to-worker delegation records, restricted tool allowlists, status and completion dates alongside the org supervisors and delegated lifecycle tasks. Read-only.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const workerId = stringArg(input, 'workerId') || undefined;
        const status = stringArg(input, 'status') || undefined;
        const records = (state.delegation?.records ?? []).filter(
          (record) =>
            (workerId === undefined || record.assignedWorkerId === workerId) &&
            (status === undefined || record.status === status),
        );
        const view = delegationView(state);
        return {
          state,
          code: 'OK',
          data: {
            runnerDelegationRecords: records,
            ...(state.delegation?.lastDelegationYearIndex === undefined
              ? {}
              : {
                  lastDelegationYearIndex:
                    state.delegation.lastDelegationYearIndex,
                }),
            ...(state.delegation?.lastDelegationDay === undefined
              ? {}
              : { lastDelegationDay: state.delegation.lastDelegationDay }),
            orgSupervisors: view.supervisors,
            lifecycleTasks: view.tasks.map((task) => ({
              id: task.id,
              kind: task.kind,
              status: task.status,
              managerId: task.managerId,
              reviewState: task.reviewState,
            })),
          },
        };
      },
    },
  },
];
