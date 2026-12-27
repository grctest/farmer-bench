import { afterEach, describe, expect, test } from 'bun:test';
import type { SessionDetail, ToolView } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r26-agent3]]
// A submitted action must not leave its form draft behind: reopening the same
// action should start clean instead of restoring the values just committed.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/game?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['localStorage'] = window.localStorage;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['ResizeObserver'] = window.ResizeObserver;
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
const { fireEvent, getAllByRole, queryByText } = await import(
  '@testing-library/dom'
);
const { api } = await import('../src/api/client.ts');
const { GameScreen } = await import('../src/islands/GameScreen.tsx');
const { draftKey, saveDraft } = await import('../src/game/drafts.ts');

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

function detail(): SessionDetail {
  const session = {
    sessionId: 'A',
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
  };
  return {
    session,
    context: {
      turnId: 'A-turn',
      session,
      observation: {},
      weather: { today: null, days: [] },
      alerts: [],
      deadlines: [],
      fields: [{ fieldId: 'F-1', acres: 80 }],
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
  } as unknown as SessionDetail;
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

describe('guidance draft lifecycle', () => {
  test('a confirmed action clears its saved draft', async () => {
    api.getSession = async () => detail();
    api.submitTurn = async () =>
      ({
        result: {
          turnId: 'A-turn',
          ok: true,
          code: 'OK',
          roundsUsed: 1,
          roundsLeft: 3,
          results: [{ ok: true, name: 'scout_field', code: 'OK' }],
        },
      }) as never;
    saveDraft(window.localStorage, 'scout', {
      targetId: 'F-1',
      values: { field_id: 'F-1' },
    });
    await render(React.createElement(GameScreen));
    const chip = document.querySelector<HTMLButtonElement>(
      '[data-game-action="scout"]',
    );
    expect(chip).not.toBeNull();
    await interact(() => fireEvent.click(chip as HTMLButtonElement));
    const reviewButtons = getAllByRole(document.body, 'button', {
      name: 'Review',
    });
    await interact(() =>
      fireEvent.click(reviewButtons[reviewButtons.length - 1] as HTMLElement),
    );
    const confirmButtons = getAllByRole(document.body, 'button', {
      name: 'Do it',
    });
    await interact(() =>
      fireEvent.click(confirmButtons[confirmButtons.length - 1] as HTMLElement),
    );
    expect(window.localStorage.getItem(draftKey('scout'))).toBeNull();
    expect(queryByText(document.body, 'Picked up where you left off.')).toBeNull();
  });
});
