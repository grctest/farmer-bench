/** Round-349d agent-2 sweep: records dialog renders quality facts and a quality filter. */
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
const { fireEvent, getByLabelText } = await import('@testing-library/dom');
const { RecordsDialog, qualityFacts } = await import(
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
    id: 'LOT-1',
    label: 'Corn lot',
    fields: { grade: 'No. 2', moisturePct: 14.5 },
  },
  { kind: 'loan', id: 'LOAN-1', label: 'Operating loan', fields: {} },
] as unknown as EntityRecordView[];

describe('records dialog quality facts', () => {
  test('formats the quality fields on a record', () => {
    expect(qualityFacts(records[0]!)).toBe('Grade No. 2 · Moisture Pct 14.5');
    expect(qualityFacts(records[1]!)).toBeUndefined();
  });

  test('shows the facts on the row and filters to quality records', async () => {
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
    expect(document.body.textContent).toContain('Grade No. 2');
    await act(async () => {
      fireEvent.change(getByLabelText(document.body, 'Record kind'), {
        target: { value: '__quality__' },
      });
    });
    expect(document.body.textContent).toContain('LOT-1');
    expect(document.body.textContent).not.toContain('LOAN-1');
  });
});
