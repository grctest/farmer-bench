/** Round-369e agent-2 sweep: the office has an Audit desk rendering the boundary verdicts and probe audit. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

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
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['ResizeObserver'] = window.ResizeObserver;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const act = React.act;
const { createRoot } = await import('react-dom/client');
const { OfficeDialog } = await import(
  '../src/components/game/office-dialog.tsx'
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
    session: { day: 3, phase: 'plan', yearIndex: 0 },
    calendar: { yearIndex: 0 },
    tools: [],
    fields: [],
    herds: [],
    housings: [],
    records: [],
    alerts: [],
    deadlines: [],
    marketPrices: [],
    inventory: [],
    workers: [],
    parlourCrew: [],
    finance: {
      cashCents: 100_000,
      debtCents: 0,
      navCents: 100_000,
      operatingLineCents: 50_000,
    },
    roundBudget: { left: 4 },
    boundaryVerdicts: [
      { domain: 'finance', ok: true },
      { domain: 'inventory', ok: false, error: 'negative quantity' },
    ],
    uniquenessChecks: [
      { collection: 'inventory', count: 4, unique: true },
    ],
    probeAudit: [
      { family: 'unbalanced', ok: false, detail: 'ledger off by $5' },
    ],
    desks: {},
  } as unknown as TurnContext;
}

describe('office audit desk', () => {
  test('renders the boundary verdicts, uniqueness checks and probe audit rows', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(OfficeDialog, {
          open: true,
          focus: { tab: 'audit' },
          context: context(),
          detail: undefined,
          actions: [] as never,
          onOpenAction: () => undefined,
          onOpenToolIndex: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    const text = container.textContent ?? '';
    expect(text).toContain('Audit');
    expect(text).toContain('pass · finance');
    expect(text).toContain('fail · inventory — negative quantity');
    expect(text).toContain('unique · inventory (4)');
    expect(text).toContain('fail · unbalanced · ledger off by $5');
  });
});
