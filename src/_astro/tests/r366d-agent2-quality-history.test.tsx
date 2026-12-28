/** Round-366d agent-2 sweep: the records dialog can switch to a quality history timeline. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';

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
globals['HTMLInputElement'] = window.HTMLInputElement;
globals['HTMLSelectElement'] = window.HTMLSelectElement;
globals['Element'] = window.Element;
globals['Event'] = window.Event;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['ResizeObserver'] = window.ResizeObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['requestAnimationFrame'] = window.requestAnimationFrame.bind(window);
globals['cancelAnimationFrame'] = window.cancelAnimationFrame.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { fireEvent, getByRole } = await import('@testing-library/dom');
const { RecordsDialog } = await import(
  '../src/components/game/records-dialog.tsx'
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

const records = [
  {
    kind: 'grain_lot',
    id: 'LOT-2',
    label: 'Corn lot 2',
    fields: { grade: 'No. 2', moisturePct: 14.5, day: 12 },
  },
  {
    kind: 'grain_lot',
    id: 'LOT-1',
    label: 'Corn lot 1',
    fields: { grade: 'No. 1', moisturePct: 13.5, day: 5 },
  },
] as unknown as EntityRecordView[];

describe('records dialog quality history', () => {
  test('toggles a day-ordered quality timeline', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    mounted = { root, container };
    await act(async () => {
      root.render(
        React.createElement(RecordsDialog, {
          open: true,
          records,
          onClose: () => undefined,
        }),
      );
    });
    await act(async () => {
      fireEvent.click(
        getByRole(container, 'button', { name: 'Quality history' }),
      );
    });
    const text = container.textContent ?? '';
    const day5 = text.indexOf('day 5');
    const day12 = text.indexOf('day 12');
    expect(day5).toBeGreaterThan(-1);
    expect(day12).toBeGreaterThan(day5);
    expect(text).toContain('LOT-1');
    expect(text).toContain('Grade No. 1');
  });
});
