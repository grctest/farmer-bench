import { afterEach, describe, expect, test } from 'bun:test';
import type { ToolView, TurnContext, TurnResultView } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#action-dialog-interaction]]
// Rendering uses this package's own React and React DOM pair; only the
// framework-agnostic DOM helpers come from testing library, which keeps a
// single React copy in the process.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const {
  fireEvent,
  getAllByText,
  getByLabelText,
  getByRole,
  queryByRole,
  queryByText,
} = await import(
  '@testing-library/dom'
);
const { ActionDialog } = await import(
  '../src/components/game/action-dialog.tsx'
);
const { buildGameActions, defaultChoice } = await import(
  '../src/game/action-catalog.ts'
);

const act = React.act;

let mounted: {
  readonly root: ReturnType<typeof createRoot>;
  readonly container: HTMLElement;
} | undefined;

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

function tool(overrides: Partial<ToolView> & Pick<ToolView, 'name'>): ToolView {
  return {
    domain: 'inputs',
    action: 'act',
    description: 'Order inputs.',
    phase: '*',
    readOnly: false,
    acceptsDryRun: true,
    available: true,
    inputSchema: {
      type: 'object',
      properties: {
        product: { type: 'string' },
        quantity: { type: 'number' },
      },
    },
    inputSchemaGenerated: true,
    ...overrides,
  };
}

function context(): TurnContext {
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
    products: [
      {
        productId: 'seed-corn',
        name: 'Corn seed',
        category: 'seed',
        basePriceCents: 2,
        unit: 'seeds',
        stockQuantity: 100,
      },
    ],
    records: [],
    marketPrices: [],
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    tools: [tool({ name: 'order_input' })],
    roundBudget: { used: 0, left: 5, max: 5 },
  };
}

function action() {
  const entry = buildGameActions(context()).find(
    (candidate) => candidate.id === 'order-input',
  );
  if (entry === undefined) throw new Error('order action missing');
  return entry;
}

async function renderDialog(
  overrides: Record<string, unknown> = {},
): Promise<void> {
  const entry = action();
  function Harness() {
    const [choice, setChoice] = React.useState(defaultChoice(entry));
    return React.createElement(ActionDialog, {
      action: entry,
      choice,
      suggestions: {},
      preview: [],
      busy: false,
      devMode: false,
      context: context(),
      onChange: (key: string, value: unknown) =>
        setChoice((current) => {
          const values = { ...current.values };
          if (value === undefined) delete values[key];
          else values[key] = value;
          return { ...current, values };
        }),
      onTarget: () => undefined,
      onPreview: () => undefined,
      onConfirm: () => undefined,
      onCancel: () => undefined,
      ...overrides,
    });
  }
  await render(React.createElement(Harness));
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
});

describe('action dialog interaction', () => {
  test('Review moves to the preview stage and Back returns', async () => {
    await renderDialog();
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'Review' })),
    );
    expect(queryByText(document.body, /No preview was returned/)).not.toBeNull();
    expect(document.body.textContent ?? '').toContain('Cost for 1');
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'Back' })),
    );
    expect(queryByText(document.body, /No preview was returned/)).toBeNull();
    expect(getByLabelText(document.body, 'Quantity')).not.toBeNull();
  });

  test('an out-of-range quantity blocks Review and explains why', async () => {
    await renderDialog();
    await interact(() =>
      fireEvent.input(getByLabelText(document.body, 'Quantity'), {
        target: { value: '0' },
      }),
    );
    expect(
      getAllByText(document.body, /Must be at least 1/).length,
    ).toBeGreaterThan(0);
    const review = getByRole(document.body, 'button', { name: 'Review' });
    expect(review.hasAttribute('disabled')).toBe(true);
  });

  test('confirming keeps the dialog open on a receipt, and Do another resets it', async () => {
    const entry = action();
    const result: TurnResultView = {
      turnId: 'turn-2',
      ok: true,
      code: 'OK',
      roundsUsed: 1,
      roundsLeft: 3,
      results: [
        {
          name: 'order_input',
          ok: true,
          code: 'OK',
          status: 'ok',
          details: {
            basePriceCents: 500,
            handlingCents: 50,
            netCents: 550,
            cashBeforeCents: 10_000,
            cashAfterCents: 9_450,
          },
        },
        {
          name: 'haul_load',
          ok: false,
          code: 'SOME_FAILURE',
          status: 'error',
          dedupeOutcome: 'cached',
          rolledBack: true,
        },
      ],
    };
    function Harness() {
      const [choice, setChoice] = React.useState(defaultChoice(entry));
      const [lastResult, setLastResult] = React.useState<
        typeof result | undefined
      >();
      return React.createElement(ActionDialog, {
        action: entry,
        choice,
        suggestions: {},
        preview: [],
        busy: false,
        devMode: false,
        context: context(),
        onChange: (key: string, value: unknown) =>
          setChoice((current) => {
            const values = { ...current.values };
            if (value === undefined) delete values[key];
            else values[key] = value;
            return { ...current, values };
          }),
        onTarget: () => undefined,
        onPreview: () => undefined,
        onConfirm: () => setLastResult(result),
        onCancel: () => undefined,
        ...(lastResult === undefined ? {} : { lastResult }),
      });
    }
    await render(React.createElement(Harness));
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'Review' })),
    );
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'Do it' })),
    );
    expect(
      queryByRole(document.body, 'img', { name: 'Settled stamp' }),
    ).not.toBeNull();
    expect(queryByText(document.body, /That is done: Done\./)).not.toBeNull();
    const receipt = document.body.textContent ?? '';
    expect(receipt).toContain('Base price');
    expect(receipt).toContain('Fees');
    expect(receipt).toContain('$5.50');
    expect(receipt).toContain('$100.00');
    expect(receipt).toContain('$94.50');
    expect(receipt).toContain('Error');
    expect(receipt).toContain('cached replay');
    expect(receipt).toContain('rolled back');
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'Do another' }),
      ),
    );
    expect(
      queryByRole(document.body, 'img', { name: 'Settled stamp' }),
    ).toBeNull();
    expect(getByLabelText(document.body, 'Quantity')).not.toBeNull();
  });

  test('closing with edits cancels without asking', async () => {
    let cancelled = false;
    await renderDialog({
      onCancel: () => {
        cancelled = true;
      },
    });
    await interact(() =>
      fireEvent.input(getByLabelText(document.body, 'Quantity'), {
        target: { value: '25' },
      }),
    );
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'Close' })),
    );
    expect(queryByText(document.body, 'Discard your changes?')).toBeNull();
    expect(cancelled).toBe(true);
  });

  test('Ctrl+Enter confirms only from the preview stage', async () => {
    let confirmed = 0;
    await renderDialog({
      onConfirm: () => {
        confirmed += 1;
      },
    });
    await interact(() =>
      fireEvent.keyDown(document.body, { key: 'Enter', ctrlKey: true }),
    );
    expect(confirmed).toBe(0);
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'Review' })),
    );
    await interact(() =>
      fireEvent.keyDown(document.body, { key: 'Enter', ctrlKey: true }),
    );
    expect(confirmed).toBe(1);
  });
});
