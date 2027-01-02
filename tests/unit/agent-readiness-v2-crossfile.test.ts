/** Focused cross-file regressions for the agent-readiness-v2 remaining fixes. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { colonyWaterObservation } from '../../src/farmbench/engine/bees.ts';
import { validateRegisteredToolReference } from '../../src/farmbench/engine/enabling-tool-integrity.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { fileOperationsLog } from '../../src/farmbench/engine/operations-log.ts';
import { visibleProfitOpportunities } from '../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { gradeTaskWork } from '../../src/farmbench/engine/task-assignments.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#agent-readiness-v2-crossfile]]
const catalog = await loadCatalogBundle();

function tool(
  name: string,
  state: FarmState,
  args: unknown,
  context?: unknown,
) {
  const definition = findTool(name);
  if (definition === undefined) throw new TypeError(`${name} is missing`);
  return definition.invoke(state, args, context as never);
}

describe('HF-5/HF-14 apiary observation', () => {
  test('apiary slice, alerts and bees lever reach get_observation', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      apiary: [
        {
          colony: {
            id: 'COL-1',
            healthPct: 40,
            population: 300,
            honeyKg: 12,
            miteLevel: 0.9,
          },
          valueCents: 100_000,
          queenStatus: 'queenless',
        } as FarmState['apiary'][number],
      ],
    };
    const observation = buildObservation(state);
    expect(observation.apiary?.[0]).toMatchObject({
      colonyId: 'COL-1',
      healthPct: 40,
      population: 300,
      honeyKg: 12,
      miteLevel: 0.9,
    });
    expect(
      observation.alerts.some((alert) => alert.id.startsWith('apiary:')),
    ).toBe(true);
    expect(
      observation.opportunities?.some((item) => item.tool === 'manage_bees'),
    ).toBe(true);
  });
});

describe('cow F10 / SP-8 herd observation fields', () => {
  test('production and reproduction fields are projected from herd state', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: [
        {
          id: 'H-DAIRY',
          speciesId: 'dairy_cow',
          head: 10,
          valueCents: 0,
          feedReserveKg: 250,
          healthPct: 95,
          productUnits: 42,
          avgWeightKg: 620,
          lactationDay: 120,
          breeding: { status: 'bred', daysBred: 60, species: 'cow' },
        },
      ],
    };
    expect(buildObservation(state).herds[0]).toMatchObject({
      productUnits: 42,
      avgWeightKg: 620,
      lactationDay: 120,
      feedReserveKg: 250,
      breeding: { status: 'bred', daysBred: 60 },
    });
  });
});

describe('CF-16/SP-15 processor slots', () => {
  test('send_to_processing enforces and persists daily slot capacity', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: [
        {
          id: 'H-LARGE',
          speciesId: 'layer',
          head: 600,
          valueCents: 0,
          avgWeightKg: 2,
        },
        {
          id: 'H-LARGE-2',
          speciesId: 'layer',
          head: 600,
          valueCents: 0,
          avgWeightKg: 2,
        },
      ],
    };
    const context = { catalog, seed: 'slots' };
    const accepted = tool(
      'send_to_processing',
      state,
      {
        species: 'layer',
        headCount: 600,
      },
      context,
    );
    expect(accepted.code).toBe('OK');
    // The slot ledger binds the pickup day, not the request day.
    const pickupDay = (accepted.data as { pickupDay: number }).pickupDay;
    const usageKey = `${state.clock.yearIndex}-${pickupDay}`;
    expect(
      accepted.state.extendedSystems?.processorDeliveryUsage?.[usageKey],
    ).toBe(600);
    const processorId = catalog.markets.processors[0]?.id ?? 'processor';
    expect(
      accepted.state.extendedSystems?.processorSlotLedger?.[
        `${processorId}:${state.clock.yearIndex}-${pickupDay}`
      ],
    ).toBe(600);

    const second = tool(
      'send_to_processing',
      accepted.state,
      {
        species: 'layer',
        headCount: 600,
      },
      context,
    );
    expect(second.code).toBe('NO_DELIVERY_SLOT');

    const queue = findTool('get_processor_queue');
    expect(queue?.readOnly).toBe(true);
    const queueResult = tool(
      'get_processor_queue',
      accepted.state,
      {},
      context,
    );
    expect(queueResult.code).toBe('OK');
    const queueData = queueResult.data as {
      remainingToday: number;
      bookedByPickupDay: { day: number; head: number }[];
    };
    expect(queueData.remainingToday).toBe(600);
    expect(
      queueData.bookedByPickupDay.some(
        (entry) => entry.day === pickupDay && entry.head === 600,
      ),
    ).toBe(true);
  });
});

describe('crops F-10 elevator rejection hint', () => {
  test('ELEVATOR_REJECTED names the drying recovery action', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'L-WET',
          productId: 'corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 10_000,
          moisturePct: 30,
          storageStructureId: 'elevator',
        } as FarmState['inventory'][number],
      ],
    };
    const result = tool(
      'sell_spot',
      state,
      { crop: 'corn', quantity: 100 },
      {
        catalog,
        seed: 'elevator-hint',
      },
    );
    expect(result.code).toBe('ELEVATOR_REJECTED');
    expect(result.data).toMatchObject({
      enablingTool: 'manage_storage',
      action: 'dry_batch',
      targetMoisturePct: 15,
    });
  });
});

describe('sheep F6/N1 herd-work', () => {
  test('trim completes a hoof-trim session and drench discloses withdrawal', async () => {
    const run = await createRun({ seed: 'herd-work-crossfile' });
    const state = run.state;
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const context = { catalog: run.catalog, seed: run.seed };

    const scheduled = tool(
      'manage_herd_work',
      state,
      { action: 'schedule', herdId: herd.id, kind: 'hoof_trim' },
      context,
    );
    expect(scheduled.code).toBe('OK');
    const trimSessionId = (scheduled.data as { id: string }).id;
    const trimmed = tool(
      'manage_herd_work',
      scheduled.state,
      { action: 'trim', sessionId: trimSessionId },
      context,
    );
    expect(trimmed.code).toBe('OK');
    expect(
      trimmed.state.extendedSystems?.herdWork?.sessions.find(
        (session) => session.id === trimSessionId,
      )?.complete,
    ).toBe(true);

    const drenchScheduled = tool(
      'manage_herd_work',
      trimmed.state,
      { action: 'schedule', herdId: herd.id, kind: 'drench' },
      context,
    );
    const drenchSessionId = (drenchScheduled.data as { id: string }).id;
    const tested = tool(
      'manage_livestock',
      drenchScheduled.state,
      { action: 'fec_test', herdId: herd.id },
      context,
    );
    expect(tested.code).toBe('OK');
    const drenched = tool(
      'manage_herd_work',
      tested.state,
      { action: 'drench', sessionId: drenchSessionId, product: 'wormer' },
      context,
    );
    expect(drenched.code).toBe('OK');
    expect(drenched.data).toMatchObject({
      withdrawalTicks: 56,
      residueTestedProducts: expect.any(Array),
    });
  });
});

describe('foundation read fields', () => {
  test('herd status and apiary quality expose condition fields', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: [
        {
          id: 'H-1',
          speciesId: 'dairy_cow',
          head: 5,
          valueCents: 0,
          lactationDay: 90,
          breeding: { status: 'bred', daysBred: 45, species: 'cow' },
        },
      ],
      apiary: [
        {
          colony: {
            id: 'COL-1',
            healthPct: 88,
            population: 8000,
            honeyKg: 20,
            miteLevel: 0.2,
          },
          valueCents: 10_000,
        } as FarmState['apiary'][number],
      ],
    };
    const herds = tool('get_herd_status', state, {}) as {
      data: { herds: Record<string, unknown>[] };
    };
    expect(herds.data.herds[0]).toMatchObject({
      lactationDay: 90,
      feedReserveKg: 0,
      breeding: { status: 'bred', daysBred: 45 },
    });
    const apiary = tool('get_apiary_quality', state, {}) as {
      data: { colonies: Record<string, unknown>[] };
    };
    expect(apiary.data.colonies[0]).toMatchObject({
      healthPct: 88,
      population: 8000,
      honeyKg: 20,
      miteLevel: 0.2,
    });
  });
});

describe('E08 foundation live-status projection', () => {
  test('apiary quality consumes the canonical live colony projection', () => {
    const base = buildStartingState(catalog);
    const entry = {
      colony: {
        id: 'COL-LIVE',
        healthPct: 70,
        population: 500,
        honeyKg: 5,
        miteLevel: 0.6,
        waterL: 0,
      },
      valueCents: 1000,
      smokeTaintPct: 12,
      storedGrade: 'B',
      storageLossPct: 4,
    } as FarmState['apiary'][number];
    const state: FarmState = { ...base, apiary: [entry] };
    const result = tool('get_apiary_quality', state, {});
    const row = (result.data as { colonies: Record<string, unknown>[] })
      .colonies[0];
    expect(row).toMatchObject({
      waterStressed: colonyWaterObservation(entry.colony).waterStressed,
      storedGrade: 'B',
      storageLossPct: 4,
      smokeTaintPct: 12,
    });
    expect(typeof row?.['forageIndex']).toBe('number');
    expect(typeof row?.['varroaSeasonFactor']).toBe('number');
    const enabling = row?.['enablingTool'];
    expect(
      enabling === null || validateRegisteredToolReference(String(enabling)).ok,
    ).toBe(true);
  });

  test('validation-error reads surface poultryNextActions', () => {
    const base = buildStartingState(catalog);
    const result = tool('get_herd_status', base, {
      detail: 'individual',
      limit: 50,
    });
    expect(result.code).toBe('BATCH_TOO_LARGE');
    const actions = (result.data as { poultryNextActions: { id: string }[] })
      .poultryNextActions;
    expect(
      actions.some((action) => action.id.startsWith('poultry:next:')),
    ).toBe(true);
  });
});

describe('CE-1/CE-4/CE-11 certification and ecosystem reads', () => {
  test('transitional organic is reachable and reads are marked read-only', () => {
    const base = buildStartingState(catalog);
    const result = tool(
      'apply_certification',
      base,
      {
        certification: 'organic_transitional',
        acres: 10,
      },
      { catalog, seed: 'cert-crossfile' },
    );
    expect(result.code).toBe('OK');
    expect((result.data as { daysRemaining: number }).daysRemaining).toBe(0);
    expect(findTool('get_certifications')?.readOnly).toBe(true);
    expect(findTool('get_ecosystem_markets')?.readOnly).toBe(true);
    expect(
      catalog.certifications.certifications.some(
        (entry) => entry.id === 'organic_transitional',
      ),
    ).toBe(true);
  });

  test('ecosystem verification binds supplied evidence to the record', async () => {
    const run = await createRun({ seed: 'ecosystem-evidence' });
    const context = { catalog: run.catalog, seed: run.seed };
    const logged = fileOperationsLog(run.state, {
      action: 'plant',
      targetId: 'F-001',
      note: 'cover crop established',
    });
    if (!logged.ok) throw new TypeError('failed to file evidence');
    // The carbon program is `third_party` verified: a passed field inspection
    // on the corroborating work order is part of the evidence authority.
    const inspectionState: FarmState = {
      ...logged.state,
      workOrders: [
        ...logged.state.workOrders,
        {
          id: 'WO-TP-CROSSFILE',
          operation: 'plant',
          fieldId: 'F-001',
          acres: 40,
          status: 'complete',
          createdTick: logged.state.clock.ticks,
          lastProgressTick: logged.state.clock.ticks,
        } as unknown as (typeof logged.state.workOrders)[number],
      ],
      extendedSystems: {
        ...logged.state.extendedSystems,
        verification: {
          outcomes: [
            {
              key: `WO-TP-CROSSFILE:dig_check:${logged.state.clock.yearIndex}:${logged.state.clock.day}`,
              workOrderId: 'WO-TP-CROSSFILE',
              checkKind: 'dig_check' as const,
              finding: 'PASS' as const,
              reasons: [],
              reworkHours: 0,
              yearIndex: logged.state.clock.yearIndex,
              day: logged.state.clock.day,
            },
          ],
        },
      },
    };
    const enrolled = tool(
      'enroll_ecosystem_market',
      inspectionState,
      {
        programId: 'eco-carbon-cover',
        fieldId: 'F-001',
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 40,
      },
      context,
    );
    expect(enrolled.code).toBe('OK');
    const recordId = (
      enrolled.state.ecosystemMarkets?.records?.[0] as { id?: string }
    )?.id;
    if (recordId === undefined) throw new TypeError('missing ecosystem record');
    const verified = tool(
      'verify_ecosystem_credits',
      enrolled.state,
      {
        recordId,
        fieldId: 'F-001',
        practice: 'cover_crop',
        loggedActions: ['plant'],
      },
      context,
    );
    expect(verified.code).toBe('OK');
    expect(
      (verified.data as { record: { status: string } }).record.status,
    ).toBe('verified');
    const rejected = tool(
      'verify_ecosystem_credits',
      enrolled.state,
      {
        recordId,
        fieldId: 'F-001',
        practice: 'no_till',
        loggedActions: ['plant'],
      },
      context,
    );
    expect(rejected.code).toBe('REJECTED');
  });
});

describe('sheep F8 grazing rotation wiring', () => {
  test('rotate_pasture checks rest and depletes destination forage', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: [
        {
          id: 'H-SHEEP',
          speciesId: 'sheep',
          head: 20,
          valueCents: 0,
        },
      ],
      paddocks: [
        {
          id: 'PAD-READY',
          acres: 10,
          forageKgHa: 2500,
          restDays: 30,
          fenceOk: true,
          parasiteLoad: 0.1,
        },
      ],
    };
    const rotated = tool('rotate_pasture', state, {
      herdId: 'H-SHEEP',
      toPaddockId: 'PAD-READY',
    });
    expect(rotated.code).toBe('OK');
    const grazed = rotated.state.paddocks?.find(
      (paddock) => paddock.id === 'PAD-READY',
    );
    expect(grazed?.restDays).toBe(0);
    expect(grazed?.forageKgHa).toBeLessThan(2500);

    const notRested = tool('rotate_pasture', state, {
      herdId: 'H-SHEEP',
      toPaddockId: 'PAD-REST',
    });
    expect(notRested.code).toBe('UNKNOWN_ID');
    const shortRested = tool(
      'rotate_pasture',
      {
        ...state,
        paddocks: [
          {
            id: 'PAD-SHORT',
            acres: 10,
            forageKgHa: 2500,
            restDays: 2,
            fenceOk: true,
            parasiteLoad: 0.1,
          },
        ],
      },
      { herdId: 'H-SHEEP', toPaddockId: 'PAD-SHORT' },
    );
    expect(shortRested.code).toBe('PASTURE_REST_REQUIRED');
  });
});

describe('predation N2 control documentation', () => {
  test('description enumerates control ids and the permit rule', () => {
    const description = findTool('manage_predation')?.description ?? '';
    for (const id of [
      'electric_fence',
      'night_penning',
      'guardian_dog',
      'lighting',
      'trap',
    ]) {
      expect(description).toContain(id);
    }
    expect(description).toContain('permit:true');
  });
});

describe('crew CF-10/NEW-1/NEW-2/NEW-3', () => {
  test('payroll clears due sentinels when the balance reaches zero', async () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      labour: {
        workers: [],
        wagesPayableCents: 1000,
        payrollDueDay: 1,
        payrollDueYearIndex: 0,
        payrollOverdueDays: 3,
      },
    };
    const result = tool('pay_payroll', state, { amountCents: 1000 });
    expect(result.code).toBe('OK');
    expect(result.state.labour?.wagesPayableCents).toBe(0);
    expect(result.state.labour?.payrollDueDay).toBeUndefined();
    expect(result.state.labour?.payrollDueYearIndex).toBeUndefined();
    expect(result.state.labour?.payrollOverdueDays).toBe(0);
  });

  test('performance changes chore work quality and descriptions gate fairly', () => {
    const coached = gradeTaskWork({
      skill: 0.79,
      reliability: 0.95,
      supervised: true,
      vague: false,
      performance: 0.98,
    });
    const uncoached = gradeTaskWork({
      skill: 0.79,
      reliability: 0.95,
      supervised: true,
      vague: false,
      performance: 0.5,
    });
    expect(coached).toBe('good');
    expect(uncoached).toBe('fair');
    expect(findTool('assign_task')?.description).toContain(
      'FOREMAN_NOT_AUTHORISED',
    );
    expect(findTool('promote_worker')?.description).toContain('hire_worker');
  });
});

describe('profit lever coverage', () => {
  test('livestock, apiary, dairy, poultry and provisional rates are published', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      livestock: [
        { id: 'H-D', speciesId: 'dairy_cow', head: 5, valueCents: 0 },
        { id: 'H-L', speciesId: 'layer', head: 20, valueCents: 0 },
        { id: 'H-S', speciesId: 'sheep', head: 10, valueCents: 0 },
      ],
      apiary: [
        {
          colony: {
            id: 'COL-1',
            healthPct: 90,
            population: 5000,
            honeyKg: 0,
            miteLevel: 0.1,
          },
          valueCents: 1000,
        } as FarmState['apiary'][number],
      ],
    };
    const levers = visibleProfitOpportunities(state);
    const tools = levers.map((lever) => lever.tool);
    for (const name of [
      'manage_livestock',
      'manage_bees',
      'manage_poultry',
      'send_to_processing',
      'shear_wool',
    ]) {
      expect(tools).toContain(name);
    }
    expect(levers.some((lever) => lever.label.includes('provisional'))).toBe(
      true,
    );
  });
});
