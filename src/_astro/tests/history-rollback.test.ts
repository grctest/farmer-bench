import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  RunIntegrityView,
  SessionDetail,
  TranscriptView,
  TurnContext,
} from '../src/api/types.ts';
import {
  ROLLBACK_SEAMS,
  RollbackPanel,
} from '../src/components/game/history-desk.tsx';
import type { Resource } from '../src/hooks/use-resource.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#history-rollback]]
const detail: SessionDetail = {
  session: {
    sessionId: 'session-1',
    runRef: 'run_0123456789abcdef',
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'student',
    seedVisible: false,
    day: 4,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 5,
    cashCents: 123450,
    debtCents: 1000,
    navCents: 200000,
    autonomyLabel: 'human',
    practice: true,
    resumable: true,
    rulesetId: 'realism_v1',
    catalogHash: 'c'.repeat(64),
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
  },
};

const integrity: RunIntegrityView = {
  schemaVersion: 10,
  latestSchemaVersion: 10,
  saveCursor: { dayLogId: 42, snapshotId: 7, transcriptId: 99 },
  catalogBinding: {
    runCatalogHash: 'a'.repeat(64),
    currentCatalogHash: 'a'.repeat(64),
    matches: true,
  },
  commitRows: [
    {
      seq: 3,
      tick: 33,
      day: 3,
      yearIndex: 0,
      phase: 'evening',
      stateHash: 'f'.repeat(64),
    },
    {
      seq: 2,
      tick: 22,
      day: 2,
      yearIndex: 0,
      phase: 'morning',
      stateHash: 'e'.repeat(64),
    },
  ],
  commitTotal: 2,
};

const guards: TurnContext['guards'] = {
  locks: [
    {
      tool: 'plant_crop',
      failures: 2,
      locked: true,
      clearingPhase: 'afternoon',
    },
    {
      tool: 'sell_grain',
      failures: 1,
      locked: false,
      clearingPhase: 'afternoon',
    },
  ],
};

const transcript: TranscriptView = {
  entries: [],
  total: 12,
  providerTurnCount: 3,
};

function loaded<T>(data: T): Resource<T> {
  return { data, loading: false };
}

function textOf(props: {
  detail: SessionDetail | undefined;
  snapshots?: Resource<RunIntegrityView>;
  guards?: TurnContext['guards'];
  transcript?: Resource<TranscriptView>;
}): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(
    createElement(RollbackPanel, props),
  );
  return window.document.body.textContent ?? '';
}

describe('rollback panel', () => {
  test('shows the session fields the view proves', () => {
    const text = textOf({ detail });
    expect(text).toContain('run_0123456789abcdef');
    expect(text).toContain('awaiting_turn');
    expect(text).toContain('$1,234.50');
    expect(text).toContain('$2,000.00');
    expect(text).toContain('realism_v1');
    expect(text).toContain('c'.repeat(64));
  });

  test('lists committed snapshots newest first with the latest marked', () => {
    const text = textOf({ detail, snapshots: loaded(integrity) });
    expect(text).toContain('day 3 · evening');
    expect(text).toContain('day 2 · morning');
    expect(text).toContain('f'.repeat(64));
    expect(text).toContain('latest');
    expect(text).toContain('Save cursor: snapshot 7');
    expect(text).toContain('2 committed snapshot(s)');
    expect(text.indexOf('day 3 · evening')).toBeLessThan(
      text.indexOf('day 2 · morning'),
    );
  });

  test('names the branch source and keeps branching a practice action', () => {
    expect(textOf({ detail, snapshots: loaded(integrity) })).toContain(
      'Branch source: the latest committed snapshot',
    );
    const ranked: SessionDetail = {
      session: { ...detail.session, practice: false },
    };
    expect(textOf({ detail: ranked, snapshots: loaded(integrity) })).toContain(
      'Branching is a practice-run action',
    );
  });

  test('shows live strike and lock counters', () => {
    const text = textOf({ detail, guards });
    expect(text).toContain('3 identical failure(s) · 1 locked call(s)');
    expect(text).toContain('plant_crop');
    expect(text).toContain('locked');
    expect(text).toContain('clears in afternoon');
    expect(text).toContain('Failure counts: 3 live');
    expect(text).toContain('Locked calls: 1 live');
  });

  test('marks seams without a before and after value, never restored', () => {
    const text = textOf({
      detail,
      snapshots: loaded(integrity),
      guards,
      transcript: loaded(transcript),
    });
    for (const seam of ROLLBACK_SEAMS) {
      expect(text).toContain(`${seam}:`);
    }
    expect(text).toContain('Grid: not published');
    expect(text).toContain('Reflection counter: not published');
    expect(text).toContain('Store checkpoint: snapshot 7 (current)');
    expect(text).toContain('Transcript length: 12 entries (current)');
    expect(text).toContain('Current transcript length: 12 entries');
    expect(text).toContain('a second transcript point are not published');
    expect(text).not.toContain('restored');
  });

  test('keeps the missing-session state honest', () => {
    const text = textOf({ detail: undefined });
    expect(text).toContain('Loading session…');
    expect(text).toContain('Seam checklist');
    expect(text).toContain('Snapshot evidence is not loaded in this view');
  });
});
