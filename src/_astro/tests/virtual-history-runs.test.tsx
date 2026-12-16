import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import type {
  RunDetail as RunDetailView,
  RunListItem,
  RunsPage,
  SessionDetail,
  TimelineView,
  TranscriptView,
  TurnContext,
} from '../src/api/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#virtual-history-runs]]
// The history, runs and transcript surfaces virtualize with react-window.
// happy-dom has no layout, so the components pass explicit default heights;
// a stubbed fetch serves fixtures for the pages and stores they read.
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/runs' });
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
const { DecisionTracePanel } = await import(
  '../src/components/game/decision-trace-panel.tsx'
);
const { HistoryDesk } = await import('../src/components/game/history-desk.tsx');
const { RunDetail } = await import('../src/islands/RunDetail.tsx');
const { RunsScreen } = await import('../src/islands/RunsScreen.tsx');

const act = React.act;
const realFetch = globalThis.fetch;
let requested: string[] = [];

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

function json(data: unknown): Response {
  return new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

function runFixtures(count: number): RunListItem[] {
  return Array.from({ length: count }, (_, index) => ({
    runRef: `run-ref-${String(index).padStart(3, '0')}`,
    runId: `run-${String(index).padStart(3, '0')}`,
    provider: 'local',
    modelKey: 'model-a',
    seasonId: 'season-1',
    outcome: 'completed',
    navCents: 1_000 + index,
    profitable: index % 2 === 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    status: 'completed',
    hasResultCard: true,
    hasManifest: true,
    hasArchive: false,
  }));
}

function transcriptFixture(count: number): TranscriptView {
  return {
    entries: Array.from({ length: count }, (_, index) => ({
      seq: index + 1,
      tick: index,
      phase: 'morning',
      round: index + 1,
      toolCalls: [`tool_${index}`],
      errorCode: null,
    })),
    total: count,
    providerTurnCount: count,
  };
}

function timelineFixture(count: number): TimelineView {
  return {
    entries: Array.from({ length: count }, (_, index) => ({
      seq: index + 1,
      kind: index % 2 === 0 ? 'event' : 'day_log',
      tick: index,
      day: index,
      phase: 'morning',
      summary: `event ${index}`,
    })),
    diagnostics: [],
  };
}

function detailFixture(runRef: string): RunDetailView {
  return {
    item: {
      runRef,
      runId: runRef,
      provider: 'local',
      modelKey: 'model-a',
      hasResultCard: false,
      hasManifest: false,
      hasArchive: false,
    },
    snapshotCount: 0,
  };
}

function installFetch(routes: {
  runs?: RunsPage;
  detail?: RunDetailView;
  transcript?: TranscriptView;
  timeline?: TimelineView;
}): void {
  globalThis.fetch = ((input: RequestInfo | URL) => {
    const url = String(input);
    requested.push(url);
    if (url.startsWith('/api/runs?')) {
      return Promise.resolve(json(routes.runs ?? { items: [], total: 0 }));
    }
    if (url.includes('/transcript')) {
      return Promise.resolve(
        json(
          routes.transcript ?? {
            entries: [],
            total: 0,
            providerTurnCount: 0,
          },
        ),
      );
    }
    if (url.includes('/timeline')) {
      return Promise.resolve(
        json(routes.timeline ?? { entries: [], diagnostics: [] }),
      );
    }
    if (url.includes('/integrity')) {
      return Promise.resolve(
        json({
          schemaVersion: 1,
          latestSchemaVersion: 1,
          saveCursor: { dayLogId: 1, snapshotId: 1, transcriptId: 1 },
          catalogBinding: {
            runCatalogHash: 'a'.repeat(64),
            currentCatalogHash: 'a'.repeat(64),
            matches: true,
          },
          commitRows: [],
          commitTotal: 0,
        }),
      );
    }
    return Promise.resolve(
      json(
        routes.detail ??
          detailFixture(url.replace(/^\/api\/runs\//, '').split('?')[0] ?? ''),
      ),
    );
  }) as typeof fetch;
}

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

/** Flushes the fetch promise chains that feed stores and useResource. */
async function settle(): Promise<void> {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

beforeEach(() => {
  requested = [];
  window.history.pushState(null, '', '/runs');
});

afterEach(async () => {
  globalThis.fetch = realFetch;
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

describe('virtualized history and runs surfaces', () => {
  test('history desk windows transcript, timeline and inbox entries', async () => {
    installFetch({
      transcript: transcriptFixture(50),
      timeline: timelineFixture(300),
    });
    const context = {
      session: { runRef: 'run-ref-000' },
    } as unknown as TurnContext;
    const detail = {
      session: { runRef: 'run-ref-000' },
      inbox: Array.from({ length: 200 }, (_, index) => ({
        id: `inbox-${index}`,
        tool: 'tool_a',
        code: 'NOTICE',
        at: '2026-01-01T00:00:00.000Z',
        text: `message ${index}`,
      })),
    } as unknown as SessionDetail;
    await render(
      <HistoryDesk
        context={context}
        detail={detail}
        actions={[]}
        onOpenAction={() => undefined}
      />,
    );
    await settle();
    expect(document.body.textContent).toContain('tool_0');
    let rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(50);
    expect(document.body.textContent).not.toContain('tool_49');
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'tab', { name: 'Timeline' })),
    );
    rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(300);
    expect(document.body.textContent).toContain('event 0');
    expect(document.body.textContent).not.toContain('event 299');
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'tab', { name: 'Inbox' })),
    );
    rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(200);
    expect(document.body.textContent).toContain('message 0');
    expect(document.body.textContent).not.toContain('message 199');
  });

  test('runs table windows a long run list and still opens a run', async () => {
    installFetch({ runs: { items: runFixtures(150), total: 150 } });
    await render(<RunsScreen />);
    await settle();
    const rows = document.querySelectorAll('tbody tr[data-index]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(150);
    expect(document.body.textContent).toContain('run-000');
    expect(document.body.textContent).not.toContain('run-149');
    await interact(() =>
      fireEvent.click(getByRole(document.body, 'button', { name: 'run-000' })),
    );
    await settle();
    expect(document.body.textContent).toContain('Back to runs');
    expect(requested).toContain('/api/runs/run-ref-000');
  });

  test('run detail transcript and timeline lists are windowed', async () => {
    installFetch({
      transcript: transcriptFixture(50),
      timeline: timelineFixture(300),
    });
    await render(
      <RunDetail
        runRef="run-ref-000"
        tab="transcript"
        onTab={() => undefined}
        onBack={() => undefined}
      />,
    );
    await settle();
    expect(document.body.textContent).toContain('tool_0');
    const transcriptRows = document.querySelectorAll('[role="listitem"]');
    expect(transcriptRows.length).toBeGreaterThan(0);
    expect(transcriptRows.length).toBeLessThan(50);
    expect(document.body.textContent).not.toContain('tool_49');
    await rerender(
      <RunDetail
        runRef="run-ref-000"
        tab="timeline"
        onTab={() => undefined}
        onBack={() => undefined}
      />,
    );
    await settle();
    expect(document.body.textContent).toContain('event 0');
    const timelineRows = document.querySelectorAll('[role="listitem"]');
    expect(timelineRows.length).toBeGreaterThan(0);
    expect(timelineRows.length).toBeLessThan(300);
    expect(document.body.textContent).not.toContain('event 299');
  });

  test('decision trace rounds are windowed', async () => {
    const entries = Array.from({ length: 150 }, (_, index) => ({
      round: index,
      phase: 'morning',
      tick: index,
      toolCalls: [`tool_${index}`],
    }));
    await render(<DecisionTracePanel entries={entries} />);
    const rows = document.querySelectorAll('[role="listitem"]');
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThan(150);
    expect(document.body.textContent).toContain('Round 0');
    expect(document.body.textContent).not.toContain('Round 149');
  });
});
