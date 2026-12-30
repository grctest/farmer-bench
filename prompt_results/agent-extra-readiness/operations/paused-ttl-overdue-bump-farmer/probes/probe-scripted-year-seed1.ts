/** Seed-1 scripted year probe: does a full 365-day year exercise pause TTL or overdue bumps? */
import { runScriptedFarmYears } from '../../../../../src/farmbench/runner/scripted.ts';

const started = Date.now();
const result = await runScriptedFarmYears('1', 1, 'direct');
const elapsedMs = Date.now() - started;
const state = result.finalState;
if (state === undefined) throw new Error('scripted year returned no final state');
const workOrders = state.workOrders ?? [];
const terminal = new Set(['complete', 'cancelled', 'failed']);
const notices = state.notices ?? [];
const STALE = 'STALE_PAUSED_ORDER';
const OVERDUE = 'OVERDUE_ORDER';

console.log(
  JSON.stringify(
    {
      seed: '1',
      completedYears: result.completedYears,
      navCents: result.navCents,
      finalHash: result.finalHash,
      elapsedMs,
      workOrderCount: workOrders.length,
      statuses: workOrders.reduce<Record<string, number>>((acc, order) => {
        acc[order.status] = (acc[order.status] ?? 0) + 1;
        return acc;
      }, {}),
      pausedOrOverdue: workOrders
        .filter(
          (order) =>
            order.status.startsWith('paused_') ||
            order.pausedDay !== null ||
            order.pausedDay !== undefined ||
            (order.overdueBumps ?? 0) > 0 ||
            order.pausedReason === 'stale_paused_order' ||
            order.pausedReason === 'overdue_window_closed',
        )
        .map((order) => ({
          id: order.id,
          operation: order.operation,
          status: order.status,
          pausedReason: order.pausedReason,
          pausedDay: order.pausedDay,
          overdueBumps: order.overdueBumps ?? 0,
          priority: order.priority,
          dueDay: order.dueDay,
          terminal: terminal.has(order.status),
        })),
      stalePausedNotices: notices
        .filter((notice) => notice.code === STALE)
        .map((notice) => notice.message),
      overdueNotices: notices
        .filter((notice) => notice.code === OVERDUE)
        .map((notice) => notice.message),
    },
    null,
    2,
  ),
);
