/** Intercropping: companion crops, cover grazing and nitrogen termination. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { applyFieldOperationCompletion } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  companionNitrogenCreditFor,
  FORAGE_KG_PER_HEAD_DAY,
  grazeCoverCrop,
  intercropAlerts,
  intercropFactor,
  intercropNitrogenRecommendationInput,
  intercropSummaryFor,
  isIntercropId,
  MANURE_KG_PER_HEAD_DAY,
  plantIntercrop,
  terminateIntercrop,
} from '../../../src/farmbench/engine/intercropping.ts';
import { authoritativeCreditedNRecommendation } from '../../../src/farmbench/engine/nutrient-recommendations.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  type CropStand,
  coverMixBiomassKgHa,
  createCropStand,
} from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/state/work-order-state.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  availableToolsForState,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const HERD = 'H-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function freshlyPlanted() {
  const state = base();
  const result = plantIntercrop(state, FIELD, 'clover', state.clock);
  if (!result.ok) throw new TypeError('plant failed');
  return result.state;
}

function withCompanionForage(state: FarmState, forageKgHa: number): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, forageKgHa } : field,
    ),
  };
}

/** A companion that has grown to its published forage ceiling. */
function planted() {
  return withCompanionForage(freshlyPlanted(), 2400);
}

function standFor(
  cropId: string,
  overrides: Partial<CropStand> = {},
): CropStand {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === cropId);
  const gddTarget = crop?.gdd.to_maturity_c_days ?? 1_000;
  const yieldUnit = crop?.yield_ceiling?.unit.split('/')[0] ?? 'bu';
  return {
    ...createCropStand({
      cropId,
      baseTempC: crop?.gdd.base_c ?? 10,
      gddTarget,
      plantingDay: 90,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop?.yield_ceiling?.quantity ?? 50,
      yieldUnit,
    }),
    stage: 'mature',
    gddAccrued: gddTarget,
    ...overrides,
  };
}

function withFieldStand(state: FarmState, stand: CropStand): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD ? { ...field, cropStand: stand } : field,
    ),
  };
}

function withBeefHerd(state: FarmState, head = 10): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === HERD ? { ...herd, speciesId: 'beef_cow_calf', head } : herd,
    ),
  };
}

function invokeRegistered(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  const entry = TOOL_REGISTRY.find((candidate) => candidate.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.invoke(state, args, { catalog, seed: 'intercrop-test' });
}

// @lat: [[unit-engine#Intercropping and polyculture]]
describe('intercropping and polyculture', () => {
  test('companion ids are a closed vocabulary', () => {
    expect(isIntercropId('clover')).toBe(true);
    expect(isIntercropId('dragon')).toBe(false);
  });

  test('planting creates standing forage and a quality penalty', () => {
    // A freshly seeded companion has no standing forage until the agronomy
    // tick ramps it from the field's own thermal time.
    const fresh = freshlyPlanted();
    expect(fresh.fields.find((item) => item.id === FIELD)?.forageKgHa).toBe(0);
    const state = planted();
    const field = state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    expect(field.forageKgHa).toBe(2400);
    // Competition applies only while a cash crop is in its early stages.
    const emerging = withFieldStand(
      state,
      standFor('corn', { stage: 'emergence', gddAccrued: 10 }),
    );
    const emergingField = emerging.fields.find((item) => item.id === FIELD);
    if (emergingField === undefined) throw new TypeError('no field');
    expect(intercropFactor(emergingField, emerging.clock)).toBeLessThan(1);
    const mature = withFieldStand(state, standFor('corn'));
    const matureField = mature.fields.find((item) => item.id === FIELD);
    if (matureField === undefined) throw new TypeError('no field');
    expect(intercropFactor(matureField, mature.clock)).toBe(1);
    expect(intercropAlerts(state)).toHaveLength(1);
    expect(
      buildObservation(state).alerts.some((a) => a.id.startsWith('intercrop:')),
    ).toBe(true);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('grazing moves forage into feed and respects the rest window', () => {
    const state = planted();
    const herdState = withBeefHerd(state, 60);
    const grazed = grazeCoverCrop(herdState, FIELD, HERD, 2, state.clock);
    expect(grazed.ok).toBe(true);
    if (!grazed.ok) throw new TypeError('graze failed');
    const field = grazed.state.fields.find((item) => item.id === FIELD);
    expect(field?.forageKgHa).toBeLessThan(2400);
    const herd = grazed.state.livestock.find((item) => item.id === HERD);
    expect(herd?.feedReserveKg).toBeGreaterThan(0);
    expect(field?.intercrop?.grazing).toHaveLength(1);
    const lowForageState = {
      ...herdState,
      fields: herdState.fields.map((candidate) =>
        candidate.id === FIELD ? { ...candidate, forageKgHa: 850 } : candidate,
      ),
    };
    const lowForageGraze = grazeCoverCrop(
      lowForageState,
      FIELD,
      HERD,
      30,
      state.clock,
    );
    expect(lowForageGraze.ok).toBe(true);
    if (!lowForageGraze.ok) throw new TypeError('low-forage graze failed');
    const lowForageHerd = lowForageGraze.state.livestock.find(
      (item) => item.id === HERD,
    );
    const initialHerd = herdState.livestock.find((item) => item.id === HERD);
    const addedFeedKg =
      (lowForageHerd?.feedReserveKg ?? 0) - (initialHerd?.feedReserveKg ?? 0);
    const addedManureKg =
      (lowForageHerd?.manureKg ?? 0) - (initialHerd?.manureKg ?? 0);
    // Feed credited is capped by the herd's actual daily intake (12 kg/head/day).
    expect(addedFeedKg).toBeGreaterThan(0);
    expect(addedFeedKg).toBeLessThanOrEqual(12 * 60 * 30 + 0.01);
    expect(addedManureKg).toBeGreaterThan(0);
    expect(addedManureKg).toBeLessThanOrEqual(MANURE_KG_PER_HEAD_DAY * 60 * 30);
    const again = grazeCoverCrop(
      grazed.state,
      FIELD,
      HERD,
      2,
      grazed.state.clock,
    );
    expect(again.ok).toBe(false);
    if (!again.ok) expect(again.code).toBe('PRECONDITION_FAILED');
  });

  test('termination banks nitrogen and removes the quality penalty', () => {
    const state = planted();
    const nitrateBefore = state.fields.find((f) => f.id === FIELD)?.soil
      .nitrateNitrogenKgHa;
    const matureClock = { ...state.clock, day: state.clock.day + 30 };
    const ended = terminateIntercrop(state, FIELD, matureClock);
    expect(ended.ok).toBe(true);
    if (!ended.ok) throw new TypeError('terminate failed');
    const field = ended.state.fields.find((item) => item.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    expect(field.forageKgHa).toBe(0);
    expect(field.soil.nitrateNitrogenKgHa).toBeGreaterThan(nitrateBefore ?? 0);
    expect(intercropFactor(field, state.clock)).toBe(1);
    expect(intercropAlerts(ended.state)).toHaveLength(0);
  });

  test('invariants reject malformed intercrops', () => {
    const state = planted();
    const invalid = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD
          ? {
              ...field,
              intercrop: { ...field.intercrop, companionId: 'dragon' },
            }
          : field,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('intercropping tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'intercrop-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_intercrop_status', {});
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'plant_intercrop', {
      fieldId: FIELD,
      companionId: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_PRODUCT');
  });

  test('grazing scales feed/manure to total kg and bounds the credit', () => {
    const state = withBeefHerd(planted(), 10);
    const fieldBefore = state.fields.find((f) => f.id === FIELD);
    const herdBefore = state.livestock.find((h) => h.id === HERD);
    if (fieldBefore === undefined || herdBefore === undefined) {
      throw new TypeError('missing fixture');
    }
    const grazed = grazeCoverCrop(state, FIELD, HERD, 30, state.clock);
    expect(grazed.ok).toBe(true);
    if (!grazed.ok) throw new TypeError('graze failed');
    const fieldAfter = grazed.state.fields.find((f) => f.id === FIELD);
    const herdAfter = grazed.state.livestock.find((h) => h.id === HERD);
    if (fieldAfter === undefined || herdAfter === undefined) {
      throw new TypeError('missing fixture');
    }
    const areaHa = fieldBefore.acres * 0.404686;
    const removedTotalKg = FORAGE_KG_PER_HEAD_DAY * 10 * 30;
    expect(fieldAfter.forageKgHa).toBeCloseTo(
      2400 - removedTotalKg / areaHa,
      0,
    );
    const feedDelta =
      (herdAfter.feedReserveKg ?? 0) - (herdBefore.feedReserveKg ?? 0);
    expect(feedDelta).toBeGreaterThan(0);
    expect(feedDelta).toBeLessThanOrEqual(12 * 10 * 30 + 0.01);
    const valueDelta =
      (herdAfter.feedReserveValueCents ?? 0) -
      (herdBefore.feedReserveValueCents ?? 0);
    expect(valueDelta).toBeLessThanOrEqual(12 * 10 * 30 * 30 + 1);
    const manureDelta = (herdAfter.manureKg ?? 0) - (herdBefore.manureKg ?? 0);
    expect(manureDelta).toBeGreaterThan(0);
    expect(manureDelta).toBeLessThanOrEqual(
      MANURE_KG_PER_HEAD_DAY * 10 * 30 + 1,
    );
    // Labor is priced on total kg removed, not a per-hectare rate.
    expect(grazed.data.costCents).toBe(
      Math.max(1, Math.round(removedTotalKg * 0.4)),
    );
  });

  test('companion regrows over a rest period in the growing season', () => {
    const state = withBeefHerd(planted(), 10);
    const first = grazeCoverCrop(state, FIELD, HERD, 30, state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('first graze failed');
    const fieldAfter = first.state.fields.find((f) => f.id === FIELD);
    if (fieldAfter === undefined) throw new TypeError('no field');
    const restedClock = {
      ...first.state.clock,
      day: first.state.clock.day + 30,
    };
    const summary = intercropSummaryFor(fieldAfter, first.state, restedClock);
    expect(summary?.forageKgHa).toBeGreaterThan(fieldAfter.forageKgHa ?? 0);
    const second = grazeCoverCrop(first.state, FIELD, HERD, 10, restedClock);
    expect(second.ok).toBe(true);
  });

  test('cover_mix graze depletion survives the agronomy tick', () => {
    const state = base();
    const coverStand = standFor('cover_mix', {
      stage: 'vegetative',
      gddTarget: 5000,
      gddAccrued: 2500,
      yieldPotentialPerAcre: 0,
      yieldUnit: 'dry t',
    });
    const withCover = withFieldStand(state, coverStand);
    const grazed = withFieldStand({ ...withCover }, coverStand);
    const fieldBefore = grazed.fields.find((f) => f.id === FIELD);
    if (fieldBefore === undefined) throw new TypeError('no field');
    const biomassBefore = coverMixBiomassKgHa(coverStand);
    const degraded = {
      ...grazed,
      fields: grazed.fields.map((f) =>
        f.id === FIELD ? { ...f, forageKgHa: 1000 } : f,
      ),
    };
    const next = runTick(
      degraded,
      [createAgronomySystem(10)],
      { seed: 'cover-mix-regrowth' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const fieldAfter = next.fields.find((f) => f.id === FIELD);
    if (fieldAfter === undefined) throw new TypeError('no field');
    expect(fieldAfter.forageKgHa ?? 0).toBeLessThan(biomassBefore - 500);
    expect(fieldAfter.forageKgHa ?? 0).toBeGreaterThanOrEqual(1000);
  }, 30_000);

  test('terminate_cover with a standing companion banks one N credit', () => {
    const coverStand = standFor('cover_mix', {
      stage: 'vegetative',
      gddTarget: 5000,
      gddAccrued: 5000,
      yieldPotentialPerAcre: 0,
      yieldUnit: 'dry t',
    });
    const withCover = withCompanionForage(
      withFieldStand(base(), coverStand),
      5000,
    );
    const companion = plantIntercrop(
      withCover,
      FIELD,
      'cover_mix',
      withCover.clock,
    );
    if (!companion.ok) throw new TypeError('plant failed');
    const clock = {
      ...companion.state.clock,
      day: companion.state.clock.day + 31,
    };
    const before = companion.state.fields.find((f) => f.id === FIELD);
    if (before === undefined) throw new TypeError('no field');
    const totalN = (f: typeof before) =>
      f.soil.nitrateNitrogenKgHa +
      f.soil.ammoniumNitrogenKgHa +
      f.soil.activeOrganicNitrogenKgHa;
    const order = {
      id: 'WO-TERM',
      operation: 'terminate_cover',
      fieldId: FIELD,
      status: 'complete',
    } as unknown as WorkOrderState;
    const done = applyFieldOperationCompletion(companion.state, order, clock);
    const after = done.fields.find((f) => f.id === FIELD);
    if (after === undefined) throw new TypeError('no field');
    const expectedCompanionCredit = companionNitrogenCreditFor(
      'cover_mix',
      before.forageKgHa ?? 0,
    );
    expect(totalN(after) - totalN(before)).toBeCloseTo(
      expectedCompanionCredit,
      0,
    );
    expect(totalN(after) - totalN(before)).toBeLessThan(
      expectedCompanionCredit * 1.5,
    );
  });

  test('terminate_intercrop refusal codes and dead work-order branch', () => {
    const baseState = base();
    const unknown = invokeRegistered('terminate_intercrop', baseState, {
      fieldId: 'NOPE',
    });
    expect(unknown.code).toBe('UNKNOWN_FIELD');
    const noCompanion = invokeRegistered('terminate_intercrop', baseState, {
      fieldId: FIELD,
    });
    expect(noCompanion.code).toBe('ENABLING_TOOL_REQUIRED');
    expect((noCompanion.data as { enablingTool?: string }).enablingTool).toBe(
      'terminate_crop',
    );
    expect(noCompanion.state).toBe(baseState);
    const state = planted();
    const clock = { ...state.clock, day: state.clock.day + 31 };
    const activeState = { ...state, clock };
    const ok = invokeRegistered('terminate_intercrop', activeState, {
      fieldId: FIELD,
    });
    expect(ok.code).toBe('OK');
  });

  test('alerts and availability match ruminants and companion ownership', () => {
    const baseState = base();
    expect(
      availableToolsForState(baseState, 'morning').some(
        (tool) => tool.name === 'graze_cover_crop',
      ),
    ).toBe(false);
    const beef = withBeefHerd(baseState, 10);
    expect(
      availableToolsForState(beef, 'morning').some(
        (tool) => tool.name === 'graze_cover_crop',
      ),
    ).toBe(true);

    const coverState = withFieldStand(
      baseState,
      standFor('cover_mix', { stage: 'vegetative', gddAccrued: 2500 }),
    );
    const coverAlert = intercropAlerts(coverState).find(
      (alert) => alert.id === `intercrop:${FIELD}`,
    );
    expect(coverAlert?.enablingTool).toBe('terminate_crop');
    const plantedAlert = intercropAlerts(planted()).find(
      (alert) => alert.id === `intercrop:${FIELD}`,
    );
    expect(plantedAlert?.enablingTool).toBe('terminate_intercrop');

    const coverStateBeef = withFieldStand(
      beef,
      standFor('cover_mix', { stage: 'vegetative', gddAccrued: 2500 }),
    );
    const grazingCover = {
      ...coverStateBeef,
      fields: coverStateBeef.fields.map((f) =>
        f.id === FIELD ? { ...f, forageKgHa: 3000 } : f,
      ),
    };
    const grazeReady = intercropAlerts(grazingCover).find(
      (alert) => alert.id === `intercrop:graze_ready:${FIELD}`,
    );
    expect(grazeReady?.enablingTool).toBe('graze_cover_crop');
    const nonRuminant = {
      ...coverState,
      fields: coverState.fields.map((f) =>
        f.id === FIELD ? { ...f, forageKgHa: 3000 } : f,
      ),
    };
    expect(
      intercropAlerts(nonRuminant).some(
        (alert) => alert.enablingTool === 'graze_cover_crop',
      ),
    ).toBe(false);
  });

  test('termination credit scales with biomass and is once per crop year', () => {
    const full = planted();
    const clock = { ...full.clock, day: full.clock.day + 30 };
    const fullEnd = terminateIntercrop(full, FIELD, clock);
    expect(fullEnd.ok).toBe(true);
    if (!fullEnd.ok) throw new TypeError('terminate failed');
    expect(fullEnd.data.nitrogenKgHa).toBe(55);
    expect(fullEnd.data.biomassKgHa).toBe(2400);

    const grazedState = {
      ...full,
      fields: full.fields.map((f) =>
        f.id === FIELD ? { ...f, forageKgHa: 800 } : f,
      ),
    };
    const grazedEnd = terminateIntercrop(grazedState, FIELD, clock);
    expect(grazedEnd.ok).toBe(true);
    if (!grazedEnd.ok) throw new TypeError('terminate failed');
    expect(grazedEnd.data.nitrogenKgHa ?? 0).toBeLessThan(55);
    expect(grazedEnd.data.nitrogenKgHa).toBeGreaterThan(0);

    const replanted = plantIntercrop(fullEnd.state, FIELD, 'clover', clock);
    expect(replanted.ok).toBe(true);
    if (!replanted.ok) throw new TypeError('replant failed');
    const second = terminateIntercrop(replanted.state, FIELD, {
      ...clock,
      day: clock.day + 30,
    });
    expect(second.ok).toBe(false);
    const nextYear = terminateIntercrop(replanted.state, FIELD, {
      ...clock,
      day: 30,
      yearIndex: 1,
    });
    expect(nextYear.ok).toBe(true);
  });

  test('status exposes alerts as a bounded array', () => {
    const state = planted();
    const status = invokeRegistered('get_intercrop_status', state, {});
    expect(status.code).toBe('OK');
    const alerts = (status.data as { alerts: unknown[] }).alerts;
    expect(Array.isArray(alerts)).toBe(true);
    expect(alerts.length).toBeGreaterThan(0);
    expect(JSON.stringify(alerts).includes('terminate_intercrop')).toBe(true);
    const baseStatus = invokeRegistered('get_intercrop_status', base(), {});
    expect((baseStatus.data as { alerts: unknown[] }).alerts).toHaveLength(0);
  });

  test('rye termination feeds the corn N immobilization penalty', () => {
    const state = plantIntercrop(base(), FIELD, 'cereal_rye', base().clock);
    if (!state.ok) throw new TypeError('plant failed');
    const clock = { ...state.state.clock, day: state.state.clock.day + 31 };
    const ended = terminateIntercrop(state.state, FIELD, clock);
    if (!ended.ok) throw new TypeError('terminate failed');
    const field = ended.state.fields.find((f) => f.id === FIELD);
    if (field === undefined) throw new TypeError('no field');
    const input = intercropNitrogenRecommendationInput(field, clock);
    expect(input.coverCropId).toBe('cereal_rye');
    const withRye = authoritativeCreditedNRecommendation({
      previousCropId: 'soybean',
      ...input,
    });
    const withoutRye = authoritativeCreditedNRecommendation({
      previousCropId: 'soybean',
    });
    expect(withRye.details.cerealRyeImmobilizationLbNPerAcre).toBeGreaterThan(
      0,
    );
    expect(withRye.rateLbNPerAcre - withoutRye.rateLbNPerAcre).toBeCloseTo(
      30,
      0,
    );
    const toolResult = invokeRegistered(
      'get_corn_mrtn_n_rate_band',
      { ...ended.state, clock },
      { previousCropId: 'soybean', fieldId: FIELD },
    );
    expect(toolResult.code).toBe('OK');
    const toolData = toolResult.data as {
      creditedRecommendation: {
        details: { cerealRyeImmobilizationLbNPerAcre: number };
      };
    };
    expect(
      toolData.creditedRecommendation.details.cerealRyeImmobilizationLbNPerAcre,
    ).toBeGreaterThan(0);
  });

  test('field observation and status publish companion state', () => {
    const state = planted();
    const observation = buildObservation(state);
    const observed = observation.fields.find((f) => f.id === FIELD) as
      | {
          forageKgHa?: number;
          intercrop?: {
            forageKgHa?: number;
            terminationEligible?: boolean;
          };
        }
      | undefined;
    expect(observed).toBeDefined();
    expect(observed?.intercrop?.forageKgHa).toBeGreaterThan(0);
    expect(typeof observed?.intercrop?.terminationEligible).toBe('boolean');
    const status = invokeRegistered('get_field_status', state, {
      fieldId: FIELD,
    });
    const row = (
      status.data as {
        fields: {
          forageKgHa?: number;
          intercrop?: { companionId?: string };
        }[];
      }
    ).fields[0];
    expect(row?.forageKgHa).toBeGreaterThan(0);
    expect(row?.intercrop?.companionId).toBe('clover');
  });

  test('replant resets the companion ceiling and preserves cover biomass', () => {
    const rye = plantIntercrop(base(), FIELD, 'cereal_rye', base().clock);
    if (!rye.ok) throw new TypeError('plant failed');
    const grownRye = withCompanionForage(rye.state, 3000);
    const grazed = grazeCoverCrop(
      withBeefHerd(grownRye, 10),
      FIELD,
      HERD,
      5,
      rye.state.clock,
    );
    if (!grazed.ok) throw new TypeError('graze failed');
    const clock = { ...grazed.state.clock, day: grazed.state.clock.day + 31 };
    const ended = terminateIntercrop(grazed.state, FIELD, clock);
    if (!ended.ok) throw new TypeError('terminate failed');
    const replanted = plantIntercrop(ended.state, FIELD, 'clover', clock);
    if (!replanted.ok) throw new TypeError('replant failed');
    const regrazed = grazeCoverCrop(
      withBeefHerd(withCompanionForage(replanted.state, 2400), 10),
      FIELD,
      HERD,
      5,
      { ...clock, day: clock.day + 21 },
    );
    expect(regrazed.ok).toBe(true);
    if (!regrazed.ok) throw new TypeError('regraze failed');
    const fieldAfter = regrazed.state.fields.find((f) => f.id === FIELD);
    expect(fieldAfter?.coverGrazingPaddock?.forageCeilingMaxKgHa).toBe(2400);

    const coverState = withFieldStand(
      planted(),
      standFor('cover_mix', { stage: 'vegetative', gddAccrued: 2500 }),
    );
    const withForage = {
      ...coverState,
      fields: coverState.fields.map((f) =>
        f.id === FIELD ? { ...f, forageKgHa: 3000 } : f,
      ),
    };
    const coverEnded = terminateIntercrop(withForage, FIELD, {
      ...coverState.clock,
      day: coverState.clock.day + 31,
    });
    expect(coverEnded.ok).toBe(true);
    if (!coverEnded.ok) throw new TypeError('terminate failed');
    const kept = coverEnded.state.fields.find((f) => f.id === FIELD);
    expect(kept?.forageKgHa).toBe(3000);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(plantIntercrop).not.toBeAny();
expectTypeOf(grazeCoverCrop).not.toBeAny();
expectTypeOf(terminateIntercrop).not.toBeAny();
