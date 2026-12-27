/** Round-186 agent-2 sweep: pollination contract hives/acre and reservation end. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/play?session=A' });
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
const { loadCatalogBundle } = await import(
  '../../farmbench/catalog/loader.ts'
);
const { requiredHivesPerAcre } = await import('../../farmbench/engine/bees.ts');
const { buildObservation } = await import(
  '../../farmbench/engine/observe.ts'
);
const { buildStartingState } = await import(
  '../../farmbench/engine/scenario.ts'
);
const { apiaryHives, pollinationRows } = await import(
  '../src/game/apiary-plan.ts'
);
const { ApiaryDesk } = await import(
  '../src/components/game/apiary-desk.tsx'
);
type FarmState = import('../../farmbench/engine/state/types.ts').FarmState;

const catalog = await loadCatalogBundle();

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

function stateWithContract(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    apiary: [
      {
        colony: {
          id: 'COL-1',
          healthPct: 85,
          population: 20_000,
          honeyKg: 10,
          miteLevel: 0.2,
        },
        valueCents: 100_000,
      },
    ],
    apiaryContracts: [
      {
        id: 'API-1',
        yearIndex: base.clock.yearIndex,
        startDay: 1,
        endDay: 40,
        feeCentsPerHive: 2_500,
        colonyIds: ['COL-1'],
        acceptedYearIndex: base.clock.yearIndex,
        acceptedDay: 1,
        status: 'accepted',
        cropId: 'pumpkin',
        acres: 5,
        requiredHives: 2,
        direction: 'rent-in',
      },
    ],
  } as FarmState;
}

describe('pollination contract terms', () => {
  test('publishes hives per acre and the reservation end day', () => {
    const observation = buildObservation(stateWithContract());
    const row = observation.apiary?.find(
      (entry) => entry.colonyId === 'COL-1',
    );
    expect(row?.requiredHives).toBe(2);
    expect(row?.requiredHivesPerAcre).toBe(requiredHivesPerAcre('pumpkin'));
    expect(row?.contractEndDay).toBe(40);
  });

  test('apiary-plan carries the terms into the pollination row', () => {
    const context = {
      session: { day: 10, yearIndex: 0 },
      desks: {
        apiary: [
          {
            colonyId: 'COL-1',
            contractId: 'API-1',
            contractStatus: 'accepted',
            requiredHives: 2,
            requiredHivesPerAcre: requiredHivesPerAcre('pumpkin'),
            contractEndDay: 40,
          },
        ],
      },
    } as unknown as TurnContext;
    const [hive] = apiaryHives(context);
    expect(hive?.requiredHivesPerAcre).toBe(requiredHivesPerAcre('pumpkin'));
    expect(hive?.contractEndDay).toBe(40);
    const [row] = pollinationRows([hive!]);
    expect(row?.requiredHivesPerAcre).toBe(requiredHivesPerAcre('pumpkin'));
    expect(row?.contractEndDay).toBe(40);
  });

  test('ApiaryDesk renders the rate and reservation end in the contract chip', async () => {
    const context = {
      session: { day: 10, yearIndex: 0, roundsLeft: 3 },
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
        apiary: [
          {
            colonyId: 'COL-1',
            healthPct: 85,
            honeyKg: 10,
            inBloom: false,
            contractId: 'API-1',
            contractStatus: 'accepted',
            contractDirection: 'rent-in',
            feeCentsPerHive: 2_500,
            requiredHives: 2,
            requiredHivesPerAcre: requiredHivesPerAcre('pumpkin'),
            contractEndDay: 40,
            deliveryBasis: 'bloom overlap',
          },
        ],
      },
    } as unknown as TurnContext;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(ApiaryDesk, {
          context,
          actions: [],
          onOpenAction: () => undefined,
          detail: undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'tab', { name: 'Pollination' }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain(`${requiredHivesPerAcre('pumpkin')}/ac`);
    expect(text).toContain('ends day 40');
  });
});
