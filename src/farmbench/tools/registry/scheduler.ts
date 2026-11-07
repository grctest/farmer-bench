/** Defines agent tools for creating, inspecting, and resuming scheduled work. */
import { autoResumeAllowed } from '../../engine/operational-rule-helpers.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../engine/scheduler/capacity.ts';
import {
  cancelWorkOrder,
  pauseWorkOrder,
} from '../../engine/scheduler/work-orders.ts';
import {
  asRecord,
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
