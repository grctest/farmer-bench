import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import type { GameActionView, GameInput } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#virtual-shop-actions]]
// The shop and action dialogs virtualize their long lists with react-window;
// happy-dom has no layout, so the components pass defaultHeight values and the
// animation-frame loop is stubbed exactly like virtual-lists.test.tsx.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
window.requestAnimationFrame = (() =>
  0) as unknown as typeof window.requestAnimationFrame;
window.cancelAnimationFrame = (() =>
  undefined) as unknown as typeof window.cancelAnimationFrame;
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['ResizeObserver'] = window.ResizeObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getAllByRole, getByLabelText, getByRole } = await import(
  '@testing-library/dom'
);
const { ShopDialog } = await import('../src/components/game/shop-dialog.tsx');
const { ActionDialog } = await import(
  '../src/components/game/action-dialog.tsx'
);
const { GameInputControl } = await import(
  '../src/components/game/action-inputs.tsx'
);

const act = React.act;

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

function context(overrides: Partial<TurnContext> = {}): TurnContext {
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
    tools: [],
    roundBudget: { used: 1, left: 4, max: 5 },
    ...overrides,
  };
}

function shopContext(count: number): TurnContext {
  return context({
    products: Array.from({ length: count }, (_, index) => ({
      productId: `prod-${String(index).padStart(3, '0')}`,
      name: `Product ${index}`,
      category: 'seed',
      basePriceCents: 100 + index,
      unit: 'kg',
      stockQuantity: index,
    })),
    desks: {
      equipment: {
        forageLots: [],
        forageWindrows: [],
        dealerMachines: Array.from({ length: count }, (_, index) => ({
          id: `EQ-${index}`,
          name: `Machine ${index}`,
          kind: 'tractor',
          tier: 'T1',
          powerHp: 75,
          purchasePriceCents: 1_000_000 + index,
          leadTimeDays: 0,
          capabilities: ['traction'],
          cropScope: [],
        })),
      },
    },
  });
}

function longAction(count: number): GameActionView {
  return {
    id: 'tool:long',
    verb: 'specialist',
    label: 'Long tool',
    description: 'A tool with many arguments.',
    toolName: 'long_tool',
    available: true,
    domain: 'specialist',
    propertyKeys: [],
    suggestedValues: {},
    targets: [],
    inputs: [],
    moreInputs: Array.from({ length: count }, (_, index) => ({
      key: `arg_${index}`,
      label: `Argument ${index}`,
      kind: 'number' as const,
      min: 0,
      ...(index === 0 ? { defaultValue: 5 } : {}),
    })),
  };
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

describe('virtualized shop lists', () => {
  test('the product catalog renders only a window of long lists', async () => {
    const orders: {
      actionId: string;
      prefill?: Record<string, unknown>;
    }[] = [];
    await render(
      <ShopDialog
        open
        context={shopContext(200)}
        orderProductKey="product"
        onChoose={(actionId, prefill) => orders.push({ actionId, prefill })}
        onClose={() => undefined}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(200);
    expect(document.body.textContent).toContain('Product 0');
    expect(document.body.textContent).not.toContain('Product 199');
    await interact(() =>
      fireEvent.click(
        getAllByRole(document.body, 'button', { name: 'Order' })[0],
      ),
    );
    expect(orders[0]?.actionId).toBe('order-input');
    expect(orders[0]?.prefill).toEqual({ product: 'prod-000' });
  });

  test('product search narrows the virtualized rows', async () => {
    await render(
      <ShopDialog
        open
        context={shopContext(200)}
        orderProductKey="product"
        onChoose={() => undefined}
        onClose={() => undefined}
      />,
    );
    const search = getByLabelText(document.body, 'Search products');
    await interact(() =>
      fireEvent.input(search, { target: { value: 'Product 42' } }),
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBe(1);
    expect(rows[0]?.textContent).toContain('Product 42');
  });

  test('the dealer machinery list windows and selection still works', async () => {
    await render(
      <ShopDialog
        open
        context={shopContext(120)}
        orderProductKey="product"
        onChoose={() => undefined}
        onClose={() => undefined}
      />,
    );
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'equipment' }),
      ),
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(120);
    expect(document.body.textContent).toContain('Machine 0');
    expect(document.body.textContent).not.toContain('Machine 119');
    const machine = getAllByRole(document.body, 'button', {
      name: /Machine 0/,
    })[0];
    await interact(() => fireEvent.click(machine as HTMLElement));
    expect(machine?.getAttribute('aria-pressed')).toBe('true');
    expect(document.body.textContent).toContain('Machine 0 - compare');
  });

  test('marks a dealer machine that the farm already owns', async () => {
    await render(
      <ShopDialog
        open
        context={{
          ...shopContext(3),
          machines: [{ machineId: 'EQ-0' }],
        } as unknown as TurnContext}
        orderProductKey="product"
        onChoose={() => undefined}
        onClose={() => undefined}
      />,
    );
    await interact(() =>
      fireEvent.click(
        getByRole(document.body, 'button', { name: 'equipment' }),
      ),
    );
    expect(document.body.textContent).toContain('Owned');
  });
});

describe('virtualized action surfaces', () => {
  test('the argument list windows while Add and search keep working', async () => {
    const changes: [string, unknown][] = [];
    await render(
      <ActionDialog
        action={longAction(80)}
        choice={{ values: {} }}
        suggestions={{}}
        preview={[]}
        busy={false}
        devMode={false}
        onChange={(key, value) => changes.push([key, value])}
        onTarget={() => undefined}
        onPreview={() => undefined}
        onConfirm={() => undefined}
        onCancel={() => undefined}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(80);
    expect(document.body.textContent).toContain('Argument 0');
    expect(document.body.textContent).not.toContain('Argument 79');
    await interact(() =>
      fireEvent.click(
        getAllByRole(document.body, 'button', { name: 'Add' })[0],
      ),
    );
    expect(changes[0]).toEqual(['arg_0', 5]);
    const search = getByLabelText(document.body, 'Search arguments');
    await interact(() =>
      fireEvent.change(search, { target: { value: 'Argument 40' } }),
    );
    expect(document.querySelectorAll('[role="listitem"]').length).toBe(1);
  });

  test('a long multiselect option list windows and toggles', async () => {
    const changes: unknown[] = [];
    const input: GameInput = {
      key: 'assignees',
      label: 'Assignees',
      kind: 'multiselect',
      options: Array.from({ length: 80 }, (_, index) => ({
        value: `opt-${index}`,
        label: `Option ${index}`,
        group: index < 40 ? 'First group' : 'Second group',
      })),
    };
    await render(
      <GameInputControl
        input={input}
        value={[]}
        onChange={(next) => changes.push(next)}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(80);
    expect(document.body.textContent).toContain('Option 0');
    await interact(() =>
      fireEvent.click(getAllByRole(document.body, 'checkbox')[0]),
    );
    expect(changes[0]).toEqual(['opt-0']);
  });

  test('a long value chip list windows and removes', async () => {
    const values = Array.from({ length: 60 }, (_, index) => `value-${index}`);
    const changes: unknown[] = [];
    await render(
      <GameInputControl
        input={{ key: 'tags', label: 'Tags', kind: 'list' }}
        value={values}
        onChange={(next) => changes.push(next)}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(60);
    await interact(() =>
      fireEvent.click(
        getAllByRole(document.body, 'button', { name: 'Remove value-0' })[0],
      ),
    );
    expect(changes[0]).toEqual(values.slice(1));
  });
});
