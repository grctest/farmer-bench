/** Acceptance regressions for the sorghum entity-readiness implementation findings (F-01..F-08). */
import { describe, expect, test } from 'bun:test';
import { findCropDefinition } from '../../../src/farmbench/catalog/crops.ts';
import marketsData from '../../../src/farmbench/catalog/data/markets/markets.json';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  RMA_CROP_PROFILES,
  rmaFinalPlantingDay,
  rmaPreventedPlantingFactor,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import { harvestWindowBlock } from '../../../src/farmbench/engine/harvest-gate-rules.ts';
import { UNIT_MISMATCH_CODE } from '../../../src/farmbench/engine/market-sale-paths.ts';
import { DEFAULT_PRICE_PROFILES } from '../../../src/farmbench/engine/markets.ts';
import {
  cropNutrientYieldScale,
  cropUptakeBaseline,
} from '../../../src/farmbench/engine/nutrient-demand.ts';
import { acreageReportKey } from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  specialtyProgrammeAcceptsCrop,
  specialtyProgrammeCropIds,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import {
  contractSettlementDecision,
  contractSettlementMode,
  plantingDateFitnessFactor,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-sorghum]]
const catalog = await loadCatalogBundle();

function recordOf(value: unknown): Record<string, unknown> {
  return (value ?? {}) as Record<string, unknown>;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function sorghumCrop() {
  const crop = findCropDefinition(catalog.crops, 'sorghum');
  if (crop === undefined) throw new Error('no sorghum crop definition');
  return crop;
}

function stateAtDay(day: number) {
  const state = buildStartingState(catalog);
  return { ...state, clock: { ...state.clock, day } };
}

describe('SOR-IMP-01 ip_sorghum is crop-gated at settlement', () => {
  test('the programme accepts sorghum and refuses every other crop', () => {
    expect(specialtyProgrammeCropIds('ip_sorghum')).toEqual(['sorghum']);
    expect(specialtyProgrammeAcceptsCrop('ip_sorghum', 'sorghum')).toBe(true);
    expect(specialtyProgrammeAcceptsCrop('ip_sorghum', 'corn')).toBe(false);
    expect(specialtyProgrammeAcceptsCrop('ip_sorghum', 'soybean')).toBe(false);
  });

  test('a corn lot labelled with the sorghum programme is refused at settlement', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'LOT-CORN-IP-SORGHUM',
          productId: 'corn',
          quantity: 1_000,
          unit: 'bu',
          valueCents: 500_000,
          grade: 'US No. 1',
          specialtyIdentity: { programmeId: 'ip_sorghum' },
        },
      ],
    };
    const result = tool('settle_specialty_contract').invoke(
      state,
      { lotId: 'LOT-CORN-IP-SORGHUM', quantity: 100 },
      { catalog },
    );
    expect(result.code).toBe(UNIT_MISMATCH_CODE);
  });
});

describe('SOR-IMP-02 sorghum reaches the co-op, CSA and food-hub channels', () => {
  test('all three direct grain channels list sorghum alongside the elevator', () => {
    const channelIds = (id: string) =>
      marketsData.channels.find((channel) => channel.id === id)?.crop_ids ?? [];
    expect(channelIds('spot_elevator')).toContain('sorghum');
    expect(channelIds('coop_contract')).toContain('sorghum');
    expect(channelIds('direct_csa')).toContain('sorghum');
    expect(channelIds('food_hub')).toContain('sorghum');
  });
});

describe('SOR-IMP-03 unsigned sorghum takes the 0.8x contract fallback', () => {
  test('contractSettlementMode discounts an uncontracted sorghum lot', () => {
    expect(contractSettlementMode('sorghum', false)).toBe('spot_fallback');
    expect(contractSettlementMode('sorghum', true)).toBe('contract');
    expect(contractSettlementDecision('sorghum', false).factor).toBe(0.8);
    expect(contractSettlementMode('corn', false)).toBe('contract');
  });
});

describe('SOR-IMP-04 the dated sorghum harvest window is enforced', () => {
  test('a stand cut before Sep 15 or after Oct 31 is blocked; Sep 20 passes', () => {
    // March-based crop year: Sep 15 = run day 199, Oct 31 = run day 245.
    expect(
      harvestWindowBlock(stateAtDay(198), 'F-001', sorghumCrop())?.code,
    ).toBe('OUTSIDE_HARVEST_WINDOW');
    expect(
      harvestWindowBlock(stateAtDay(200), 'F-001', sorghumCrop()),
    ).toBeNull();
    expect(
      harvestWindowBlock(stateAtDay(245), 'F-001', sorghumCrop()),
    ).toBeNull();
    expect(
      harvestWindowBlock(stateAtDay(246), 'F-001', sorghumCrop())?.code,
    ).toBe('OUTSIDE_HARVEST_WINDOW');
  });
});

describe('SOR-IMP-05 sorghum uptake baseline matches the catalog ceiling and N ref', () => {
  test('target yield is the 110 bu/ac ceiling and N is the 100 lb/ac reference', () => {
    const baseline = cropUptakeBaseline('sorghum');
    expect(baseline?.targetYield).toBe(110);
    expect(baseline?.nitrogenKgHa).toBe(112);
    expect(
      cropNutrientYieldScale({
        cropId: 'sorghum',
        yieldPotentialPerAcre: 110,
        yieldUnit: 'bu',
      }),
    ).toBeCloseTo(1, 5);
    expect(
      cropNutrientYieldScale({
        cropId: 'sorghum',
        yieldPotentialPerAcre: 55,
        yieldUnit: 'bu',
      }),
    ).toBeCloseTo(0.5, 5);
  });
});

describe('SOR-IMP-06 planting-date fitness is one authority for both field shapes', () => {
  test('a pre-optimal sorghum planting loses the same 0.003/day penalty', () => {
    expect(plantingDateFitnessFactor('sorghum', 145)).toBe(1);
    expect(plantingDateFitnessFactor('sorghum', 150)).toBe(1);
    expect(plantingDateFitnessFactor('sorghum', 120)).toBeCloseTo(0.925, 5);
    expect(plantingDateFitnessFactor('sorghum', 172)).toBeLessThan(1);
  });
});

describe('SOR-IMP-07 sorghum can be insured and files a prevented-planting claim', () => {
  test('the provisional profile publishes the 450c price, 110 APH and day 170', () => {
    expect(RMA_CROP_PROFILES.sorghum.projectedPriceCentsPerBu).toBe(450);
    expect(RMA_CROP_PROFILES.sorghum.aphBuPerAcre).toBe(110);
    expect(rmaFinalPlantingDay('sorghum')).toBe(170);
    expect(rmaPreventedPlantingFactor('sorghum')).toBeGreaterThan(0);
  });

  test('enroll_insurance accepts a sorghum policy', () => {
    const state = buildStartingState(catalog);
    const result = tool('enroll_insurance').invoke(
      state,
      { crop: 'sorghum', insuredAcres: 40 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = recordOf(result.data);
    expect(data['aph']).toBe(110);
    expect(data['finalPlantingDay']).toBe(170);
  });

  test('a prevented-planting claim is refused after day 170 and settles before it', () => {
    const base = buildStartingState(catalog);
    const enrolled = tool('enroll_insurance').invoke(
      base,
      { crop: 'sorghum', insuredAcres: 40 },
      { catalog },
    );
    expect(enrolled.code).toBe('OK');
    const policyId = String(recordOf(enrolled.data)['policyId']);
    const withDocs = {
      ...enrolled.state,
      programsState: {
        ...enrolled.state.programsState,
        applications: [
          ...(enrolled.state.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: 0,
            crop: 'sorghum',
            filedAcres: 40,
          }),
        ],
        funds: enrolled.state.programsState?.funds ?? {},
      },
    };
    const eventAtDay = (day: number) => ({
      id: `EV-PP-SOR-${day}`,
      eventId: 'flood',
      name: 'Flood',
      day,
      yearIndex: 0,
      phase: 'morning',
      startTick: (day - 1) * 4,
      expiresAtTick: (day - 1) * 4 + 40,
      severity: 'high',
      affectedSystems: ['fields'],
    });
    const before = {
      ...withDocs,
      events: [...withDocs.events, eventAtDay(1)],
    };
    const settled = tool('claim_prevented_planting').invoke(
      before,
      { policyId, eventId: 'flood', acres: 10 },
      { catalog },
    );
    expect(settled.code).toBe('OK');
    const afterState = {
      ...withDocs,
      events: [...withDocs.events, eventAtDay(112)],
      clock: {
        ...withDocs.clock,
        day: 112,
        ticks: (112 - 1) * 4,
        phase: 'morning' as const,
      },
    };
    const refused = tool('claim_prevented_planting').invoke(
      afterState,
      { policyId, eventId: 'flood', acres: 10 },
      { catalog },
    );
    expect(refused.code).toBe('DEADLINE_PASSED');
  });
});

describe('SOR-IMP-08 the no-catalog sorghum fallback price is the 450c catalog basis', () => {
  test('DEFAULT_PRICE_PROFILES.sorghum quotes 450 not 500', () => {
    expect(DEFAULT_PRICE_PROFILES.sorghum?.basePriceCents).toBe(450);
  });
});
