/** Round-379 agent-2 sweep: the irrigation wizard names fields instead of leaking raw field ids. */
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

describe('irrigation wizard field names', () => {
  test('names the pivot field instead of the raw id', async () => {
    const base = harnessContext();
    const context = {
      ...base,
      machines: [
        {
          machineId: 'P-1',
          equipmentId: 'center_pivot',
          installedFieldId: 'F-002',
          condition: 90,
        },
      ],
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
    await act(async () => {
      fireEvent.click(getByRole(container, 'button', { name: 'Review' }));
    });
    expect(container.textContent).toContain('A pivot is installed on field');
    expect(container.textContent).toContain('Field 2');
    expect(container.textContent).not.toContain('F-002');
  });
});
