/** Round-45 animals desk: milk SCC discount and missed-milking factor rows. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r45-agent1]]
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
const { AnimalsDesk } = await import(
  '../src/components/game/animals-desk.tsx'
);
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

function dairyContext(quality: Record<string, unknown>): TurnContext {
  return {
    session: { day: 30, phase: 'plan', yearIndex: 0 },
    calendar: { yearIndex: 0 },
    tools: [],
    fields: [],
    herds: [
      {
        id: 'H-1',
        species: 'dairy_cow',
        speciesId: 'dairy_cow',
        head: 40,
        healthPct: 90,
        tankTempC: 4,
        milk: { fatPct: 3.6, proteinPct: 3.1 },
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
    desks: { quality: { dairy: [{ herdId: 'H-1', ...quality }] } },
  } as unknown as TurnContext;
}

async function openMilkingTab(container: HTMLElement): Promise<void> {
  await act(async () => {
    fireEvent.click(
      getByRole(container, 'button', { name: 'Open herd page for H-1' }),
    );
  });
  await act(async () => {
    fireEvent.click(getByRole(container, 'tab', { name: /Milking/i }));
  });
}

describe('round-45 milk settlement factors', () => {
  test('renders the engine SCC discount and missed-milking factor', async () => {
    const container = await render(
      React.createElement(AnimalsDesk, {
        context: dairyContext({
          milkGrade: {
            grade: 'standard',
            multiplier: 0.92,
            reasons: ['elevated SCC'],
          },
          sccDiscountFactor: 0.92,
          missedMilkingFactor: 0.85,
        }),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    await openMilkingTab(container);
    const text = container.textContent ?? '';
    expect(text).toContain('Milk grade');
    expect(text).toContain('SCC discount');
    expect(text).toContain('×0.92');
    expect(text).toContain('Milking yield factor');
    expect(text).toContain('×0.85');
  });

  test('omits the SCC discount row when the observation publishes none', async () => {
    const container = await render(
      React.createElement(AnimalsDesk, {
        context: dairyContext({}),
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    await openMilkingTab(container);
    const text = container.textContent ?? '';
    expect(text).not.toContain('Milking yield factor');
    expect(text).not.toContain('×0.92');
  });
});
