/** Round-347d agent-2 sweep: the night card states whether anything is queued for tonight. */
import { describe, expect, test } from 'bun:test';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/game?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['localStorage'] = window.localStorage;
globals['HTMLElement'] = window.HTMLElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;

const { nightQueueLine } = await import('../src/islands/GameScreen.tsx');

describe('night queue line', () => {
  test('states explicitly when nothing is queued for tonight', () => {
    expect(
      nightQueueLine({
        workOrderCount: 0,
        queuedWorkOrders: 0,
        pausedWorkOrders: 0,
        pendingDeliveries: 0,
      }),
    ).toContain('Nothing queued for tonight');
  });

  test('counts queued orders, paused orders and pending deliveries', () => {
    const line = nightQueueLine({
      workOrderCount: 2,
      queuedWorkOrders: 2,
      pausedWorkOrders: 1,
      pendingDeliveries: 1,
    });
    expect(line).toContain('2 work orders queued');
    expect(line).toContain('1 paused');
    expect(line).toContain('1 delivery pending');
  });

  test('stays silent when the logistics desk is not published', () => {
    expect(nightQueueLine(undefined)).toBeUndefined();
  });
});
