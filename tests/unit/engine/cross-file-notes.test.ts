import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  fieldMoaResistance,
  fieldPestQuality,
  frostKillGate,
} from '../../../src/farmbench/engine/agronomy.ts';
import { resistanceFactorAfterSpray } from '../../../src/farmbench/engine/application-constraints.ts';
import { resolveVarietyTraits } from '../../../src/farmbench/engine/crop-completion.ts';
import { upcomingObligationItems } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  advanceGreenhouseNight,
  enableGreenhouseClimate,
  GREENHOUSE_SCOUT_COST_CENTS,
  scoutGreenhouse,
} from '../../../src/farmbench/engine/greenhouse-climate.ts';
import {
  flexLeaseRentCents,
  type LeaseAgreement,
  type LeaseStructure,
  leaseStructureSettlement,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { missedNoticeRecurrenceDay } from '../../../src/farmbench/engine/leases.ts';
import { LIFECYCLE_CHAINS } from '../../../src/farmbench/engine/lifecycle-chains.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createWorkOrder } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  computeNav,
  forcedLiquidationBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import {
  buildVariableRatePersistence,
  limeRecommendationsByZone,
  type ManagementZone,
} from '../../../src/farmbench/engine/soil-variable-rate.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#cross-file-notes]]
const catalog = await loadCatalogBundle();

async function base(): Promise<FarmState> {
  return buildStartingState(catalog);
}

const plan = planOperation(
  { acres: 40, widthM: 200, lengthM: 800 },
  { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
);

describe('cross-file note regressions', () => {
  test('value-added chain is a published lifecycle chain', () => {
    expect(LIFECYCLE_CHAINS.map((chain) => chain.id)).toContain('value-added');
  });

  test('frost gate honours an optional protected buffer', () => {
    const bare = frostKillGate({
      forecastMinC: -3,
      hardinessC: 0,
      winterWheat: false,
    });
    const covered = frostKillGate({
      forecastMinC: -3,
      hardinessC: 0,
      winterWheat: false,
      protectedBufferC: 4,
    });
    expect(covered).toBeGreaterThan(bare);
  });

  test('resistance compounds within a mode of action, not across modes', () => {
    const same = resistanceFactorAfterSpray(0, {
      underDosed: false,
      sameModeStreak: 3,
      tankMixConflict: false,
    });
    const mixed = resistanceFactorAfterSpray(0, {
      underDosed: false,
      sameModeStreak: 1,
      tankMixConflict: false,
    });
    expect(same).toBeGreaterThan(mixed);
    expect(mixed).toBe(0);
    expect(fieldMoaResistance([], 'F-001')).toBe(0);
  });

  test('degraded spray efficacy lowers the post-spray pest reset', () => {
    const args = [
      'seed',
      100,
      'F-001',
      'corn',
      20,
      true,
      false,
      false,
      false,
      0,
      0,
      1,
      1,
      1,
    ] as const;
    expect(fieldPestQuality(...args, 1)).toBeGreaterThan(
      fieldPestQuality(...args, 0.4),
    );
  });

  test('lime recommendations reach zone prescription lines', async () => {
    const zones: ManagementZone[] = [
      {
        id: 'Z-01',
        acres: 20,
        sampleCount: 1,
        phosphorusKgHa: 20,
        potassiumKgHa: 120,
        ph: 5.6,
        organicMatterPct: 3,
      },
      {
        id: 'Z-02',
        acres: 20,
        sampleCount: 1,
        phosphorusKgHa: 30,
        potassiumKgHa: 140,
        ph: 6.5,
        organicMatterPct: 3,
      },
    ];
    const lime = limeRecommendationsByZone({ zones, targetPh: 6.5 });
    expect(lime.zones[0]?.tonsPerAcre).toBeGreaterThan(0);
    expect(lime.zones[1]?.tonsPerAcre).toBe(0);
    const built = buildVariableRatePersistence(40, {
      samples: zones.map((zone) => ({
        phosphorusKgHa: zone.phosphorusKgHa,
        potassiumKgHa: zone.potassiumKgHa,
        ph: zone.ph,
      })),
      maxZones: 2,
      limeTargetPh: 6.5,
    });
    expect(built.lime?.totalTons).toBeCloseTo(lime.totalTons, 3);
    expect(built.prescriptions.some((line) => line.productId === 'lime')).toBe(
      true,
    );
  });

  test('catalog seed SKUs resolve to settlement traits', () => {
    const traits = resolveVarietyTraits('corn_early_95rm', 'corn');
    expect(traits?.diseaseResistance).toBeCloseTo(0.55, 3);
    expect(traits?.yieldPotentialFactor).toBeCloseTo(0.96, 3);
    expect(traits?.coldTolerance).toBeGreaterThan(0.5);
    expect(
      resolveVarietyTraits('corn-95rm', 'corn')?.coldTolerance,
    ).toBeCloseTo(0.7, 3);
  });

  test('pending till orders obey policy and fractional zone acres survive', async () => {
    const state = await base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const forbidden = {
      ...state,
      fields: [field, ...state.fields.slice(1)].map((entry, index) =>
        index === 0 ? { ...entry, tillageSystem: 'no_till' as const } : entry,
      ),
      workOrders: [
        createWorkOrder({
          id: 'WO-TILL',
          operation: 'till',
          fieldId: field.id,
          acres: 13.333,
          plan,
          createdTick: 0,
        }),
      ],
    };
    expect(() => assertStateInvariants(forbidden)).toThrow(/FORBIDS_TILL/);
    const allowed = {
      ...forbidden,
      fields: [field, ...state.fields.slice(1)],
    };
    expect(() => assertStateInvariants(allowed)).not.toThrow();
  });

  test('flex and crop-share agreements add no base-rent payable', async () => {
    const state = await base();
    const agreement = (
      leaseId: string,
      structure: LeaseStructure,
    ): LeaseAgreement => ({
      leaseId,
      acres: 40,
      annualRentCents: 2_000_000,
      installments: [1_000_000, 1_000_000],
      noticeDay: 185,
      renewalDay: 365,
      terminated: false,
      structure,
    });
    const withLeases = {
      ...state,
      leases: {
        agreements: [
          agreement('FIX', 'fixed'),
          agreement('FLX', 'flex'),
          agreement('CS', 'crop_share'),
        ],
      },
    } as FarmState;
    const items = upcomingObligationItems(withLeases, 365).items.filter(
      (item) => item.kind === 'lease_rent',
    );
    expect(items.length).toBeGreaterThanOrEqual(1);
    expect(items.some((item) => item.id.includes('FLX'))).toBe(false);
    expect(items.some((item) => item.id.includes('CS'))).toBe(false);
  });

  test('greenhouse energy posts once and scouting consumes accumulated degree hours', async () => {
    const state = await base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const withStructure: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          protectedStructure: {
            kind: 'greenhouse',
            installedYearIndex: 0,
            installedDay: 1,
          },
        },
        ...state.fields.slice(1),
      ],
      extendedSystems: {
        ...state.extendedSystems,
        protectedStructures: [
          {
            id: 'PROTECTED-0-1',
            fieldId: field.id,
            kind: 'greenhouse',
            installedYearIndex: 0,
            installedDay: 1,
          },
        ],
      },
    };
    const enabled = enableGreenhouseClimate(
      withStructure,
      field.id,
      state.clock,
    );
    if (!enabled.ok) throw new TypeError('enable failed');
    const night = advanceGreenhouseNight(enabled.state, state.clock, 'seed');
    const energyLines = night.ledger.postings.filter((posting) =>
      posting.memo.includes('energy'),
    );
    expect(energyLines).toHaveLength(1);
    const warmed = {
      ...night,
      fields: night.fields.map((entry, index) =>
        index === 0 && entry.greenhouseClimate !== undefined
          ? {
              ...entry,
              greenhouseClimate: {
                ...entry.greenhouseClimate,
                degreeHours: 600,
                lastScoutDay: -10,
                lastScoutYearIndex: 0,
              },
            }
          : entry,
      ),
    };
    const scouted = scoutGreenhouse(warmed, field.id, state.clock, 'seed');
    if (!scouted.ok) throw new TypeError('scout failed');
    expect(scouted.data.costCents).toBe(GREENHOUSE_SCOUT_COST_CENTS);
    expect(scouted.state.finance.cashCents).toBeLessThan(
      warmed.finance.cashCents,
    );
  });

  test('land enterprise payments are not double-counted as NAV receivables', async () => {
    const state = await base();
    const enrolled: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        landEnterprises: {
          enrollments: [
            {
              id: 'LEASE-EASEMENT',
              kind: 'conservation_easement',
              fieldId: state.fields[0]?.id ?? '',
              acres: 40,
              enrolledYearIndex: 0,
              enrolledDay: 1,
              annualPaymentCents: 260_000,
              expiresYearIndex: 1,
              duties: [],
            },
          ],
        },
      },
    };
    const plainReceivables = computeNav(state).receivables;
    expect(computeNav(enrolled).receivables - plainReceivables).toBe(0);
    expect(forcedLiquidationBreakdown(enrolled).receivables).toBe(
      computeNav(enrolled).receivables,
    );
  });

  test('missed notice recurrence stays inside the crop year', () => {
    expect(missedNoticeRecurrenceDay(365)).toBe(185);
    expect(flexLeaseRentCents(2_000_000, 1.2, 50)).toBe(
      leaseStructureSettlement({
        structure: 'flex',
        annualRentCents: 2_000_000,
        commodityCycleIndex: 1.2,
        flexSharePct: 50,
      }).landlordCents,
    );
  });
});
