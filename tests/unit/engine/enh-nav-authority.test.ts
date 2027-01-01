/** Wave B / P-01-2: one NAV authority for damaged, optional and pledged assets. */
import { describe, expect, test } from 'bun:test';
import {
  pledgedCollateralHeadroomCents,
  pledgedCollateralValueCents,
} from '../../../src/farmbench/engine/credit.ts';
import {
  createRun,
  type FarmRun,
} from '../../../src/farmbench/engine/facade.ts';
import { applyMachineStormDamage } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  borrowingBaseFromState,
  deriveCollateralFunds,
  recordWarehouseReceipt,
} from '../../../src/farmbench/engine/lender.ts';
import { structureResaleValueAtCondition } from '../../../src/farmbench/engine/machinery.ts';
import { applyPowerAvailabilityBucket } from '../../../src/farmbench/engine/power-system.ts';
import {
  canonicalNavBreakdown,
  computeDetailedNav,
  computeNav,
  ENVIRONMENTAL_QUALITY_PRODUCERS,
  type EnvironmentalQualityBreakdown,
  environmentalQualityBreakdown,
  forcedLiquidationBreakdown,
  type NAV_BUCKET_BASES,
  NAV_BUCKET_PRODUCERS,
  type NavBreakdown,
  navAssetTotalCents,
  navBasisLabels,
  navLiabilityTotalCents,
  reconcileNavBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import {
  infrastructureAssetNavValueCents,
  manureFacilityNavValueCents,
} from '../../../src/farmbench/engine/scoring-nav-helpers.ts';
import { navFor } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { financeCreditToolEntries } from '../../../src/farmbench/tools/registry/finance-credit.ts';

const SEED = 'enh-nav-authority';

async function openingRun(): Promise<FarmRun> {
  return createRun({ seed: SEED });
}

/** True only when `T` is never: a non-never union fails the `true` assignment. */
type IsNever<T> = [T] extends [never] ? true : false;

type OptionalNavBucket = {
  [K in keyof NavBreakdown]-?: undefined extends NavBreakdown[K] ? K : never;
}[keyof NavBreakdown];
type UndocumentedNavBucket = Exclude<
  OptionalNavBucket,
  keyof typeof NAV_BUCKET_PRODUCERS
>;
type UnlabelledNavBucket = Exclude<
  keyof NavBreakdown,
  keyof typeof NAV_BUCKET_BASES
>;
type QualityComponent = Exclude<
  keyof EnvironmentalQualityBreakdown,
  'totalCents'
>;
type UnproducedQualityComponent = Exclude<
  QualityComponent,
  keyof typeof ENVIRONMENTAL_QUALITY_PRODUCERS
>;

// Compile-time completeness (checked by `tsc --noEmit`): a new optional NAV
// bucket, a new breakdown bucket or a new quality component must be registered.
const NAV_PRODUCER_REGISTRY_COMPLETE: IsNever<UndocumentedNavBucket> = true;
const NAV_BASIS_REGISTRY_COMPLETE: IsNever<UnlabelledNavBucket> = true;
const QUALITY_PRODUCER_REGISTRY_COMPLETE: IsNever<UnproducedQualityComponent> = true;

function invokeCredit(
  run: FarmRun,
  state: FarmState,
  name: string,
  args: unknown,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const entry = financeCreditToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new TypeError(`missing tool ${name}`);
  return entry.tool.invoke(state, args, {
    catalog: run.catalog,
    seed: run.seed,
  });
}

// @lat: [[scoring#NAV and outcomes#Optional NAV buckets and settlement posting]]
describe('NAV bucket producers and basis labels', () => {
  test('every displayed bucket is labelled and every optional bucket names a producer', async () => {
    const run = await openingRun();
    for (const nav of [
      computeNav(run.state),
      forcedLiquidationBreakdown(run.state),
    ]) {
      const reconciliation = reconcileNavBreakdown(nav);
      expect(reconciliation.balanced).toBe(true);
      expect(Object.keys(reconciliation.basisLabels).sort()).toEqual(
        Object.keys(nav).sort(),
      );
      for (const basis of Object.values(reconciliation.basisLabels)) {
        expect(['basis', 'resale', 'par']).toContain(basis);
      }
      for (const bucket of Object.keys(NAV_BUCKET_PRODUCERS)) {
        expect(nav).toHaveProperty(bucket);
      }
    }
    const quality = environmentalQualityBreakdown(run.state);
    expect(Object.keys(quality).sort()).toEqual(
      [...Object.keys(ENVIRONMENTAL_QUALITY_PRODUCERS), 'totalCents'].sort(),
    );
    expect(NAV_PRODUCER_REGISTRY_COMPLETE).toBe(true);
    expect(NAV_BASIS_REGISTRY_COMPLETE).toBe(true);
    expect(QUALITY_PRODUCER_REGISTRY_COMPLETE).toBe(true);
    // Every registered non-opt-in producer is trusted only because the registry
    // names a live seam; the opening state exercises the always-on ones.
    expect(quality.structureConditionCents).not.toBe(0);
    expect(quality.soilQualityCents).not.toBe(0);
  });

  test('power continuity is produced by the opt-in availability bucket, not a phantom bucket', async () => {
    const run = await openingRun();
    const withAutomation: FarmState = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-NAV-AUTHORITY',
              kind: 'auto_feeder',
              installedYearIndex: run.state.clock.yearIndex,
              installedDay: run.state.clock.day,
              conditionPct: 100,
            },
          ],
        },
        power: {
          gridUp: false,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 3,
        },
      },
    };
    // No availabilityFactor is written on a default run, so the bucket is
    // neutral even with an outage: it is produced, not always-on.
    expect(
      environmentalQualityBreakdown(withAutomation).powerContinuityCents,
    ).toBe(0);
    const optedIn: FarmState = {
      ...withAutomation,
      runConfig: {
        ...withAutomation.runConfig,
        enablePowerAvailabilityBucket: true,
      },
    };
    const applied = applyPowerAvailabilityBucket(optedIn);
    expect(applied.extendedSystems?.power?.availabilityFactor).toBe(0);
    expect(
      environmentalQualityBreakdown(applied).powerContinuityCents,
    ).toBeLessThan(0);
    expect(ENVIRONMENTAL_QUALITY_PRODUCERS.powerContinuityCents.optIn).toBe(
      true,
    );
  });
});

// @lat: [[scoring#NAV and outcomes#Single-authority valuation adjustments]]
describe('one asset valuation authority', () => {
  test('structures price NAV and the sale quote from the same resale basis', async () => {
    const run = await openingRun();
    const nav = computeNav(run.state);
    const quality = environmentalQualityBreakdown(run.state);
    const structureQuotes = run.state.structures.reduce(
      (total, structure) => total + structureResaleValueAtCondition(structure),
      0,
    );
    // The structures bucket carries the full-condition basis and the quality
    // bucket carries exactly one condition write-down, so their net is the
    // outlet quote plus the audit sub-buckets already inside `structures`.
    expect(nav.structures + quality.structureConditionCents).toBe(
      structureQuotes +
        infrastructureAssetNavValueCents(run.state) +
        manureFacilityNavValueCents(run.state),
    );
    for (const structure of run.state.structures) {
      expect(structureResaleValueAtCondition(structure)).toBe(
        Math.max(0, Math.round(structure.resaleValueCents)),
      );
    }
  });

  test('a machine storm write moves NAV once through the resale it records', async () => {
    const run = await openingRun();
    const exposed: FarmState = {
      ...run.state,
      machinery: {
        ...run.state.machinery,
        machines: run.state.machinery.machines.map((machine) => ({
          ...machine,
          laidUp: false,
        })),
      },
    };
    const before = computeNav(exposed);
    const stormed = applyMachineStormDamage(exposed, {
      eventId: 'NAV-AUTHORITY-STORM',
      severity: 1,
      clock: exposed.clock,
    });
    const after = computeNav(stormed);
    const resaleWriteDownCents = exposed.machinery.machines.reduce(
      (total, machine, index) =>
        total +
        (machine.resaleValueCents -
          (stormed.machinery.machines[index]?.resaleValueCents ??
            machine.resaleValueCents)),
      0,
    );
    expect(resaleWriteDownCents).toBeGreaterThan(0);
    // No second pricing path: NAV follows exactly the recorded resale write.
    expect(before.machinery - after.machinery).toBe(resaleWriteDownCents);
    expect(reconcileNavBreakdown(after).balanced).toBe(true);
  });
});

// @lat: [[scoring#NAV and outcomes]]
describe('pledged assets carry one NAV count', () => {
  test('a pledged grain lot stays in inventory NAV and only raises borrowing headroom', async () => {
    const run = await openingRun();
    const lot: FarmState['inventory'][number] = {
      id: 'L-NAV-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 46_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    };
    const withLot: FarmState = {
      ...run.state,
      inventory: [...run.state.inventory, lot],
    };
    const receipted = invokeCredit(run, withLot, 'record_warehouse_receipt', {
      lotId: lot.id,
    });
    expect(receipted.code).toBe('OK');
    const before = computeNav(receipted.state);
    const pledged = invokeCredit(run, receipted.state, 'pledge_collateral', {
      collateralId: lot.id,
    });
    expect(pledged.code).toBe('OK');
    const after = computeNav(pledged.state);
    const applications = pledged.state.programsState?.applications ?? [];
    const funds = deriveCollateralFunds(pledged.state);
    const collateralValueCents = pledgedCollateralValueCents(
      funds,
      applications,
    );
    // Measured NAV delta of pledging: zero. The lot is collateral for a loan
    // headroom, not a second asset.
    expect(after.total - before.total).toBe(0);
    expect(after.inventory).toBe(before.inventory);
    expect(collateralValueCents).toBe(lot.valueCents);
    expect(pledgedCollateralHeadroomCents(funds, applications)).toBe(
      Math.round(lot.valueCents * 0.6),
    );
    // The lot appears exactly once inside the inventory bucket.
    const feedReserveCents = pledged.state.livestock.reduce(
      (total, herd) => total + (herd.feedReserveValueCents ?? 0),
      0,
    );
    const otherLotsCents = pledged.state.inventory
      .filter((candidate) => candidate.id !== lot.id)
      .reduce((total, candidate) => total + candidate.valueCents, 0);
    expect(after.inventory - otherLotsCents - feedReserveCents).toBe(
      lot.valueCents,
    );
    expect(borrowingBaseFromState(pledged.state)).toBe(0);
    expect(recordWarehouseReceipt(pledged.state, lot.id)).toBe(pledged.state);
  });
});

// @lat: [[scoring#NAV and outcomes]]
describe('NAV total reconciles with its buckets', () => {
  test('holding, forced and detailed breakdowns reconcile and publish their labels', async () => {
    const run = await openingRun();
    for (const nav of [
      computeNav(run.state),
      forcedLiquidationBreakdown(run.state),
      computeDetailedNav(run.state),
    ]) {
      const reconciliation = reconcileNavBreakdown(nav);
      expect(reconciliation.balanced).toBe(true);
      expect(reconciliation.differenceCents).toBe(0);
      expect(reconciliation.expectedTotalCents).toBe(
        navAssetTotalCents(nav) - navLiabilityTotalCents(nav),
      );
      expect(reconciliation.basisLabels).toEqual(navBasisLabels(nav));
    }
    const value = navFor(run.state, 'holding');
    const canonical = canonicalNavBreakdown(run.state, 'holding');
    expect(value.basis).toBe('holding');
    expect(value.cents).toBe(canonical.total);
    expect(value.bucketBases).toEqual(navBasisLabels(canonical));
    // The pooled-occupancy deduction is applied once to the live mark, so the
    // read surface is labelled and never silently differs from the score.
    expect(value.occupancyAdjusted).toBe(
      (canonical.npcCapacityAdjustmentCents ?? 0) !== 0,
    );
  });

  test('co-op equity labels match the applied valuation in both bases', async () => {
    const run = await openingRun();
    const member: FarmState = {
      ...run.state,
      extendedSystems: {
        ...(run.state.extendedSystems ?? {}),
        coop: { equityCents: 100_000, membershipShares: 1 },
      } as NonNullable<FarmState['extendedSystems']>,
    };
    const holding = computeNav(member);
    const forced = forcedLiquidationBreakdown(member);
    // The published 15% illiquidity haircut is applied once by the pricer...
    expect(holding.coopEquity).toBe(85_000);
    expect(navBasisLabels(holding)['coopEquity']).toBe('basis');
    expect(navBasisLabels(forced)['coopEquity']).toBe('basis');
    // ...and forced liquidation does not discount it a second time.
    expect(forced.coopEquity).toBe(holding.coopEquity);
  });
});
