/** Round-360 agent-2 sweep: the illegal rinsate dump needs a second confirmation. */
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
const { SprayerHygieneCard } = await import(
  '../src/components/game/sprayer-hygiene-card.tsx'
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
    session: { day: 10, yearIndex: 0, horizonDays: 365, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    weather: { today: null, days: [] },
    fields: [],
    herds: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    alerts: [],
    deadlines: [],
    workOrders: [],
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks: {
      sprayerHygiene: {
        machines: [
          {
            machineId: 'SPRAYER-1',
            residueProductId: 'herbicide-grass',
            residueMode: 'grass',
          },
        ],
        storage: [],
        notices: [],
        rinsate: [],
        contamination: [],
        boomSpills: [],
        cleanoutCostCents: 4_000,
        cleanoutLabourHours: 0.5,
        cleanoutWaterLitres: 200,
        rinsateDisposalCostCents: 1_500,
        illegalRinsateFineCents: 25_000,
        rinsateDetectionProbability: 0.25,
        noticeValidDays: 30,
        enablingTool: 'manage_sprayer',
        unpublished: [],
        labelCheckRows: [],
      },
    },
  } as unknown as TurnContext;
}

const action = {
  id: 'tool:manage_sprayer',
  available: true,
  label: 'Manage sprayer',
} as never;

describe('illegal rinsate dump confirmation', () => {
  test('arms a pending disposal and only records it after confirming', async () => {
    const opened: unknown[] = [];
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(SprayerHygieneCard, {
          context: context(),
          actions: [action],
          onOpenAction: (id: string, values?: Record<string, unknown>) => {
            opened.push({ id, values });
          },
        }),
      );
    });
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Record an illegal dump' }),
      );
    });
    expect(container.textContent).toContain('Confirm illegal dump');
    expect(container.textContent).toContain('Pending disposal');
    expect(opened).toHaveLength(0);
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Confirm illegal dump' }),
      );
    });
    expect(opened).toEqual([
      {
        id: 'tool:manage_sprayer',
        values: { action: 'rinsate', machineId: 'SPRAYER-1', legal: false },
      },
    ]);
  });
});
