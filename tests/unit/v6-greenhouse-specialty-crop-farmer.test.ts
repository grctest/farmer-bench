/** Agent-readiness v6 greenhouse-specialty-crop-farmer regressions (GRH-04,06,07,08,09,10). */
import { describe, expect, test } from 'bun:test';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  advanceGreenhouseNight,
  GREENHOUSE_ENERGY_UNPAID_CODE,
  greenhouseAlerts,
} from '../../src/farmbench/engine/greenhouse-climate.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  advanceProtectedNight,
  protectedYieldFactor,
} from '../../src/farmbench/engine/protected-cultivation.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  LIFECYCLE_DRIVERS,
  runLifecycleDriver,
} from '../../src/farmbench/runner/lifecycle-drivers.ts';

const SEED = 'v6-greenhouse';

async function drainCash(state: FarmState): Promise<FarmState> {
  const cash = Math.max(0, accountBalanceCents(state.ledger, 'cash'));
  if (cash === 0) {
    return { ...state, finance: { ...state.finance, cashCents: 0 } };
  }
  const ledger = postLedgerEntry(state.ledger, state.clock, 'drain', [
    { accountId: 'repairs', direction: 'debit', amountCents: cash },
    { accountId: 'cash', direction: 'credit', amountCents: cash },
  ]);
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents: 0 },
  };
}

function makeBatchReady(session: ReturnType<typeof createSession>): void {
  const state = session.run.state;
  const store = state.extendedSystems?.transplants;
  const batch = store?.batches[0];
  if (store === undefined || batch === undefined) return;
  session.run = {
    ...session.run,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          ...store,
          batches: [
            {
              ...batch,
              readyYearIndex: 0,
              readyDay: state.clock.day,
              readyThroughYearIndex: 0,
              readyThroughDay: state.clock.day + 10,
            },
          ],
        },
      },
    },
  };
}

async function preparedTransplantSession() {
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  await invokeTool(session, 'build_protected_structure', {
    fieldId: 'F-001',
    structureKind: 'greenhouse',
  });
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
  });
  const raise = await invokeTool(session, 'raise_transplants', {
    fieldId: 'F-001',
    cropId: 'dry_bean',
    cells: 20000,
  });
  makeBatchReady(session);
  const batchId = (raise.data as Record<string, unknown>)['batchId'] as string;
  return { session, batchId };
}

describe('GRH-01 protected-cultivation lifecycle driver', () => {
  test('registers the fixed-seed protected-cultivation driver and runs a day', async () => {
    expect(
      LIFECYCLE_DRIVERS.some(
        (descriptor) => descriptor.id === 'protected_cultivation_year',
      ),
    ).toBe(true);
    const result = await runLifecycleDriver(
      'protected_cultivation_year',
      '1',
      1,
      { executionPath: 'direct' },
    );
    expect(result.driverId).toBe('protected_cultivation_year');
    expect(result.ticks).toBe(4);
    expect(result.outcome).not.toBe('bankrupt');
  });
});

describe('GRH-04 transplant establishment bonus survives a prior crop', () => {
  test('a persisted establishmentBonusPct of 0 does not mask the banked transplant bonus', async () => {
    const { session, batchId } = await preparedTransplantSession();
    const warmClock = {
      ...session.run.state.clock,
      day: 150,
      ticks: (150 - 1) * 4,
    };
    session.run = {
      ...session.run,
      state: { ...session.run.state, clock: warmClock },
    };
    makeBatchReady(session);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const { zones: _zones, zoneSoils: _zoneSoils, ...unzonedField } = field;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          { ...unzonedField, establishmentBonusPct: 0 },
          ...session.run.state.fields.slice(1),
        ],
      },
    };
    const planted = await invokeTool(session, 'plant_transplants', {
      fieldId: 'F-001',
      batchId,
      frostOverride: true,
    });
    expect(planted.code).toBe('OK');
    const plantedField = session.run.state.fields[0];
    expect(plantedField?.transplantBonusPct ?? 0).toBeGreaterThan(0);
    const order = session.run.state.workOrders[0];
    if (order === undefined) throw new TypeError('missing order');
    const state = session.run.state;
    const {
      zones: _plantedZones,
      zoneSoils: _plantedZoneSoils,
      ...unzoned
    } = plantedField ?? {};
    const completed = applyCropWorkOrderCompletion(
      { ...state, fields: [unzoned] },
      order,
      session.run.catalog.crops,
      state.clock,
      session.run.catalog.grainHandling,
      SEED,
    );
    const stand = completed.fields[0]?.cropStand;
    expect(stand).toBeDefined();
    expect(completed.fields[0]?.establishmentBonusPct).toBe(0);
    expect(stand?.yieldPotentialPerAcre ?? 0).toBeGreaterThan(0);
  });
});

describe('GRH-06 short cash accrues greenhouse and protected energy', () => {
  test('protected-structure energy is posted to accounts payable when cash is short', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const built = await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    expect(built.code).toBe('OK');
    const broke = await drainCash(session.run.state);
    const next = advanceProtectedNight(broke);
    expect(
      accountBalanceCents(next.ledger, 'accounts_payable'),
    ).toBeGreaterThan(0);
    expect(next.finance.cashCents).toBe(0);
  });

  test('a short-cash climate night accrues to accounts payable and still notices', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId: 'F-001',
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'climate',
      fieldId: 'F-001',
      mode: 'heat',
      setpointC: 20,
    });
    const broke = await drainCash(session.run.state);
    const next = advanceGreenhouseNight(broke, broke.clock, SEED);
    expect(
      next.notices.some((n) => n.code === GREENHOUSE_ENERGY_UNPAID_CODE),
    ).toBe(true);
    expect(
      accountBalanceCents(next.ledger, 'accounts_payable'),
    ).toBeGreaterThan(0);
  });
});

describe('GRH-07 a wear-failed protected structure is repairable', () => {
  test('repair_structure restores a built protected cover and resumes its yield factor', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId: 'F-001',
    });
    const structureId =
      session.run.state.extendedSystems?.protectedStructures?.[0]?.id;
    if (structureId === undefined) throw new TypeError('missing structure');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        structures: session.run.state.structures.map((structure) =>
          structure.id === structureId
            ? { ...structure, condition: 19 }
            : structure,
        ),
      },
    };
    session.run = {
      ...session.run,
      state: advanceProtectedNight(session.run.state),
    };
    expect(
      greenhouseAlerts(session.run.state).some(
        (alert) =>
          alert.enablingTool === 'repair_structure' &&
          alert.severity === 'high',
      ),
    ).toBe(true);
    const repaired = await invokeTool(session, 'repair_structure', {
      structureId,
      conditionGain: 2,
    });
    expect(repaired.code).toBe('OK');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    expect(field.protectedStructure?.conditionPct ?? 0).toBeGreaterThan(20);
    expect(protectedYieldFactor(field)).toBeGreaterThan(1);
  });

  test('full condition and unknown ids are refused without moving cash', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    const structureId =
      session.run.state.extendedSystems?.protectedStructures?.[0]?.id ?? '';
    const before = session.run.state.finance.cashCents;
    const full = await invokeTool(session, 'repair_structure', { structureId });
    expect(full.code).toBe('STRUCTURE_AT_FULL_CONDITION');
    const unknown = await invokeTool(session, 'repair_structure', {
      structureId: 'NOPE',
    });
    expect(unknown.code).toBe('UNKNOWN_STRUCTURE');
    expect(session.run.state.finance.cashCents).toBe(before);
  });
});

describe('GRH-08 actionable enable/scout refusals and preserved humidity target', () => {
  test('enable names build_protected_structure and climate omits-preserve the target', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const enable = await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId: 'F-001',
    });
    expect(enable.code).toBe('ENABLING_TOOL_REQUIRED');
    expect((enable.data as Record<string, unknown>)['enablingTool']).toBe(
      'build_protected_structure',
    );
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId: 'F-001',
    });
    const target = await invokeTool(session, 'manage_greenhouse', {
      action: 'climate',
      fieldId: 'F-001',
      mode: 'heat',
      setpointC: 20,
      targetHumidityPct: 80,
    });
    expect(target.code).toBe('OK');
    const heat = await invokeTool(session, 'manage_greenhouse', {
      action: 'climate',
      fieldId: 'F-001',
      mode: 'vent',
      setpointC: 22,
    });
    expect(heat.code).toBe('OK');
    const fields = (heat.data as Record<string, unknown>)['fields'];
    expect(fields).toBeUndefined();
    const status = await invokeTool(session, 'manage_greenhouse', {
      action: 'status',
    });
    const rows = (status.data as { fields: { targetHumidityPct: number }[] })
      .fields;
    expect(rows[0]?.targetHumidityPct).toBe(80);
    const bad = await invokeTool(session, 'manage_greenhouse', {
      action: 'climate',
      fieldId: 'F-001',
      mode: 'heat',
      setpointC: 20,
      targetHumidityPct: 10,
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
  });

  test('scout inside the cooldown names advance_one_day', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId: 'F-001',
    });
    const scout = await invokeTool(session, 'manage_greenhouse', {
      action: 'scout',
      fieldId: 'F-001',
    });
    expect(scout.code).toBe('ENABLING_TOOL_REQUIRED');
    expect((scout.data as Record<string, unknown>)['enablingTool']).toBe(
      'advance_one_day',
    );
  });
});

describe('GRH-09 field observation disease factor matches settlement', () => {
  test('observation and status publish the same settlement disease factor', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId: 'F-001',
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'climate',
      fieldId: 'F-001',
      mode: 'heat',
      setpointC: 20,
    });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((candidate) =>
          candidate.id === 'F-001' && candidate.greenhouseClimate !== undefined
            ? {
                ...candidate,
                greenhouseClimate: {
                  ...candidate.greenhouseClimate,
                  humidityPct: 92,
                  degreeHours: 25,
                },
              }
            : candidate,
        ),
      },
    };
    const status = await invokeTool(session, 'manage_greenhouse', {
      action: 'status',
    });
    const statusFactor = (
      status.data as {
        fields: { diseaseFactor: number }[];
      }
    ).fields[0]?.diseaseFactor;
    const obs = buildObservation(session.run.state, {
      navCents: 0,
      seed: SEED,
    });
    const obsFactor = (
      obs.fields.find((row) => row.id === 'F-001')?.greenhouse as
        | Record<string, unknown>
        | undefined
    )?.['diseaseFactor'] as number;
    expect(statusFactor).toBeGreaterThan(1);
    expect(obsFactor).toBeCloseTo(statusFactor ?? 0, 10);
  });
});

describe('GRH-10 graded-lot outlet parity and over-request rejection', () => {
  test('a graded lot sells at its packhouse register floor at spot', async () => {
    const run = await createRun({ seed: 'graded-spot' });
    const session = createSession(run);
    const built = await invokeTool(session, 'build_postharvest_line', {
      kind: 'wash_pack',
    });
    expect(built.code).toBe('OK');
    const lineId = (built.data as { lineId: string }).lineId;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-DB',
            productId: 'dry_bean',
            quantity: 1000,
            unit: 'lb',
            valueCents: 100_000,
            grade: 'US No. 1',
          },
        ],
      },
    };
    const processed = await invokeTool(session, 'process_harvest_lot', {
      lotId: 'L-DB',
      lineId,
    });
    expect(processed.code).toBe('OK');
    const graded = session.run.state.inventory.find(
      (lot) => lot.id === 'L-DB-GRADED',
    );
    if (graded === undefined) throw new TypeError('missing graded lot');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: session.run.state.inventory.map((lot) =>
          lot.id === graded.id
            ? { ...lot, storageStructureId: 'elevator' }
            : lot,
        ),
      },
    };
    await invokeTool(session, 'end_phase');
    await invokeTool(session, 'end_phase');
    const sale = await invokeTool(session, 'sell_spot', {
      lotId: graded.id,
      crop: 'dry_bean',
      quantity: graded.quantity,
    });
    expect(sale.code).toBe('OK');
    const sold = sale.data as { priceCentsPerUnit: number };
    const registerPrice = Math.round(graded.valueCents / graded.quantity);
    expect(sold.priceCentsPerUnit).toBeGreaterThanOrEqual(
      Math.floor(registerPrice * 0.95),
    );
  });

  test('settle_specialty_contract rejects an over-requested quantity naming availableQuantity', async () => {
    const run = await createRun({ seed: 'specialty-overrequest' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-SPEC',
            productId: 'dry_bean',
            quantity: 100,
            unit: 'lb',
            valueCents: 10_000,
            grade: 'US No. 1',
          },
        ],
      },
    };
    const over = await invokeTool(session, 'settle_specialty_contract', {
      lotId: 'L-SPEC',
      quantity: 150,
    });
    expect(over.code).toBe('VALIDATION_ERROR');
    const data = over.data as Record<string, unknown>;
    expect(data['availableQuantity']).toBe(100);
    expect(data['requestedQuantity']).toBe(150);
  });
});
