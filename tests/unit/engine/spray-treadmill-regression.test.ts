/** Regression coverage for the spray-resistance treadmill findings. */
import { describe, expect, test } from 'bun:test';
import {
  sprayDriftDecision as bookingDriftDecision,
  DRIFT_RISK_TOLERANCE,
} from '../../../src/farmbench/engine/application-constraints.ts';
import {
  sprayDriftDecision as advisoryDriftDecision,
  SPRAY_DRIFT_RISK_TOLERANCE,
} from '../../../src/farmbench/engine/community.ts';
import { applySprayWorkOrder } from '../../../src/farmbench/engine/crop-operations.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { ownerInjuryRiskFor } from '../../../src/farmbench/engine/labor-system.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { heatInjuryFactor } from '../../../src/farmbench/engine/safety-system.ts';
import { DEFAULT_CAPACITY_RESOURCES } from '../../../src/farmbench/engine/scheduler/capacity.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  cleanSprayer,
  hygieneFor,
  recordSprayResidue,
  registerSprayer,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { applySprayLabelChecks } from '../../../src/farmbench/tools/work-order-label-checks.ts';

const FIELD_ID = 'F-001';

function cornStand(plantingDay = 1) {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1425,
    plantingDay,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 460,
      harvestCostCentsPerUnit: 92,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 0,
    },
  });
}

async function sprayedFloor(day = 4): Promise<FarmState> {
  const run = await createRun({ seed: '1' });
  const state = run.state;
  return {
    ...state,
    clock: { yearIndex: 0, day, phase: 'morning', ticks: (day - 1) * 4 },
    fields: state.fields.map((field) =>
      field.id === FIELD_ID
        ? {
            ...field,
            cropStand: cornStand(Math.max(1, day - 30)),
            scoutingHistory: [
              {
                id: `SCOUT-${FIELD_ID}-0-${day}-1`,
                yearIndex: 0,
                day,
                focus: 'weed' as const,
                pressure: 0.5,
                uncertainty: 0.1,
                source: 'walk' as const,
                treatment: {
                  treat: true,
                  economicThreshold: 0.2,
                  currentPressure: 0.5,
                  profileId: 'waterhemp',
                },
              },
            ],
          }
        : field,
    ),
    inventory: [
      ...state.inventory,
      {
        id: 'L-HERB',
        productId: 'herbicide-broadleaf',
        quantity: 1000,
        unit: 'L' as const,
        valueCents: 100_000,
      },
    ],
  };
}

async function preparedSession(day = 4) {
  const run = await createRun({ seed: '1' });
  const state = await sprayedFloor(day);
  const session = createSession({ ...run, state });
  await invokeTool(session, 'manage_sprayer', {
    action: 'register',
    machineId: 'sprayer_pull_60ft',
  });
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'sprayer_pull_60ft',
  });
  await invokeTool(session, 'buy_ppe', {
    ppeId: 'applicator_respirator',
    quantity: 1,
  });
  return session;
}

function schedulerTick(state: FarmState): FarmState {
  const scheduler = createSchedulerSystem({
    resources: DEFAULT_CAPACITY_RESOURCES,
  });
  return runTick(state, [scheduler], undefined, undefined, {
    allowPartialSystems: true,
  });
}

describe('spray treadmill zone-path regression', () => {
  test('default zoned spray completion writes field stamps and consumes full zone acres', async () => {
    const session = await preparedSession();
    const created = await invokeTool(session, 'spray_field', {
      fieldId: FIELD_ID,
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    expect(created.code).toBe('OK');
    let state = session.run.state;
    state = {
      ...state,
      workOrders: state.workOrders.map((order) =>
        order.id === state.workOrders[0]?.id
          ? { ...order, progressPct: 99 }
          : order,
      ),
    };
    state = schedulerTick(state);
    expect(state.workOrders[0]?.status).toBe('complete');
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    expect(field?.rei).toBeDefined();
    expect(field?.plantBackAppliedDay).toBe(4);
    expect(field?.sprayApplications).toBeGreaterThan(0);
    expect(field?.herbicideCarryover).toBeGreaterThan(0);
    expect(field?.sprayRateByProduct?.['herbicide-broadleaf']).toBeGreaterThan(
      0,
    );
    expect(
      state.inventory
        .filter((lot) => lot.productId === 'herbicide-broadleaf')
        .reduce((sum, lot) => sum + lot.quantity, 0),
    ).toBeLessThanOrEqual(960);
    const hygiene = hygieneFor(state)?.machines.find(
      (machine) => machine.machineId === 'sprayer_pull_60ft',
    );
    expect(hygiene?.residueProductId).toBe('herbicide-broadleaf');
  });

  test('zoned and unzoned settlement agree on field stamps', async () => {
    const session = await preparedSession();
    await invokeTool(session, 'spray_field', {
      fieldId: FIELD_ID,
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    const beforeCompletion = session.run.state;
    const order = beforeCompletion.workOrders.find(
      (candidate) => candidate.operation === 'spray',
    );
    if (order === undefined || order.effectData?.kind !== 'spray_field') {
      throw new TypeError('missing spray order');
    }
    let zonedState = {
      ...beforeCompletion,
      workOrders: beforeCompletion.workOrders.map((candidate) => ({
        ...candidate,
        progressPct: 99,
      })),
    };
    zonedState = schedulerTick(zonedState);
    expect(zonedState.workOrders[0]?.status).toBe('complete');

    const unzonedState = applySprayWorkOrder(
      beforeCompletion,
      order,
      order.effectData,
      beforeCompletion.clock,
      '1',
    );
    const zonedField = zonedState.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    const unzonedField = unzonedState.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    expect(zonedField?.rei).toEqual(unzonedField?.rei);
    expect(zonedField?.plantBackAppliedDay).toBe(
      unzonedField?.plantBackAppliedDay,
    );
    expect(zonedField?.sprayApplications).toBe(unzonedField?.sprayApplications);
    expect(zonedField?.sprayRateByProduct).toEqual(
      unzonedField?.sprayRateByProduct,
    );
    expect(zonedField?.herbicideCarryover).toBe(
      unzonedField?.herbicideCarryover,
    );
    expect(zonedField?.weedSeedbank ?? 0).toBeCloseTo(
      unzonedField?.weedSeedbank ?? 0,
      3,
    );
  });
});

describe('spray label, activation and schema regressions', () => {
  test('fresh field spray records no spurious spray_plant_back violation', async () => {
    const state = await sprayedFloor();
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    if (field === undefined) throw new TypeError('missing field');
    const checked = applySprayLabelChecks({
      state,
      field,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
      seed: '1',
      operatorId: '',
    });
    expect(checked.warnings).not.toContain('plant_back_interval');
    expect(
      checked.state.extendedSystems?.compliance?.violations?.some(
        (violation) => violation.kind === 'spray_plant_back',
      ) ?? false,
    ).toBe(false);
  });

  test('activate_work_order promotes a queued spray order once PPE is bought', async () => {
    const run = await createRun({ seed: '1' });
    const state = await sprayedFloor();
    const session = createSession({ ...run, state });
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'sprayer_pull_60ft',
    });
    const queued = await invokeTool(session, 'spray_field', {
      fieldId: FIELD_ID,
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    expect(queued.code).toBe('QUEUED');
    const order = session.run.state.workOrders.find(
      (candidate) => candidate.operation === 'spray',
    );
    if (order === undefined) throw new TypeError('missing queued order');
    expect(order.status).toBe('queued');
    await invokeTool(session, 'buy_ppe', {
      ppeId: 'applicator_respirator',
      quantity: 1,
    });
    const activated = await invokeTool(session, 'activate_work_order', {
      id: order.id,
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    expect(
      session.run.state.workOrders.find(
        (candidate) => candidate.id === order.id,
      )?.status,
    ).toBe('active');
  });

  test('spray_field accepts implementId without a prior configure_machine', async () => {
    const run = await createRun({ seed: '1' });
    const state = await sprayedFloor();
    const session = createSession({ ...run, state });
    await invokeTool(session, 'buy_ppe', {
      ppeId: 'applicator_respirator',
      quantity: 1,
    });
    const created = await invokeTool(session, 'spray_field', {
      fieldId: FIELD_ID,
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      machineId: 'row_crop_tractor_150',
      implementId: 'sprayer_pull_60ft',
      operatorId: 'W-owner',
    });
    expect(['OK', 'QUEUED']).toContain(created.code);
    expect(
      session.run.state.workOrders.find((order) => order.operation === 'spray')
        ?.effectData,
    ).toMatchObject({
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
    });
  });

  test('booking and advisory drift tolerances agree', () => {
    expect(SPRAY_DRIFT_RISK_TOLERANCE).toBe(DRIFT_RISK_TOLERANCE);
    const risk = 0.3;
    expect(bookingDriftDecision({ risk }).proceed).toBe(false);
    expect(advisoryDriftDecision(risk).decision).toBe('HOLD');
    const low = 0.1;
    expect(bookingDriftDecision({ risk: low }).proceed).toBe(true);
    expect(advisoryDriftDecision(low).decision).toBe('PROCEED');
  });

  test('ticketPolicy is accepted by the public spray_field schema', async () => {
    const session = await preparedSession();
    const result = await invokeTool(session, 'spray_field', {
      fieldId: FIELD_ID,
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      ticketPolicy: 'strict',
    });
    expect(result.code).toBe('INCOMPLETE_TICKET');
  });
});

describe('cleanout and owner safety regressions', () => {
  test('cleanSprayer debits owner hours and water rights', async () => {
    const base = await sprayedFloor();
    const state: FarmState = {
      ...base,
      water: {
        rights: [
          {
            id: 'WR-CLEAN',
            sourceType: 'well',
            acres: 40,
            annualLimitMl: 10,
            usedMl: 0,
          },
        ],
      },
    };
    const registered = registerSprayer(state, 'sprayer_pull_60ft', state.clock);
    if (!registered.ok) throw new TypeError('register failed');
    const withResidue = recordSprayResidue(
      registered.state,
      'sprayer_pull_60ft',
      'herbicide-broadleaf',
      state.clock,
    );
    const beforeHours =
      withResidue.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const cleaned = cleanSprayer(withResidue, 'sprayer_pull_60ft', state.clock);
    expect(cleaned.ok).toBe(true);
    if (!cleaned.ok) throw new TypeError('cleanout failed');
    expect(
      cleaned.state.extendedSystems?.wellbeing?.workedHoursToday,
    ).toBeCloseTo(beforeHours + 0.5, 9);
    expect(cleaned.state.water?.rights?.[0]?.usedMl).toBeCloseTo(
      200 / 1_000_000,
      9,
    );
  });

  test('owner spray injury hazard is non-zero at 42 C with no PPE', async () => {
    const state = await sprayedFloor();
    const heatFactor = heatInjuryFactor(42, 20);
    expect(heatFactor).toBeGreaterThan(1);
    expect(ownerInjuryRiskFor(state, 8, heatFactor)).toBeGreaterThan(0);
  });
});
