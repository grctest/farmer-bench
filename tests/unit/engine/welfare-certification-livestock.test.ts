/** Welfare certification scopes livestock products and processor outlets. */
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

// @lat: [[unit-engine#Engine unit tests#welfare-certification-livestock]]
const SEED = 'welfare-certification-livestock';
const catalog = await loadCatalogBundle();
const welfareDefinition = catalog.certifications.certifications.find(
  (definition) => definition.id === 'welfare_certified',
) as CertificationDefinition;

function base(): FarmState {
  return buildStartingState(catalog);
}

/** Enrols welfare certification and files one dated herd-backed record. */
function enrolled(state: FarmState): FarmState {
  const herd = state.livestock[0];
  if (herd === undefined) throw new Error('starting state has no herd');
  const application = createCertificationApplication({
    id: 'CERT-W',
    definition: welfareDefinition,
    clock: state.clock,
    acres: 40,
  });
  const certifications = recordCertificationPractice(
    { applications: [application] },
    'CERT-W',
    {
      herdId: herd.id,
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      kind: 'welfare',
    },
  );
  return {
    ...state,
    extendedSystems: { ...state.extendedSystems, certifications },
  };
}

describe('welfare certification covers livestock products, not grain', () => {
  test('a covered product matches and a feed crop does not', () => {
    expect(certificationCoversCrop(welfareDefinition, 'milk')).toBe(true);
    expect(certificationCoversCrop(welfareDefinition, 'eggs')).toBe(true);
    expect(certificationCoversCrop(welfareDefinition, 'corn')).toBe(false);
  });

  test('the catalog lists the livestock product scope', () => {
    expect(welfareDefinition.product_ids).toContain('milk');
    expect(welfareDefinition.product_ids).toContain('meat-chicken');
  });
});

describe('welfare premium settles through the one certification authority', () => {
  test('a processor product sale pays the full 8% despite sale volume', () => {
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
    expect(outcome.premiumPct).toBe(8);
    expect(outcome.prorationBasis).toContain('not acreage-prorated');
  });

  test('a non-processor outlet withholds the welfare premium', () => {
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

  test('a grain sale never pays the welfare premium', () => {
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

describe('welfare enrolment reads herd standing, not feed acreage', () => {
  test('a farm with herds but no crop acreage is eligible', () => {
    const initial = base();
    const state: FarmState = {
      ...initial,
      programs: { ...initial.programs, baseAcres: {} },
      fields: initial.fields.map(({ cropStand: _stand, ...field }) => ({
        ...field,
        fieldHistory: [],
      })),
    };
    expect(certificationPracticeReady(welfareDefinition, state)).toEqual({
      ready: true,
      reason: null,
    });
  });
});

describe('observation publishes the welfare card and herd panel', () => {
  test('products, processor outlets and per-herd standing are bounded fields', () => {
    const state = enrolled(base());
    const observation = buildObservation(state, { seed: SEED });
    const welfare = observation.welfareCertification;
    expect(welfare).toBeDefined();
    expect(welfare?.productIds).toContain('milk');
    expect(welfare?.processorOutlets.length).toBeGreaterThan(0);
    expect(welfare?.activationNote).toContain('processor outlet');
    expect(welfare?.herds.map((herd) => herd.herdId)).toEqual(['H-001']);
    expect(welfare?.herds[0]?.meetsStandard).toBe(true);
    expect(welfare?.status).toBe('certified');
  });
});

describe('milk sale pays the welfare badge premium at the processor', () => {
  /** Cold-tank dairy herd that passes the live milk gates. */
  function dairyState(): FarmState {
    const initial = base();
    const herd: HerdState = {
      id: 'H-MILK',
      speciesId: 'dairy_cow',
      head: 10,
      valueCents: 500_000,
      healthPct: 100,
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
      id: 'CERT-MILK',
      definition: welfareDefinition,
      clock: state.clock,
      acres: 40,
    });
    const certifications = recordCertificationPractice(
      { applications: [application] },
      'CERT-MILK',
      {
        herdId: 'H-MILK',
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        kind: 'welfare',
      },
    );
    return {
      ...state,
      extendedSystems: { ...state.extendedSystems, certifications },
    };
  }

  test('the processor sale reports the 8% badge premium', () => {
    const result = sellLivestockProduct(
      enrolledMilk(),
      { product: 'milk', quantity: 100 },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const data = result.data as { readonly certificationPremiumPct?: number };
    expect(data.certificationPremiumPct).toBe(8);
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
