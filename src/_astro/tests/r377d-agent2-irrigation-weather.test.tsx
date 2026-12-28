/** Round-377d agent-2 sweep: the irrigation wizard embeds today's weather beside the decision. */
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
const { IrrigationPassWizard } = await import(
  '../src/components/game/irrigation-pass-wizard.tsx'
);
const { harnessContext } = await import('../src/dev/dialog-context.ts');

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

describe('irrigation wizard weather line', () => {
  test('shows today rain, ET0 and wind in the preview', async () => {
    const base = harnessContext();
    const context = {
      ...base,
      weather: {
        today: {
          tMinC: 12,
          tMaxC: 27,
          precipMm: 0.4,
          et0Mm: 4.2,
          solarMj: 20,
          windMs: 2.1,
          relativeHumidityPct: 55,
        },
        days: [],
      },
    } as unknown as TurnContext;
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(IrrigationPassWizard, {
          context,
          actions: [],
          onOpenAction: () => undefined,
          onClose: () => undefined,
        }),
      );
    });
    for (const step of [0, 1, 2]) {
      await act(async () => {
        const button = getByRole(container, 'button', { name: 'Review' });
        fireEvent.click(button);
      });
      void step;
    }
    expect(container.textContent).toContain('Weather');
    expect(container.textContent).toContain('Rain 0.4 mm · ET0 4.2 mm · wind 2.1 m/s');
  });
});
