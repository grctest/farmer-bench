/** Numeric-edge regression tests for prompt 57 (degenerate input). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyHarvestCompletion } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { createRun, snapshot } from '../../../src/farmbench/engine/facade.ts';
import { removeHeadAndValue } from '../../../src/farmbench/engine/livestock-value.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const seed = '1';
const bundle = await loadCatalogBundle();

function boundaryIssues(toolName: string, args: Record<string, unknown>) {
  const tool = findTool(toolName);
  if (tool === undefined) throw new Error(`missing tool ${toolName}`);
  const result = validateToolArgs(tool, args);
  return result.ok ? [] : result.issues;
}

describe('degenerate tool arguments fail closed at the schema boundary', () => {
  test('non-finite numbers return VALIDATION_ERROR and leave state unchanged', async () => {
    const run = await createRun({ seed });
    const session = createSession(run);
    const before = snapshot(session.run);
    const envelope = await invokeTool(session, 'buy_livestock', {
      species: 'layer',
      head: Number.NaN,
    });
    expect(envelope.code).toBe('VALIDATION_ERROR');
    expect(envelope.status).toBe('rejected');
    const after = snapshot(session.run);
    expect(after.stateHash).toBe(before.stateHash);
    expect(after.navCents).toBe(before.navCents);
  });

  test('out-of-safe-range integers are rejected with a safe-integer issue', async () => {
    const issues = boundaryIssues('buy_livestock', {
      species: 'layer',
      head: Number.MAX_SAFE_INTEGER + 1,
    });
    expect(issues.some((issue) => issue.path === '/head')).toBe(true);
    expect(
      issues.some((issue) => issue.message === 'must be a safe integer'),
    ).toBe(true);
    const run = await createRun({ seed });
    const session = createSession(run);
    const before = snapshot(session.run);
    const envelope = await invokeTool(session, 'buy_livestock', {
      species: 'layer',
      head: Number.MAX_SAFE_INTEGER + 1,
    });
    expect(envelope.code).toBe('VALIDATION_ERROR');
    expect(snapshot(session.run).stateHash).toBe(before.stateHash);
  });

  test('fractional kilograms are rejected before a handler mutates state', async () => {
    const probes: readonly (readonly [string, Record<string, unknown>])[] = [
      [
        'apply_manure',
        {
          herd_id: 'H-001',
          field_id: 'F-001',
          manure_kg: 0.5,
          application_method: 'surface_broadcast',
        },
      ],
      ['sell_product', { product: 'milk', quantityKg: 1.5 }],
      ['file_acreage_report', { crop: 'corn', acres: 1.5, year: 0 }],
    ];
    for (const [tool, args] of probes) {
      expect(boundaryIssues(tool, args).length).toBeGreaterThan(0);
    }
    const run = await createRun({ seed });
    const session = createSession(run);
    const before = snapshot(session.run);
    const envelope = await invokeTool(session, 'apply_manure', {
      herd_id: 'H-001',
      field_id: 'F-001',
      manure_kg: 0.5,
      application_method: 'surface_broadcast',
    });
    expect(envelope.code).toBe('VALIDATION_ERROR');
    expect(snapshot(session.run).stateHash).toBe(before.stateHash);
  });
});

describe('zero-acre harvest and empty-herd value fail closed', () => {
  test('direct zero-acre harvest completion throws without minting a lot', () => {
    const base = buildStartingState(bundle);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const stand = createCropStand({
      cropId: 'winter_wheat',
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 250,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 80,
      yieldUnit: 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: 600,
        harvestCostCentsPerUnit: 92,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    });
    const { zones: _zones, ...fieldWithoutZones } = field;
    const zeroField = {
      ...fieldWithoutZones,
      acres: 0,
      cropStand: {
        ...stand,
        stage: 'mature' as const,
        gddAccrued: 1000,
        cumulativeQuality: 0.8,
        dailyQuality: 0.8,
        biologicalYieldPerAcre: 80,
      },
    };
    const crop = bundle.crops.crops.find(
      (entry) => entry.id === 'winter_wheat',
    );
    if (crop === undefined) throw new Error('missing winter_wheat');
    const order = {
      id: 'WO-ZERO-1',
      operation: 'harvest' as const,
      fieldId: field.id,
      acres: 0,
      machineId: null,
      operatorId: 'W-owner',
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete' as const,
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 1,
      startedTick: 0,
      lastProgressTick: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'harvest_crop' as const },
    } as never;
    const state = {
      ...base,
      fields: [zeroField, ...base.fields.slice(1)],
      workOrders: [order],
    };
    expect(() =>
      applyHarvestCompletion(
        state,
        order,
        { kind: 'harvest_crop' },
        zeroField,
        0,
        crop,
        base.clock,
        undefined,
        seed,
      ),
    ).toThrow(TypeError);
  });

  test('empty herd cannot remove head or persist positive book value', () => {
    const base = buildStartingState(bundle);
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const emptyHerd = { ...herd, head: 0, valueCents: 48_000 };
    expect(() => removeHeadAndValue(emptyHerd, 1)).toThrow(RangeError);
    expect(removeHeadAndValue(emptyHerd, 0).headRemoved).toBe(0);
    expect(() =>
      assertStateInvariants({ ...base, livestock: [emptyHerd] }),
    ).toThrow(TypeError);
  });
});
