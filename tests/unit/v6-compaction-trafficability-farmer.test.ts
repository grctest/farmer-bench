/** Agent-readiness v6: compaction-and-trafficability farmer regressions (CT-01..CT-15, CT-04a). */
// @lat: [[weather#Weather and climate#Work windows]]
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { advanceDrainageNight } from '../../src/farmbench/engine/automation.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import { fieldTrafficabilityReason } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { plantAvailableWaterFraction } from '../../src/farmbench/engine/soil.ts';
import {
  compactionSettlementUplift,
  soilGradingQualityFactor,
} from '../../src/farmbench/engine/soil-grading.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  DEFAULT_TILE_SYSTEM,
  type FieldDrainage,
  fieldTrafficableForWork,
} from '../../src/farmbench/engine/tile-drainage.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { createPlantingWorkOrder } from '../../src/farmbench/tools/registry-work-order-planting.ts';
import { createOperationWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();

function drainage(extra: Partial<FieldDrainage> = {}): FieldDrainage {
  return {
    acres: 40,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0.12,
    waterwayFraction: 0.075,
    tileCondition: 1,
    ...extra,
  };
}

function reopenedState(base: FarmState): { state: FarmState; fieldId: string } {
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const soil = {
    ...field.soil,
    temperatureC: 15,
    waterMm:
      field.soil.wiltingPointMm +
      0.97 * (field.soil.fieldCapacityMm - field.soil.wiltingPointMm),
  };
  const state = {
    ...base,
    fields: [
      {
        ...field,
        trafficable: true,
        tillageSystem: 'conventional' as const,
        soil,
        drainage: drainage({ acres: field.acres, outletControl: 'free' }),
      },
      ...base.fields.slice(1),
    ],
  } as FarmState;
  return { state, fieldId: field.id };
}

function saturatedState(base: FarmState): {
  state: FarmState;
  fieldId: string;
} {
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const state = {
    ...base,
    fields: [
      {
        ...field,
        trafficable: false,
        soil: {
          ...field.soil,
          temperatureC: 15,
          waterMm: field.soil.fieldCapacityMm,
        },
      },
      ...base.fields.slice(1),
    ],
  } as FarmState;
  return { state, fieldId: field.id };
}

describe('CT-04a tile design pricing', () => {
  test('higher design coefficient costs proportionally more', async () => {
    const run = await createRun({ seed: 'v6-ct04a' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const baseCost = Math.round(
      field.acres * DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
    );
    const result = await invokeTool(session, 'install_tile', {
      fieldId: field.id,
      drainageCoefficientMmPerDay: 24,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { costCents: number }).costCents).toBe(baseCost * 2);

    const invalidRun = await createRun({ seed: 'v6-ct04a-bad' });
    const invalidSession = createSession(invalidRun);
    const invalid = await invokeTool(invalidSession, 'install_tile', {
      fieldId: field.id,
      drainageCoefficientMmPerDay: 51,
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });
});

describe('CT-04 / CT-10 tile-reopened trafficability reaches plant and till', () => {
  test('plant_field accepts a field a tile has reopened', () => {
    const base = buildStartingState(catalog);
    const { state, fieldId } = reopenedState(base);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const seedUnits = Math.ceil(33_500 * field.acres);
    const withSeed = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-SEED-CORN-V6-CT04',
          productId: 'seed-corn',
          quantity: seedUnits * 2,
          unit: 'seeds',
          valueCents: 100_000,
        },
      ],
    } as FarmState;
    const result = createPlantingWorkOrder(
      withSeed,
      { fieldId, cropId: 'corn', seedUnits, frostOverride: true },
      { catalog, seed: 'v6-ct04' },
    );
    expect(result.code).not.toBe('FIELD_NOT_TRAFFICABLE');
    expect(['OK', 'QUEUED']).toContain(result.code);
  });

  test('start_work_order operation=till accepts a field a tile has reopened', () => {
    const { state, fieldId } = reopenedState(buildStartingState(catalog));
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createOperationWorkOrder(
      state,
      'till',
      { fieldId, acres: field.acres },
      { kind: 'till_soil', depthCm: 10, passes: 1 } as const,
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
  });
});

describe('CT-02 trafficOverride requires low-ground-pressure equipment', () => {
  test('a standard fleet is refused with an enabling hint and the flag ignored', async () => {
    const base = buildStartingState(catalog);
    const { state, fieldId } = saturatedState(base);
    const run = await createRun({ seed: 'v6-ct02' });
    const session = createSession({ ...run, state });
    const denied = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId,
      trafficOverride: true,
    });
    expect(denied.code).toBe('PRECONDITION_FAILED');
    const data = denied.data as {
      code?: string;
      enablingTool?: string;
      ignoredArgs?: string[];
    };
    expect(data.code).toBe('TRAFFIC_OVERRIDE_NOT_EQUIPPED');
    expect(data.enablingTool).toBe('configure_machine');
    expect(data.ignoredArgs).toContain('trafficOverride');

    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      tyrePressureKpa: 60,
    });
    expect(configured.code).toBe('OK');
    const allowed = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId,
      machineId: 'row_crop_tractor_150',
      trafficOverride: true,
    });
    expect(['OK', 'QUEUED']).toContain(allowed.code);
  });
});

describe('CT-03 spray_field honours trafficOverride', () => {
  test('the flag threads into the spray window gate', async () => {
    const base = buildStartingState(catalog);
    const { state, fieldId } = saturatedState(base);
    const run = await createRun({ seed: 'v6-ct03' });
    const session = createSession({ ...run, state });
    const refused = await invokeTool(session, 'spray_field', {
      fieldId,
      productId: 'herbicide-broadleaf',
      rate_l_ac: 1,
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');

    const configured = await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      tyrePressureKpa: 60,
    });
    expect(configured.code).toBe('OK');
    const forced = await invokeTool(session, 'spray_field', {
      fieldId,
      productId: 'herbicide-broadleaf',
      rate_l_ac: 1,
      trafficOverride: true,
    });
    const data = forced.data as { code?: string; reason?: string } | null;
    expect(data?.reason).not.toBe('TRAFFICABILITY');
    expect(data?.code).not.toBe('WORK_WINDOW_CLOSED');
  });
});

describe('CT-05 trafficability reason agrees with tile re-opening', () => {
  test('a tile-reopened field reports reason trafficable', () => {
    const { state, fieldId } = reopenedState(buildStartingState(catalog));
    const field = state.fields.find((candidate) => candidate.id === fieldId);
    if (field === undefined) throw new Error('missing field');
    expect(fieldTrafficableForWork(field, state.clock.day)).toBe(true);
    expect(fieldTrafficabilityReason(state, field)).toBe('trafficable');
  });

  test('an untied saturated field stays saturated', () => {
    const base = buildStartingState(catalog);
    const { state, fieldId } = saturatedState(base);
    const field = state.fields.find((candidate) => candidate.id === fieldId);
    if (field === undefined) throw new Error('missing field');
    expect(fieldTrafficabilityReason(state, field)).toBe('saturated');
  });
});

describe('CT-06 field microclimate publishes the harvest window', () => {
  test('workWindow includes harvest alongside spray and outdoor', async () => {
    const run = await createRun({ seed: 'v6-ct06' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_field_microclimate', {});
    const rows = (
      result.data as {
        microclimates: {
          workWindow: {
            spray?: { status?: string };
            harvest?: { status?: string; code?: string };
            outdoor?: { status?: string };
          };
        }[];
      }
    ).microclimates;
    const row = rows[0];
    expect(row?.workWindow.harvest?.status).toBeDefined();
    expect(
      ['open', 'closed', 'marginal'].includes(
        row?.workWindow.harvest?.status ?? '',
      ),
    ).toBe(true);
    expect(row?.workWindow.spray?.status).toBeDefined();
    expect(row?.workWindow.outdoor?.status).toBeDefined();
  });
});

describe('CT-08 tile condition decay persists', () => {
  test('day-1 maintenance does not silently restore decayed condition', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...base,
      fields: [
        { ...field, drainage: drainage({ acres: field.acres }) },
        ...base.fields.slice(1),
      ],
    } as FarmState;
    const clock = {
      yearIndex: 0,
      day: 1,
      phase: 'night' as const,
      ticks: 3,
    };
    const next = advanceDrainageNight(state, clock, 'v6-ct08');
    const tileCondition = next.fields[0]?.drainage?.tileCondition ?? 1;
    expect(tileCondition).toBeLessThan(1);
  });
});

describe('CT-09 missing-field error codes are consistent', () => {
  test('install_tile, repair_tile and manage_water_ops return UNKNOWN_FIELD', async () => {
    const run = await createRun({ seed: 'v6-ct09' });
    const session = createSession(run);
    expect(
      (await invokeTool(session, 'install_tile', { fieldId: 'F-MISSING' }))
        .code,
    ).toBe('UNKNOWN_FIELD');
    expect(
      (await invokeTool(session, 'repair_tile', { fieldId: 'F-MISSING' })).code,
    ).toBe('UNKNOWN_FIELD');
    expect(
      (
        await invokeTool(session, 'manage_water_ops', {
          action: 'outlet',
          fieldId: 'F-MISSING',
          mode: 'free',
        })
      ).code,
    ).toBe('UNKNOWN_FIELD');
    expect(
      (await invokeTool(session, 'repair_tile', { fieldId: 'F-001' })).code,
    ).toBe('NOT_FOUND');
  });
});

describe('CT-11 / CT-12 tillage policy recording and readout', () => {
  test('set_tillage_system records the change day and get_field_status publishes it', async () => {
    const run = await createRun({ seed: 'v6-ct11' });
    const session = createSession(run);
    const first = await invokeTool(session, 'set_tillage_system', {
      fieldId: 'F-001',
      system: 'reduced',
    });
    expect(first.code).toBe('OK');
    const second = await invokeTool(session, 'set_tillage_system', {
      fieldId: 'F-001',
      system: 'no_till',
    });
    expect(second.code).toBe('OK');
    const data = second.data as {
      previousSystem?: string | null;
      changed?: boolean;
      changedDay?: number;
    };
    expect(data.previousSystem).toBe('reduced');
    expect(data.changed).toBe(true);
    expect(data.changedDay).toBe(session.run.state.clock.day);

    const status = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    const row = (status.data as { fields: { tillageSystem?: string | null }[] })
      .fields[0];
    expect(row?.tillageSystem).toBe('no_till');
  });
});

describe('CT-13 compaction settlement uplift is published', () => {
  test('get_field_status discloses the wet uplift used at harvest', async () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          compaction: 0.3,
          soil: {
            ...field.soil,
            waterMm:
              field.soil.wiltingPointMm +
              0.9 * (field.soil.fieldCapacityMm - field.soil.wiltingPointMm),
          },
        },
        ...base.fields.slice(1),
      ],
    } as FarmState;
    const expected = compactionSettlementUplift({
      compaction: 0.3,
      waterFilledPoreSpace: plantAvailableWaterFraction(
        state.fields[0]?.soil as never,
      ),
      saturation: state.fields[0]?.soil.saturation,
    });
    expect(expected).toBeGreaterThan(0);
    const run = await createRun({ seed: 'v6-ct13' });
    const session = createSession({ ...run, state });
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: field.id,
    });
    const row = (
      status.data as {
        fields: {
          compaction?: number;
          compactionSettlementUplift?: number;
        }[];
      }
    ).fields[0];
    expect(row?.compaction).toBe(0.3);
    expect(row?.compactionSettlementUplift).toBeCloseTo(expected, 6);
  });
});

describe('CT-14 work-window read reports the seam state', () => {
  test('manage_work_windows action=read publishes enabled', async () => {
    const run = await createRun({ seed: 'v6-ct14' });
    const session = createSession(run);
    const read = await invokeTool(session, 'manage_work_windows', {
      action: 'read',
    });
    expect(read.code).toBe('OK');
    expect((read.data as { enabled?: boolean }).enabled).toBe(true);
    const enable = await invokeTool(session, 'manage_work_windows', {
      action: 'enable',
    });
    expect(enable.code).toBe('OK');
  });
});

describe('CT-15 annual maintenance settles through the affordability path', () => {
  test('a cash-short farm accrues the charge instead of going negative', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const cashBalance = accountBalanceCents(base.ledger, 'cash');
    const drainTo = Math.max(0, cashBalance - 100);
    const cashDrained = postLedgerEntry(
      base.ledger,
      base.clock,
      'drain cash for test',
      [
        {
          accountId: 'utilities',
          direction: 'debit',
          amountCents: drainTo,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: drainTo,
        },
      ],
    );
    const state = {
      ...base,
      ledger: cashDrained,
      finance: {
        ...base.finance,
        cashCents: Math.max(0, accountBalanceCents(cashDrained, 'cash')),
      },
      fields: [
        { ...field, drainage: drainage({ acres: field.acres }) },
        ...base.fields.slice(1),
      ],
    } as FarmState;
    const clock = {
      yearIndex: 0,
      day: 1,
      phase: 'night' as const,
      ticks: 3,
    };
    const next = advanceDrainageNight(state, clock, 'v6-ct15');
    expect(next.finance.cashCents).toBeGreaterThanOrEqual(0);
    expect(
      accountBalanceCents(next.ledger, 'accounts_payable'),
    ).toBeGreaterThan(0);
    expect(
      next.ledger.postings.some(
        (posting) => posting.memo === 'Drainage annual maintenance',
      ),
    ).toBe(true);
  });
});

describe('CT-13 soil grading factor still matches the published uplift', () => {
  test('soilGradingQualityFactor uses compactionSettlementUplift', () => {
    const uplift = compactionSettlementUplift({
      compaction: 0.3,
      waterFilledPoreSpace: 0.9,
    });
    expect(uplift).toBeGreaterThan(0);
    const factor = soilGradingQualityFactor({
      soilClass: 'A',
      compaction: 0.3,
      waterFilledPoreSpace: 0.9,
      saturation: 0.9,
    });
    const manual = 0.97 * Math.max(0.75, 1 - Math.min(1, 0.3 + uplift) * 0.6);
    expect(factor).toBeCloseTo(manual, 6);
  });
});
