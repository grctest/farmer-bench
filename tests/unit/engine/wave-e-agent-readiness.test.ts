/** Wave-E agent-readiness regression tests: amendment N rate and forage economics. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  DAYS_PER_CROP_YEAR,
  PHASES_PER_DAY,
} from '../../../src/farmbench/core/calendar.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import {
  clockAtTick,
  initialClock,
} from '../../../src/farmbench/engine/clock.ts';
import { amendmentNitrogenCreditPerTick } from '../../../src/farmbench/engine/crop-nutrients.ts';
import {
  advanceForageNight,
  applyForageWorkOrderCompletion,
  availableForageKg,
  forageFor,
} from '../../../src/farmbench/engine/forage.ts';
import { dailyForageAllowanceKgPerHead } from '../../../src/farmbench/engine/livestock-nutrition.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  applyNutrientFlux,
  applyNutrients,
  createSoil,
} from '../../../src/farmbench/engine/soil.ts';
import { AMENDMENT_PROFILES } from '../../../src/farmbench/engine/soil-amendments.ts';
import type { FieldState } from '../../../src/farmbench/engine/state/field-state.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

// @lat: [[unit-engine#Engine unit tests#wave-e-agent-readiness]]
const SEED = 'wave-e-regression';

async function base(): Promise<FarmState> {
  const catalog = await loadCatalogBundle();
  const state = buildStartingState(catalog);
  // A forage cut needs measured standing biomass and the same mowed area on
  // the field, so the opening field carries assigned pasture.
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            pastureAcres: field.acres,
            forageKgHa: 3_000,
          }
        : field,
    ),
  };
}

function forgeClock(day: number): SimClock {
  return { ...initialClock(), day };
}

/** A clock whose tick, day and phase agree: the Night pass runs on phase 3. */
function nightClockForDay(day: number): SimClock {
  const bounded = Math.min(DAYS_PER_CROP_YEAR, Math.max(1, day));
  return clockAtTick((bounded - 1) * PHASES_PER_DAY + PHASES_PER_DAY - 1);
}

function forageOrder(
  state: FarmState,
  operation: 'mow_forage' | 'bale_forage',
  fieldId: string,
  extra: Record<string, unknown> = {},
) {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) throw new TypeError('no field');
  const effectData = {
    kind: 'forage_field' as const,
    operation,
    cropId: 'cover_mix',
    ...extra,
  };
  return {
    fieldId,
    acres: Math.min(4, field.acres),
    effectData,
  };
}

function mow(state: FarmState, fieldId: string): FarmState {
  const order = forageOrder(state, 'mow_forage', fieldId);
  return applyForageWorkOrderCompletion(
    state,
    order as never,
    order.effectData as never,
    state.clock,
    SEED,
  );
}

function bale(state: FarmState, fieldId: string, storageId: string): FarmState {
  const order = forageOrder(state, 'bale_forage', fieldId, { storageId });
  return applyForageWorkOrderCompletion(
    state,
    order as never,
    order.effectData as never,
    state.clock,
    SEED,
  );
}

function readyWindrow(state: FarmState): FarmState {
  const fieldId = state.fields[0]?.id;
  if (fieldId === undefined) throw new TypeError('no field');
  let next = mow(state, fieldId);
  for (let day = 2; day <= 90; day += 1) {
    next = {
      ...next,
      clock: nightClockForDay(day),
    };
    next = advanceForageNight(next, next.clock, SEED);
    if (forageFor(next)?.fields[0]?.status === 'ready') break;
  }
  return next;
}

function spoiledBale(state: FarmState, storageId: string): FarmState {
  const fieldId = state.fields[0]?.id;
  if (fieldId === undefined) throw new TypeError('no field');
  const ready = readyWindrow(state);
  return bale(ready, fieldId, storageId);
}

describe('RN-14 amendment N credit is amortized, not applied in full each tick', () => {
  test('one compost application over 30 ticks stays within 2x the catalog credit', () => {
    const field = {
      amendments: [
        {
          id: 'AM-TEST',
          amendmentId: 'compost',
          appliedYearIndex: 0,
          appliedDay: 1,
          untilDay: 366,
        },
      ],
    } as unknown as FieldState;
    const clock = forgeClock(1);
    const catalogCredit = AMENDMENT_PROFILES.compost.nitrogenCreditKgHa;
    const perTick = amendmentNitrogenCreditPerTick(field, clock);

    expect(perTick).toBeCloseTo(catalogCredit / (365 * 4), 10);

    const seed = applyNutrients(createSoil('loam'), {
      nitrogenKgHa: 35,
      phosphorusKgHa: 500,
      potassiumKgHa: 500,
    });
    const baselineKgHa = seed.nitrogenKgHa;
    let bounded = seed;
    let fullStrength = seed;
    for (let tick = 0; tick < 30; tick += 1) {
      bounded = applyNutrientFlux(bounded, {
        applied: { nitrogenKgHa: perTick },
        cropUptake: {},
        losses: {},
      });
      fullStrength = applyNutrientFlux(fullStrength, {
        applied: { nitrogenKgHa: catalogCredit },
        cropUptake: {},
        losses: {},
      });
    }

    expect(bounded.nitrogenKgHa - baselineKgHa).toBeLessThanOrEqual(
      catalogCredit * 2,
    );
    expect(bounded.nitrateNitrogenKgHa).toBeLessThan(
      baselineKgHa + catalogCredit * 2,
    );
    expect(fullStrength.nitrogenKgHa - baselineKgHa).toBeGreaterThan(
      catalogCredit * 2,
    );
  });
});

describe('forage economy regressions', () => {
  test('S5 field-stack spoilage removes more mass and value than barn storage', async () => {
    const state = await base();
    const fieldLot = spoiledBale(state, 'field');
    const barnLot = spoiledBale(state, 'barn');
    const initialFieldKg = forageFor(fieldLot)?.lots[0]?.quantityKg ?? 0;
    const initialBarnKg = forageFor(barnLot)?.lots[0]?.quantityKg ?? 0;
    const initialFieldValue =
      fieldLot.inventory.find(
        (item) => item.id === forageFor(fieldLot)?.lots[0]?.inventoryLotId,
      )?.valueCents ?? 0;
    const initialBarnValue =
      barnLot.inventory.find(
        (item) => item.id === forageFor(barnLot)?.lots[0]?.inventoryLotId,
      )?.valueCents ?? 0;

    let field = fieldLot;
    let barn = barnLot;
    for (let day = 2; day <= 40; day += 1) {
      field = { ...field, clock: nightClockForDay(day) };
      barn = { ...barn, clock: nightClockForDay(day) };
      field = advanceForageNight(field, field.clock, SEED);
      barn = advanceForageNight(barn, barn.clock, SEED);
    }

    const fieldKg = forageFor(field)?.lots[0]?.quantityKg ?? 0;
    const barnKg = forageFor(barn)?.lots[0]?.quantityKg ?? 0;
    expect(fieldKg).toBeLessThan(initialFieldKg);
    expect(barnKg).toBeLessThan(initialBarnKg);
    expect(initialFieldKg - fieldKg).toBeGreaterThan(initialBarnKg - barnKg);

    const fieldValue =
      field.inventory.find(
        (item) => item.id === forageFor(field)?.lots[0]?.inventoryLotId,
      )?.valueCents ?? 0;
    const barnValue =
      barn.inventory.find(
        (item) => item.id === forageFor(barn)?.lots[0]?.inventoryLotId,
      )?.valueCents ?? 0;
    expect(fieldValue).toBeLessThan(initialFieldValue);
    expect(barnValue).toBeLessThan(initialBarnValue);
    expect(fieldValue).toBeLessThan(barnValue);
    expect(() => assertStateInvariants(field)).not.toThrow();
  });

  test('S6 a resolved lab result revalues the hay lot in inventory', async () => {
    const baled = spoiledBale(await base(), 'barn');
    const lot = forageFor(baled)?.lots[0];
    if (lot === undefined) throw new TypeError('no lot');
    const revalued: FarmState = {
      ...baled,
      extendedSystems: {
        ...baled.extendedSystems,
        forage: {
          ...forageFor(baled),
          lots: [{ ...lot, valueCentsPerKg: 17 }],
        },
      },
      inventory: baled.inventory.map((item) =>
        item.id === lot.inventoryLotId
          ? { ...item, valueCents: item.quantity * 17 }
          : item,
      ),
    } as unknown as FarmState;
    const before =
      revalued.inventory.find((item) => item.id === lot.inventoryLotId)
        ?.valueCents ?? 0;
    const tested = {
      ...revalued,
      extendedSystems: {
        ...revalued.extendedSystems,
        forage: {
          ...forageFor(revalued),
          tests: [
            {
              id: 'FORAGE-TEST-FIXTURE',
              lotId: lot.id,
              orderedYearIndex: 0,
              orderedDay: 1,
              resultDay: 1,
              rfv: 55,
            },
          ],
        },
      },
    } as unknown as FarmState;
    const next = advanceForageNight(tested, tested.clock, SEED);
    const afterLot = forageFor(next)?.lots[0];
    expect(afterLot?.testedRfv).toBe(55);
    expect(afterLot?.valueCentsPerKg).toBeLessThan(17);
    const after =
      next.inventory.find((item) => item.id === lot.inventoryLotId)
        ?.valueCents ?? 0;
    expect(after).toBeLessThan(before);
    expect(() => assertStateInvariants(next)).not.toThrow();
  });

  test('S7 mowing depletes standing forage and refuses an immature grain stand', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    const seeded: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === fieldId
          ? {
              ...field,
              forageKgHa: 3_000,
              cropStand: createCropStand({
                cropId: 'corn',
                baseTempC: 10,
                gddTarget: 1_000,
                plantingDay: 1,
                plantingYear: 0,
                populationFactor: 1,
                seedQuality: 1,
                soilClassMultiplier: 1,
                plantingFitness: 1,
                yieldPotentialPerAcre: 200,
                yieldUnit: 'bu',
              }),
            }
          : field,
      ),
    };
    const refused = mow(seeded, fieldId);
    expect(forageFor(refused)?.fields ?? []).toHaveLength(0);

    const ready: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === fieldId
          ? { ...field, acres: 4, pastureAcres: 4, forageKgHa: 3_000 }
          : field,
      ),
    };
    const cut = mow(ready, fieldId);
    expect(forageFor(cut)?.fields).toHaveLength(1);
    expect(cut.fields.find((field) => field.id === fieldId)?.forageKgHa).toBe(
      0,
    );
  });

  test('S8 a rain-ruined windrow bales at a steep salvage discount', async () => {
    const state = await base();
    const fieldId = state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    const cut = mow(state, fieldId);
    const windrow = forageFor(cut)?.fields[0];
    if (windrow === undefined) throw new TypeError('no windrow');
    const clean: FarmState = {
      ...cut,
      extendedSystems: {
        ...cut.extendedSystems,
        forage: {
          ...forageFor(cut),
          fields: [
            { ...windrow, status: 'ready', qualityPct: 92, moisturePct: 18 },
          ],
        },
      },
    } as unknown as FarmState;
    const cleanBale = bale(clean, fieldId, 'barn');
    const cleanValue = forageFor(cleanBale)?.lots[0]?.valueCentsPerKg ?? 0;
    const ruined: FarmState = {
      ...cut,
      extendedSystems: {
        ...cut.extendedSystems,
        forage: {
          ...forageFor(cut),
          fields: [
            {
              ...windrow,
              status: 'curing',
              moisturePct: 20,
              qualityPct: 50,
              rainHits: 3,
            },
          ],
        },
      },
    } as unknown as FarmState;
    const salvageBale = bale(ruined, fieldId, 'barn');
    const salvageValue = forageFor(salvageBale)?.lots[0]?.valueCentsPerKg ?? 0;
    expect(forageFor(salvageBale)?.lots).toHaveLength(1);
    expect(cleanValue).toBeGreaterThan(0);
    expect(salvageValue).toBeLessThan(cleanValue / 2);
    expect(() => assertStateInvariants(salvageBale)).not.toThrow();
  });

  test('S9 cover days use species rations instead of a flat 30 g/head', async () => {
    expect(dailyForageAllowanceKgPerHead('beef_cow_calf')).toBeGreaterThan(1);
    expect(dailyForageAllowanceKgPerHead('dairy_cow')).toBeGreaterThan(1);
    expect(dailyForageAllowanceKgPerHead('layer')).toBeGreaterThan(0);
    expect(dailyForageAllowanceKgPerHead('layer')).toBeLessThan(
      dailyForageAllowanceKgPerHead('beef_cow_calf'),
    );
    const state = await base();
    const baled = spoiledBale(state, 'barn');
    expect(availableForageKg(baled)).toBeGreaterThan(0);
  });
});
