/** Runner protection and harvest dispatcher: delivery blocking, header validation, bin mixing and rule gates. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  headerCompatibilityForCrop,
  reiOverrideConsequence,
  sprayerCoverageFactor,
  subLabelRateOutcome,
  weedStageFromSeedbank,
  weedToolDecision,
} from '../../../src/farmbench/engine/application-constraints.ts';
import { sprayCoverageEfficacy } from '../../../src/farmbench/engine/crop-interventions.ts';
import {
  beeHazardYieldFactor,
  forageMaturityFeedFactor,
  fusariumTimingAdjustment,
  maltingBarleyQuality,
} from '../../../src/farmbench/engine/crop-quality.ts';
import {
  binMixingDockageCents,
  crackedGrainDockageCents,
  elevatorSettlementCents,
} from '../../../src/farmbench/engine/elevator.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { combineLossFromSettings } from '../../../src/farmbench/engine/harvest.ts';
import { feedQualityFromValue } from '../../../src/farmbench/engine/livestock-reserves.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  maltingBarleySettlementCents,
  maltingContractClaimStatus,
} from '../../../src/farmbench/engine/specialty-contracts.ts';
import { binMixingDecision } from '../../../src/farmbench/engine/storage-logistics.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Mature stand. */
function matureStand(cropId: string, yieldUnit = 'bu') {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 200,
      yieldUnit,
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 460,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature' as const,
    gddAccrued: 1000,
    cumulativeQuality: 0.8,
    dailyQuality: 0.8,
    biologicalYieldPerAcre: 160,
    soilNutrientUptakeKgHa: {
      nitrogenKgHa: 180,
      phosphorusKgHa: 40,
      potassiumKgHa: 60,
    },
  };
}

// @lat: [[unit-runner#Runner unit tests#dispatcher: teleport-vs-blocked delivery]]
describe('dispatcher: teleport-vs-blocked delivery', () => {
  test('spot sale without a delivered lot is blocked; delivered lot sells', async () => {
    const session = createSession(
      await createRun({ seed: 'chunk-c-no-teleport' }),
    );
    const lot = {
      id: 'L-C-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { corn: 500 } },
        inventory: [...session.run.state.inventory, lot],
        elevator: { tickets: 0 },
      },
    };
    const cashBefore = session.run.state.finance.cashCents;
    const blocked = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 10,
    });
    expect(blocked.code).toBe('DELIVERY_REQUIRED');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: session.run.state.inventory.map((candidate) =>
          candidate.id === lot.id
            ? { ...candidate, storageStructureId: 'elevator' }
            : candidate,
        ),
      },
    };
    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 10,
    });
    expect(sold.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBeGreaterThan(cashBefore);
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: wrong-header fails closed at activation]]
describe('dispatcher: wrong-header fails closed at activation', () => {
  test('corn with grain header is IMPLEMENT_INCOMPATIBLE; corn header passes the gate', async () => {
    const session = createSession(
      await createRun({ seed: 'chunk-c-wrong-header' }),
    );
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          { ...field, trafficable: true, cropStand: matureStand('corn') },
          ...session.run.state.fields.slice(1),
        ],
      },
    };
    // Tool path: wrong header named on the harvest order itself.
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const wrong = await invokeTool(session, 'harvest_field', {
      field_id: 'F-001',
      machine_id: machineId,
      operator: 'W-owner',
      headerId: 'grain_header_20ft',
    });
    expect(wrong.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(session.run.state.workOrders).toHaveLength(0);

    // Matrix at the helper: corn header covers corn; grain header does not.
    expect(
      headerCompatibilityForCrop(
        ['corn', 'corn_early', 'sorghum', 'sunflower'],
        'corn',
        'corn_header_8row',
      ).compatible,
    ).toBe(true);
    expect(
      headerCompatibilityForCrop(
        ['soybean', 'winter_wheat', 'oats', 'barley', 'canola', 'dry_bean'],
        'corn',
        'grain_header_20ft',
      ),
    ).toMatchObject({ compatible: false, code: 'IMPLEMENT_INCOMPATIBLE' });
    expect(
      headerCompatibilityForCrop(
        ['soybean', 'winter_wheat', 'oats', 'barley', 'canola', 'dry_bean'],
        'winter_wheat',
        'grain_header_20ft',
      ).compatible,
    ).toBe(true);
  });

  test('binding path: activate with the wrong header fails closed', async () => {
    const session = createSession(
      await createRun({ seed: 'chunk-c-header-binding' }),
    );
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          { ...field, trafficable: true, cropStand: matureStand('corn') },
          ...session.run.state.fields.slice(1),
        ],
      },
    };
    const proposed = await invokeTool(session, 'harvest_field', {
      field_id: 'F-001',
    });
    expect(proposed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('proposed');
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');

    const wrong = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
      headerId: 'grain_header_20ft',
    });
    expect(wrong.code).toBe('IMPLEMENT_INCOMPATIBLE');
    expect(session.run.state.workOrders[0]?.status).toBe('proposed');
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: wet-into-dry bin mixing]]
describe('dispatcher: wet-into-dry bin mixing', () => {
  test('second lot across the moisture spread is blocked; segregated storage pays nothing', async () => {
    // Helper gate first: >2pt spread blocked, <=2pt allowed.
    expect(binMixingDecision(22, [14]).allowed).toBe(false);
    expect(binMixingDecision(22, [14]).code).toBe('BIN_MOISTURE_SPREAD');
    expect(binMixingDecision(14.5, [14]).allowed).toBe(true);

    const session = createSession(await createRun({ seed: 'chunk-c-wet-bin' }));
    const structure = session.run.state.structures.find(
      (candidate) =>
        candidate.capacityUnit === 'bu' &&
        Number.isFinite(candidate.capacity) &&
        candidate.capacity >= 1000,
    );
    if (structure === undefined) throw new Error('missing bushel structure');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-C-DRY',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            moisturePct: 14,
            valueCents: 50_000,
          },
          {
            id: 'L-C-WET',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            moisturePct: 22,
            valueCents: 50_000,
          },
        ],
      },
    };
    const first = await invokeTool(session, 'store_grain', {
      lotId: 'L-C-DRY',
      structureId: structure.id,
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'store_grain', {
      lotId: 'L-C-WET',
      structureId: structure.id,
    });
    expect(second.code).toBe('BIN_MOISTURE_SPREAD');

    // Settlement provenance: co-located spread docks; segregated pays nothing.
    expect(binMixingDockageCents(1000, 500, 1)).toBe(0);
    expect(binMixingDockageCents(1000, 500, 8)).toBeGreaterThan(0);
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: REI override logs illness/WPS + acknowledgement]]
describe('dispatcher: REI override logs illness/WPS + acknowledgement', () => {
  test('entry inside REI blocks; supervisor override activates with consequence', async () => {
    const session = createSession(await createRun({ seed: 'chunk-c-rei' }));
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const reiUntilTick = session.run.state.clock.ticks + 2;
    const worker = session.run.state.labour?.workers.find(
      (worker) => worker.employed,
    );
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          {
            ...field,
            rei: {
              untilTick: reiUntilTick,
              untilDay: field.id === '' ? 0 : 200,
            },
          },
          ...session.run.state.fields.slice(1),
        ],
      },
    };
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');

    const blocked = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: worker?.id ?? 'W-owner',
    });
    expect(blocked.code).toBe('SAFETY_BLOCK');

    const violationsBefore =
      session.run.state.extendedSystems?.compliance?.violations?.length ?? 0;
    const noticesBefore = session.run.state.notices.length;
    const ack = worker?.id ?? 'W-owner';
    // Consequence helper is testable on its own.
    const consequence = reiOverrideConsequence(ack);
    expect(consequence.noticeCode).toBe('REI_OVERRIDE_ILLNESS');

    const overridden = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: ack,
      supervisorOverride: true,
      reiAcknowledgedBy: ack,
    });
    expect(overridden.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.compliance?.violations?.length ?? 0,
    ).toBeGreaterThan(violationsBefore);
    expect(
      session.run.state.notices.some(
        (notice) => notice.code === 'REI_OVERRIDE_ILLNESS',
      ),
    ).toBe(true);
    expect(session.run.state.notices.length).toBeGreaterThan(noticesBefore);
    // Acknowledgement recorded on the worker/day record.
    expect(session.run.state.workOrders[0]).toMatchObject({
      reiAcknowledgedBy: ack,
    });
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: weed ladder, spray setup, disease timing]]
describe('dispatcher: weed ladder, spray setup, disease timing', () => {
  test('hoe on broadcast wheat rejected; steel on large weeds rejected', () => {
    expect(weedStageFromSeedbank(0.1)).toBe('small');
    expect(weedStageFromSeedbank(0.35)).toBe('medium');
    expect(weedStageFromSeedbank(0.8)).toBe('large');
    expect(
      weedToolDecision({
        tool: 'hoe',
        stage: 'medium',
        cropId: 'winter_wheat',
      }),
    ).toMatchObject({ allowed: false, code: 'HOE_NON_ROW_CROP' });
    expect(
      weedToolDecision({ tool: 'weeder', stage: 'large', cropId: 'corn' }),
    ).toMatchObject({ allowed: false, code: 'WEED_TOO_LARGE_FOR_MECHANICAL' });
    expect(
      weedToolDecision({ tool: 'hoe', stage: 'medium', cropId: 'corn' })
        .allowed,
    ).toBe(true);
  });

  test('weed activation gate: broadcast hoe and oversized steel fail closed', async () => {
    const session = createSession(await createRun({ seed: 'chunk-c-weed' }));
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing machine');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    // Broadcast wheat + large weeds: either gate fires, both explicit.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          {
            ...field,
            weedSeedbank: 0.8,
            cropStand: matureStand('winter_wheat'),
          },
          ...session.run.state.fields.slice(1),
        ],
      },
    };
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'weed',
    });
    expect(proposed.code).toBe('OK');
    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(['HOE_NON_ROW_CROP', 'WEED_TOO_LARGE_FOR_MECHANICAL']).toContain(
      activated.code,
    );
  });

  test('sprayer booking: out-of-bounds rejected, incompatible tank blocked, expired held', async () => {
    const session = createSession(await createRun({ seed: 'chunk-c-spray' }));
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-C-HERB',
            productId: 'herbicide-broadleaf',
            quantity: 200,
            unit: 'L',
            valueCents: 10_000,
          },
          {
            id: 'L-CHEM-EXPIRED-9',
            productId: 'herbicide-broadleaf',
            quantity: 200,
            unit: 'L',
            valueCents: 10_000,
          },
        ],
      },
    };
    const outOfBounds = await invokeTool(session, 'spray_field', {
      fieldId: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 1.0,
      pressurePsi: 200,
    });
    expect(outOfBounds.code).toBe('SPRAYER_SETUP_OUT_OF_BOUNDS');

    const badTank = await invokeTool(session, 'spray_field', {
      fieldId: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 1.0,
      pressurePsi: 40,
      tankMixIds: ['fungicide-generic'],
    });
    expect(badTank.code).toBe('TANK_MIX_INCOMPATIBLE');

    const expired = await invokeTool(session, 'spray_field', {
      fieldId: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 1.0,
      pressurePsi: 40,
    });
    expect(expired.code).toBe('EXPIRED_STOCK');

    // In-range setup with compatible tank + override books.
    const ok = await invokeTool(session, 'spray_field', {
      fieldId: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 2.0,
      pressurePsi: 40,
      boomHeightM: 0.6,
      waterVolumeLPerAc: 150,
      tankMixIds: ['insecticide-generic'],
      expiredStockOverride: true,
    });
    expect(ok.code).toBe('OK');

    // Efficacy moves with setup and drift, not just acceptance.
    expect(sprayerCoverageFactor({ pressurePsi: 40 })).toBe(1);
    expect(
      sprayerCoverageFactor({ pressurePsi: 200, waterVolumeLPerAc: 10 }),
    ).toBeLessThan(1);
    const clean = sprayCoverageEfficacy({
      baseEfficacy: 1,
      setupFactor: 1,
      driftFactor: 0,
      scoutingFactor: 1,
      subLabelFactor: 1,
    });
    const streaky = sprayCoverageEfficacy({
      baseEfficacy: 1,
      setupFactor: 0.5,
      driftFactor: 0.8,
      scoutingFactor: 0.7,
      subLabelFactor: 0.5,
    });
    expect(streaky).toBeLessThan(clean);

    // Under-dosing forces retreatment and trains resistance; full rate does not.
    const under = subLabelRateOutcome(1.0, 2.5);
    expect(under).toMatchObject({
      underDosed: true,
      needsRetreatment: true,
    });
    expect(under.resistanceIncrement).toBeGreaterThan(0);
    expect(subLabelRateOutcome(2.5, 2.5).needsRetreatment).toBe(false);
  });

  test('disease timing and bee hazard move grade and yield', () => {
    const missed = fusariumTimingAdjustment({
      cropId: 'winter_wheat',
      sprayedAtHead: false,
      diseasePressure: 0.6,
    });
    expect(missed.grade).toBe('sample');
    const kept = fusariumTimingAdjustment({
      cropId: 'winter_wheat',
      sprayedAtHead: true,
      diseasePressure: 0.6,
    });
    expect(kept.valueFactor).toBeGreaterThan(missed.valueFactor);
    expect(
      beeHazardYieldFactor({ sprayedAtBloom: true, coloniesForaging: true }),
    ).toBeLessThan(1);
    expect(
      beeHazardYieldFactor({ sprayedAtBloom: false, coloniesForaging: true }),
    ).toBe(1);
  });
});

// @lat: [[unit-runner#Runner unit tests#dispatcher: combine, forage, malting settlement]]
describe('dispatcher: combine, forage, malting settlement', () => {
  test('bad combine settings lose grain and dock the settlement vs good settings', () => {
    const fast = combineLossFromSettings({ groundSpeedKph: 11 });
    expect(fast.rotorLossPct).toBeGreaterThan(0);
    const tight = combineLossFromSettings({ cylinderConcaveMm: 1 });
    expect(tight.crackedGrainPct).toBeGreaterThan(0);
    const good = combineLossFromSettings({
      cylinderConcaveMm: 12,
      fanRpm: 900,
      groundSpeedKph: 5,
    });
    expect(good.rotorLossPct).toBe(0);

    const badDock = crackedGrainDockageCents(1000, 500, 0.2);
    expect(badDock).toBeGreaterThan(crackedGrainDockageCents(1000, 500, 0));
    const quantity = 1000;
    const price = 500;
    const badPayout =
      elevatorSettlementCents(quantity, price, badDock, 0) -
      binMixingDockageCents(quantity, price, 8);
    const goodPayout = elevatorSettlementCents(quantity, price, 0, 0);
    expect(goodPayout).toBeGreaterThan(badPayout);
  });

  test('late forage cuts produce lower feed value on identical tonnage', () => {
    const early = forageMaturityFeedFactor({
      daysDelayed: 0,
      cumulativeQuality: 0.9,
      standAgeYears: 2,
    });
    const late = forageMaturityFeedFactor({
      daysDelayed: 20,
      cumulativeQuality: 0.9,
      standAgeYears: 2,
    });
    expect(late).toBeLessThan(early);
    expect(feedQualityFromValue(18)).toBeGreaterThan(feedQualityFromValue(10));
  });

  test('malting: in-spec earns premium, failed spec falls back, missing spec rejected', async () => {
    const good = maltingBarleyQuality({
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 97,
    });
    expect(good).toMatchObject({ accepted: true, grade: 'malting' });
    const bad = maltingBarleyQuality({
      proteinPct: 14,
      moisturePct: 12,
      germinationPct: 97,
    });
    expect(bad).toMatchObject({ accepted: false, grade: 'feed' });
    const premium = maltingBarleySettlementCents({
      quantity: 100,
      contractPriceCents: 700,
      feedPriceCents: 450,
      discountCents: 0,
      specsMet: true,
    });
    const feed = maltingBarleySettlementCents({
      quantity: 100,
      contractPriceCents: 700,
      feedPriceCents: 450,
      discountCents: 0,
      specsMet: false,
    });
    expect(premium).toBeGreaterThan(feed);

    const missing = maltingContractClaimStatus({});
    expect(missing.missingSpec).toBe(true);

    const session = createSession(await createRun({ seed: 'chunk-c-malt' }));
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        inventory: [
          {
            id: 'LOT-MALT',
            productId: 'barley',
            quantity: 1_000,
            unit: 'bu',
            valueCents: 450_000,
            storageStructureId: 'bin-1',
          },
        ],
      },
    };
    const rejected = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'malting_barley',
      lotId: 'LOT-MALT',
      quantity: 100,
      priceCentsPerUnit: 700,
    });
    expect(rejected.code).toBe('MALTING_SPEC_REQUIRED');
    // The spec now comes from the persisted harvest report on the lot; caller
    // marks are report-only and must not decide the grade.
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: session.run.state.inventory.map((lot) =>
          lot.id === 'LOT-MALT'
            ? {
                ...lot,
                grade: 'malting',
                moisturePct: 12,
                harvestReport: {
                  yieldPotentialPerAcre: 0,
                  biologicalYieldPerAcre: 0,
                  harvestedYieldPerAcre: 0,
                  cumulativeDailyQuality: 0.9,
                  qualityHistory: [],
                  proteinPct: 11,
                  germinationPct: 97,
                },
              }
            : lot,
        ),
      },
    };
    const settled = await invokeTool(session, 'settle_specialty_contract', {
      contractKind: 'malting_barley',
      lotId: 'LOT-MALT',
      quantity: 100,
      priceCentsPerUnit: 700,
      proteinPct: 11,
      moisturePct: 12,
      germinationPct: 97,
    });
    expect(settled.code).toBe('OK');
    expect(settled.data).toMatchObject({
      grade: 'malting',
      maltingSpecsMet: true,
      ignoredArgs: expect.arrayContaining([
        'proteinPct',
        'moisturePct',
        'germinationPct',
      ]),
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(beeHazardYieldFactor).not.toBeAny();
expectTypeOf(binMixingDecision).not.toBeAny();
expectTypeOf(binMixingDockageCents).not.toBeAny();
expectTypeOf(combineLossFromSettings).not.toBeAny();
expectTypeOf(crackedGrainDockageCents).not.toBeAny();
expectTypeOf(createCropStand).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(elevatorSettlementCents).not.toBeAny();
expectTypeOf(feedQualityFromValue).not.toBeAny();
expectTypeOf(forageMaturityFeedFactor).not.toBeAny();
expectTypeOf(fusariumTimingAdjustment).not.toBeAny();
expectTypeOf(headerCompatibilityForCrop).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(maltingBarleyQuality).not.toBeAny();
expectTypeOf(maltingBarleySettlementCents).not.toBeAny();
expectTypeOf(maltingContractClaimStatus).not.toBeAny();
expectTypeOf(reiOverrideConsequence).not.toBeAny();
expectTypeOf(sprayCoverageEfficacy).not.toBeAny();
expectTypeOf(sprayerCoverageFactor).not.toBeAny();
expectTypeOf(subLabelRateOutcome).not.toBeAny();
expectTypeOf(weedStageFromSeedbank).not.toBeAny();
expectTypeOf(weedToolDecision).not.toBeAny();
