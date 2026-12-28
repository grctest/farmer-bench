/** Round-362e agent-2 sweep: the label gates let a player plan a different buffer and see the risk move. */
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

const GATE = {
  fieldId: 'F-1',
  cropId: 'corn',
  stage: 'vegetative',
  productId: 'herbicide-grass',
  rateLbPerAcre: 1,
  maxRateLbPerAcre: 2,
  annualAppliedLbPerAcre: 0,
  annualMaxRateLbPerAcre: 10,
  bufferM: 30,
  distanceToSensitiveM: 100,
  windMaxMph: 10,
  observedWindMph: 4,
  reiHours: 12,
  hoursSinceApplication: 2,
  phiDays: 21,
  harvestDay: 110,
  plantBackDays: 10,
  plantBackElapsedDays: 3,
  modeOfAction: 'HRAC 1',
  reasons: [],
  strict: true,
  enablingTool: 'manage_sprayer',
  notPublished: [],
};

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
        labelCheckRows: [GATE],
      },
    },
  } as unknown as TurnContext;
}

describe('planned buffer input', () => {
  test('shows whether a planned buffer clears the distance to a sensitive site', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(SprayerHygieneCard, {
          context: context(),
          actions: [] as never,
          onOpenAction: () => undefined,
        }),
      );
    });
    const input = getByRole(container, 'spinbutton', {
      name: 'Plan a buffer in metres',
    });
    await act(async () => {
      fireEvent.change(input, { target: { value: '50' } });
    });
    expect(container.textContent).toContain('Planned buffer 50 m');
    expect(container.textContent).toContain('clears.');
    await act(async () => {
      fireEvent.change(input, { target: { value: '200' } });
    });
    expect(container.textContent).toContain('too close; widen the buffer.');
  });
});
