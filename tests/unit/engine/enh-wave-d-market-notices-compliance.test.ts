/**
 * Wave D market notices and compliance requirement list: stable notice ids
 * survive replay, the event board exposes a persisted start, the rhythm
 * readout reflects persisted state, and every compliance requirement is
 * sourced from an engine record that removes it when completed.
 */
import { describe, expect, test } from 'bun:test';
import '../../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { complianceRequirements } from '../../../src/farmbench/engine/compliance.ts';
import { COMPLIANCE_FILING_REQUIREMENTS } from '../../../src/farmbench/engine/compliance-system.ts';
import {
  advanceMarketRhythmNight,
  enableMarketRhythm,
  marketRhythmStatus,
} from '../../../src/farmbench/engine/market-rhythm.ts';
import {
  createMarketSystem,
  marketEventReadout,
  settleLimitOrdersNight,
} from '../../../src/farmbench/engine/market-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  EventState,
  FarmState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-wave-d-market-notices-compliance]]
const SEED = 'enh-wave-d';

async function base(): Promise<FarmState> {
  return buildStartingState(await loadCatalogBundle());
}

function marketTick(state: FarmState): FarmState {
  return createMarketSystem().run(state, {
    completedClock: state.clock,
    seed: SEED,
  }) as FarmState;
}

function grainLot(): FarmState['inventory'][number] {
  return {
    id: 'LOT-D-CORN',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 400_000,
    grade: 'US No. 2',
  };
}

describe('market notices are stable, bounded and deduped', () => {
  test('a filled resting order produces exactly one notice on replay', async () => {
    const state = await base();
    const lot = grainLot();
    const withLot: FarmState = {
      ...state,
      inventory: [lot, ...state.inventory],
    };
    const order = {
      id: 'SCHED-D-FILL',
      dueDay: 365,
      kind: 'limit_order' as const,
      amountCents: 1,
      productId: 'corn',
      quantity: lot.quantity,
      inventoryLotId: lot.id,
    };
    const resting: FarmState = {
      ...withLot,
      scheduled: [...withLot.scheduled, order],
    };
    const filled = settleLimitOrdersNight(resting, resting.clock);
    const filledNotices = filled.notices.filter(
      (notice) => notice.code === 'LIMIT_ORDER_FILLED',
    );
    expect(filledNotices).toHaveLength(1);
    expect(filledNotices[0]?.id).toBe('NOTICE-LIMIT-FILLED-SCHED-D-FILL');

    const replay = settleLimitOrdersNight(resting, resting.clock);
    const replayNotices = replay.notices.filter(
      (notice) => notice.code === 'LIMIT_ORDER_FILLED',
    );
    expect(replayNotices).toHaveLength(1);
    expect(replayNotices[0]?.id).toBe(filledNotices[0]?.id);

    const again = settleLimitOrdersNight(filled, filled.clock);
    expect(
      again.notices.filter((notice) => notice.code === 'LIMIT_ORDER_FILLED'),
    ).toHaveLength(1);
  });

  test('a shrunk fill notice reports the paid bushels, not the gross', async () => {
    const catalog = await loadCatalogBundle();
    const state = buildStartingState(catalog);
    const lot = { ...grainLot(), id: 'LOT-D-WET', moisturePct: 18 };
    const withLot: FarmState = {
      ...state,
      inventory: [lot, ...state.inventory],
    };
    const order = {
      id: 'SCHED-D-WET',
      dueDay: 365,
      kind: 'limit_order' as const,
      amountCents: 1,
      productId: 'corn',
      quantity: lot.quantity,
      inventoryLotId: lot.id,
    };
    const resting: FarmState = {
      ...withLot,
      scheduled: [...withLot.scheduled, order],
    };
    const filled = settleLimitOrdersNight(
      resting,
      resting.clock,
      catalog.grainHandling,
    );
    const notice = filled.notices.find(
      (candidate) => candidate.code === 'LIMIT_ORDER_FILLED',
    );
    const match = /filled ([0-9.]+) corn paid \(([0-9.]+) gross after shrink\)/.exec(
      notice?.message ?? '',
    );
    expect(match).not.toBeNull();
    // The paid figure is the post-shrink one the ledger settles.
    expect(Number(match?.[1])).toBeLessThan(Number(match?.[2]));
  });

  test('a spike produces one start notice and one end notice, never a twin', async () => {
    const state = await base();
    const event: EventState = {
      id: 'EV-D-SPIKE',
      eventId: 'price_spike',
      name: 'Price spike',
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      startTick: state.clock.ticks,
      expiresAtTick: state.clock.ticks + 8,
      severity: 'high',
      affectedSystems: ['markets'],
    };
    const withEvent: FarmState = {
      ...state,
      events: [...state.events, event],
    };
    const started = marketTick(withEvent);
    const starts = started.notices.filter(
      (notice) => notice.code === 'PRICE_SPIKE_START',
    );
    expect(starts).toHaveLength(1);
    expect(starts[0]?.id).toBe('NOTICE-PRICE-SPIKE-START-EV-D-SPIKE');
    expect(
      marketTick(started).notices.filter(
        (notice) => notice.code === 'PRICE_SPIKE_START',
      ),
    ).toHaveLength(1);

    const afterExpiry: FarmState = {
      ...started,
      clock: {
        ...started.clock,
        ticks: event.expiresAtTick,
        phase: 'night',
      },
    };
    const ended = marketTick(afterExpiry);
    const ends = ended.notices.filter(
      (notice) => notice.code === 'PRICE_SPIKE_END',
    );
    expect(ends).toHaveLength(1);
    expect(ends[0]?.id).toBe('NOTICE-PRICE-SPIKE-END-EV-D-SPIKE');
    expect(
      marketTick(ended).notices.filter(
        (notice) => notice.code === 'PRICE_SPIKE_END',
      ),
    ).toHaveLength(1);
  });

  test('the market event board exposes persisted start and end', async () => {
    const state = await base();
    const event: EventState = {
      id: 'EV-D-BOARD',
      eventId: 'price_spike',
      name: 'Price spike',
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      startTick: state.clock.ticks,
      expiresAtTick: state.clock.ticks + 8,
      severity: 'medium',
      affectedSystems: ['markets'],
    };
    const row = marketEventReadout({
      ...state,
      events: [...state.events, event],
    }).find((candidate) => candidate.id === event.id);
    expect(row).toBeDefined();
    expect(row?.startTick).toBe(event.startTick);
    expect(row?.startDay).toBe(state.clock.day);
    expect(row?.expiresAtTick).toBe(event.expiresAtTick);
    expect(row?.endDay).toBeGreaterThanOrEqual(row?.startDay ?? 0);
    expect(row?.daysRemaining).toBe(2);
    expect(row?.active).toBe(true);
  });

  test('a report day notice is emitted once with a stable id', async () => {
    const state = await base();
    const optedIn: FarmState = {
      ...enableMarketRhythm(state),
      clock: { ...state.clock, day: 250 },
    };
    const applied = advanceMarketRhythmNight(optedIn, optedIn.clock, SEED);
    const reports = applied.notices.filter(
      (notice) => notice.code === 'MARKET_REPORT',
    );
    expect(reports).toHaveLength(1);
    expect(reports[0]?.id).toBe('NOTICE-MARKET-REPORT-supply_demand-0');
    const again = advanceMarketRhythmNight(applied, applied.clock, SEED);
    expect(
      again.notices.filter((notice) => notice.code === 'MARKET_REPORT'),
    ).toHaveLength(1);
    const replay = advanceMarketRhythmNight(optedIn, optedIn.clock, SEED);
    expect(
      replay.notices.filter((notice) => notice.code === 'MARKET_REPORT')[0]?.id,
    ).toBe(reports[0]?.id);
  });
});

describe('market rhythm readout reflects persisted state', () => {
  test('off is reported from the absent seam and on from the stamped seam', async () => {
    const state = await base();
    expect(marketRhythmStatus(state).enabled).toBe(false);
    expect(marketRhythmStatus(state).source).toBe('persisted-state');
    const enabled = enableMarketRhythm(state);
    const status = marketRhythmStatus(enabled);
    expect(status.enabled).toBe(true);
    expect(status.source).toBe('persisted-state');
    expect(status.nextReport).toBeDefined();
    const tool = findTool('get_input_market');
    if (tool === undefined) throw new TypeError('missing get_input_market');
    const result = tool.invoke(enabled, {}, { seed: SEED });
    expect(result.code).toBe('OK');
    const marketStatus = (result.data as Record<string, unknown>)[
      'marketStatus'
    ] as { rhythm?: { enabled?: boolean } } | undefined;
    expect(marketStatus?.rhythm?.enabled).toBe(true);
  });
});

describe('compliance requirement list is sourced from engine records', () => {
  function populated(state: FarmState): FarmState {
    return {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 100, ticks: 4 * 100 },
      inventory: [
        ...state.inventory,
        {
          id: 'LOT-D-EGG',
          productId: 'eggs',
          quantity: 10,
          unit: 'dozen',
          valueCents: 1_000,
          eggContaminationPct: 0.5,
        } as unknown as FarmState['inventory'][number],
      ],
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          filings: state.extendedSystems?.compliance?.filings ?? 0,
          ...state.extendedSystems?.compliance,
          violations: [
            {
              id: 'VIOL-D-1',
              kind: 'spray_label',
              yearIndex: 0,
              day: 10,
              inspected: false,
            },
          ],
          manureManagementPlan: {
            initialFiledAt: {
              yearIndex: 0,
              day: 1,
              phase: 'morning',
              ticks: 0,
            },
            initialFeePaid: true,
            anniversaryMonth: 6,
            anniversaryDayOfCropYear: 100,
            lastAnnualFeePaidYearIndex: -1,
          },
        },
        certifications: {
          applications: [
            {
              id: 'CERT-D-1',
              certificationId: 'organic',
              status: 'suspended',
              startedAt: {
                yearIndex: 0,
                day: 1,
                phase: 'morning',
                ticks: 0,
              },
              suspendedUntilDay: 200,
              suspendedUntilYearIndex: 1,
              acres: 10,
              feeCents: 1_000,
              recordCount: 0,
            },
          ],
        },
        labourCompliance: {
          filings: [],
          ppe: [],
          obligations: [
            {
              filingId: 'minimum_wage_report',
              yearIndex: 0,
              dueDay: 60,
              chargedCents: 1_500,
            },
          ],
        },
      },
    };
  }

  test('every listed requirement names an engine record', async () => {
    const state = populated(await base());
    const requirements = complianceRequirements(state);
    const sourceIds = new Set<string>([
      ...COMPLIANCE_FILING_REQUIREMENTS.map((requirement) => requirement.id),
      ...(state.extendedSystems?.compliance?.violations ?? []).map(
        (violation) => violation.id,
      ),
      ...(state.extendedSystems?.certifications?.applications ?? []).map(
        (application) => application.id,
      ),
      ...(state.extendedSystems?.compliance?.manureManagementPlan === undefined
        ? []
        : ['mmp:1']),
      ...(state.extendedSystems?.labourCompliance?.obligations ?? []).map(
        (obligation) => `${obligation.filingId}:${obligation.yearIndex}`,
      ),
      ...state.inventory.map((lot) => lot.id),
    ]);
    expect(requirements.length).toBeGreaterThan(0);
    for (const requirement of requirements) {
      expect(requirement.dueDay).toBeGreaterThan(0);
      expect(requirement.evidenceRequired.length).toBeGreaterThan(0);
      expect(requirement.enablingTool.length).toBeGreaterThan(0);
      expect(sourceIds.has(requirement.recordId)).toBe(true);
    }
    expect(requirements.map((requirement) => requirement.kind)).toEqual(
      expect.arrayContaining([
        'inspection:spray_label',
        'certification:organic',
        'mmp:annual_update',
        'labour:minimum_wage_report',
        'food_safety:UNSOUND_LOT',
      ]),
    );
  });

  test('completing a filing removes its requirement', async () => {
    const state = await base();
    const before = complianceRequirements(state);
    expect(
      before.some(
        (requirement) => requirement.kind === 'filing:acreage_report',
      ),
    ).toBe(true);
    const tool = findTool('file_report');
    if (tool === undefined) throw new TypeError('missing file_report');
    const result = tool.invoke(state, { report_type: 'acreage_report' }, {});
    expect(result.code).toBe('OK');
    const after = complianceRequirements(result.state);
    expect(
      after.some((requirement) => requirement.kind === 'filing:acreage_report'),
    ).toBe(false);
  });

  test('the compliance tool readout exposes the requirement list', async () => {
    const state = populated(await base());
    const tool = findTool('get_nmp_status');
    if (tool === undefined) throw new TypeError('missing get_nmp_status');
    const result = tool.invoke(state, {}, {});
    expect(result.code).toBe('OK');
    const requirements = (result.data as Record<string, unknown>)[
      'requirements'
    ] as readonly { kind?: string }[] | undefined;
    expect(Array.isArray(requirements)).toBe(true);
    expect(requirements?.length).toBe(complianceRequirements(state).length);
  });
});
