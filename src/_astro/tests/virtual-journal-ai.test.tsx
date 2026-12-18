import { afterEach, describe, expect, test } from 'bun:test';
import type { InboxEntryView, RunListItem } from '../src/api/types.ts';
import type { JournalEntry } from '../src/game/language.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#virtual-journal-ai]]
// Same happy-dom harness as virtual-lists.test.tsx: no layout, so the
// components pass defaultHeight values and the animation-frame loop is a
// no-op stub.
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
const { fireEvent, getByRole, getByText } = await import(
  '@testing-library/dom'
);
const { JournalPanel, InboxTab } = await import(
  '../src/components/game/journal-panel.tsx'
);
const { EvidenceIds, EvidenceRows } = await import(
  '../src/components/common/evidence-drawer.tsx'
);
const { AlertList, DeadlineList } = await import(
  '../src/components/play/evidence-lists.tsx'
);
const { RecentRuns } = await import('../src/components/ai/job-list.tsx');
const { GlossaryDialog } = await import(
  '../src/components/game/glossary-dialog.tsx'
);
const { GLOSSARY } = await import('../src/game/glossary.ts');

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

async function interact(run: () => void): Promise<void> {
  await act(async () => {
    run();
  });
}

function journalFixtures(count: number): JournalEntry[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `J-${String(index).padStart(3, '0')}`,
    at: '2026-01-01T00:00:00.000Z',
    day: 1 + Math.floor(index / 4),
    phase: 'morning',
    title: `Turn ${String(index).padStart(3, '0')}`,
    code: 'OK',
    lines: [`line ${String(index).padStart(3, '0')}`],
    category: 'other',
  }));
}

function inboxFixtures(count: number): InboxEntryView[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `I-${String(index).padStart(3, '0')}`,
    tool: 'get_advice',
    code: 'OK',
    text: `note-${String(index).padStart(3, '0')}`,
    at: '2026-01-01T00:00:00.000Z',
  }));
}

function runFixtures(count: number): RunListItem[] {
  return Array.from({ length: count }, (_, index) => ({
    runRef: `run-${String(index).padStart(3, '0')}`,
    provider: 'openrouter',
    modelKey: 'test/model',
    runId: `id-${String(index).padStart(3, '0')}`,
    outcome: 'completed',
    navCents: 100_000,
    hasResultCard: false,
    hasManifest: false,
    hasArchive: false,
  }));
}

function alertFixtures(count: number): unknown[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `A-${String(index).padStart(3, '0')}`,
    message: `Alert ${String(index).padStart(3, '0')}`,
    severity: 'info',
  }));
}

function deadlineFixtures(count: number): unknown[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `D-${String(index).padStart(3, '0')}`,
    kind: 'lease',
    dueDay: index,
    daysUntil: 3,
    amountCents: 100,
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

describe('virtualized journal lists', () => {
  test('turns tab windows a long journal instead of truncating it', async () => {
    await render(
      <JournalPanel
        context={undefined}
        detail={undefined}
        lastResult={undefined}
        journal={journalFixtures(300)}
        devMode={false}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(300);
    expect(document.body.textContent).toContain('Turn 000');
    expect(document.body.textContent).not.toContain('Turn 299');
  });

  test('inbox tab windows a long inbox and keeps the first entry', async () => {
    await render(
      <InboxTab
        entries={inboxFixtures(120)}
        devMode={false}
        records={[]}
        journal={[]}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(120);
    expect(document.body.textContent).toContain('note-000');
    expect(document.body.textContent).not.toContain('note-119');
  });

  test('a short inbox still renders every entry in flow', async () => {
    await render(
      <InboxTab
        entries={inboxFixtures(3)}
        devMode={false}
        records={[]}
        journal={[]}
      />,
    );
    expect(document.querySelectorAll('[role="listitem"]').length).toBe(0);
    expect(document.querySelectorAll('li').length).toBe(3);
    expect(document.body.textContent).not.toContain('Showing 3 of 3');
  });
});

describe('virtualized evidence surfaces', () => {
  test('evidence rows window a long section', async () => {
    await render(
      <EvidenceRows
        rows={Array.from({ length: 100 }, (_, index) => ({
          label: `Row ${String(index).padStart(3, '0')}`,
          value: `value-${String(index).padStart(3, '0')}`,
        }))}
      />,
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(100);
    expect(document.body.textContent).toContain('Row 000');
    expect(document.body.textContent).not.toContain('Row 099');
  });

  test('evidence ids window and keep a focused id visible', async () => {
    await render(
      <EvidenceIds
        ids={Array.from(
          { length: 100 },
          (_, index) => `id-${String(index).padStart(3, '0')}`,
        )}
      />,
    );
    const list = document.querySelector('[role="list"]') as HTMLElement;
    expect(list).not.toBeNull();
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(100);
    expect(document.body.textContent).toContain('id-000');
    expect(document.body.textContent).not.toContain('id-099');
    const copyButtons = [...document.querySelectorAll('button')].filter(
      (button) => button.textContent === 'Copy',
    );
    expect(copyButtons.length).toBeGreaterThan(0);
    await interact(() => copyButtons[copyButtons.length - 1]?.focus());
    expect(list.scrollTop).toBeGreaterThan(0);
  });

  test('alert list windows rows once expanded', async () => {
    await render(<AlertList alerts={alertFixtures(120)} />);
    expect(document.querySelectorAll('[role="listitem"]').length).toBe(0);
    await interact(() =>
      fireEvent.click(getByText(document.body, 'Show all 120')),
    );
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(120);
    expect(document.body.textContent).toContain('Alert 000');
    expect(document.body.textContent).not.toContain('Alert 119');
  });

  test('deadline list windows a long urgency group', async () => {
    await render(<DeadlineList deadlines={deadlineFixtures(120)} />);
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(120);
    expect(document.body.textContent).toContain('Y1 · day 0');
    expect(document.body.textContent).not.toContain('day 119');
  });
});

describe('virtualized AI and handbook lists', () => {
  test('recent runs window a long run list', async () => {
    await render(<RecentRuns runs={runFixtures(120)} loading={false} />);
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(120);
    expect(document.body.textContent).toContain('id-000');
    expect(document.body.textContent).not.toContain('id-119');
  });

  test('handbook windows the full glossary and keeps the first term', async () => {
    await render(<GlossaryDialog open onClose={() => undefined} />);
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(GLOSSARY.length);
    expect(document.body.textContent).toContain(GLOSSARY[0]?.term ?? '');
    expect(document.body.textContent).not.toContain(
      GLOSSARY[GLOSSARY.length - 1]?.term ?? '',
    );
  });

  test('handbook search still narrows to one term in flow', async () => {
    await render(
      <GlossaryDialog open initialQuery="dockage" onClose={() => undefined} />,
    );
    expect(document.querySelectorAll('[role="listitem"]').length).toBe(0);
    expect(document.body.textContent).toContain('Dockage');
    expect(getByRole(document.body, 'dialog')).not.toBeNull();
  });
});
