/** Targeted regressions for the soil-erosion-runoff environmental audit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyCommunityComplaintEvents,
  COMPLAINT_RESPONSE_COOLDOWN_DAYS,
} from '../../../src/farmbench/engine/community.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { applyMachineLayUp } from '../../../src/farmbench/engine/machinery-system.ts';
import {
  erosionLossKgHaPerYear,
  runoffForField,
} from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { TILLAGE_POLICIES } from '../../../src/farmbench/engine/tillage-policy.ts';
import { soilMemoryYieldFactor } from '../../../src/farmbench/engine/yield.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#soil-erosion-runoff-readiness]]
const catalog = await loadCatalogBundle();
const SEED = '1';

async function seedRun(): Promise<FarmState> {
  const run = await createRun({ seed: SEED });
  return run.state;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function fieldWithRunoff(state: FarmState, rainMm: number): FarmState {
  return {
    ...state,
    fields: state.fields.map((field, index) =>
      index === 0
        ? {
            ...field,
            rainMmLast24h: rainMm,
            soil: {
              ...field.soil,
              phosphorusKgHa: 38,
              potassiumKgHa: 200,
            },
          }
        : field,
    ),
  } as FarmState;
}

describe('soil erosion and runoff readiness fixes', () => {
  test('bare opening fields expose slope, cover and rain-driven runoff', async () => {
    const state = await seedRun();
    const field = fieldWithRunoff(state, 20).fields[0];
    if (field === undefined) throw new Error('missing opening field');
    const runoff = runoffForField({
      field,
      precipMm: field.rainMmLast24h ?? 0,
    });
    expect(runoff.phosphorusKgHa + runoff.potassiumKgHa).toBeGreaterThan(0);

    const status = invoke('get_erosion_status', state, { fieldId: 'F-001' });
    expect(status.code).toBe('OK');
    expect(status.data['slopePct']).toBe(3);
    expect(
      status.data['projection'] as { phosphorusLossKgHa: number },
    ).toBeDefined();
  });

  test('get_field_status publishes erosion exposure and its enabling read', async () => {
    const state = await seedRun();
    const result = invoke('get_field_status', state, {
      field_id: 'F-001',
      include_zones: false,
    });
    expect(result.code).toBe('OK');
    const row = (result.data as { fields?: readonly Record<string, unknown>[] })
      .fields?.[0];
    expect(row?.['slopePct']).toBe(3);
    expect(typeof row?.['coverPct']).toBe('number');
    expect(row?.['runoffPKgHa']).toBeDefined();
    expect(row?.['runoffKKgHa']).toBeDefined();
  });

  test('get_soil_report accepts the fieldId named by get_erosion_status', async () => {
    const state = await seedRun();
    const result = invoke('get_soil_report', state, { fieldId: 'F-001' });
    expect(result.code).toBe('OK');
  });

  test('answer a complaint with complaintId alone and suppress same-kind refiling', async () => {
    const base = fieldWithRunoff(await seedRun(), 20);
    const night = { ...base.clock, phase: 'night' as const };
    const first = applyCommunityComplaintEvents(base, night);
    const notice = first.notices?.find(
      (candidate) => candidate.code === 'COMPLAINT_RUNOFF',
    );
    expect(notice).toBeDefined();
    if (notice === undefined) return;

    const answered = invoke('respond_to_complaint', first, {
      complaintId: notice.id,
    });
    expect(answered.code).toBe('OK');

    let next = answered.state;
    for (
      let offset = 1;
      offset <= COMPLAINT_RESPONSE_COOLDOWN_DAYS;
      offset += 1
    ) {
      const later = {
        ...night,
        day: night.day + offset,
        ticks: night.ticks + offset * 4,
      };
      next = applyCommunityComplaintEvents(next, later);
      expect(
        next.notices?.some(
          (candidate) =>
            candidate.code === 'COMPLAINT_RUNOFF' &&
            candidate.day === later.day,
        ),
      ).toBe(false);
    }
  });

  test('a paused order protects its bound machine from automatic lay-up', async () => {
    const state = await seedRun();
    const machine = state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing opening machine');
    const paused: FarmState = {
      ...state,
      workOrders: [
        {
          ...(state.workOrders[0] ?? {
            id: 'WO-PAUSED',
            operation: 'till',
            status: 'queued',
          }),
          id: 'WO-PAUSED',
          operation: 'till',
          status: 'paused_operator',
          machineId: machine.machineId,
          operatorId: 'W-owner',
        } as FarmState['workOrders'][number],
      ],
    };
    const result = applyMachineLayUp(paused, state.clock, {
      machineId: machine.machineId,
      structureId: 'machine_shed',
    });
    expect(result.code).toBe('MACHINE_BUSY');
  });

  test('tillage choice and soil loss change erosion and yield terms', () => {
    const bare = erosionLossKgHaPerYear({
      slopePct: 3,
      annualRainMm: 805,
      coverPct: 0.05,
      residueKgHa: 0,
    });
    const conventional = bare * TILLAGE_POLICIES.conventional.erosionMultiplier;
    const noTill = bare * TILLAGE_POLICIES.no_till.erosionMultiplier;
    expect(noTill).toBeLessThan(conventional);

    const conserved = soilMemoryYieldFactor({
      erosionLossKgHa: noTill,
      soilLostKgHa: 180,
    });
    const eroded = soilMemoryYieldFactor({
      erosionLossKgHa: conventional,
      soilLostKgHa: 1_172,
    });
    expect(eroded).toBeLessThan(conserved);
  });
});
