/** Round-356d agent-2 sweep: the land desk explains the published rent band beside the parcel rows. */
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
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const act = React.act;
const { createRoot } = await import('react-dom/client');
const { LandDesk } = await import('../src/components/game/land-desk.tsx');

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
    session: { day: 10, yearIndex: 0 },
    fields: [],
    records: [
      {
        id: 'P-1',
        kind: 'parcel',
        label: 'Bottom quarter',
        fields: { acres: 80, soilClass: 'silt loam', rentCentsPerAcre: 22000 },
      },
    ],
    deadlines: [],
    alerts: [],
    desks: {
      catalogues: {
        rentBand: { minCentsPerAcre: 15000, maxCentsPerAcre: 28000 },
      },
    },
  } as unknown as TurnContext;
}

describe('land desk rent band', () => {
  test('renders the published per-acre rent band and its soil explanation', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(LandDesk, {
          context: context(),
          actions: [] as never,
          onOpenAction: () => undefined,
        }),
      );
    });
    expect(container.textContent).toContain('Rent band $150.00–$280.00 per acre');
    expect(container.textContent).toContain('weaker soil carries a lower rent band');
  });

  test('omits the note when no band is published', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    const bare = context();
    (bare as { desks: unknown }).desks = {};
    await act(async () => {
      root.render(
        React.createElement(LandDesk, {
          context: bare,
          actions: [] as never,
          onOpenAction: () => undefined,
        }),
      );
    });
    expect(container.textContent).not.toContain('Rent band');
  });
});
