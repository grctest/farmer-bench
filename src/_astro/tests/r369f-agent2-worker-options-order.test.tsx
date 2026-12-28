/** Round-369f agent-2 sweep: the worker step lists workers in the shared workerOptions grouping order. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/game?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const act = React.act;
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { WorkerTaskWizard } = await import(
  '../src/components/game/worker-task-wizard.tsx'
);

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

afterEach(() => {
  mounted?.root.unmount();
  mounted?.container.remove();
  mounted = undefined;
});

function context(): TurnContext {
  return {
    session: { day: 5, phase: 'morning', roundsLeft: 3 },
    workers: [
      {
        workerId: 'W-injured',
        name: 'Zed Injured',
        role: 'hand',
        injured: true,
        fatigue: 10,
        wageCentsPerHour: 1800,
      },
      {
        workerId: 'W-available',
        name: 'Amy Available',
        role: 'hand',
        fatigue: 5,
        shiftHours: 10,
        hoursUsedToday: 1,
        wageCentsPerHour: 1800,
      },
    ],
    fields: [],
    herds: [],
    tasks: [],
    tools: [],
  } as unknown as TurnContext;
}

describe('worker wizard option grouping', () => {
  test('puts an available worker before an unavailable one', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(WorkerTaskWizard, {
          context: context(),
          actions: [] as never,
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    const text = container.textContent ?? '';
    const available = text.indexOf('Amy Available');
    const injured = text.indexOf('Zed Injured');
    expect(available).toBeGreaterThan(-1);
    expect(injured).toBeGreaterThan(-1);
    expect(available).toBeLessThan(injured);
  });
});
