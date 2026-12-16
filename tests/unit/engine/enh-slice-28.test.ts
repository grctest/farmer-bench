/**
 * Batch slice 28: realism wake/quiet helpers and scoring bookkeeping seams.
 *
 * Covers the shared wake predicate, exhaustive terminal work-order statuses,
 * the ecosystem-credit NAV alias guard, forced-basis treatment of book-only
 * overlays, sensor residual expiry, and the single growing-crop haircut
 * authority.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PROVISIONAL_GROWING_CROP_HAIRCUT } from '../../../src/farmbench/engine/crop-valuation.ts';
import { SENSOR_CATALOG } from '../../../src/farmbench/engine/info-sensors.ts';
import {
  criticalWakeAlerts,
  quietDayHint,
  shouldWakeEarlyForAlerts,
} from '../../../src/farmbench/engine/realism/zone-observation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  WORK_ORDER_STATUSES,
  type WorkOrderStatus,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  FORCED_LIQUIDATION_HAIRCUTS,
  computeNav,
  environmentalQualityBreakdown,
  forcedLiquidationBreakdown,
  reconcileNavBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-28]]
const catalog = await loadCatalogBundle();

const TERMINAL_STATUSES: readonly WorkOrderStatus[] = [
  'complete',
  'cancelled',
  'failed',
];

/** Minimal state for the pure zone-observation readers. */
function observationState(overrides: Partial<FarmState> = {}): FarmState {
  return {
    clock: { day: 100, yearIndex: 0 },
    workOrders: [],
    obligations: [],
    scheduled: [],
    fields: [],
    inventory: [],
    livestock: [],
    ...overrides,
  } as unknown as FarmState;
}

describe('quiet-day hint terminal statuses', () => {
  test('positive: every non-terminal status blocks the hint and every terminal status clears it', () => {
    for (const status of WORK_ORDER_STATUSES) {
      const hint = quietDayHint(
        observationState({
          workOrders: [{ status }] as unknown as FarmState['workOrders'],
        }),
      );
      if (TERMINAL_STATUSES.includes(status)) {
        expect(hint).not.toBeNull();
      } else {
        expect(hint).toBeNull();
      }
    }
  });

  test('negative: an empty farm still reports a quiet day', () => {
    expect(quietDayHint(observationState())).not.toBeNull();
  });
});

describe('wake predicate', () => {
  test('positive: critical zone stress wakes, warn-level noise does not', () => {
    const critical = observationState({
      fields: [
        { id: 'F-1', acres: 10, zones: [{ id: 'Z-1', pestLevel: 0.8 }] },
      ] as unknown as FarmState['fields'],
    });
    const warn = observationState({
      fields: [
        { id: 'F-1', acres: 10, zones: [{ id: 'Z-1', pestLevel: 0.5 }] },
      ] as unknown as FarmState['fields'],
    });

    expect(criticalWakeAlerts(critical).map((alert) => alert.type)).toContain(
      'ZONE_STRESS_ALERT',
    );
    expect(
      shouldWakeEarlyForAlerts(criticalWakeAlerts(critical), 'critical'),
    ).toBe(true);
    expect(criticalWakeAlerts(warn)).toHaveLength(0);
    expect(shouldWakeEarlyForAlerts(criticalWakeAlerts(warn), 'critical')).toBe(
      false,
    );
  });

  test('negative: interrupt none never wakes even with a critical alert', () => {
    const withdrawal = observationState({
      livestock: [
        {
          id: 'H-1',
          cohorts: [],
          individuals: [{ id: 'A-1', withdrawalUntilDay: 3 }],
        },
      ] as unknown as FarmState['livestock'],
    });
    const alerts = criticalWakeAlerts(withdrawal);
    expect(alerts.some((alert) => alert.type === 'WITHDRAWAL_ACTIVE')).toBe(
      true,
    );
    expect(shouldWakeEarlyForAlerts(alerts, 'critical')).toBe(true);
    expect(shouldWakeEarlyForAlerts(alerts, 'none')).toBe(false);
  });
});

describe('ecosystem-credit NAV alias', () => {
  const nav = computeNav(buildStartingState(catalog));

  test('positive: a matching alias still reconciles', () => {
    const delta = 1_000;
    const aligned = {
      ...nav,
      ecosystemCredits: (nav.ecosystemCredits ?? 0) + delta,
      ecosystemCreditsNavCents: (nav.ecosystemCredits ?? 0) + delta,
      total: nav.total + delta,
    };
    expect(reconcileNavBreakdown(aligned).balanced).toBe(true);
  });

  test('negative: a divergent alias fails reconciliation', () => {
    const aligned = {
      ...nav,
      ecosystemCredits: (nav.ecosystemCredits ?? 0) + 1_000,
      ecosystemCreditsNavCents: (nav.ecosystemCredits ?? 0) + 1_000,
      total: nav.total + 1_000,
    };
    const diverged = {
      ...aligned,
      ecosystemCreditsNavCents: (aligned.ecosystemCredits ?? 0) - 1,
    };
    expect(reconcileNavBreakdown(diverged).balanced).toBe(false);
  });
});

describe('forced basis book-only overlays', () => {
  const base = buildStartingState(catalog);
  const seedField = base.fields[0];
  if (seedField === undefined) throw new Error('seed farm has no fields');
  const sf: NonNullable<typeof seedField> = seedField;

  function withSoil(
    nitrogenKgHa: number,
    phosphorusKgHa: number,
    potassiumKgHa: number,
  ): FarmState {
    return {
      ...base,
      fields: [
        {
          ...sf,
          acres: 100,
          compaction: 0,
          deepCompaction: 0,
          stoneLoad: 0,
          soil: {
            ...(sf.soil ?? {}),
            nitrogenKgHa,
            phosphorusKgHa,
            potassiumKgHa,
          },
        },
      ] as unknown as FarmState['fields'],
      structures: [],
      neighbours: [],
      apiary: [],
      livestock: [],
      inventory: [],
    };
  }

  /** Sum of the components that add book value (all are zeroed in the forced basis). */
  function positiveComponents(
    breakdown: ReturnType<typeof environmentalQualityBreakdown>,
  ): number {
    return (
      Math.max(0, breakdown.structureConditionCents) +
      Math.max(0, breakdown.soilQualityCents) +
      Math.max(0, breakdown.standingCents) +
      Math.max(0, breakdown.landlordStandingCents) +
      Math.max(0, breakdown.honeyGradeCents) +
      Math.max(0, breakdown.herdConditionCents) +
      Math.max(0, breakdown.powerContinuityCents) +
      Math.max(0, breakdown.traceabilityCreditCents) +
      Math.max(0, breakdown.residueComplianceCents)
    );
  }

  test('positive: a positive book overlay is not treated as realizable in the forced basis', () => {
    const rich = withSoil(95 * 3, 38 * 3, 200 * 3);
    const quality = environmentalQualityBreakdown(rich);
    expect(quality.soilQualityCents).toBeGreaterThan(0);
    const positive = positiveComponents(quality);
    expect(positive).toBeGreaterThan(0);

    const holding = computeNav(rich);
    const forced = forcedLiquidationBreakdown(rich);
    expect(holding.environmentalQuality).toBe(quality.totalCents);
    expect(forced.environmentalQuality).toBe(quality.totalCents - positive);
    expect(forced.total).toBeLessThanOrEqual(holding.total);

    const heldCert = holding.certificationNavCents ?? 0;
    expect(forced.certificationNavCents ?? 0).toBe(
      heldCert <= 0 ? heldCert : 0,
    );
    expect(reconcileNavBreakdown(holding).balanced).toBe(true);
    expect(reconcileNavBreakdown(forced).balanced).toBe(true);
  });

  test('negative: write-downs survive the forced basis unchanged', () => {
    const poor = withSoil(0, 0, 0);
    const quality = environmentalQualityBreakdown(poor);
    expect(quality.soilQualityCents).toBeLessThan(0);
    const holding = computeNav(poor);
    const forced = forcedLiquidationBreakdown(poor);
    expect(holding.environmentalQuality).toBe(quality.totalCents);
    expect(forced.environmentalQuality).toBe(
      quality.totalCents - positiveComponents(quality),
    );
    expect(reconcileNavBreakdown(forced).balanced).toBe(true);
  });
});

describe('sensor capital residual', () => {
  const bare: FarmState = { ...buildStartingState(catalog), sensors: [] };

  test('positive: residual follows the catalogue lifetime of the installed sensorId', () => {
    const definition = SENSOR_CATALOG.find(
      (candidate) => candidate.id === 'yield_monitor',
    );
    if (definition === undefined) throw new Error('missing yield monitor');
    const monitor: NonNullable<FarmState['sensors']>[number] = {
      id: 'S-1',
      sensorId: 'yield_monitor',
      kind: 'yield_monitor',
      installedYearIndex: 0,
      installedDay: 1,
      active: true,
    };

    const fresh: FarmState = { ...bare, sensors: [monitor] };
    expect(computeNav(fresh).sensors).toBe(definition.costCents);

    const expired: FarmState = {
      ...fresh,
      clock: { ...fresh.clock, yearIndex: 20, day: 1 },
    };
    expect(computeNav(expired).sensors).toBe(0);
  });

  test('negative: an inactive sensor contributes nothing', () => {
    const monitor: NonNullable<FarmState['sensors']>[number] = {
      id: 'S-1',
      sensorId: 'yield_monitor',
      kind: 'yield_monitor',
      installedYearIndex: 0,
      installedDay: 1,
      active: false,
    };
    expect(computeNav({ ...bare, sensors: [monitor] }).sensors).toBe(0);
  });
});

describe('scoring policy constants', () => {
  test('the growing-crop haircut has one authored value', () => {
    expect(FORCED_LIQUIDATION_HAIRCUTS.growing).toBe(
      PROVISIONAL_GROWING_CROP_HAIRCUT,
    );
  });
});
