import { afterEach, describe, expect, test } from 'bun:test';
import type { SessionDetail, ToolView } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#play-screen-staged-batch]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/play?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['localStorage'] = window.localStorage;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;
globals['EventSource'] = class {
  static readonly CLOSED = 2;
  readyState = 0;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  addEventListener(): void {}
  removeEventListener(): void {}
  close(): void {}
};

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getAllByRole, getByRole, queryByText } = await import(
  '@testing-library/dom'
);
const { api } = await import('../src/api/client.ts');
const { PlayScreen } = await import('../src/islands/PlayScreen.tsx');
const { MAX_PLAN_CALLS } = await import('../src/game/plan.ts');

const act = React.act;

const tool: ToolView = {
  name: 'scout_field',
  domain: 'crops',
  action: 'scout',
  description: 'Scout a field.',
  phase: '*',
  readOnly: false,
  acceptsDryRun: true,
  available: true,
  inputSchema: { type: 'object', properties: {} },
  inputSchemaGenerated: true,
};

function detail(sessionId: string): SessionDetail {
  return {
    session: {
      sessionId,
      runRef: 'run-ref',
      mode: 'manual',
      status: 'awaiting_turn',
      participant: 'local',
      seedVisible: false,
      day: 1,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 4,
      cashCents: 100_000,
      debtCents: 0,
      autonomyLabel: 'human',
      practice: false,
      resumable: false,
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
    },
    context: {
      turnId: `${sessionId}-turn`,
      session: {
        sessionId,
        runRef: 'run-ref',
        mode: 'manual',
        status: 'awaiting_turn',
        participant: 'local',
        seedVisible: false,
        day: 1,
        yearIndex: 0,
        horizonDays: 365,
        phase: 'morning',
        roundsLeft: 4,
        cashCents: 100_000,
        debtCents: 0,
        autonomyLabel: 'human',
        practice: false,
        resumable: false,
        createdAt: '2026-12-08T00:00:00.000Z',
        updatedAt: '2026-12-08T00:00:00.000Z',
      },
      observation: {},
      weather: { today: null, days: [] },
      alerts: [],
      deadlines: [],
      fields: [],
      herds: [],
      workOrders: [],
      machines: [],
      workers: [],
      housings: [],
      inventory: [],
      crops: [],
      products: [],
      records: [],
      marketPrices: [],
      finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
      tools: [tool],
      roundBudget: { used: 0, left: 5, max: 5 },
    },
    inbox: [],
  };
}

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

async function render(element: React.ReactElement): Promise<void> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
}

async function interact(run: () => void): Promise<void> {
  await act(async () => {
    run();
  });
}

async function chooseTool(): Promise<void> {
  await interact(() =>
    fireEvent.click(
      getAllByRole(document.body, 'button', { name: /scout_field/ })[0] as HTMLElement,
    ),
  );
}

afterEach(async () => {
  if (mounted !== undefined) {
    const { root, container } = mounted;
    await act(async () => {
      root.unmount();
    });
    container.remove();
    mounted = undefined;
  }
  document.body.innerHTML = '';
  window.localStorage.clear();
});

describe('play staged batch', () => {
  test('enforces the plan cap and refuses a call past it', async () => {
    api.getSession = async (id) => detail(id);
    await render(React.createElement(PlayScreen));
    for (let index = 0; index < MAX_PLAN_CALLS; index += 1) {
      await chooseTool();
      await interact(() =>
        fireEvent.click(
          getByRole(document.body, 'button', { name: 'Stage call' }),
        ),
      );
    }
    expect(
      queryByText(document.body, `Submit ${MAX_PLAN_CALLS} calls`),
    ).not.toBeNull();

    await chooseTool();
    const stage = getByRole(document.body, 'button', { name: 'Stage call' });
    expect((stage as HTMLButtonElement).disabled).toBe(true);
    expect(
      queryByText(document.body, `A plan holds at most ${MAX_PLAN_CALLS} calls`),
    ).not.toBeNull();
    await interact(() => fireEvent.click(stage));
    expect(
      queryByText(document.body, `Submit ${MAX_PLAN_CALLS} calls`),
    ).not.toBeNull();
  });
});
