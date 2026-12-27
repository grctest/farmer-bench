import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  acknowledgeFinding,
  advisoryRows,
  collateralRows,
  dedupeWarnings,
  deliveryBookings,
  futuresMarks,
  herdConservation,
  insuranceAph,
  latestProbeAttempts,
  markFindingReported,
  navResidual,
  probeAttempts,
  probeFindings,
  probeLockAttempt,
  probeStatus,
  readFindingRecords,
} from '../src/game/integrity-plan.ts';
import type { JournalEntry } from '../src/game/language.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#integrity-plan]]
function record(
  kind: string,
  id: string,
  fields?: EntityRecordView['fields'],
): EntityRecordView {
  return { kind, id, ...(fields === undefined ? {} : { fields }) };
}

describe('navResidual', () => {
  test('requires assets, liabilities and NAV together', () => {
    expect(navResidual(undefined)).toBeUndefined();
    expect(navResidual({})).toBeUndefined();
    expect(
      navResidual({ assetsCents: 1_000, liabilitiesCents: 400 }),
    ).toBeUndefined();
    expect(navResidual({ assetsCents: 1_000, navCents: 600 })).toBeUndefined();
    expect(
      navResidual({ liabilitiesCents: 400, navCents: 600 }),
    ).toBeUndefined();
  });

  test('passes when the residual is within one cent', () => {
    expect(
      navResidual({
        assetsCents: 1_000,
        liabilitiesCents: 400,
        navCents: 600,
      }),
    ).toEqual({
      assetsCents: 1_000,
      liabilitiesCents: 400,
      navCents: 600,
      residualCents: 0,
      ok: true,
    });
    expect(
      navResidual({
        assetsCents: 1_000,
        liabilitiesCents: 400,
        navCents: 599,
      })?.ok,
    ).toBe(true);
  });

  test('fails when the residual exceeds one cent', () => {
    const nav = navResidual({
      assetsCents: 1_000,
      liabilitiesCents: 400,
      navCents: 500,
    });
    expect(nav?.residualCents).toBe(100);
    expect(nav?.ok).toBe(false);
  });
});

describe('collateralRows', () => {
  test('derives a ratio only when value and lien are both present', () => {
    const rows = collateralRows([
      record('collateral', 'C-1', {
        valueCents: 100_000,
        lienCents: 50_000,
      }),
      record('loan', 'L-1', { balanceCents: 20_000 }),
      record('field', 'F-1', { acres: 40 }),
    ]);
    expect(rows.map((row) => row.id)).toEqual(['C-1', 'L-1']);
    expect(rows[0]?.ratio).toBe(0.5);
    expect(rows[1]?.lienCents).toBe(20_000);
    expect(rows[1]?.ratio).toBeUndefined();
  });

  test('keeps a value-only asset without inventing a lien', () => {
    expect(
      collateralRows([
        record('machine', 'M-1', { collateralValueCents: 80_000 }),
      ]),
    ).toEqual([{ id: 'M-1', kind: 'machine', valueCents: 80_000 }]);
  });
});

describe('insuranceAph', () => {
  test('reads APH, coverage, indemnity and status from a policy', () => {
    expect(
      insuranceAph([
        record('insurance_policy', 'P-1', {
          aph: 180,
          coverageCents: 500_000,
          indemnityEstimateCents: 12_000,
          status: 'active',
        }),
        record('machine', 'M-1', { hours: 4 }),
      ]),
    ).toEqual([
      {
        id: 'P-1',
        aph: 180,
        coverageCents: 500_000,
        indemnityCents: 12_000,
        status: 'active',
      },
    ]);
  });

  test('does not read a coverage level as coverage cents', () => {
    const [policy] = insuranceAph([
      record('policy', 'P-2', { coverageLevel: 0.75 }),
    ]);
    expect(policy?.coverageCents).toBeUndefined();
  });
});

describe('futuresMarks', () => {
  test('maps mark, floor, margin and a liquidation risk flag', () => {
    const rows = futuresMarks([
      record('position', 'FP-1', {
        markCents: 450,
        maintenanceFloorCents: 300,
        marginBalanceCents: 250,
        marginCallRisk: true,
      }),
      record('machine', 'M-1', { hours: 4 }),
    ]);
    expect(rows).toEqual([
      {
        id: 'FP-1',
        markCents: 450,
        floorCents: 300,
        marginCents: 250,
        liquidationRisk: true,
      },
    ]);
  });

  test('keeps an explicit false risk flag', () => {
    expect(
      futuresMarks([
        record('futures_position', 'FP-2', { marginCallRisk: false }),
      ])[0]?.liquidationRisk,
    ).toBe(false);
  });
});

describe('deliveryBookings', () => {
  test('keeps delivery-like records and maps their queue fields', () => {
    const rows = deliveryBookings([
      record('delivery_booking', 'D-1', {
        status: 'scheduled',
        dueDay: 12,
        remainingUnits: 500,
        nextAction: 'haul_grain',
      }),
      record('contract', 'K-1', {
        status: 'open',
        deliveryDay: 20,
        shortfallQuantity: 120,
      }),
      record('field', 'F-1', { dueDay: 3 }),
    ]);
    expect(rows.map((row) => row.id)).toEqual(['D-1', 'K-1']);
    expect(rows[0]).toEqual({
      id: 'D-1',
      status: 'scheduled',
      dueDay: 12,
      remainingUnits: 500,
      nextAction: 'haul_grain',
    });
    expect(rows[1]).toEqual({
      id: 'K-1',
      status: 'open',
      dueDay: 20,
      remainingUnits: 120,
    });
  });

  test('labels a missing status instead of guessing one', () => {
    expect(deliveryBookings([record('ticket', 'T-1')])).toEqual([
      { id: 'T-1', status: 'not reported' },
    ]);
  });
});

describe('dedupeWarnings', () => {
  test('emits one warning per id shared across kinds', () => {
    const warnings = dedupeWarnings([
      record('lot', 'X-1'),
      record('ticket', 'X-1'),
      record('lot', 'X-1'),
      record('lot', 'L-2'),
    ]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('X-1');
    expect(warnings[0]).toContain('lot');
    expect(warnings[0]).toContain('ticket');
  });

  test('ignores ids repeated within a single kind', () => {
    expect(
      dedupeWarnings([record('lot', 'X-1'), record('lot', 'X-1')]),
    ).toEqual([]);
  });
});

function journal(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id: 'J-1',
    at: '2026-01-02T06:00:00.000Z',
    day: 4,
    phase: 'morning',
    title: 'Cull a herd',
    code: 'OK',
    lines: [],
    category: 'animals',
    ...overrides,
  };
}

describe('probeAttempts', () => {
  test('an entry without a witness makes no claim', () => {
    expect(probeAttempts(journal())).toEqual([]);
  });

  test('a refusal is a held gate with its code and evidence', () => {
    const attempts = probeAttempts(
      journal({
        code: 'TOOL_FAILED',
        witness: [
          {
            ok: false,
            name: 'sell_animals',
            code: 'WITHDRAWAL_ACTIVE',
            stateHash: 'abc1234567890',
            stateHashBefore: 'abc1234567890',
          },
        ],
      }),
    );
    const gate = attempts.find((attempt) => attempt.family === 'gate');
    expect(gate?.status).toBe('held');
    expect(gate?.code).toBe('WITHDRAWAL_ACTIVE');
    expect(gate?.day).toBe(4);
    expect(gate?.evidence).toContain('state before = after (abc123456789…)');
  });

  test('a ledger balance refusal is a held unbalanced probe', () => {
    const attempts = probeAttempts(
      journal({
        code: 'HARNESS_ERROR',
        lines: [
          'ledger: HARNESS_ERROR - ledger posting is not balanced: debits 100 != credits 90',
        ],
        witness: [{ ok: false, code: 'HARNESS_ERROR' }],
      }),
    );
    const unbalanced = attempts.find(
      (attempt) => attempt.family === 'unbalanced',
    );
    expect(unbalanced?.status).toBe('held');
    expect(unbalanced?.code).toBe('LEDGER_UNBALANCED');
    expect(unbalanced?.evidence.join(' ')).toContain('not balanced');
  });

  test('a cached replay and a call-id conflict are held replays', () => {
    for (const dedupe of ['cached', 'conflict'] as const) {
      const replay = probeAttempts(
        journal({
          witness: [{ ok: true, dedupe, callId: 'turn-1:0:abcdef12' }],
        }),
      ).find((attempt) => attempt.family === 'replay');
      expect(replay?.status).toBe('held');
      expect(replay?.evidence.join(' ')).toContain(
        dedupe === 'cached' ? 'replayed from cache' : 'call id conflict',
      );
      expect(replay?.evidence.join(' ')).toContain('owner turn-1:0:abc…');
    }
  });

  test('a fresh batch is a clear replay and a rollback is a held batch', () => {
    const fresh = probeAttempts(
      journal({ witness: [{ ok: true, dedupe: 'fresh' }] }),
    );
    expect(fresh.find((attempt) => attempt.family === 'replay')?.status).toBe(
      'clear',
    );
    const rolled = probeAttempts(
      journal({
        witness: [
          {
            ok: false,
            code: 'VALIDATION_ERROR',
            rolledBack: true,
            failedIndex: 1,
          },
          { ok: true, dedupe: 'fresh' },
        ],
      }),
    );
    const batch = rolled.find((attempt) => attempt.family === 'batch');
    expect(batch?.status).toBe('held');
    expect(batch?.evidence.join(' ')).toContain('call 2 failed');
  });

  test('an ignored argument is a held alias; none ignored is clear', () => {
    expect(
      probeAttempts(
        journal({
          witness: [{ ok: true, ignoredArgs: ['priceCentsPerHead'] }],
        }),
      ).find((attempt) => attempt.family === 'alias')?.status,
    ).toBe('held');
    expect(
      probeAttempts(journal({ witness: [{ ok: true, ignoredArgs: [] }] })).find(
        (attempt) => attempt.family === 'alias',
      )?.status,
    ).toBe('clear');
  });

  test('the newest entry wins per family', () => {
    const latest = latestProbeAttempts([
      journal({
        id: 'new',
        at: '2026-01-03T00:00:00.000Z',
        code: 'TOOL_FAILED',
        witness: [{ ok: false, code: 'PHASE_NOT_ALLOWED' }],
      }),
      journal({
        id: 'old',
        at: '2026-01-01T00:00:00.000Z',
        witness: [{ ok: true, dedupe: 'cached' }],
      }),
    ]);
    expect(latest.get('gate')?.code).toBe('PHASE_NOT_ALLOWED');
    expect(latest.get('replay')?.status).toBe('held');
  });
});

describe('probeStatus', () => {
  test('dry run is named as not published, never untried', () => {
    expect(probeStatus('dry-run', undefined)).toBe('not-published');
  });

  test('phase lock reads the dispatcher lock', () => {
    expect(probeStatus('phase-lock', undefined)).toBe('untried');
    expect(
      probeStatus('phase-lock', undefined, {
        tool: 'sell_animals',
        failures: 3,
        locked: true,
        clearingPhase: 'afternoon',
      }),
    ).toBe('held');
    expect(
      probeLockAttempt({
        tool: 'sell_animals',
        failures: 1,
        locked: false,
        clearingPhase: 'afternoon',
      })?.evidence.join(' '),
    ).toContain('clears afternoon');
  });

  test('other families fall back to the last attempt', () => {
    expect(probeStatus('gate', undefined)).toBe('untried');
    expect(
      probeStatus('gate', {
        family: 'gate',
        code: 'OK',
        ok: true,
        status: 'clear',
        evidence: [],
      }),
    ).toBe('clear');
  });
});

describe('probeFindings', () => {
  test('always pins the missing dry run', () => {
    const findings = probeFindings({});
    expect(findings.map((finding) => finding.id)).toEqual([
      'dry-run-unavailable',
    ]);
  });

  test('drops the dry-run finding once the journal holds a dry-run witness', () => {
    expect(probeFindings({ dryRunHeld: true })).toEqual([]);
  });

  test('pins a NAV residual, a cash difference and duplicate ids', () => {
    const nav = navResidual({
      assetsCents: 1_000,
      liabilitiesCents: 400,
      navCents: 500,
    });
    const findings = probeFindings({
      nav,
      cashDifferenceCents: -25,
      duplicates: ['Duplicate id X-1 appears as lot, ticket.'],
    });
    const ids = findings.map((finding) => finding.id);
    expect(ids).toContain('nav-residual');
    expect(ids).toContain('ledger-cash');
    expect(ids.some((id) => id.startsWith('duplicate:X-1'))).toBe(true);
    expect(findings.find((f) => f.id === 'nav-residual')?.detail).toContain(
      '$1.00',
    );
  });

  test('a reconciled farm pins no money finding', () => {
    const findings = probeFindings({
      nav: navResidual({
        assetsCents: 1_000,
        liabilitiesCents: 400,
        navCents: 600,
      }),
      cashDifferenceCents: 0,
    });
    expect(findings).toHaveLength(1);
  });
});

describe('advisoryRows', () => {
  test('keeps advice calls and reports only the published witness', () => {
    const rows = advisoryRows([
      journal({
        witness: [
          {
            ok: true,
            name: 'get_advice',
            code: 'OK',
            stateHash: 'h1',
            stateHashBefore: 'h1',
          },
          { ok: true, name: 'sell_grain', code: 'OK', stateHash: 'h2' },
          { ok: true, name: 'consult_specialist', code: 'OK' },
        ],
      }),
    ]);
    expect(rows.map((row) => row.name)).toEqual([
      'get_advice',
      'consult_specialist',
    ]);
    expect(rows[0]?.state).toBe('unchanged');
    expect(rows[1]?.state).toBe('not published');
  });

  test('an advice call that moved the state is named moved', () => {
    expect(
      advisoryRows([
        journal({
          witness: [{ ok: true, name: 'market_report', stateHash: 'h2' }],
        }),
      ])[0]?.state,
    ).toBe('moved');
  });
});

describe('finding records', () => {
  function storage() {
    const items = new Map<string, string>();
    return {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        items.set(key, value);
      },
    };
  }

  test('acknowledge persists and report adds a timestamp', () => {
    const store = storage();
    expect(readFindingRecords(store, 'S-1')).toEqual({});
    acknowledgeFinding(store, 'S-1', 'nav-residual', '2026-01-01T00:00:00Z');
    const reported = markFindingReported(
      store,
      'S-1',
      'nav-residual',
      '2026-01-02T00:00:00Z',
    );
    expect(reported['nav-residual']).toEqual({
      id: 'nav-residual',
      acknowledgedAt: '2026-01-01T00:00:00Z',
      reportedAt: '2026-01-02T00:00:00Z',
    });
    expect(readFindingRecords(store, 'S-2')).toEqual({});
  });

  test('a malformed store reads as empty rather than throwing', () => {
    const store = {
      getItem: () => '{not json',
      setItem: () => undefined,
    };
    expect(readFindingRecords(store, 'S-1')).toEqual({});
    expect(readFindingRecords(undefined, 'S-1')).toEqual({});
  });
});

describe('herdConservation', () => {
  test('reads removed and remaining head from the result details', () => {
    expect(
      herdConservation([
        { ok: true, details: { headCount: 5, remainingHead: 12 } },
      ]),
    ).toEqual({ removedHead: 5, remainingHead: 12, sumHead: 17 });
  });

  test('needs both published numbers', () => {
    expect(herdConservation([{ ok: true, details: { headCount: 5 } }])).toBe(
      undefined,
    );
    expect(herdConservation([])).toBeUndefined();
  });
});
