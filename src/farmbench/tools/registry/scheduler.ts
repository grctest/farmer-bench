/** Defines agent tools for creating, inspecting, and resuming scheduled work. */
import { autoResumeAllowed } from '../../engine/operational-rule-helpers.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../engine/scheduler/capacity.ts';
import {
  reorderWorkOrder,
  sortPausedOrdersForResume,
} from '../../engine/scheduler/carry-over.ts';
import {
  cancelWorkOrder,
  pauseWorkOrder,
} from '../../engine/scheduler/work-orders.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';
import {
  activateOperationWorkOrder,
  createFertilizerWorkOrder,
  createOperationWorkOrder,
} from '../registry-work-orders.ts';

export const schedulerToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 9,
    tool: {
      name: 'get_action_capacity',
      domain: 'scheduler',
      action: 'capacity',
      phase: '*',
      description: 'Return the current phase capacity snapshot.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { phase: state.clock.phase, workOrders: state.workOrders.length },
      }),
    },
  },
  {
    order: 10,
    tool: {
      name: 'start_work_order',
      domain: 'scheduler',
      action: 'start',
      phase: 'M/A/E',
      description:
        'Create a proposed field work order. Fertilizing requires product_id and rate_lb_ac; the product must be in inventory.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const operation = stringArg(input, 'operation') || 'till';
        if (operation === 'fertilize') {
          return createFertilizerWorkOrder(state, args, context);
        }
        return createOperationWorkOrder(state, operation, args);
      },
    },
  },
  {
    order: 12,
    tool: {
      name: 'activate_work_order',
      domain: 'scheduler',
      action: 'activate',
      phase: 'M/A/E',
      description:
        'Bind an owned machine and available operator to activate or resume a work order.',
      invoke: (state, args, context) =>
        activateOperationWorkOrder(
          state,
          args,
          context?.capacityResources ?? DEFAULT_CAPACITY_RESOURCES,
          context?.catalog?.equipment
            ? { equipment: context.catalog.equipment }
            : undefined,
        ),
    },
  },
  {
    order: 13,
    tool: {
      name: 'pause_work_order',
      domain: 'scheduler',
      action: 'pause',
      phase: 'M/A/E',
      description: 'Pause an active work order.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const id = stringArg(input, 'id');
        const reason = stringArg(input, 'reason') || 'operator';
        const index = state.workOrders.findIndex((order) => order.id === id);
        if (index < 0) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const order = state.workOrders[index];
        if (order === undefined) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const paused = pauseWorkOrder(
          order,
          'operator',
          reason,
          state.clock.day,
        );
        const workOrders = [...state.workOrders];
        workOrders[index] = paused;
        return { state: { ...state, workOrders }, code: 'OK', data: paused };
      },
    },
  },
  {
    order: 14,
    tool: {
      name: 'cancel_work_order',
      domain: 'scheduler',
      action: 'cancel',
      phase: 'M/A/E',
      description: 'Cancel a work order.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const id = stringArg(input, 'id');
        const reason = stringArg(input, 'reason') || 'cancelled';
        const index = state.workOrders.findIndex((order) => order.id === id);
        if (index < 0) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const order = state.workOrders[index];
        if (order === undefined) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const cancelled = cancelWorkOrder(order, reason);
        const workOrders = [...state.workOrders];
        workOrders[index] = cancelled;
        return { state: { ...state, workOrders }, code: 'OK', data: cancelled };
      },
    },
  },
  {
    order: 15,
    tool: {
      name: 'reorder_work_order',
      domain: 'scheduler',
      action: 'reorder',
      phase: 'M/A/E',
      description:
        'Set a work order priority. Paused orders resume by priority, then age, then id.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const id = stringArg(input, 'id');
        const priority = numberArg(input, 'priority', Number.NaN);
        if (!Number.isSafeInteger(priority)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'priority', detail: 'priority must be an integer' },
          };
        }
        const index = state.workOrders.findIndex((order) => order.id === id);
        if (index < 0) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const order = state.workOrders[index];
        if (order === undefined) {
          return { state, code: 'UNKNOWN_WORK_ORDER', data: { id } };
        }
        const reordered = reorderWorkOrder(order, priority);
        const workOrders = [...state.workOrders];
        workOrders[index] = reordered;
        return {
          state: { ...state, workOrders },
          code: 'OK',
          data: {
            ...reordered,
            resumeOrder: sortPausedOrdersForResume(workOrders).map(
              (entry) => entry.id,
            ),
          },
        };
      },
    },
  },
  {
    order: 43,
    tool: {
      name: 'get_work_order_resume',
      domain: 'scheduler',
      action: 'get_resume',
      phase: '*',
      description: 'Return whether a paused order can resume.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const allowed = autoResumeAllowed(
          stringArg(input, 'pausedKind') === 'operator'
            ? 'operator'
            : 'weather',
          input.windowOpen === true,
        );
        return { state, code: 'OK', data: { allowed } };
      },
    },
  },
];
