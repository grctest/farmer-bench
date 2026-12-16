/** Acceptance tests for the final cross-wave observation disclosures. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  fieldDecisionProjection,
  namedDeadlines,
  noticeEnablingTool,
  obligationDeadline,
} from '../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { createSoilTestRecord } from '../../src/farmbench/engine/soil-test.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#final-cross-observation]]
const catalog = await loadCatalogBundle();
const seed = 'final-cross-observation-seed';

/** State with persisted weed pressure, a block and dated finance positions. */
function riskyState(): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, day: 100 },
    fields: base.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            weedSeedbank: 0.8,
            herbicideCarryover: 0.7,
            sprayApplications: 12,
            cropStand: {
              ...createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                gddTarget: 1_000,
                plantingDay: 80,
                plantingYear: 0,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 180,
                yieldUnit: 'bu',
                valuation: {
                  kind: 'annual',
                  referencePriceCentsPerUnit: 500,
                  harvestCostCentsPerUnit: 100,
                  expectedCutsPerYear: 1,
                  standLifeYears: 1,
                  establishmentCostCentsPerAcre: 0,
                },
              }),
              stage: 'vegetative',
            },
            scoutingHistory: [
              {
                id: 'SCOUT-X',
                yearIndex: 0,
                day: 95,
                pressure: 0.8,
                uncertainty: 0.1,
                source: 'walk',
              },
            ],
            amendments: [
              {
                id: 'AM-X',
                amendmentId: 'compost',
                appliedYearIndex: 0,
                appliedDay: 80,
                untilDay: 105,
              },
            ],
            perennialBlock: {
              cropId: 'apple',
              trainingSystem: 'central_leader',
              establishedYearIndex: 0,
              establishedDay: 1,
              yieldHistory: [],
            },
          }
        : field,
    ),
    options: {
      positions: [
        {
          id: 'OPT-X',
          underlyingCropId: 'corn',
          kind: 'call',
          side: 'long',
          quantity: 10,
          unit: 'bu',
          strikeCentsPerUnit: 500,
          premiumCentsPerUnit: 20,
          openedYearIndex: 0,
          openedDay: 1,
          expiresYearIndex: 0,
          expiresDay: 120,
          status: 'open',
        },
      ],
    },
    market: {
      ...(base.market ?? { pricesCents: {} }),
      positions: [
        {
          id: 'FUT-X',
          crop: 'corn',
          expiryDay: 130,
          expiryYearIndex: 0,
          quantityBu: 100,
          side: 'short',
          entryPriceCents: 500,
          marginCents: 8_000,
        },
      ],
    },
    finance: {
      ...base.finance,
      termLoans: [
        {
          id: 'TL-X',
          balanceCents: 500_000,
          annualInterestBps: 800,
          dueYearIndex: 0,
          dueDay: 150,
        },
      ],
    },
    extendedSystems: {
      ...base.extendedSystems,
      coop: {
        equityCents: 100_000,
        membershipShares: 1,
        deliveredBushels: 100,
      },
    },
  } as FarmState;
}

describe('final-cross field alerts', () => {
  test('weed, carryover, pest and amendment alerts name an enabling tool', () => {
    const state = riskyState();
    const observation = buildObservation(state, { seed }) as unknown as {
      readonly alerts: readonly {
        readonly id: string;
        readonly enablingTool?: string;
      }[];
    };
    const weed = observation.alerts.filter((alert) =>
      alert.id.startsWith('weed:'),
    );
    expect(weed.map((alert) => alert.id)).toContain('weed:F-001:seedbank');
    expect(weed.map((alert) => alert.id)).toContain('weed:F-001:carryover');
    for (const alert of weed) {
      expect(alert.enablingTool).toBeTruthy();
    }
    const allTools = new Set(
      observation.alerts
        .map((alert) => alert.enablingTool)
        .filter((tool): tool is string => tool !== undefined),
    );
    expect(allTools.has('spray_field')).toBe(true);
  });

  test('manure and waste notice codes resolve to registered tools', () => {
    const expected: Readonly<Record<string, string>> = {
      MANURE_OVERFLOW: 'manage_manure',
      MMP_ANNUAL_UPDATE_LATE: 'file_report',
      COLLECTION_MISSED: 'collect_waste',
      SPILL_PENALTY: 'contain_spill',
      NOTICE_FINE: 'get_waste_status',
      WASTE_INSPECTION: 'get_waste_status',
    };
    for (const [code, tool] of Object.entries(expected)) {
      expect(noticeEnablingTool(code), code).toBe(tool);
    }
  });

  test('a field observation publishes the perennial block and next care tool', () => {
    const state = riskyState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const view = fieldDecisionProjection(field, state);
    expect(view.perennialBlock).toMatchObject({
      cropId: 'apple',
      ageYears: 1,
      cropLoadPct: 65,
      enablingTool: 'prune_perennial_block',
    });
  });

  test('lime staleness projection honors a soil test completed after application', () => {
    const state = riskyState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const limedField = {
      ...field,
      lime: {
        status: 'incorporated' as const,
        appliedYearIndex: state.clock.yearIndex,
        appliedDay: 1,
      },
    };
    const currentState = {
      ...state,
      clock: { ...state.clock, day: 300, ticks: 300 },
    };
    const stale = fieldDecisionProjection(limedField, currentState);
    expect(stale.limeStale).toBe(true);

    const soilTest = createSoilTestRecord({
      id: 'ST-LIME-RETEST',
      fieldId: field.id,
      acres: field.acres,
      soil: field.soil,
      clock: { ...state.clock, day: 280, ticks: 280 },
      seed,
    });
    const retestedField = {
      ...limedField,
      soilTests: [soilTest],
    };
    expect(fieldDecisionProjection(retestedField, currentState).limeStale).toBe(
      false,
    );
  });
});

describe('final-cross named deadlines', () => {
  test('option, futures, contract and term-loan deadlines publish enabling tools', () => {
    const state = riskyState();
    const deadlines = namedDeadlines(state, 0, 100);
    const byId = new Map(deadlines.map((deadline) => [deadline.id, deadline]));
    expect(byId.get('option:expiry:OPT-X')).toMatchObject({
      kind: 'option_expiry',
      enablingTool: 'settle_option',
    });
    expect(byId.get('futures:expiry:FUT-X')).toMatchObject({
      kind: 'futures_expiry',
      enablingTool: 'close_position',
    });
    expect(byId.get('term_loan:due:TL-X')).toMatchObject({
      kind: 'term_loan_due',
      enablingTool: 'get_upcoming_obligations',
      amountCents: 500_000,
    });
    for (const deadline of deadlines.filter((item) =>
      /^(option|futures|term_loan|contract):/.test(item.id),
    )) {
      expect(deadline.enablingTool).toBeTruthy();
    }
  });

  test('obligation deadlines carry the obligations read tool', () => {
    expect(
      obligationDeadline(
        { id: 'OB-X', kind: 'lease_rent', dueDay: 150, amountCents: 1_000 },
        0,
        100,
      ),
    ).toMatchObject({
      id: 'obligation:OB-X',
      daysUntil: 50,
      enablingTool: 'get_upcoming_obligations',
    });
  });

  test('co-op terms publish a label with the standing multiplier', () => {
    const observation = buildObservation(riskyState(), { seed }) as unknown as {
      readonly coop: {
        readonly communityTermsMultiplier: number;
        readonly communityTermsMultiplierLabel: string;
        readonly label: string;
      };
    };
    expect(observation.coop.communityTermsMultiplier).toBeGreaterThan(0);
    expect(
      observation.coop.communityTermsMultiplierLabel.length,
    ).toBeGreaterThan(0);
    expect(observation.coop.label).toContain('multiplier');
  });
});
