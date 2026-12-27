/** Round 85: protection option cards mark catalog cost as reference only. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';

const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
window.requestAnimationFrame = (() => 0) as unknown as typeof window.requestAnimationFrame;
window.cancelAnimationFrame = (() => undefined) as unknown as typeof window.cancelAnimationFrame;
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
const { PestDesk } = await import('../src/components/game/pest-desk.tsx');
const { harnessContext } = await import('../src/dev/dialog-context.ts');
const act = React.act;

let mounted:
  | { readonly root: ReturnType<typeof createRoot>; readonly container: HTMLElement }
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

// @lat: [[unit-dashboard-web#Web dashboard tests#r85-agent3-protection-cost-copy]]
describe('protection option catalog cost copy', () => {
  test('labels the catalog cost as reference only', async () => {
    const base = harnessContext() as unknown as TurnContext;
    const context = {
      ...base,
      fields: [{ fieldId: 'F-001', cropId: 'corn', acres: 40 }],
      desks: {
        ...(base.desks ?? {}),
        pest: {
          fieldPests: [
            {
              fieldId: 'F-001',
              cropId: 'corn',
              cropValueCentsPerAcre: 101_200,
              profiles: [
                {
                  profileId: 'corn_rootworm',
                  name: 'Corn rootworm',
                  kind: 'insect',
                  actionThreshold: 0.4,
                  maxYieldLossPct: 0.25,
                  provisional: false,
                  treatmentCostCentsPerAcre: 2_600,
                  treatmentEfficacy: 0.8,
                },
              ],
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const container = await render(
      React.createElement(PestDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    await act(async () => {
      fireEvent.click(getByRole(container, 'tab', { name: 'Compare' }));
    });
    expect(container.textContent ?? '').toContain(
      'reference only - not charged',
    );
  });
});
