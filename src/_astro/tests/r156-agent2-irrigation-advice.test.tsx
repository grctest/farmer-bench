/** Round-156 agent-2 sweep: irrigation wizard states the sensor fallback. */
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

async function renderWithAdvice(sensorDerived: boolean): Promise<HTMLElement> {
  const base = harnessContext();
  const fields = base.fields.map((entry, index) =>
    index === 0
      ? {
          ...(entry as Record<string, unknown>),
          irrigationAdvice: {
            advisedMm: 18,
            uncappedDeficitMm: 18,
            observedMoistureMm: 71,
            confidencePct: 62,
            sensorDerived,
            sensorCount: sensorDerived ? 2 : 0,
          },
        }
      : entry,
  );
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(
      React.createElement(IrrigationPassWizard, {
        context: { ...base, fields } as unknown as TurnContext,
        actions: [],
        onOpenAction: () => undefined,
        onClose: () => undefined,
      }),
    );
  });
  await act(async () => {
    fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
  });
  await act(async () => {
    fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
  });
  await act(async () => {
    fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
  });
  return container;
}

describe('irrigation wizard advice provenance', () => {
  test('states the farm-estimate fallback when no live sensor backs the advice', async () => {
    const container = await renderWithAdvice(false);
    expect(container.textContent).toContain('farm estimate band');
    expect(container.textContent).toContain('no live soil sensor');
  });

  test('states the live sensor count when the advice is sensor-derived', async () => {
    const container = await renderWithAdvice(true);
    expect(container.textContent).toContain('sensor-derived (2 live sensors)');
  });
});

