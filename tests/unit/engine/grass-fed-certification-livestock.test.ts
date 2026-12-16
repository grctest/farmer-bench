/** Grass-fed certification scopes grazed ruminant products, not feed grain. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  type CertificationDefinition,
  certificationCoversCrop,
  certificationPracticeReady,
  createCertificationApplication,
  recordCertificationPractice,
  resolveCertificationSale,
} from '../../../src/farmbench/engine/certifications.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { sellLivestockProduct } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

// @lat: [[unit-engine#Engine unit tests#grass-fed-certification-livestock]]
const SEED = 'grass-fed-certification-livestock';
const catalog = await loadCatalogBundle();
const grassFedDefinition = catalog.certifications.certifications.find(
  (definition) => definition.id === 'grass_fed',
) as CertificationDefinition;

function base(): FarmState {
  return buildStartingState(catalog);
}

/** Enrols grass-fed certification on a range herd with one dated record. */
function enrolled(state: FarmState): FarmState {
  const herd = state.livestock[0];
  if (herd === undefined) throw new Error('starting state has no herd');
  const application = createCertificationApplication({
    id: 'CERT-G',
    definition: grassFedDefinition,
    clock: state.clock,
    acres: 40,
  });
  const certifications = recordCertificationPractice(
    { applications: [application] },
    'CERT-G',
    {
      herdId: herd.id,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      kind: 'grazing',
    },
  );
  return {
    ...state,
    livestock: [{ ...herd, housing: 'range' as const }],
    extendedSystems: { ...state.extendedSystems, certifications },
  };
}

describe('grass-fed certification covers grazed ruminant products, not feed grain', () => {
  test('ruminant products match and feed crops and monogastrics do not', () => {
    expect(certificationCoversCrop(grassFedDefinition, 'milk')).toBe(true);
    expect(certificationCoversCrop(grassFedDefinition, 'cull-cow')).toBe(true);
    expect(certificationCoversCrop(grassFedDefinition, 'lamb')).toBe(true);
    expect(certificationCoversCrop(grassFedDefinition, 'wool')).toBe(true);
    expect(certificationCoversCrop(grassFedDefinition, 'corn')).toBe(false);
    expect(certificationCoversCrop(grassFedDefinition, 'pork')).toBe(false);
    expect(certificationCoversCrop(grassFedDefinition, 'graded-carcass')).toBe(
      false,
    );
  });

  test('the catalog lists the ruminant product scope', () => {
    expect(grassFedDefinition.product_ids).toContain('milk');
    expect(grassFedDefinition.product_ids).toContain('lamb');
  });
});

describe('grass-fed premium settles through the one certification authority', () => {
  test('a processor product sale pays the full 10% despite sale volume', () => {
    const state = enrolled(base());
    const outcome = resolveCertificationSale({
      state,
      definitions: catalog.certifications.certifications,
      cropId: 'milk',
      seed: SEED,
      clock: state.clock,
      saleUnits: 500,
      processorOutlet: true,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(10);
    expect(outcome.prorationBasis).toContain('not acreage-prorated');
  });

  test('a non-processor outlet withholds the grass-fed premium', () => {
    const state = enrolled(base());
    const outcome = resolveCertificationSale({
      state,
      definitions: catalog.certifications.certifications,
      cropId: 'milk',
      seed: SEED,
      clock: state.clock,
      saleUnits: 500,
      processorOutlet: false,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(0);
  });

  test('a grain sale never pays the grass-fed premium', () => {
    const state = enrolled(base());
    const outcome = resolveCertificationSale({
      state,
      definitions: catalog.certifications.certifications,
      cropId: 'corn',
      seed: SEED,
      clock: state.clock,
      saleUnits: 500,
      processorOutlet: true,
      recordViolation,
    });
    expect(outcome.premiumPct).toBe(0);
  });
});

describe('grass-fed enrolment reads grazing evidence', () => {
  test('a grazing herd is eligible without covered crop acreage', () => {
    const initial = base();
    const herd = initial.livestock[0];
    if (herd === undefined) throw new Error('starting state has no herd');
    const state: FarmState = {
      ...initial,
      livestock: [{ ...herd, housing: 'range' as const }],
      programs: { ...initial.programs, baseAcres: {} },
      fields: initial.fields.map(({ cropStand: _stand, ...field }) => ({
        ...field,
        fieldHistory: [],
      })),
    };
    expect(certificationPracticeReady(grassFedDefinition, state)).toEqual({
      ready: true,
      reason: null,
    });
  });
});

describe('observation publishes the grass-fed card and pasture link', () => {
  test('products, records and grazing herds are bounded fields', () => {
    const state = enrolled(base());
    const observation = buildObservation(state, { seed: SEED });
    const grassFed = observation.grassFedCertification;
    expect(grassFed).toBeDefined();
    expect(grassFed?.productIds).toContain('milk');
    expect(grassFed?.activationNote).toContain('processor outlet');
    expect(grassFed?.grazingHerds.map((herd) => herd.herdId)).toEqual([
      'H-001',
    ]);
    expect(grassFed?.records.length).toBe(1);
    expect(grassFed?.records[0]?.kind).toBe('grazing');
    expect(grassFed?.eligibility.ready).toBe(true);
    expect(grassFed?.status).toBe('certified');
  });
});

describe('milk sale pays the grass-fed badge premium at the processor', () => {
  /** Cold-tank dairy herd that passes the live milk gates. */
  function dairyState(): FarmState {
    const initial = base();
    const herd: HerdState = {
      id: 'H-MILK',
      speciesId: 'dairy_cow',
      head: 10,
      valueCents: 500_000,
      healthPct: 100,
      housing: 'range',
      scc: 100,
      lactationDay: 150,
      milkingsPerDay: 2,
      tankTempC: 3,
      lastMilkDay: initial.clock.day,
      lastMilkYear: initial.clock.yearIndex,
    };
    return {
      ...initial,
      livestock: [
        ...initial.livestock.filter((entry) => entry.speciesId !== 'dairy_cow'),
        herd,
      ],
      inventory: [
        ...initial.inventory,
        {
          id: 'LOT-MILK-1',
          productId: 'milk',
          quantity: 100,
          unit: 'lb',
          valueCents: 10_000,
          milkFatPct: 3.5,
          milkProteinPct: 3,
          scc: 100,
          grade: 'standard',
          netPriceMultiplier: 1,
          origin: {
            herdId: herd.id,
            yearIndex: initial.clock.yearIndex,
            day: initial.clock.day,
          },
        },
      ],
    };
  }

  function enrolledMilk(): FarmState {
    const state = dairyState();
    const application = createCertificationApplication({
      id: 'CERT-MILK-G',
      definition: grassFedDefinition,
      clock: state.clock,
      acres: 40,
    });
    const certifications = recordCertificationPractice(
      { applications: [application] },
      'CERT-MILK-G',
      {
        herdId: 'H-MILK',
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        kind: 'grazing',
      },
    );
    return {
      ...state,
      extendedSystems: { ...state.extendedSystems, certifications },
    };
  }

  test('the processor sale reports the 10% badge premium', () => {
    const result = sellLivestockProduct(
      enrolledMilk(),
      { product: 'milk', quantity: 100 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as { readonly certificationPremiumPct?: number };
    expect(data.certificationPremiumPct).toBe(10);
  });

  test('a donation outlet does not pay the badge premium', () => {
    const result = sellLivestockProduct(
      enrolledMilk(),
      { product: 'milk', quantity: 100, outlet: 'donation' },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as { readonly certificationPremiumPct?: number };
    expect(data.certificationPremiumPct).toBeUndefined();
  });
});
