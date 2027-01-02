/** W4.3: notice cap, opportunity rotation and pre-expiry advice visibility. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { compareCodeUnits } from '../../../src/farmbench/core/canonical.ts';
import {
  buildObservation,
  type NoticeObservation,
} from '../../../src/farmbench/engine/observe.ts';
import {
  buildObservationContext,
  buildObservationTail,
  MAX_OBSERVED_NOTICES,
} from '../../../src/farmbench/engine/observe-views.ts';
import {
  assertOpportunityRelevanceCoverage,
  PROFIT_OPPORTUNITIES,
  visibleProfitOpportunities,
} from '../../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-w43-observation-visibility]]
const catalog = await loadCatalogBundle();

function starter(): FarmState {
  return buildStartingState(catalog);
}

function stateNotices(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `N-${String(index).padStart(4, '0')}`,
    day: (index % 365) + 1,
    yearIndex: 0,
    phase: 'morning' as const,
    code: index % 2 === 0 ? 'MACHINE_BREAKDOWN' : 'ROUTINE_EVENT',
    message: `notice ${index}`,
  }));
}

function sortedById(notices: readonly NoticeObservation[]): boolean {
  return notices.every(
    (notice, index) =>
      index === 0 ||
      compareCodeUnits(notices[index - 1]?.id ?? '', notice.id) <= 0,
  );
}

describe('cold-exposure notices inside the bounded notice slice', () => {
  test('a full cap plus cold-exposure notices stays capped, sorted and reconciled', () => {
    const base = starter();
    const context = buildObservationContext(base, {});
    const coldContext = {
      ...context,
      todayWeather: {
        ...(context.todayWeather ?? {}),
        tMinC: -12,
        tMaxC: -2,
      } as NonNullable<typeof context.todayWeather>,
    };
    const coldOnly = buildObservationTail(base, {}, coldContext);
    expect(coldOnly.noticeCount).toBeGreaterThan(0);
    expect(
      coldOnly.notices.every((notice) =>
        notice.id.startsWith('machine:cold-exposure-comparator:'),
      ),
    ).toBe(true);

    const full: FarmState = {
      ...base,
      notices: stateNotices(120),
    } as FarmState;
    const tail = buildObservationTail(full, {}, coldContext);

    expect(tail.notices.length).toBeLessThanOrEqual(MAX_OBSERVED_NOTICES);
    expect(sortedById(tail.notices)).toBe(true);
    expect(tail.noticeCount).toBe(120 + coldOnly.noticeCount);
    expect(tail.noticesDropped).toBe(tail.noticeCount - tail.notices.length);
    expect(
      tail.notices.filter((notice) =>
        notice.id.startsWith('machine:cold-exposure-comparator:'),
      ).length,
    ).toBe(coldOnly.noticeCount);
  });

  test('buildObservation publishes the merged count and keeps the id order', () => {
    const state = starter();
    const observation = buildObservation(state);
    expect(observation.notices.length).toBeLessThanOrEqual(
      MAX_OBSERVED_NOTICES,
    );
    expect(sortedById(observation.notices)).toBe(true);
    expect(observation.noticeCount).toBe(
      state.notices.length +
        observation.notices.filter((notice) =>
          notice.id.startsWith('machine:cold-exposure-comparator:'),
        ).length,
    );
  });
});

describe('opportunity relevance rotation', () => {
  const base = {
    clock: { yearIndex: 0, day: 1, phase: 'morning' as const, ticks: 0 },
    fields: [] as readonly unknown[],
    livestock: [] as readonly unknown[],
    inventory: [] as readonly unknown[],
    apiary: [] as readonly unknown[],
    machinery: { machines: [] as readonly unknown[] },
    land: { parcels: [] as readonly unknown[] },
    structures: [] as readonly unknown[],
    finance: { cashCents: 0 },
    events: [] as readonly unknown[],
    ecosystemMarkets: { records: [] as readonly unknown[] },
    neighbours: [] as readonly unknown[],
    labour: { workers: [] as readonly unknown[] },
    extendedSystems: {} as Record<string, unknown>,
    programsState: { applications: [] as readonly unknown[] },
  } as unknown as FarmState;

  const withCash = { ...base, finance: { cashCents: 1_000 } } as FarmState;
  const withLineCash = {
    ...base,
    finance: { cashCents: 1_200_000 },
  } as FarmState;

  function firstEight(state: FarmState): readonly string[] {
    return visibleProfitOpportunities(state)
      .slice(0, 8)
      .map((item) => item.id);
  }

  test('every published lever id has an explicit relevance case', () => {
    expect(() => assertOpportunityRelevanceCoverage()).not.toThrow();
    expect(() =>
      assertOpportunityRelevanceCoverage(
        PROFIT_OPPORTUNITIES.slice(1).map((opportunity) => opportunity.id),
      ),
    ).toThrow(/stale cases/);
    expect(() =>
      assertOpportunityRelevanceCoverage(['crop', 'not_a_lever']),
    ).toThrow(/missing cases/);
  });

  test('previously unranked levers rotate into the top eight for usable states', () => {
    const cases: readonly [string, FarmState][] = [
      ['value_added_line', withLineCash],
      ['processing', withCash],
      ['bootstrap_crew', withCash],
      ['bootstrap_land', withCash],
      ['bootstrap_machine', withCash],
      [
        'storage',
        {
          ...withCash,
          inventory: [{ id: 'LOT-1', productId: 'corn', quantity: 10 }],
        } as unknown as FarmState,
      ],
      [
        'perennial',
        {
          ...withCash,
          fields: [{ id: 'F-1' }],
        } as unknown as FarmState,
      ],
      [
        'forage',
        {
          ...withCash,
          fields: [{ id: 'F-1', cropStand: { cropId: 'alfalfa' } }],
        } as unknown as FarmState,
      ],
    ];
    for (const [id, state] of cases) {
      expect(firstEight(state), id).toContain(id);
    }
  });
});

describe('pre-expiry advice alerts in the observation', () => {
  function withAdvice(
    reads: readonly {
      id: string;
      expiresAt: { yearIndex: number; day: number };
    }[],
  ): FarmState {
    const base = starter();
    return {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        infoNetwork: {
          ...(base.extendedSystems?.infoNetwork ?? {}),
          subscriptionRecords:
            base.extendedSystems?.infoNetwork?.subscriptionRecords ?? [],
          deliveredSignals:
            base.extendedSystems?.infoNetwork?.deliveredSignals ?? {},
          adviceReads: reads.map((read) => ({
            sourceId: 'extension',
            topic: 'pricing',
            ...read,
          })),
        },
      },
    } as unknown as FarmState;
  }

  test('a read expiring inside the warning window is published before it lapses', () => {
    const base = starter();
    const state = withAdvice([
      {
        id: 'AR-1',
        expiresAt: { yearIndex: base.clock.yearIndex, day: base.clock.day + 1 },
      },
    ]);
    const alert = buildObservation(state).alerts.find(
      (candidate) => candidate.id === 'advice:AR-1:expiry',
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('get_advice');
    expect(alert?.deadlineDay).toBe(base.clock.day + 1);
    expect(alert?.severity).toBe('high');
  });

  test('an already-expired read appears once as the stale alert, not as pre-expiry', () => {
    const base = starter();
    const state = withAdvice([
      {
        id: 'AR-2',
        expiresAt: { yearIndex: base.clock.yearIndex, day: base.clock.day - 1 },
      },
    ]);
    const adviceAlerts = buildObservation(state).alerts.filter((candidate) =>
      candidate.id.startsWith('advice:'),
    );
    expect(
      adviceAlerts.filter((candidate) => candidate.id === 'advice:stale:AR-2'),
    ).toHaveLength(1);
    expect(
      adviceAlerts.some((candidate) => candidate.id === 'advice:AR-2:expiry'),
    ).toBe(false);
  });
});
