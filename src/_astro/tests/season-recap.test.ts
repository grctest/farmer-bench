import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type {
  FarmScoreView,
  SessionView,
  TurnContext,
} from '../src/api/types.ts';
import { SeasonRecap } from '../src/components/game/season-recap.tsx';
import {
  buildSeasonRecap,
  type SeasonRecapInput,
} from '../src/game/season-recap.ts';

function session(overrides: Partial<SessionView> = {}): SessionView {
  return {
    sessionId: 'session-1',
    runRef: 'run-1',
    mode: 'manual',
    status: 'completed',
    participant: 'local',
    seedVisible: false,
    day: 365,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'night',
    roundsLeft: 2,
    cashCents: 1_250_000,
    debtCents: 400_000,
    navCents: 3_100_000,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    ...overrides,
  };
}

function context(
  overrides: {
    finance?: Partial<TurnContext['finance']>;
    roundBudget?: Partial<TurnContext['roundBudget']>;
  } = {},
): TurnContext {
  return {
    finance: {
      cashCents: 1_260_000,
      debtCents: 390_000,
      operatingLineCents: 500_000,
      navCents: 3_200_000,
      ...overrides.finance,
    },
    roundBudget: { used: 42, left: 3, max: 45, ...overrides.roundBudget },
  } as unknown as TurnContext;
}

function score(overrides: Partial<FarmScoreView> = {}): FarmScoreView {
  return {
    outcome: 'completed',
    profitable: true,
    profitCents: 275_000,
    opening: { total: 2_825_000, cash: 500_000 },
    terminal: {
      total: 3_100_000,
      cash: 1_250_000,
      livestock: 800_000,
      apiary: 50_000,
      growingCrops: 200_000,
      inventory: 100_000,
    },
    ...overrides,
  };
}

function entry(category: string, code: string, day = 10) {
  return { category, code, day };
}

function fullInput(
  overrides: Partial<SeasonRecapInput> = {},
): SeasonRecapInput {
  return {
    session: session(),
    context: context(),
    score: score(),
    journal: [
      entry('crops', 'OK'),
      entry('crops', 'INSUFFICIENT_FUNDS'),
      entry('animals', 'HOUSING_CAP_EXCEEDED'),
      entry('money', 'INSUFFICIENT_FUNDS'),
      entry('other', 'QUEUED'),
    ],
    ...overrides,
  };
}

describe('buildSeasonRecap', () => {
  test('builds every section from a full input', () => {
    const recap = buildSeasonRecap(fullInput());
    expect(recap.summary.daysPlayed.value).toBe('365 of 365 days');
    expect(recap.summary.yearIndex.value).toBe('Year 1');
    expect(recap.summary.finalPhase.value).toBe('Night');
    expect(recap.summary.roundsUsed.value).toBe('42 of 45 rounds');
    expect(recap.money.settled.map((row) => [row.label, row.cents])).toEqual([
      ['Cash', 1_260_000],
      ['Debt', 390_000],
      ['Operating line', 500_000],
      ['NAV', 3_200_000],
    ]);
    expect(recap.score.total).toMatchObject({
      state: 'reported',
      cents: 3_100_000,
      value: '$31,000.00',
    });
    expect(recap.score.gates.map((row) => row.value)).toEqual([
      'Completed',
      'Yes',
    ]);
    expect(recap.decisions.categories.map((row) => row.value)).toEqual([
      '2 decisions',
      '1 decision',
      '1 decision',
      '1 decision',
    ]);
    expect(recap.next).toEqual([
      'Start a new season',
      'Review the run report',
      'Try practice mode',
    ]);
  });

  test('reports missing score and context honestly instead of zero', () => {
    const recap = buildSeasonRecap({
      session: session({ navCents: undefined }),
    });
    expect(recap.summary.roundsUsed.state).toBe('not reported');
    expect(recap.summary.roundsUsed.value).toBeUndefined();
    expect(
      recap.money.settled.find((row) => row.label === 'Operating line'),
    ).toMatchObject({ state: 'not reported' });
    expect(
      recap.money.settled.find((row) => row.label === 'NAV'),
    ).toMatchObject({ state: 'not reported' });
    for (const row of recap.money.estimated) {
      expect(row.state).toBe('not reported');
      expect(row.cents).toBeUndefined();
    }
    expect(recap.score.total.state).toBe('not reported');
    expect(recap.score.components[0]?.state).toBe('not reported');
    expect(recap.score.gates.every((row) => row.state === 'not reported')).toBe(
      true,
    );
    expect(
      recap.decisions.categories.every((row) => row.state === 'not reported'),
    ).toBe(true);
    expect(recap.decisions.failures[0]?.state).toBe('not reported');
  });

  test('keeps a reported zero and never invents one', () => {
    const recap = buildSeasonRecap({
      session: session({ cashCents: 0, debtCents: 0 }),
    });
    const cash = recap.money.settled.find((row) => row.label === 'Cash');
    expect(cash).toMatchObject({ state: 'settled', cents: 0 });
    const herd = recap.money.estimated.find(
      (row) => row.label === 'Herd value',
    );
    expect(herd?.state).toBe('not reported');
    expect(herd?.cents).toBeUndefined();
  });

  test('separates settled money from estimated projections', () => {
    const recap = buildSeasonRecap(fullInput());
    const settledLabels = recap.money.settled.map((row) => row.label);
    const estimatedLabels = recap.money.estimated.map((row) => row.label);
    expect(settledLabels).not.toContain('Herd value');
    expect(estimatedLabels).not.toContain('Cash');
    expect(recap.money.settled.every((row) => row.state === 'settled')).toBe(
      true,
    );
    expect(
      recap.money.estimated.every((row) => row.state === 'estimated'),
    ).toBe(true);
    expect(recap.money.estimated[0]).toMatchObject({
      label: 'Herd value',
      cents: 850_000,
    });
    expect(recap.money.estimated[0]?.detail).toContain('not settled cash');
  });

  test('groups failure codes by count with plain explanations', () => {
    const recap = buildSeasonRecap(
      fullInput({
        journal: [
          entry('crops', 'INSUFFICIENT_FUNDS'),
          entry('crops', 'INSUFFICIENT_FUNDS'),
          entry('animals', 'HOUSING_CAP_EXCEEDED'),
          entry('money', 'INSUFFICIENT_FUNDS'),
          entry('animals', 'HOUSING_CAP_EXCEEDED'),
          entry('other', 'PHASE_ADVANCEMENT_NOT_FINAL'),
          entry('other', 'BATCH_TOO_LARGE'),
          entry('other', 'OK'),
          entry('other', 'QUEUED'),
        ],
      }),
    );
    expect(recap.decisions.failures.map((row) => row.label)).toEqual([
      'INSUFFICIENT_FUNDS',
      'HOUSING_CAP_EXCEEDED',
      'BATCH_TOO_LARGE',
    ]);
    expect(recap.decisions.failures[0]).toMatchObject({
      value: '3×',
      detail: 'Not enough cash.',
    });
    expect(recap.decisions.failures[1]).toMatchObject({
      value: '2×',
      detail: 'Housing is full.',
    });
  });

  test('renders the recap as a labelled dialog with text state labels', () => {
    const recap = buildSeasonRecap(fullInput());
    const html = renderToStaticMarkup(
      createElement(SeasonRecap, {
        recap,
        onDismiss: () => {},
        onNewSeason: () => {},
      }),
    );
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-labelledby="season-recap-heading"');
    expect(html).toContain('id="season-recap-heading"');
    expect(html).toContain('Money · settled');
    expect(html).toContain('Money · estimated');
    expect(html).toContain('estimated');
    expect(html).toContain('$12,600.00');
    expect(html).toContain('Start a new season');
    expect(html).toContain('Close');
  });

  test('marks absent rows as not reported in the dialog', () => {
    const recap = buildSeasonRecap({ session: session() });
    const html = renderToStaticMarkup(
      createElement(SeasonRecap, {
        recap,
        onDismiss: () => {},
        onNewSeason: () => {},
      }),
    );
    expect(html).toContain('not reported');
    expect(html).not.toContain('$0.00');
  });
});
