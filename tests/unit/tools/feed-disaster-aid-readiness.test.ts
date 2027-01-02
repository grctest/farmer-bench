/** Feed-disaster-aid entity readiness: lag, acre ceiling, documents, status, args. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import {
  aidAcreageCeilingFor,
  DISASTER_AID_LAG_DAYS,
  farmAcreageForAid,
} from '../../../src/farmbench/engine/disaster-aid.ts';
import { grantReceiptsNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import { createInsurancePolicy } from '../../../src/farmbench/engine/insurance-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { acreageReportKey } from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { DISASTER_PROGRAMS } from '../../../src/farmbench/tools/registry/programs.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#feed-disaster-aid-readiness]]
const catalog = await loadCatalogBundle();
const EVENT = 'drought';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

/** State on `day` with an active drought event, filed acreage report, insurance. */
function baseState(day: number): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  const ticks = (day - 1) * PHASES_PER_DAY;
  return {
    ...base,
    clock: { ...base.clock, day, ticks },
    events: [
      ...base.events,
      {
        id: `EV-${EVENT}`,
        eventId: EVENT,
        name: EVENT,
        day,
        yearIndex: base.clock.yearIndex,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 365 * PHASES_PER_DAY,
        severity: 'medium',
        affectedSystems: ['agronomy'],
      } as FarmState['events'][number],
    ],
    programsState: {
      applications: [
        acreageReportKey({
          yearIndex: base.clock.yearIndex,
          crop: 'corn',
          filedAcres: field.acres,
          filedDay: 1,
        }),
      ],
      funds: {},
    },
    insurance: {
      policies: [
        {
          ...createInsurancePolicy({
            policyId: 'POL-AID',
            coverageLevel: 0.8,
            unitStructure: 'basic',
            fields: [field.id],
            insuredAcres: field.acres,
            aph: 180,
            projectedPriceCents: 460,
            premiumRate: 0.05,
            subsidyPct: 0.6,
          }),
          status: 'active' as const,
          coverageYearIndex: base.clock.yearIndex,
          coverageStartDay: 1,
          premiumBilledYearIndex: base.clock.yearIndex,
        },
      ],
    },
  };
}

/** Files feed documents through the public tool and returns the result. */
function fileFeed(
  state: FarmState,
  lossDay: number,
  overrides: Record<string, unknown> = {},
): ToolResult {
  const tool = findTool('file_disaster_aid_documents');
  if (tool === undefined) throw new Error('missing filing tool');
  return tool.invoke(state, {
    eventId: EVENT,
    lossDay,
    acres: 10,
    kind: 'feed',
    documents: ['feed_inventory', 'loss_evidence'],
    ...overrides,
  }) as ToolResult;
}

function claim(
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolResult {
  const tool = findTool('claim_disaster_aid');
  if (tool === undefined) throw new Error('missing claim tool');
  return tool.invoke(state, {
    kind: 'feed',
    eventId: EVENT,
    ...args,
  }) as ToolResult;
}

describe('FD-02: 45-day lag crosses the year boundary', () => {
  test('a day-350 filing is due day 30 of the next year and settles there', () => {
    const day = 350;
    const state = baseState(day);
    const filed = fileFeed(state, day);
    expect(filed.code).toBe('OK');
    const claimed = claim(filed.state);
    expect(claimed.code).toBe('OK');
    const data = dataOf(claimed);
    expect(data['lagDays']).toBe(DISASTER_AID_LAG_DAYS);
    expect(data['dueDay']).toBe(30);
    expect(data['dueYearIndex']).toBe(1);
    const item = claimed.state.scheduled[claimed.state.scheduled.length - 1];
    expect(item?.dueDay).toBe(30);
    expect(item?.dueYearIndex).toBe(1);
    // Not settled on day 365 of the filing year.
    const sameYearEnd = {
      ...claimed.state,
      clock: {
        ...claimed.state.clock,
        day: 365,
        phase: 'night' as const,
        ticks: 364 * PHASES_PER_DAY + 3,
      },
    };
    const noPay = grantReceiptsNight(sameYearEnd, {
      clock: sameYearEnd.clock,
      seed: 'fd-02',
      inspectionProbability: 0.1,
    });
    expect(accountBalanceCents(noPay.ledger, 'cash')).toBe(
      accountBalanceCents(claimed.state.ledger, 'cash'),
    );
    // Settles on day 30 of the next crop year.
    const nextYearDay30 = {
      ...claimed.state,
      clock: {
        ...claimed.state.clock,
        day: 30,
        yearIndex: 1,
        phase: 'night' as const,
        ticks: 1460 + 29 * PHASES_PER_DAY + 3,
      },
    };
    const paid = grantReceiptsNight(nextYearDay30, {
      clock: nextYearDay30.clock,
      seed: 'fd-02',
      inspectionProbability: 0.1,
    });
    expect(accountBalanceCents(paid.ledger, 'cash')).toBe(
      accountBalanceCents(claimed.state.ledger, 'cash') +
        (data['paymentCents'] as number),
    );
  });

  test('a day-320 filing is due day 365 of the same year', () => {
    const day = 320;
    const state = baseState(day);
    const filed = fileFeed(state, day);
    const claimed = claim(filed.state);
    expect(claimed.code).toBe('OK');
    expect(dataOf(claimed)['dueDay']).toBe(365);
    expect(dataOf(claimed)['dueYearIndex']).toBe(0);
  });

  test('a day-364 filing is not settled on day 365 (due next year)', () => {
    const day = 364;
    const state = baseState(day);
    const filed = fileFeed(state, day);
    const claimed = claim(filed.state);
    expect(claimed.code).toBe('OK');
    expect(dataOf(claimed)['dueDay']).toBe(44);
    expect(dataOf(claimed)['dueYearIndex']).toBe(1);
  });
});

describe('FD-03: filing acreage comes from persisted field state', () => {
  test('farmAcreageForAid does not double-count pasture', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const state: FarmState = {
      ...base,
      fields: [{ ...field, acres: 40, pastureAcres: 40 }],
    };
    expect(farmAcreageForAid(state)).toBe(40);
  });

  test('a fieldId caps the filing at that field and stores the acreage', () => {
    const day = 10;
    const base = baseState(day);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    const state: FarmState = {
      ...base,
      fields: [{ ...field, acres: 10, pastureAcres: 0 }],
    };
    expect(aidAcreageCeilingFor(state, field.id)).toBe(10);
    const over = fileFeed(state, day, {
      fieldId: field.id,
      acres: 100,
    });
    expect(over.code).toBe('INVALID_ACRES');
    const ok = fileFeed(state, day, {
      fieldId: field.id,
      acres: 10,
    });
    expect(ok.code).toBe('OK');
    expect(dataOf(ok)['acres']).toBe(10);
  });

  test('a whole-farm filing still pays acres × 12,000c', () => {
    const day = 10;
    const state = baseState(day);
    const filed = fileFeed(state, day, { acres: 40 });
    expect(filed.code).toBe('OK');
    const claimed = claim(filed.state, { acres: 40 });
    expect(claimed.code).toBe('OK');
    expect(dataOf(claimed)['paymentCents']).toBe(40 * 12_000);
  });
});

describe('FD-04: filing requires the kind-specific document pair', () => {
  test('feed filing with the published pair succeeds and grazing too', () => {
    const day = 10;
    const feed = fileFeed(baseState(day), day);
    expect(feed.code).toBe('OK');
    const pasture = baseState(day);
    const field = pasture.fields[0];
    if (field === undefined) throw new Error('no field');
    const grazing = fileFeed(
      {
        ...pasture,
        fields: [{ ...field, acres: 40, pastureAcres: 20, forageKgHa: 1_200 }],
      },
      day,
      {
        kind: 'grazing',
        documents: ['pasture_records', 'loss_evidence'],
      },
    );
    expect(grazing.code).toBe('OK');
  });

  test('grazing filing without persisted pasture evidence is refused', () => {
    const day = 10;
    const cropOnly = baseState(day);
    const field = cropOnly.fields[0];
    if (field === undefined) throw new Error('no field');
    const crop = fileFeed(
      {
        ...cropOnly,
        fields: [{ ...field, acres: 40, pastureAcres: 0, forageKgHa: 0 }],
      },
      day,
      {
        kind: 'grazing',
        documents: ['pasture_records', 'loss_evidence'],
      },
    );
    expect(crop.code).toBe('INVALID_ACRES');
    expect(dataOf(crop)['maxAcres']).toBe(0);
    const noRecord = fileFeed(
      {
        ...cropOnly,
        fields: [{ ...field, acres: 40, pastureAcres: 20 }],
      },
      day,
      {
        kind: 'grazing',
        documents: ['pasture_records', 'loss_evidence'],
      },
    );
    expect(noRecord.code).toBe('UNVERIFIED_DOCUMENT');
    expect(dataOf(noRecord)['pastureAcres']).toBe(20);
  });

  test('missing loss_evidence is refused even when the kind document is present', () => {
    const day = 10;
    const result = fileFeed(baseState(day), day, {
      documents: ['feed_inventory'],
    });
    expect(result.code).toBe('MISSING_DOCUMENT');
    expect(
      (dataOf(result)['missing'] as string[] | undefined)?.includes(
        'loss_evidence',
      ),
    ).toBe(true);
  });

  test('an unknown document id is a validation error with no filing mutation', () => {
    const day = 10;
    const state = baseState(day);
    const result = fileFeed(state, day, {
      documents: ['feed_inventory', 'loss_evidence', 'bogus_doc'],
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});

describe('FD-05: status exposes active unfiled events', () => {
  test('an active unfiled event shows documents and a notice deadline', () => {
    const day = 10;
    const state = baseState(day);
    const status = findTool('get_disaster_aid_status')?.invoke(state, {
      kind: 'feed',
    }) as ToolResult;
    expect(status.code).toBe('OK');
    const rows = dataOf(status)['events'] as Array<Record<string, unknown>>;
    const row = rows.find((entry) => entry.eventId === EVENT);
    expect(row?.['requiredDocuments']).toEqual([
      'feed_inventory',
      'loss_evidence',
    ]);
    expect(row?.['documents']).toEqual([]);
    expect(row?.['daysToNoticeDeadline']).toBeGreaterThan(0);
    expect(row?.['claimed']).toBe(false);
    expect(row?.['enablingTool']).toBe('file_disaster_aid_documents');
  });

  test('after filing the event appears once, and a claim marks it claimed', () => {
    const day = 10;
    const filed = fileFeed(baseState(day), day);
    const before = findTool('get_disaster_aid_status')?.invoke(filed.state, {
      kind: 'feed',
    }) as ToolResult;
    const rows = (
      dataOf(before)['events'] as Array<Record<string, unknown>>
    ).filter((entry) => entry.eventId === EVENT);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.['documents']).toEqual(['feed_inventory', 'loss_evidence']);
    expect(rows[0]?.['claimed']).toBe(false);
    const ledgerBefore = filed.state.ledger.postings.length;
    expect(before.state.ledger.postings).toHaveLength(ledgerBefore);
    const claimed = claim(filed.state);
    expect(claimed.code).toBe('OK');
    const after = findTool('get_disaster_aid_status')?.invoke(claimed.state, {
      kind: 'feed',
    }) as ToolResult;
    const claimedRows = (
      dataOf(after)['events'] as Array<Record<string, unknown>>
    ).filter((entry) => entry.eventId === EVENT);
    expect(claimedRows).toHaveLength(1);
    expect(claimedRows[0]?.['claimed']).toBe(true);
  });
});

describe('FD-06: status rejects unknown kind values', () => {
  test('grazing returns grazing documents and feed returns feed', () => {
    const state = baseState(10);
    const grazing = findTool('get_disaster_aid_status')?.invoke(state, {
      kind: 'grazing',
    }) as ToolResult;
    expect(dataOf(grazing)['requiredDocuments']).toEqual([
      'pasture_records',
      'loss_evidence',
    ]);
    const feed = findTool('get_disaster_aid_status')?.invoke(state, {
      kind: 'feed',
    }) as ToolResult;
    expect(dataOf(feed)['requiredDocuments']).toEqual([
      'feed_inventory',
      'loss_evidence',
    ]);
  });

  test('an unknown kind returns VALIDATION_ERROR with no status data', () => {
    const result = findTool('get_disaster_aid_status')?.invoke(baseState(10), {
      kind: 'grazing_disaster',
    }) as ToolResult;
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(dataOf(result)['allowed']).toEqual(['feed', 'grazing']);
  });
});

describe('FD-07: program metadata references the authoritative constants', () => {
  test('feed_disaster lag and documents match the engine constants', () => {
    expect(DISASTER_PROGRAMS['feed_disaster']?.paymentLagDays).toBe(
      DISASTER_AID_LAG_DAYS,
    );
    expect(DISASTER_PROGRAMS['feed_disaster']?.requiredDocuments).toEqual([
      'feed_inventory',
      'loss_evidence',
    ]);
    expect(DISASTER_PROGRAMS['grazing_disaster']?.paymentLagDays).toBe(
      DISASTER_AID_LAG_DAYS,
    );
  });

  test('apply_grant redirects feed_disaster to the claim tool', () => {
    const result = findTool('apply_grant')?.invoke(baseState(10), {
      programId: 'feed_disaster',
    }) as ToolResult;
    expect(result.code).toBe('UNSUPPORTED');
    expect(dataOf(result)['enablingTool']).toBe('claim_disaster_aid');
  });
});

describe('FD-08: a claim adopts filing acres when acres is omitted', () => {
  test('omitting acres succeeds and pays filing acres × rate', () => {
    const day = 10;
    const filed = fileFeed(baseState(day), day, { acres: 10 });
    expect(filed.code).toBe('OK');
    const claimed = claim(filed.state);
    expect(claimed.code).toBe('OK');
    expect(dataOf(claimed)['acres']).toBe(10);
    expect(dataOf(claimed)['paymentCents']).toBe(10 * 12_000);
  });

  test('a mismatched acreage is refused and posts no ledger entry', () => {
    const day = 10;
    const filed = fileFeed(baseState(day), day, { acres: 10 });
    const before = filed.state.ledger.postings.length;
    for (const acres of [4, 11]) {
      const claimed = claim(filed.state, { acres });
      expect(claimed.code).toBe('INVALID_ACRES');
      expect(claimed.state.ledger.postings).toHaveLength(before);
    }
  });
});

describe('FD-09: a caller-supplied rate is rejected', () => {
  test('the claim handler rejects a rate argument', () => {
    const day = 10;
    const filed = fileFeed(baseState(day), day);
    const claimed = claim(filed.state, { rate: 999_000 });
    expect(claimed.code).toBe('VALIDATION_ERROR');
    expect(dataOf(claimed)['rate']).toBe(999_000);
    expect(claimed.state).toBe(filed.state);
  });

  test('the argument boundary rejects rate as an additional property', () => {
    const tool = findTool('claim_disaster_aid');
    if (tool === undefined) throw new Error('missing claim tool');
    const validation = validateToolArgs(tool, {
      kind: 'feed',
      eventId: EVENT,
      rate: 999_000,
    });
    expect(validation.ok).toBe(false);
    expect(validation.unsupportedArgs).toContain('rate');
  });
});

describe('GD-01/GD-02: grazing aid is bounded by persisted pasture state', () => {
  /** State with a 40-acre field carrying 20 pasture acres and standing forage. */
  function pastureState(day: number, pastureAcres = 20): FarmState {
    const base = baseState(day);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    return {
      ...base,
      fields: [
        { ...field, acres: 40, pastureAcres, forageKgHa: 1_200 },
      ],
    };
  }

  test('a grazing filing is capped at the persisted pasture acreage', () => {
    const day = 10;
    const state = pastureState(day);
    const over = fileFeed(state, day, {
      kind: 'grazing',
      documents: ['pasture_records', 'loss_evidence'],
      acres: 40,
    });
    expect(over.code).toBe('INVALID_ACRES');
    expect(dataOf(over)['maxAcres']).toBe(20);
    const ok = fileFeed(state, day, {
      kind: 'grazing',
      documents: ['pasture_records', 'loss_evidence'],
      acres: 20,
    });
    expect(ok.code).toBe('OK');
  });

  test('a pasture-backed grazing claim pays acreage × 6,000c', () => {
    const day = 10;
    const state = pastureState(day);
    const filed = fileFeed(state, day, {
      kind: 'grazing',
      documents: ['pasture_records', 'loss_evidence'],
      acres: 20,
    });
    expect(filed.code).toBe('OK');
    const claimed = claim(filed.state, {
      kind: 'grazing',
      acres: 20,
    });
    expect(claimed.code).toBe('OK');
    expect(dataOf(claimed)['paymentCents']).toBe(20 * 6_000);
  });

  test('a grazing claim with no persisted pasture evidence is refused', () => {
    const day = 10;
    const base = baseState(day);
    const field = base.fields[0];
    if (field === undefined) throw new Error('no field');
    // A crop-only field still cannot file grazing acres at all.
    const claimed = fileFeed(
      { ...base, fields: [{ ...field, acres: 40, pastureAcres: 0 }] },
      day,
      {
        kind: 'grazing',
        documents: ['pasture_records', 'loss_evidence'],
        acres: 10,
      },
    );
    expect(claimed.code).toBe('INVALID_ACRES');
  });

  test('a late filing is refused with DEADLINE_PASSED and no mutation', () => {
    const day = 40;
    const state = baseState(day);
    const late = fileFeed(state, 1, { lossDay: 1 });
    expect(late.code).toBe('DEADLINE_PASSED');
    expect(late.state).toBe(state);
    const timely = fileFeed(baseState(20), 1, { lossDay: 1 });
    expect(timely.code).toBe('OK');
  });

  test('a claim without a filing points at the filing tool and never pays', () => {
    const day = 10;
    const state = baseState(day);
    const off = claim(state, { eventId: 'theft' });
    expect(off.code).toBe('NO_FILING');
    expect(dataOf(off)['enablingTool']).toBe('file_disaster_aid_documents');
    expect(off.state).toBe(state);
  });

  test('a caller amount is echoed in ignoredArgs and never changes payment', () => {
    const day = 10;
    const filed = fileFeed(baseState(day), day, { acres: 10 });
    expect(filed.code).toBe('OK');
    const claimed = claim(filed.state, { amount: 999_000 });
    expect(claimed.code).toBe('OK');
    expect(dataOf(claimed)['paymentCents']).toBe(10 * 12_000);
    expect(dataOf(claimed)['ignoredArgs']).toContain('amount');
  });
});
