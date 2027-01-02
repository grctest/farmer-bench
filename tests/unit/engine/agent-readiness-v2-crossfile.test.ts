/** Cross-file agent-readiness-v2 regression coverage for engine seams. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { pollinationForageWeather } from '../../../src/farmbench/engine/agronomy.ts';
import { amendmentNitrogenCreditPerTick } from '../../../src/farmbench/engine/crop-nutrients.ts';
import {
  CALIBRATED_DAIRY,
  dailyMilkKg,
  MILK_CLASS_III_BASE_CENTS_PER_CWT,
  milkCollectValueCents,
  milkComponentPricing,
  milkSettlementMultiplier,
  milkSettlementValueCents,
} from '../../../src/farmbench/engine/dairy-operations.ts';
import {
  mintOrderedSeedLot,
  relicenseSeedLot,
} from '../../../src/farmbench/engine/input-market.ts';
import {
  INTERCROP_MIN_TERMINATION_AGE_DAYS,
  plantIntercrop,
  terminateIntercrop,
} from '../../../src/farmbench/engine/intercropping.ts';
import {
  CALIBRATED_CAP_WEIGHT_KG,
  CALIBRATED_GROWTH_RATIO,
} from '../../../src/farmbench/engine/livestock.ts';
import {
  evaluateRation,
  isRationProduct,
} from '../../../src/farmbench/engine/livestock-ration.ts';
import {
  isReportablePathogen,
  orderStandstill,
} from '../../../src/farmbench/engine/livestock-reportable.ts';
import { manureProfileIdForSpecies } from '../../../src/farmbench/engine/manure-application.ts';
import { dailyManureKg } from '../../../src/farmbench/engine/manure-storage.ts';
import {
  applyRoutineProcedure,
  procedureAllowsSpecies,
} from '../../../src/farmbench/engine/routine-husbandry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { applyNutrientFlux } from '../../../src/farmbench/engine/soil.ts';
import { applySoilAmendment } from '../../../src/farmbench/engine/soil-amendments.ts';
import {
  isApprovedSeedSku,
  specialtyIdentityGates,
  specialtyProgrammeTerms,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  buildProcessingLine,
  processValueAddedBatch,
} from '../../../src/farmbench/engine/value-added-processing.ts';

// @lat: [[unit-engine#Engine unit tests#agent-readiness-v2-crossfile]]
const catalog = await loadCatalogBundle();
const FIELD = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function wealthy(): FarmState {
  const state = base();
  return { ...state, finance: { ...state.finance, cashCents: 100_000_000 } };
}

describe('RN-14 amendment nitrogen is amortized across its persistence', () => {
  test('thirty ticks bank far less than the published compost credit', () => {
    const applied = applySoilAmendment(base(), FIELD, 'compost', base().clock);
    if (!applied.ok) throw new TypeError('amendment failed');
    const field = applied.state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const perTick = amendmentNitrogenCreditPerTick(field, base().clock);
    expect(perTick).toBeGreaterThan(0);
    expect(perTick).toBeLessThan(18);
    let soil = field.soil;
    const before = soil.nitrogenKgHa;
    for (let tick = 0; tick < 30; tick += 1) {
      soil = applyNutrientFlux(soil, {
        applied: { nitrogenKgHa: perTick },
        cropUptake: {},
        losses: {},
      });
    }
    expect(soil.nitrogenKgHa - before).toBeLessThanOrEqual(18 * 1.1);
    expect(soil.nitrogenKgHa - before).toBeCloseTo(perTick * 30, 6);
  });
});

describe('RN-16 cover termination requires a mature stand', () => {
  test('early termination is refused and a mature stand banks its credit', () => {
    const planted = plantIntercrop(base(), FIELD, 'clover', base().clock);
    if (!planted.ok) throw new TypeError('plant failed');
    expect(INTERCROP_MIN_TERMINATION_AGE_DAYS).toBeGreaterThanOrEqual(30);
    expect(
      terminateIntercrop(planted.state, FIELD, planted.state.clock),
    ).toEqual({ ok: false, code: 'PRECONDITION_FAILED' });
    const matureClock = { ...planted.state.clock, day: 31 };
    // A companion starts as seed: grow it to its forage ceiling so the
    // biomass-scaled nitrogen credit is non-zero.
    const grown = {
      ...planted.state,
      fields: planted.state.fields.map((field) =>
        field.id === FIELD ? { ...field, forageKgHa: 2400 } : field,
      ),
    };
    const nitrateBefore = grown.fields.find((f) => f.id === FIELD)?.soil
      .nitrateNitrogenKgHa;
    const terminated = terminateIntercrop(grown, FIELD, matureClock);
    expect(terminated.ok).toBe(true);
    if (!terminated.ok) throw new TypeError('termination failed');
    const nitrateAfter = terminated.state.fields.find((f) => f.id === FIELD)
      ?.soil.nitrateNitrogenKgHa;
    expect(nitrateAfter ?? 0).toBeGreaterThan(nitrateBefore ?? 0);
  });
});

describe('IE-3 and SP-6 manure species profiles', () => {
  test('beef cows get a solid-feedlot profile and swine use the finish rate', () => {
    expect(manureProfileIdForSpecies('beef_cow_calf')).toBe(
      'beef_solid_feedlot',
    );
    const state = base();
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const swineState: FarmState = {
      ...state,
      livestock: [{ ...herd, speciesId: 'swine', head: 40 }],
    };
    expect(dailyManureKg(swineState)).toBe(60);
  });
});

describe('SP-4 pork curing accepts lb lots through the raw-input map', () => {
  test('a lb pork lot becomes a finished cured kg lot', () => {
    const built = buildProcessingLine(wealthy(), 'curing', base().clock);
    if (!built.ok) throw new TypeError('build failed');
    const porkLotId = 'LOT-PORK-1';
    const state: FarmState = {
      ...built.state,
      inventory: [
        ...built.state.inventory,
        {
          id: porkLotId,
          productId: 'pork',
          quantity: 100,
          unit: 'lb',
          valueCents: 100_000,
        },
      ],
    };
    const processed = processValueAddedBatch(
      state,
      built.data.id,
      porkLotId,
      state.clock,
    );
    expect(processed.ok).toBe(true);
    if (!processed.ok) throw new TypeError('process failed');
    const finished = processed.state.inventory.find((lot) =>
      lot.id.startsWith('VAL-LOT-'),
    );
    expect(finished?.productId).toBe('processed_curing');
    expect(finished?.quantity).toBe(
      Math.floor((100 / 2.2046226218) * 0.72 * 1_000) / 1_000,
    );
    expect(finished?.unit).toBe('kg');
  });
});

describe('SP-1 fodder roots are a buyable ration component', () => {
  test('the catalog lists it and unknown literals cannot satisfy a ration', () => {
    expect(
      catalog.products.products.some(
        (product) => product.id === 'fodder-roots',
      ),
    ).toBe(true);
    expect(isRationProduct('fodder-roots')).toBe(true);
    const complete = evaluateRation('swine', [
      'cattle-grain',
      'soy-meal',
      'fodder-roots',
      'mineral-mix',
    ]);
    expect(complete.outputMultiplier).toBe(1);
    const phantom = evaluateRation('swine', [
      'cattle-grain',
      'soy-meal',
      'mineral-mix',
      'not-a-sku',
    ]);
    expect(phantom.complete).toBe(false);
    expect(phantom.missing).toContain('fodder-roots');
  });
});

describe('IE-7 pollination weather is graded rather than binary', () => {
  test('rain, cold and wind reduce but do not zero foraging', () => {
    const fair = pollinationForageWeather({
      tMinC: 22,
      tMaxC: 30,
      windMs: 2,
      precipMm: 0,
    });
    const wet = pollinationForageWeather({
      tMinC: 22,
      tMaxC: 30,
      windMs: 2,
      precipMm: 5,
    });
    const coldWindy = pollinationForageWeather({
      tMinC: 2,
      tMaxC: 8,
      windMs: 12,
      precipMm: 5,
    });
    expect(fair).toBe(1);
    expect(wet).toBeGreaterThan(0);
    expect(wet).toBeLessThan(fair);
    expect(coldWindy).toBeGreaterThan(0);
    expect(coldWindy).toBeLessThan(wet);
  });
});

describe('F-15 saved seed is unlicensed until relicensed', () => {
  test('saved seed defaults false and the relicensing seam clears it', () => {
    const clock = base().clock;
    const saved = mintOrderedSeedLot('saved-1', clock, { savedSeed: true });
    if (saved.seedLot === undefined) throw new TypeError('no saved lot');
    expect(saved.seedLot.traitLicensed).toBe(false);
    const purchased = mintOrderedSeedLot('purchased-1', clock);
    expect(purchased.seedLot?.traitLicensed).toBe(true);
    const relicensed = relicenseSeedLot(saved.seedLot);
    expect(relicensed.traitLicensed).toBe(true);
    expect(saved.seedLot.traitLicensed).toBe(false);
  });
});

describe('F-17/F-07 specialty identity gates', () => {
  test('approved SKUs and persisted identity evidence gate a claim', () => {
    expect(specialtyProgrammeTerms('ip_corn').approvedSkuIds).toContain(
      'seed-corn',
    );
    expect(isApprovedSeedSku('ip_corn', 'seed-corn')).toBe(true);
    expect(isApprovedSeedSku('ip_corn', 'not-a-sku')).toBe(false);
    const good = specialtyIdentityGates('ip_corn', {
      approvedSkuId: 'seed-corn',
      isolationDistanceM: 100,
      isolationRequiredM: 50,
      cleanoutHoursLogged: 10,
      cleanoutHoursRequired: 8,
      offTypePct: 0.01,
      refugeAcres: 20,
      refugeTotalAcres: 100,
      stewardshipAuditPassed: true,
    });
    expect(good.allMet).toBe(true);
    const bad = specialtyIdentityGates('ip_corn', {
      approvedSkuId: 'not-a-sku',
      isolationDistanceM: 10,
      isolationRequiredM: 50,
      cleanoutHoursLogged: 1,
      cleanoutHoursRequired: 8,
      offTypePct: 0.05,
      refugeAcres: 5,
      refugeTotalAcres: 100,
      stewardshipAuditPassed: false,
    });
    expect(bad.approvedSku).toBe(false);
    expect(bad.isolation).toBe(false);
    expect(bad.cleanout).toBe(false);
    expect(bad.offType).toBe(false);
    expect(bad.refuge).toBe(false);
    expect(bad.audit).toBe(false);
    expect(bad.allMet).toBe(false);
  });
});

describe('SP-12 and cow F18 species-safe husbandry and one milk multiplier', () => {
  test('routine procedures refuse off-card species', () => {
    expect(procedureAllowsSpecies('dehorn', 'swine')).toBe(false);
    expect(procedureAllowsSpecies('hoof_trim', 'swine')).toBe(false);
    expect(procedureAllowsSpecies('tag_id', 'swine')).toBe(true);
    const state = base();
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const swineState: FarmState = {
      ...wealthy(),
      livestock: [{ ...herd, speciesId: 'swine' }],
    };
    expect(
      applyRoutineProcedure(
        swineState,
        herd.id,
        'dehorn',
        1,
        state.clock,
        'seed-1',
      ),
    ).toEqual({ ok: false, code: 'SPECIES_NOT_ALLOWED' });
  });

  test('the component/SCC multiplier applies once at settlement', () => {
    expect(milkCollectValueCents(50, 10)).toBe(500);
    expect(milkSettlementValueCents(500, 0.9)).toBe(450);
    const premium = milkSettlementMultiplier({
      fatPct: 4,
      proteinPct: 3.4,
      scc: 100,
    });
    const penalized = milkSettlementMultiplier({
      fatPct: 4,
      proteinPct: 3.4,
      scc: 400,
    });
    expect(premium.netMultiplier).toBeGreaterThan(penalized.netMultiplier);
    const rejected = milkSettlementMultiplier({
      fatPct: 4,
      proteinPct: 3.4,
      scc: 800,
    });
    expect(rejected.rejected).toBe(true);
    expect(rejected.netMultiplier).toBe(0);
    expect(
      milkComponentPricing({ fatPct: 4.2, proteinPct: 3.4, scc: 150 })
        .netMultiplier,
    ).toBeGreaterThan(
      milkComponentPricing({ fatPct: 3.2, proteinPct: 2.9, scc: 390 })
        .netMultiplier,
    );
  });
});

describe('SP-7 calibrated growth constants are wired into the live tick inputs', () => {
  test('growth ratios and caps come from the published curves', () => {
    expect(CALIBRATED_GROWTH_RATIO['swine']).toBe(3);
    expect(CALIBRATED_GROWTH_RATIO['feedlot']).toBe(6);
    expect(CALIBRATED_CAP_WEIGHT_KG['swine']).toBe(140);
    expect(CALIBRATED_CAP_WEIGHT_KG['feedlot']).toBe(650);
  });
});

describe('SP-11 African swine fever is a reportable pathogen', () => {
  test('an ASF standstill blocks movement', () => {
    expect(isReportablePathogen('asf')).toBe(true);
    const herd = base().livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const ordered = orderStandstill(herd, { pathogen: 'asf' });
    expect(ordered.reportable).toBe(true);
    expect(ordered.movementBlocked).toBe(true);
  });
});

describe('cow F5/F10 calibrated dairy helpers are on the live path', () => {
  test('daily yield follows Wood curve and SCC uses calibrated bands', () => {
    const cow = {
      id: 'D-1',
      daysInMilk: 57,
      peakYieldKg: 27,
      somaticCellCount: 100,
      mastitisCases: 0,
    };
    expect(dailyMilkKg(cow)).toBeCloseTo(27, 0);
    expect(dailyMilkKg({ ...cow, daysInMilk: 0 })).toBe(0);
    expect(
      dailyMilkKg({ ...cow, daysInMilk: CALIBRATED_DAIRY.lactationDays + 1 }),
    ).toBe(0);
    expect(
      dailyMilkKg({ ...cow, daysInMilk: CALIBRATED_DAIRY.lactationDays }),
    ).toBeLessThan(27);
    expect(MILK_CLASS_III_BASE_CENTS_PER_CWT).toBe(1850);
    expect(
      milkSettlementMultiplier({ fatPct: 3.8, proteinPct: 3.1, scc: 80 })
        .sccDiscount,
    ).toBeGreaterThan(
      milkSettlementMultiplier({ fatPct: 3.8, proteinPct: 3.1, scc: 400 })
        .sccDiscount,
    );
  });
});
