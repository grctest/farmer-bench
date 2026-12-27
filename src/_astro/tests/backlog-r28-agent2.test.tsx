/** Round-28 animals/finance sweep: wool parasite readout, shear verb and clip receipt. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r28-agent2]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/play?session=A' });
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
globals['ResizeObserver'] = window.ResizeObserver;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { renderToStaticMarkup } = await import('react-dom/server');
const { AnimalsDesk } = await import('../src/components/game/animals-desk.tsx');
const { FinanceDesk } = await import('../src/components/game/finance-desk.tsx');
const act = React.act;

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

async function render(element: React.ReactElement): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
  return container;
}

describe('animals desk wool panel', () => {
  test('render parasite load, clip receipt and the shear action', async () => {
    const container = await render(
      React.createElement(AnimalsDesk, {
        context: {
          session: { day: 30, phase: 'plan', yearIndex: 0 },
          calendar: { yearIndex: 0 },
          tools: [],
          fields: [],
          herds: [
            {
              id: 'H-1',
              species: 'sheep',
              speciesId: 'sheep',
              head: 20,
              healthPct: 90,
              avgWeightKg: 60,
              wool: {
                grade: 'A',
                daysSinceShear: 30,
                clipTakenThisYear: false,
              },
            },
          ],
          housings: [],
          records: [],
          alerts: [],
          deadlines: [],
          marketPrices: [],
          inventory: [],
          workers: [],
          parlourCrew: [],
          finance: { cashCents: 100_000, debtCents: 0, navCents: 100_000 },
          roundBudget: { left: 4 },
          desks: {
            pasture: {
              paddocks: [
                {
                  paddockId: 'P-1',
                  herdId: 'H-1',
                  restDays: 3,
                  restDaysRequired: 21,
                  parasiteLoad: 40,
                  parasiteBand: 'moderate',
                  daysToClean: 3,
                  residualCm: null,
                  residualBand: 'unknown',
                  fenceOk: true,
                  waterHeated: false,
                  rotation: { ok: false, code: 'X', restDaysShort: 18 },
                  basis: 'engine',
                  enablingTool: 'rotate_pasture',
                },
              ],
              stocking: [],
              leases: [],
              pastureAcres: 20,
              acresPerAum: 2,
              grazingCapacityAum: 10,
              enablingTool: 'manage_pasture',
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [
          {
            id: 'shear-wool',
            verb: 'animals',
            label: 'Shear the flock',
            description: 'Take the fleece.',
            toolName: 'shear_wool',
            available: true,
            propertyKeys: ['herd_id'],
            suggestedValues: {},
            targets: [],
            inputs: [],
          },
        ] as never,
        onOpenAction: () => undefined,
      }),
    );
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Open herd page for H-1' }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'tab', { name: /Wool/i }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Parasite load');
    expect(text).toContain('40 · moderate');
    expect(text).toContain('Clip receipt');
    expect(text).toContain('Shear the flock');
  });

  test('disables the shear action when the clip is already taken this year', async () => {
    const container = await render(
      React.createElement(AnimalsDesk, {
        context: {
          session: { day: 30, phase: 'plan', yearIndex: 0 },
          calendar: { yearIndex: 0 },
          tools: [],
          fields: [],
          herds: [
            {
              id: 'H-1',
              species: 'sheep',
              speciesId: 'sheep',
              head: 20,
              healthPct: 90,
              avgWeightKg: 60,
              wool: { grade: 'A', daysSinceShear: 30, clipTakenThisYear: true },
            },
          ],
          housings: [],
          records: [],
          alerts: [],
          deadlines: [],
          marketPrices: [],
          inventory: [],
          workers: [],
          parlourCrew: [],
          finance: { cashCents: 100_000, debtCents: 0, navCents: 100_000 },
          roundBudget: { left: 4 },
          desks: {},
        } as unknown as TurnContext,
        detail: undefined,
        actions: [
          {
            id: 'shear-wool',
            verb: 'animals',
            label: 'Shear the flock',
            description: 'Take the fleece.',
            toolName: 'shear_wool',
            available: true,
            propertyKeys: ['herd_id'],
            suggestedValues: {},
            targets: [],
            inputs: [],
          },
        ] as never,
        onOpenAction: () => undefined,
      }),
    );
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Open herd page for H-1' }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'tab', { name: /Wool/i }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain('clip already taken this year');
  });
});

describe('finance desk loan amortisation estimate', () => {
  test('shows interest and principal split for a loan with rate and balance', () => {
    const markup = renderToStaticMarkup(
      React.createElement(FinanceDesk, {
        context: {
          turnId: 't',
          session: { day: 20, phase: 'morning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [],
          records: [
            {
              kind: 'loan',
              id: 'L-1',
              fields: {
                principalCents: 10_000,
                remainingCents: 5_000,
                ratePct: 6,
                paymentCents: 1_000,
              },
            },
          ],
          marketPrices: [],
          finance: { cashCents: 1000 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {},
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('next payment estimate');
    expect(markup).toContain('$0.25 interest');
  });
});

describe('animals desk pen status', () => {
  test('shows pen density and water reserve days on the feed tab', async () => {
    const container = await render(
      React.createElement(AnimalsDesk, {
        context: {
          session: { day: 30, phase: 'plan', yearIndex: 0 },
          calendar: { yearIndex: 0 },
          tools: [],
          fields: [],
          herds: [
            {
              id: 'H-1',
              species: 'sheep',
              speciesId: 'sheep',
              head: 20,
              healthPct: 90,
              capacityHead: 40,
              nutrition: { waterDaysRemaining: 2 },
            },
          ],
          housings: [],
          records: [],
          alerts: [],
          deadlines: [],
          marketPrices: [],
          inventory: [],
          workers: [],
          parlourCrew: [],
          finance: { cashCents: 100_000, debtCents: 0, navCents: 100_000 },
          roundBudget: { left: 4 },
          desks: {},
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Open herd page for H-1' }),
      );
    });
    await act(async () => {
      fireEvent.click(getByRole(container, 'tab', { name: /Feed/i }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Pen density: 20 / 40 head (50% of capacity)');
    expect(text).toContain('Water delivery: 2 day(s) of reserve');
  });
});

describe('finance desk broker obligation', () => {
  test('sums open margin call shortfall as owed to broker', () => {
    const markup = renderToStaticMarkup(
      React.createElement(FinanceDesk, {
        context: {
          turnId: 't',
          session: { day: 20, phase: 'morning' },
          observation: undefined,
          weather: { today: {}, days: [] },
          alerts: [],
          deadlines: [],
          records: [],
          marketPrices: [],
          finance: { cashCents: 1000 },
          tools: [],
          roundBudget: { used: 0, left: 3, max: 3 },
          desks: {
            sales: {
              marketPositions: {
                futures: [
                  {
                    id: 'F-1',
                    cropId: 'corn',
                    side: 'long',
                    quantityBu: 100,
                    entryPriceCents: 400,
                    markCents: 390,
                    unrealizedCents: -1000,
                    marginCents: 5000,
                    marginAssetCents: 4000,
                    marginCallRisk: true,
                    marginCallAmountCents: 1000,
                    expiryDay: 30,
                    expiryYearIndex: 0,
                  },
                ],
                options: [],
              },
            },
          },
        } as never,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(markup).toContain('Broker obligation');
    expect(markup).toContain('Owed to broker');
    expect(markup).toContain('$10.00');
  });
});
