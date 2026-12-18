import { afterEach, describe, expect, test } from 'bun:test';
import type {
  InboxEntryView,
  ToolView,
  TurnContext,
} from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#tool-labels]]
// Every player surface that names a tool must go through toolLabel, so no raw
// engine id (snake_case) is ever rendered as text or a button title.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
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

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { HoldingsCard } = await import(
  '../src/components/play/holdings-card.tsx'
);
const { AlertList, DeadlineList } = await import(
  '../src/components/play/evidence-lists.tsx'
);
const { InboxCard } = await import('../src/components/play/inbox-card.tsx');
const { WorkforcePanel } = await import(
  '../src/components/game/workforce-panel.tsx'
);

const act = React.act;

const RAW_TOOL_IDS = [
  'get_herd_status',
  'repair_machine',
  'hire_worker',
  'get_inventory',
  'get_weather',
  'order_input',
  'pay_lease_rent',
] as const;

function tool(name: string): ToolView {
  return {
    name,
    domain: 'general',
    action: 'act',
    description: 'Do the thing.',
    phase: '*',
    readOnly: false,
    acceptsDryRun: true,
    available: true,
    inputSchema: { type: 'object', properties: {} },
    inputSchemaGenerated: true,
  };
}

function context(tools: readonly ToolView[]): TurnContext {
  return {
    turnId: 'turn-1',
    session: {
      sessionId: 'session-1',
      runRef: 'run-ref',
      mode: 'manual',
      status: 'awaiting_turn',
      participant: 'local',
      seedVisible: false,
      day: 3,
      yearIndex: 0,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 4,
      cashCents: 10_000,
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
    finance: { cashCents: 10_000, debtCents: 0, operatingLineCents: 0 },
    tools,
    roundBudget: { used: 0, left: 5, max: 5 },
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

function expectNoRawToolId(): void {
  const text = document.body.textContent ?? '';
  for (const id of RAW_TOOL_IDS) {
    expect(text).not.toContain(id);
  }
  for (const element of document.body.querySelectorAll('[title]')) {
    const title = element.getAttribute('title') ?? '';
    for (const id of RAW_TOOL_IDS) {
      expect(title).not.toContain(id);
    }
  }
  for (const element of document.body.querySelectorAll('[aria-label]')) {
    const label = element.getAttribute('aria-label') ?? '';
    for (const id of RAW_TOOL_IDS) {
      expect(label).not.toContain(id);
    }
  }
  for (const option of document.body.querySelectorAll('option')) {
    const label = option.textContent ?? '';
    for (const id of RAW_TOOL_IDS) {
      expect(label).not.toContain(id);
    }
  }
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

describe('tool labels on player surfaces', () => {
  test('holdings shortcuts and crew buttons never print a raw tool id', async () => {
    const tools = [
      tool('get_herd_status'),
      tool('repair_machine'),
      tool('hire_worker'),
      tool('get_inventory'),
    ];
    const ctx = context(tools);
    await render(
      React.createElement(
        'div',
        null,
        React.createElement(HoldingsCard, {
          context: ctx,
          onUseTool: () => undefined,
        }),
        React.createElement(WorkforcePanel, {
          context: ctx,
          onUseTool: () => undefined,
        }),
      ),
    );
    expectNoRawToolId();
    expect(document.body.textContent).toContain('Check herd status');
    expect(document.body.textContent).toContain('Hire a worker');
  });

  test('alert and deadline tool chips never print a raw tool id', async () => {
    await render(
      React.createElement(
        'div',
        null,
        React.createElement(AlertList, {
          alerts: [
            {
              id: 'alert-1',
              message: 'A storm is coming.',
              severity: 'high',
              enablingTool: 'get_weather',
            },
          ],
        }),
        React.createElement(DeadlineList, {
          deadlines: [
            {
              id: 'deadline-1',
              kind: 'lease',
              dueYearIndex: 0,
              dueDay: 5,
              daysUntil: 2,
              amountCents: 1_000,
              enablingTool: 'pay_lease_rent',
            },
          ],
        }),
      ),
    );
    expectNoRawToolId();
    expect(document.body.textContent).toContain('Check weather');
  });

  test('inbox filter and entry badge never print a raw tool id', async () => {
    const inbox: readonly InboxEntryView[] = [
      {
        id: 'message-1',
        tool: 'get_weather',
        code: 'OK',
        text: 'Rain expected tomorrow.',
        at: '2026-12-08T06:00:00.000Z',
      },
      {
        id: 'message-2',
        tool: 'order_input',
        code: 'OK',
        text: 'Seed ordered.',
        at: '2026-12-08T07:00:00.000Z',
      },
    ];
    await render(
      React.createElement(InboxCard, { inbox, sessionId: 'session-1' }),
    );
    expectNoRawToolId();
    expect(document.body.textContent).toContain('Check weather');
    expect(document.body.textContent).toContain('Order input');
  });
});
