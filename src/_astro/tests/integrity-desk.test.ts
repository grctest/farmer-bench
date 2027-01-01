import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { LensEvidenceView, TurnContext } from '../src/api/types.ts';
import {
  ConservationCard,
  DivergenceLogCard,
  FindingsCard,
  IntegrityDesk,
  ProbeFamilyCard,
} from '../src/components/game/integrity-desk.tsx';
import {
  groupedHash,
  LensLibraryBody,
  SeedSelector,
  signedMoney,
} from '../src/components/game/lens-library.tsx';
import type { JournalEntry } from '../src/game/language.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#integrity-desk]]
function textOf(element: ReactElement): string {
  const dom = new Window();
  dom.document.body.innerHTML = renderToStaticMarkup(element);
  return dom.document.body.textContent ?? '';
}

function render(
  context: TurnContext,
  defaultTab: 'boundaries' | 'records' | 'money' = 'boundaries',
): string {
  const dom = new Window();
  dom.document.body.innerHTML = renderToStaticMarkup(
    createElement(IntegrityDesk, {
      context,
      actions: [],
      onOpenAction: () => undefined,
      detail: undefined,
      defaultTab,
    }),
  );
  return dom.document.body.textContent ?? '';
}

const context = {
  session: { day: 3 },
  records: [
    { kind: 'loan', id: 'SHARED-1', fields: {} },
    { kind: 'policy', id: 'SHARED-1', fields: {} },
    { kind: 'loan', id: 'LOAN-2', fields: { principalCents: 500_000 } },
  ],
  alerts: [],
  deadlines: [],
  finance: {
    cashCents: 100_000,
    debtCents: 0,
    operatingLineCents: 0,
    navCents: 100_000,
  },
  desks: {
    finance: {},
    ledger: {
      trialBalance: [
        { accountId: 'cash', type: 'asset', balanceCents: 100_000 },
        { accountId: 'owner_equity', type: 'equity', balanceCents: 100_000 },
      ],
      postings: [
        {
          id: 'POST-000001',
          memo: 'Opening balance',
          day: 1,
          phase: 'morning',
          tick: 0,
          entries: [
            { accountId: 'cash', direction: 'debit', amountCents: 100_000 },
            {
              accountId: 'owner_equity',
              direction: 'credit',
              amountCents: 100_000,
            },
          ],
        },
      ],
      postingTotal: 1,
      cashAccountCents: 100_000,
      cashOnHandCents: 100_000,
      closed: false,
      asOfDay: 3,
      asOfTick: 7,
      bankruptcyReason: null,
    },
    lender: {
      pledgedCollateralIds: ['LOT-1'],
      payoffReadyIds: [],
      releasedLienIds: [],
      pledgedLots: [
        {
          lotId: 'LOT-1',
          valueCents: 50_000,
          warehouseReceipt: true,
          payoffReady: false,
          lienReleased: false,
        },
      ],
      receiptedGrainCents: 50_000,
      advanceCents: 40_000,
      enforcementActive: false,
      nextCovenantCheckDay: 30,
    },
    carryover: {
      yearIndex: 0,
      day: 3,
      orders: [
        {
          id: 'WO-1',
          status: 'paused_weather',
          pausedDays: 2,
          machineHoldRemainingDays: 1,
          overdueDays: 0,
          overdueBumps: 0,
          bumpCap: 3,
          autoCancelDays: 30,
          windowOpen: true,
        },
      ],
    },
  },
} as unknown as TurnContext;

describe('integrity desk', () => {
  test('boundaries tab names every mutation gate as not published', () => {
    const text = render(context);
    expect(text).toContain('Boundaries');
    expect(text).toContain('Records');
    expect(text).toContain('Money');
    expect(text).toContain('Boundary verdicts');
    expect(text).toContain('Tool commit');
    expect(text).toContain('Night tick');
    expect(text).toContain('Reload');
    expect(text).toContain('Not published');
    expect(text).not.toContain('undefined');
  });

  test('money tab renders the ledger, lender and carry-over projections', () => {
    const text = render(context, 'money');
    expect(text).toContain('Ledger & trial balance');
    expect(text).toContain('reconciled');
    expect(text).toContain('Checked at day 3, tick 7');
    expect(text).toContain('POST-000001');
    expect(text).toContain('Postings by account');
    expect(text).toContain('Cash ×1');
    expect(text).toContain('Lender pledge');
    expect(text).toContain('LOT-1');
    expect(text).toContain('held');
    expect(text).toContain('Year-boundary carry-over');
    expect(text).toContain('crop-year day 3 of year 0');
    expect(text).toContain('No bankruptcy reason');
    expect(text).not.toContain('undefined');
  });

  test('records tab keeps duplicate owners and names unpublished counts', () => {
    const text = render(context, 'records');
    expect(text).toContain('Duplicate id SHARED-1');
    expect(text).toContain('loan, policy');
    expect(text).toContain('Identity registry');
    expect(text).toContain(
      'Active, retired and minted identity counts are not published',
    );
  });

  test('boundaries tab offers the Try it drawer with the open finding count', () => {
    const text = render(context);
    expect(text).toContain('Try it');
  });

  test('boundaries tab renders the enterprise coverage matrix and lever list', () => {
    const coverageContext = {
      ...context,
      domains: ['farm', 'livestock'],
      opportunities: [
        {
          id: 'herd',
          label: 'Feed, water and sell herd products',
          tool: 'manage_livestock',
          requires: 'an owned herd',
          available: true,
          rank: 1,
        },
      ],
      opportunityCandidates: 1,
      opportunityCatalog: 63,
      desks: {
        ...context.desks,
        domainCoverage: {
          rows: [
            {
              domain: 'farm',
              active: true,
              state: 'present',
              note: 'base enterprise, always active',
              tools: 0,
              opportunities: 0,
            },
            {
              domain: 'livestock',
              active: true,
              state: 'present',
              note: 'herd state present',
              tools: 49,
              opportunities: 1,
            },
            {
              domain: 'apiary',
              active: false,
              state: 'inactive',
              note: 'no apiary state (legacy)',
              tools: 0,
              opportunities: 0,
            },
          ],
          activeCount: 2,
          toolsBasis:
            'available tools in the morning phase, by registry domain tag or prerequisite',
          unpublished: [
            {
              field: 'checked',
              reason:
                'the shared invariant hub runs on every validated tick and publishes no per-domain pass row',
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const text = render(coverageContext);
    expect(text).toContain('Enterprise coverage');
    expect(text).toContain('2 active');
    expect(text).toContain('Farm');
    expect(text).toContain('Livestock');
    expect(text).toContain('Apiary');
    expect(text).toContain('base enterprise, always active');
    expect(text).toContain('not active');
    expect(text).toContain('Chances to profit');
    expect(text).toContain('manage_livestock');
    expect(text).toContain('1 of 63 levers available');
    expect(text).not.toContain('undefined');
  });
});

function journal(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id: 'J-1',
    at: '2026-01-02T06:00:00.000Z',
    day: 4,
    phase: 'morning',
    title: 'Sell a herd',
    code: 'OK',
    lines: [],
    category: 'animals',
    ...overrides,
  };
}

describe('integrity probe drawer cards', () => {
  test('a held family names the code, the day and the wire evidence', () => {
    const text = textOf(
      createElement(ProbeFamilyCard, {
        family: { id: 'gate', label: 'Gate', question: 'Did a guard refuse?' },
        attempt: {
          family: 'gate',
          at: '2026-01-02T06:00:00.000Z',
          day: 4,
          phase: 'morning',
          code: 'WITHDRAWAL_ACTIVE',
          ok: false,
          status: 'held',
          evidence: ['state before = after (abcdef123456…)'],
        },
        status: 'held',
        lock: undefined,
      }),
    );
    expect(text).toContain('held');
    expect(text).toContain('WITHDRAWAL_ACTIVE');
    expect(text).toContain('day 4 · morning');
    expect(text).toContain('state before = after');
    expect(text).toContain('A treatment withdrawal blocks this sale.');
  });

  test('dry run is named as not published, never as untried', () => {
    const text = textOf(
      createElement(ProbeFamilyCard, {
        family: {
          id: 'dry-run',
          label: 'Dry run',
          question: 'Can an order be tried without changing the farm?',
        },
        attempt: undefined,
        status: 'not-published',
        lock: undefined,
      }),
    );
    expect(text).toContain('not published');
    expect(text).toContain('no dry-run receipt');
    expect(text).not.toContain('no dry-run endpoint');
    expect(text).not.toContain('Not tried');
  });

  test('a phase lock reads the dispatcher counters and clearing phase', () => {
    const text = textOf(
      createElement(ProbeFamilyCard, {
        family: {
          id: 'phase-lock',
          label: 'Phase lock',
          question: 'Does a repeated failure lock the call?',
        },
        attempt: undefined,
        status: 'held',
        lock: {
          tool: 'sell_animals',
          failures: 3,
          locked: true,
          clearingPhase: 'afternoon',
        },
      }),
    );
    expect(text).toContain('sell_animals');
    expect(text).toContain('3 identical failures');
    expect(text).toContain('clears afternoon');
    expect(text).toContain('locked');
  });

  test('findings pin open rows and keep acknowledged ones with their date', () => {
    const findings = [
      {
        id: 'nav-residual',
        family: 'gate' as const,
        title: 'NAV does not reconcile',
        detail: 'Assets minus liabilities minus NAV is $1.00.',
      },
    ];
    const open = textOf(
      createElement(FindingsCard, {
        findings,
        records: {},
        onAcknowledge: () => undefined,
        onReport: () => undefined,
      }),
    );
    expect(open).toContain('FINDING');
    expect(open).toContain('Acknowledge');
    expect(open).toContain('Report');
    const acknowledged = textOf(
      createElement(FindingsCard, {
        findings,
        records: {
          'nav-residual': {
            id: 'nav-residual',
            acknowledgedAt: '2026-01-01T00:00:00Z',
            reportedAt: '2026-01-02T00:00:00Z',
          },
        },
        onAcknowledge: () => undefined,
        onReport: () => undefined,
      }),
    );
    expect(acknowledged).toContain('acknowledged');
    expect(acknowledged).toContain('2026-01-01');
    expect(acknowledged).toContain('reported 2026-01-02');
    expect(acknowledged).not.toContain('Acknowledge');
  });

  test('divergence log lists only wire-visible divergences', () => {
    const empty = textOf(createElement(DivergenceLogCard, { entries: [] }));
    expect(empty).toContain('No divergence recorded');
    const text = textOf(
      createElement(DivergenceLogCard, {
        entries: [
          journal({
            witness: [
              { ok: true, dedupe: 'conflict' },
              { ok: true, ignoredArgs: ['priceCentsPerHead'] },
            ],
          }),
        ],
      }),
    );
    expect(text).toContain('2 recorded');
    expect(text).toContain('call id conflict');
    expect(text).toContain('ignored priceCentsPerHead');
    expect(text).toContain('verifier ids are not published');
  });

  test('conservation shows the head sum and refuses to call it a check', () => {
    const empty = textOf(createElement(ConservationCard, { entries: [] }));
    expect(empty).toContain('starting herd value is not published');
    const text = textOf(
      createElement(ConservationCard, {
        entries: [
          journal({
            witness: [
              { ok: true, details: { headCount: 5, remainingHead: 12 } },
            ],
          }),
        ],
      }),
    );
    expect(text).toContain('removed 5');
    expect(text).toContain('remaining 12');
    expect(text).toContain('17 head');
    expect(text).toContain('not a conservation check');
  });
});

describe('lens library', () => {
  const hash = (letter: string) => letter.repeat(64);
  const evidence = {
    artifactPath: 'docs/reference/scripted-year-baseline.json',
    generated: {
      kind: 'reference-year-baseline',
      schemaVersion: 1,
      days: 365,
      seeds: ['1', '2', '3'],
    },
    publishedSeed: '3',
    seeds: [
      {
        seed: '3',
        label: 'not graded',
        profitable: false,
        profitCents: -16_597_981,
        finalHash: hash('c'),
        graded: false,
        reason:
          'marked not profitable in the artifact; the published lens set still grades the fallback fixture seed as a relative-delta fixture',
      },
    ],
    entries: [
      {
        lens: 'heavy-rain-crusting-farmer',
        seed: '3',
        metric: 'nav',
        deltaCents: 54_392,
        carefulHash: hash('a'),
        controlHash: hash('b'),
        pass: true,
        seedProfitable: false,
        pairId: 'aaaaaaaa-bbbbbbbb',
        duplicateLensIds: ['other-lens'],
        verdicts: [
          {
            id: 'flag',
            label: 'Flag',
            recorded: 'true',
            recomputed: 'true',
            state: 'match',
            detail:
              'the recorded pass flag agrees with the recorded delta sign',
          },
          {
            id: 'sign',
            label: 'Sign',
            recorded: '+54392',
            state: 'unsupported',
            detail: 'no claimed-mechanic corpus is published',
          },
          {
            id: 'hash',
            label: 'Hash',
            recorded: 'aaaaaaaaaaaa… / bbbbbbbbbbbb…',
            state: 'not-replayed',
            detail: 'no replay was run in this request',
          },
          {
            id: 'claim',
            label: 'Claim',
            recorded: 'none',
            state: 'unsupported',
            detail: 'unsupported, never true',
          },
        ],
      },
    ],
    pairs: [
      {
        pairId: 'aaaaaaaa-bbbbbbbb',
        carefulHash: hash('a'),
        controlHash: hash('b'),
        lensIds: ['heavy-rain-crusting-farmer', 'other-lens'],
        deltaCents: 54_392,
        metric: 'nav',
      },
    ],
    summary: {
      lenses: 2,
      uniquePairs: 1,
      duplicateLenses: 2,
      passCount: 2,
      metrics: [{ metric: 'nav', count: 2 }],
      proxyCount: 0,
    },
    unpublished: [
      { field: 'Live replay', reason: 'no lens replay route exists' },
    ],
  } as unknown as LensEvidenceView;

  test('signed money keeps its minus sign and hashes stay grouped', () => {
    expect(signedMoney(-1_234)).toBe('−$12.34');
    expect(signedMoney(1_234)).toBe('+$12.34');
    expect(groupedHash('abcdefghijklmnop')).toBe('abcdefgh ijklmnop');
  });

  test('renders the seed selector, shared-evidence finding and four verdicts', () => {
    const text = textOf(createElement(LensLibraryBody, { evidence }));
    expect(text).toContain('Lens library');
    expect(text).toContain('Seed selector');
    expect(text).toContain('Fixture seed');
    expect(text).toContain('public committed fixture seeds');
    expect(text).toContain('loss');
    expect(text).toContain('not graded');
    expect(text).toContain('Shared-evidence finding');
    expect(text).toContain('Same two terminal hashes');
    expect(text).toContain('+$543.92');
    expect(text).toContain('aaaaaaaa aaaaaaaa');
    expect(text).toContain('match');
    expect(text).toContain('unsupported');
    expect(text).toContain('not replayed');
    expect(text).toContain('seed loss');
    expect(text).toContain('Replay');
    expect(text).toContain('Not published');
    expect(text).toContain('Live replay');
  });

  test('a losing seed is disabled with the artifact reason', () => {
    const dom = new Window();
    dom.document.body.innerHTML = renderToStaticMarkup(
      createElement(SeedSelector, { evidence }),
    );
    const button = dom.document.querySelector('button');
    expect(button?.disabled).toBe(true);
    expect(button?.getAttribute('title')).toContain('not profitable');
  });
});
