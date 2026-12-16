/** Deduplicated w4 genetics regressions: pedigree, EPD, replacement and auction value. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import type { GeneticsCatalog } from '../../src/farmbench/catalog/schemas.ts';
import { BREEDING_WINDOWS } from '../../src/farmbench/engine/livestock-breeding.ts';
import {
  calveAnimals,
  pedigreeInbreedingPct as reexportedPedigreeInbreedingPct,
} from '../../src/farmbench/engine/livestock-cohorts.ts';
import {
  DEFAULT_REPLACEMENT_RATES,
  geneticsBookValueAdjustment,
  pedigreeInbreedingPct,
  replacementTargetForHerd,
  resolveCalvingGenetics,
  syncProtocolConception,
  syncProtocolSireSelection,
} from '../../src/farmbench/engine/livestock-genetics.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { GeneticsRecordState } from '../../src/farmbench/engine/state/advanced-systems-state.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { manageLivestock } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import {
  getGeneticsStatus,
  manageLivestockDepth,
} from '../../src/farmbench/tools/livestock/registry-livestock-depth.ts';

// @lat: [[unit#Unit test suite#w4-genetics]]
const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);
const HERD_ID = 'H-D';
const CLOCK = { yearIndex: 0, day: 100 };

function stateWith(
  records: readonly GeneticsRecordState[],
  head = 100,
): FarmState {
  const starter = base.livestock[0] as HerdState;
  return {
    ...base,
    livestock: [
      {
        ...starter,
        id: HERD_ID,
        speciesId: 'dairy_cow',
        head,
        valueCents: 500_000,
        avgWeightKg: 600,
        daysSinceBirth: 900,
        breeding: { status: 'open', daysBred: 0, species: 'cow' },
      },
    ],
    genetics: records.length === 0 ? undefined : { records },
  } as FarmState;
}

function pedigreeRecords(): readonly GeneticsRecordState[] {
  return [
    {
      id: 'ANCIENT',
      herdId: HERD_ID,
      speciesId: 'dairy_cow',
      role: 'reference',
      status: 'reference',
    },
    {
      id: 'SIRE',
      herdId: HERD_ID,
      speciesId: 'dairy_cow',
      role: 'sire',
      sireId: 'ANCIENT',
      status: 'active',
      epds: { birth_weight: 20, milk_lb: 1200 },
    },
    {
      id: 'DAM',
      herdId: HERD_ID,
      speciesId: 'dairy_cow',
      role: 'dam',
      sireId: 'ANCIENT',
      status: 'active',
      epds: { birth_weight: 10, milk_lb: 900 },
    },
  ];
}

function referenceRecords(
  genetics: GeneticsCatalog | undefined,
): readonly GeneticsRecordState[] {
  return (genetics?.reference_animals ?? [])
    .filter((animal) => animal.species_id === 'dairy_cow')
    .map((animal) => ({
      id: animal.id,
      herdId: HERD_ID,
      speciesId: animal.species_id,
      role: animal.role,
      epds: animal.epds,
      inbreedingCoefficient: animal.inbreeding_coefficient,
      status: 'reference' as const,
    }));
}

function auctionOf(state: FarmState) {
  const herd = state.livestock[0] as HerdState;
  const result = manageLivestockDepth(
    state,
    { action: 'auction', headCount: 1 },
    herd,
    0,
    { catalog, seed: 'w4-genetics' },
  );
  if (result === null) throw new Error('auction handler missing');
  return result;
}

describe('BG-04 pedigree-backed mating recommendations', () => {
  test('get_genetics builds candidates from the ledger and uses pedigree inbreeding', () => {
    const records = pedigreeRecords();
    expect(pedigreeInbreedingPct(records, 'SIRE', 'DAM')).toBe(
      reexportedPedigreeInbreedingPct(records, 'SIRE', 'DAM'),
    );
    const status = getGeneticsStatus(stateWith(records), {
      herdId: HERD_ID,
    });
    expect(status.code).toBe('OK');
    const data = status.data as {
      recommendations: readonly { inbreedingPct: number }[];
    };
    expect(data.recommendations.length).toBeGreaterThan(0);
    expect(data.recommendations[0]?.inbreedingPct).toBeCloseTo(3.125);
  });

  test('a caller-supplied inbreedingPct cannot override ledger pedigree', () => {
    const status = getGeneticsStatus(stateWith(pedigreeRecords()), {
      herdId: HERD_ID,
      sires: [{ id: 'SIRE', epds: {}, inbreedingPct: 9 }],
      dams: [{ id: 'DAM', epds: {} }],
    });
    const data = status.data as {
      recommendations: readonly { inbreedingPct: number }[];
    };
    expect(data.recommendations[0]?.inbreedingPct).toBe(3.13);
  });
});

describe('BG-05 real parent EPDs and inbreeding at calving', () => {
  test('calveAnimals expresses ledger parent EPDs and writes pedigree inbreeding', () => {
    const records = pedigreeRecords();
    const dam = { id: 'DAM', herdId: HERD_ID, sex: 'female' as const };
    const { genetics } = calveAnimals([], [dam], {
      seed: 'w4-genetics',
      ...CLOCK,
      phase: 'parturition',
      herdId: HERD_ID,
      sireId: 'SIRE',
      speciesId: 'dairy_cow',
      records,
    });
    const calf = genetics[0];
    expect(calf).toBeDefined();
    expect(calf?.sireId).toBe('SIRE');
    expect(calf?.epds?.['birth_weight'] ?? 0).toBeGreaterThan(10);
    expect(calf?.inbreedingCoefficient ?? 0).toBeCloseTo(3.125);
    expect(calf?.inbreedingCoefficient ?? 0).toBeGreaterThan(0);
  });

  test('explicit catalog parent EPDs resolve without a ledger match', () => {
    const resolved = resolveCalvingGenetics(
      referenceRecords(catalog.genetics),
      'sire-dairy-001',
      'dam-dairy-001',
    );
    expect(resolved.sireEpd).toBe(1200);
    expect(resolved.damEpd).toBe(900);
    expect(resolved.inbreedingPct).toBeGreaterThan(0);
  });
});

describe('BG-06 per-head pedigree write on the standard parturition path', () => {
  test('parturition appends an offspring genetics row with inherited inbreeding', () => {
    const state = stateWith(pedigreeRecords());
    const bred = {
      ...state,
      livestock: state.livestock.map((herd) => ({
        ...herd,
        breedingInputs: { sireId: 'SIRE', semenSku: 'premium' },
        breeding: {
          status: 'bred' as const,
          daysBred: BREEDING_WINDOWS['cow']?.gestationDays ?? 283,
          species: 'cow' as const,
        },
      })),
    };
    const result = manageLivestock(
      bred,
      { action: 'parturition', herdId: HERD_ID },
      { catalog, seed: 'w4-genetics' },
    );
    expect(result.code).toBe('OK');
    const data = result.data as { sireId?: string; geneticsRecords: number };
    expect(data.sireId).toBe('SIRE');
    expect(data.geneticsRecords).toBeGreaterThan(0);
    const added = (result.state.genetics?.records ?? []).filter(
      (record) => record.role === 'offspring',
    );
    expect(added.length).toBeGreaterThan(0);
    expect(added[0]?.sireId).toBe('SIRE');
    expect(added[0]?.inbreedingCoefficient ?? 0).toBeGreaterThan(0);
  });
});

describe('BG-12 / DCR-06 / F21 replacement target', () => {
  test('get_genetics and the shareable helper agree on the dairy replacement head', () => {
    const state = stateWith([], 100);
    const status = getGeneticsStatus(state, { herdId: HERD_ID });
    const data = status.data as {
      replacementRate: number;
      replacementTargetHead: number;
      replacementDue: boolean;
    };
    expect(data.replacementRate).toBe(
      DEFAULT_REPLACEMENT_RATES['dairy_cow'] ?? 0,
    );
    expect(data.replacementTargetHead).toBe(30);
    expect(data.replacementDue).toBe(true);
    expect(
      replacementTargetForHerd({ speciesId: 'dairy_cow', head: 100 }),
    ).toEqual({
      replacementRate: 0.3,
      replacementTargetHead: 30,
      replacementDue: true,
    });

    test('replacement assumptions remain advisory and invalid rates return validation', () => {
      const state = stateWith([], 100);
      const zeroCullProjection = getGeneticsStatus(state, {
        herdId: HERD_ID,
        cullRate: 0,
      });
      expect(zeroCullProjection.code).toBe('OK');
      expect(
        (zeroCullProjection.data as { replacementRate: number })
          .replacementRate,
      ).toBe(0);

      const invalid = getGeneticsStatus(state, {
        herdId: HERD_ID,
        cullRate: 2,
      });
      expect(invalid.code).toBe('VALIDATION_ERROR');
      expect(invalid.state).toBe(state);
    });
  });
});

describe('BG-13 catalog-backed auction genetics adjustment', () => {
  test('stronger EPDs raise the book value while inbreeding discounts it', () => {
    const superior: readonly GeneticsRecordState[] = [
      {
        id: 'SIRE',
        herdId: HERD_ID,
        speciesId: 'dairy_cow',
        role: 'sire',
        status: 'active',
        epds: { milk_lb: 4000, fat_lb: 100, protein_lb: 80 },
      },
    ];
    const inbred: readonly GeneticsRecordState[] = [
      {
        id: 'SIRE',
        herdId: HERD_ID,
        speciesId: 'dairy_cow',
        role: 'sire',
        status: 'active',
        epds: { milk_lb: 4000, fat_lb: 100, protein_lb: 80 },
        inbreedingCoefficient: 0.0625,
      },
    ];
    const premium = geneticsBookValueAdjustment(
      superior,
      catalog.genetics,
      'dairy_cow',
    );
    const discounted = geneticsBookValueAdjustment(
      inbred,
      catalog.genetics,
      'dairy_cow',
    );
    expect(premium.premiumPct).toBeGreaterThan(0);
    expect(discounted.discountPct).toBeGreaterThan(premium.discountPct);
    const premiumAuction = auctionOf(stateWith(superior));
    const discountedAuction = auctionOf(stateWith(inbred));
    expect(premiumAuction.code).toBe('OK');
    expect(discountedAuction.code).toBe('OK');
    const premiumData = premiumAuction.data as {
      winningBidCentsPerHead: number;
      geneticsPremiumPct: number;
    };
    const discountData = discountedAuction.data as {
      winningBidCentsPerHead: number;
      geneticsDiscountPct: number;
    };
    expect(premiumData.geneticsPremiumPct).toBeGreaterThan(0);
    expect(discountData.geneticsDiscountPct).toBeGreaterThan(0);
    expect(premiumData.winningBidCentsPerHead).toBeGreaterThan(
      discountData.winningBidCentsPerHead,
    );
  });
});

describe('AR-06 / AR-07 sire and semen selection helper', () => {
  test('sync selection reads sireId and semenSku and feeds conception probability', () => {
    const selection = syncProtocolSireSelection({
      sireId: 'sire-dairy-001',
      semen_sku: 'premium',
    });
    expect(selection.sireId).toBe('sire-dairy-001');
    expect(selection.semenSku).toBe('premium');
    const premium = syncProtocolConception({
      args: { sireId: selection.sireId, semenSku: selection.semenSku },
      tMaxC: 20,
    });
    const standard = syncProtocolConception({ args: {}, tMaxC: 20 });
    expect(premium.sireId).toBe('sire-dairy-001');
    expect(premium.semenSku).toBe('premium');
    expect(premium.probability).toBeGreaterThan(standard.probability);
  });
});
