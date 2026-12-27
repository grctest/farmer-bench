/** Round-29 animals/market sweep: yard checks, segregation value-lost and gating. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r29-agent2]]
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
const { AnimalsDesk } = await import('../src/components/game/animals-desk.tsx');
const { mixingWarning } = await import('../src/game/lot-quality.ts');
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

describe('animals desk yard checks', () => {
  test('shows fenced, watered and sheltered yard rows on the protection tab', async () => {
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
              shelterKind: 'barn',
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
                  parasiteLoad: 10,
                  parasiteBand: 'low',
                  daysToClean: 0,
                  residualCm: null,
                  residualBand: 'unknown',
                  fenceOk: false,
                  waterHeated: true,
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
      fireEvent.click(getByRole(container, 'tab', { name: /Protection/i }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Yard secured');
    expect(text).toContain('fence open');
    expect(text).toContain('heated trough');
    expect(text).toContain('Yard sheltered');
    expect(text).toContain('Barn');
  });
});

describe('mixing warning value lost', () => {
  test('names the quote at risk from bin mixing dockage', () => {
    const warning = mixingWarning({
      quantity: 1000,
      unit: 'bu',
      netQuoteCentsPerUnit: 450,
      binMixingDockagePct: 0.02,
    } as never);
    expect(warning).toContain('2%');
    expect(warning).toContain('$90.00');
    expect(warning).toContain('at risk');
  });
});

describe('animals desk newborn care rows', () => {
  test('shows newborn bedding age, falling trend and shelter on the litter tab', async () => {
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
              species: 'swine',
              speciesId: 'swine',
              head: 10,
              healthPct: 90,
              newbornHead: 3,
              newbornCare: {
                beddingAgeDays: 5,
                conditionTrendFalling: true,
                shelterKind: 'barn',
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
      fireEvent.click(getByRole(container, 'tab', { name: /Litter/i }));
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Newborn bedding age');
    expect(text).toContain('5 d');
    expect(text).toContain('Newborn condition trend');
    expect(text).toContain('Newborn shelter');
  });
});
