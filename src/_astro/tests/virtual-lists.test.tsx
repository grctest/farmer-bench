import { afterEach, describe, expect, test } from 'bun:test';
import type { EntityRecordView, LogLine } from '../src/api/types.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#virtual-lists]]
// The virtualized lists need a DOM with a window; layout stays empty in
// happy-dom, so the components pass defaultHeight values that render rows.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/' });
// react-window runs an animation-frame loop to correct scroll offsets for
// dynamic row heights; happy-dom has no layout to converge on, so keep the
// synchronous scroll only and avoid an endless loop between tests.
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
const { fireEvent, getByLabelText, getByRole, queryByText } = await import(
  '@testing-library/dom'
);
const { RecordsDialog } = await import(
  '../src/components/game/records-dialog.tsx'
);
const { ToolIndexDialog } = await import(
  '../src/components/game/tool-index-dialog.tsx'
);
const { LogPanel } = await import('../src/components/ai/log-panel.tsx');

const act = React.act;

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

async function render(element: React.ReactElement): Promise<void> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
}

async function rerender(element: React.ReactElement): Promise<void> {
  if (mounted === undefined) throw new Error('nothing mounted');
  await act(async () => {
    mounted?.root.render(element);
  });
}

async function interact(run: () => void): Promise<void> {
  await act(async () => {
    run();
  });
}

function recordFixtures(count: number): EntityRecordView[] {
  return Array.from({ length: count }, (_, index) => ({
    kind: index % 2 === 0 ? 'field' : 'herd',
    id: `rec-${String(index).padStart(3, '0')}`,
    label: `Record ${index}`,
  }));
}

function actionFixtures(count: number): GameActionView[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `chore-${index}`,
    verb: 'specialist',
    label: `Action ${index}`,
    description: `Does thing ${index}.`,
    toolName: `tool_${index}`,
    available: true,
    domain: index % 2 === 0 ? 'crops' : 'market',
    propertyKeys: [],
    suggestedValues: {},
    targets: [],
    inputs: [],
  }));
}

function logFixtures(count: number): LogLine[] {
  return Array.from({ length: count }, (_, index) => ({
    seq: index + 1,
    stream: 'stdout',
    at: '2026-01-01T00:00:00.000Z',
    line: JSON.stringify({ level: 'info', message: `line ${index + 1}` }),
  }));
}

afterEach(async () => {
  if (mounted !== undefined) {
    const { root, container } = mounted;
    await act(async () => {
      root.unmount();
    });
    container.remove();
    mounted = undefined;
  }
  document.body.innerHTML = '';
});

describe('virtualized record and tool lists', () => {
  test('records dialog renders only a window of a long list', async () => {
    await render(
      <RecordsDialog
        open
        records={recordFixtures(400)}
        onClose={() => undefined}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(400);
    expect(document.body.textContent).toContain('rec-000');
    expect(document.body.textContent).not.toContain('rec-399');
  });

  test('records search narrows rows and shows the empty state', async () => {
    await render(
      <RecordsDialog
        open
        records={recordFixtures(400)}
        onClose={() => undefined}
      />,
    );
    const search = getByLabelText(document.body, 'Search records');
    await interact(() =>
      fireEvent.input(search, { target: { value: 'rec-042' } }),
    );
    expect(document.body.textContent).toContain('1 of 400');
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBe(1);
    expect(rows[0]?.textContent).toContain('rec-042');
    await interact(() =>
      fireEvent.input(search, { target: { value: 'no-such-record' } }),
    );
    expect(queryByText(document.body, 'No matching records.')).not.toBeNull();
  });

  test('records kind filter narrows the list', async () => {
    await render(
      <RecordsDialog
        open
        records={recordFixtures(400)}
        onClose={() => undefined}
      />,
    );
    await interact(() =>
      fireEvent.change(getByLabelText(document.body, 'Record kind'), {
        target: { value: 'herd' },
      }),
    );
    expect(document.body.textContent).toContain('200 of 400');
    expect(
      document.querySelectorAll('[role="listitem"]')[0]?.textContent,
    ).toContain('rec-001');
  });

  test('focusing a row keeps it visible in the virtualized list', async () => {
    await render(
      <RecordsDialog
        open
        records={recordFixtures(400)}
        onClose={() => undefined}
      />,
    );
    const list = document.querySelector('[role="list"]');
    expect(list).not.toBeNull();
    const copyButtons = [...document.querySelectorAll('button')].filter(
      (button) => button.textContent === 'Copy id',
    );
    expect(copyButtons.length).toBeGreaterThan(0);
    await interact(() => copyButtons[copyButtons.length - 1]?.focus());
    expect((list as HTMLElement).scrollTop).toBeGreaterThan(0);
  });

  test('tool index virtualizes and choosing a row still works', async () => {
    const chosen: GameActionView[] = [];
    await render(
      <ToolIndexDialog
        open
        actions={actionFixtures(200)}
        onChoose={(action) => chosen.push(action)}
        onClose={() => undefined}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(200);
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: /Action 0/ })),
    );
    expect(chosen[0]?.id).toBe('chore-0');
  });

  test('log panel windows the newest lines inside role=log', async () => {
    await render(
      <LogPanel logs={logFixtures(1200)} onClear={() => undefined} />,
    );
    expect(document.querySelector('[role="log"]')).not.toBeNull();
    const log = document.querySelector('[role="list"]');
    expect(log).not.toBeNull();
    expect(document.body.textContent).toContain('line 201');
    expect(document.body.textContent).not.toContain('line 200');
    expect(document.body.textContent).toContain(
      'Showing the newest 1000 of 1200 matching lines.',
    );
    await interact(() => log?.dispatchEvent(new Event('scroll')));
    expect(document.body.textContent).toContain('line 1200');
  });

  test('log panel auto-scroll follows new lines only while enabled', async () => {
    await render(
      <LogPanel logs={logFixtures(1200)} onClear={() => undefined} />,
    );
    const log = document.querySelector('[role="list"]') as HTMLElement;
    expect(log.scrollTop).toBeGreaterThan(0);
    await interact(() =>
      fireEvent.click(getByLabelText(document.body, 'Auto-scroll')),
    );
    log.scrollTop = 0;
    await rerender(
      <LogPanel logs={logFixtures(1210)} onClear={() => undefined} />,
    );
    expect(log.scrollTop).toBe(0);
    await interact(() =>
      fireEvent.click(getByLabelText(document.body, 'Auto-scroll')),
    );
    expect(log.scrollTop).toBeGreaterThan(0);
  });
});
