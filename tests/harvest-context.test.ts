import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import {
  ledgerRecordsWeedOrder,
  weedChargeOrderTag,
  weedCompletionCharges,
  withWeedOrderTags,
} from '../src/farmbench/engine/agronomy.ts';
import {
  cropPlanLedgerVariance,
  postingFieldId,
  withPostingFieldId,
} from '../src/farmbench/engine/crop-plan.ts';
import { postLedgerEntry } from '../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  raiseTransplants,
  transplantHealthPopulationFactor,
  transplantWeatherFactor,
  useTransplantBatch,
} from '../src/farmbench/engine/transplants.ts';
import { harvestedYield } from '../src/farmbench/engine/yield.ts';
import { validateToolArgs } from '../src/farmbench/runner/tool-validation.ts';
import {
  exportToolSchemas,
  findTool,
} from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#harvest-context]]
const catalog = await loadCatalogBundle();

describe('harvest context and combine settings schema', () => {
  test('harvest_field declares closed combine-setting args with bounds', () => {
    const entry = exportToolSchemas().find(
      (candidate) => candidate.name === 'harvest_field',
    );
    if (entry === undefined) throw new Error('missing harvest_field schema');
    const tool = findTool('harvest_field');
    if (tool === undefined) throw new Error('missing harvest_field tool');
    expect(tool.inputSchemaGenerated).not.toBe(true);
    expect(entry.inputSchema['additionalProperties']).toBe(false);
    const properties = entry.inputSchema['properties'] as Record<
      string,
      unknown
    >;
    expect(properties['cylinderConcaveMm']).toEqual({
      type: 'number',
      minimum: 0,
      maximum: 30,
    });
    expect(properties['fanRpm']).toEqual({
      type: 'number',
      minimum: 400,
      maximum: 1500,
    });
    expect(properties['groundSpeedKph']).toEqual({
      type: 'number',
      minimum: 2,
      maximum: 12,
    });
    for (const key of [
      'cylinderConcave',
      'rotorSpeed',
      'rotorSpeedRpm',
      'sieveOpeningMm',
      'fan_rpm',
      'headerId',
      'mismatchOverride',
      'frostOverride',
      'forecastMinC',
    ]) {
      expect(Object.keys(properties), key).toContain(key);
    }
  });

  test('combine args validate while unknown keys and out-of-band values fail', () => {
    const tool = findTool('harvest_field');
    if (tool === undefined) throw new Error('missing harvest_field tool');
    expect(
      validateToolArgs(tool, {
        fieldId: 'F-001',
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 6,
        rotorSpeedRpm: 1100,
        sieveOpeningMm: 6,
      }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { fanRpm: 50 }).ok).toBe(false);
    expect(validateToolArgs(tool, { mysteryArg: 1 }).ok).toBe(false);
    expect(validateToolArgs(tool, { maturityAtCut: 0.8 }).ok).toBe(false);
  });

  test('settlement yield consumes the full field-history and crop context', () => {
    const history = [
      { cropId: 'corn', yearIndex: 0 },
      { cropId: 'corn', yearIndex: 1 },
    ];
    expect(harvestedYield(100, 1, 1)).toBe(100);
    expect(
      harvestedYield(100, 1, 1, { fieldHistory: history, cropId: 'corn' }),
    ).toBeCloseTo(90, 6);
    expect(
      harvestedYield(100, 1, 1, {
        fieldHistory: history,
        cropId: 'soybean',
      }),
    ).toBe(100);
  });
});

describe('structured ledger provenance', () => {
  test('crop-plan variance filters on the fieldId tag, not memo substrings', () => {
    const state = buildStartingState(catalog);
    const plan = {
      id: 'PLAN-1',
      fieldId: 'F-001',
      cropId: 'corn',
      yearIndex: state.clock.yearIndex,
      plannedAcres: 10,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 1000,
      fertilizerCostCentsPerAcre: 2000,
      chemicalCostCentsPerAcre: 500,
      expectedPriceCentsPerBu: 500,
    };
    const before = state.ledger.postings.length;
    const ledger = postLedgerEntry(
      state.ledger,
      state.clock,
      'Cost mentioning F-001 in prose only',
      [
        {
          accountId: 'seed',
          direction: 'debit' as const,
          amountCents: 10_000,
        },
        {
          accountId: 'cash',
          direction: 'credit' as const,
          amountCents: 10_000,
        },
      ],
    );
    const taggedWrong = withPostingFieldId(ledger, before, 'F-002');
    expect(postingFieldId(taggedWrong.postings[before] as never)).toBe('F-002');
    const wrongField = cropPlanLedgerVariance(plan, {
      ...state,
      ledger: taggedWrong,
    });
    expect(wrongField.realizedCostCents).toBe(0);
    const rightField = cropPlanLedgerVariance(plan, {
      ...state,
      ledger: withPostingFieldId(ledger, before, 'F-001'),
    });
    expect(rightField.realizedCostCents).toBe(10_000);
  });

  test('weed charges dedupe on a dedicated order-id marker', () => {
    const state = buildStartingState(catalog);
    const order = {
      id: 'WO-WEED-STRUCT',
      operation: 'weed',
      fieldId: 'F-001',
      acres: 10,
      machineId: 'M-HOE',
      configuredAttachmentId: 'row_hoe',
      status: 'complete',
      lastProgressTick: state.clock.ticks,
      effectData: undefined,
    } as unknown as WorkOrderState;
    const withOrder = {
      ...state,
      workOrders: [order],
      ledger: { ...state.ledger, postings: [] },
    } as unknown as FarmState;
    const charges = weedCompletionCharges(withOrder, state.clock);
    expect(charges.map((charge) => charge.orderId)).toEqual([order.id]);
    expect(weedChargeOrderTag(order.id)).toBe(`weed-pass-order:${order.id}`);
    const posted = postLedgerEntry(
      withOrder.ledger,
      state.clock,
      'Weed control',
      [
        {
          accountId: 'crop_protection',
          direction: 'debit' as const,
          amountCents: 100,
        },
        {
          accountId: 'cash',
          direction: 'credit' as const,
          amountCents: 100,
        },
      ],
    );
    const tagged = withWeedOrderTags(posted, 0, [order.id]);
    expect(ledgerRecordsWeedOrder(tagged, order.id)).toBe(true);
    expect(
      weedCompletionCharges({ ...withOrder, ledger: tagged }, state.clock),
    ).toEqual([]);
  });
});

describe('transplant health provenance', () => {
  test('healthPct persists on the batch and scales establishment/population', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              protectedStructure: {
                kind: 'nursery' as const,
                installedYearIndex: base.clock.yearIndex,
                installedDay: base.clock.day,
              },
            }
          : candidate,
      ),
    };
    const raised = raiseTransplants(
      state,
      field.id,
      'pumpkin',
      10,
      state.clock,
      50,
    );
    if (!raised.ok || raised.batch === undefined) {
      throw new Error('raise failed');
    }
    expect(raised.batch.healthPct).toBe(50);
    expect(transplantHealthPopulationFactor(raised.batch)).toBeCloseTo(0.5, 6);
    const readyClock = {
      ...state.clock,
      yearIndex: raised.batch.readyYearIndex,
      day: raised.batch.readyDay,
    };
    const used = useTransplantBatch(
      raised.state,
      field.id,
      raised.batch.id,
      readyClock,
    );
    if (!used.ok) throw new Error('use failed');
    const usedField = used.state.fields.find(
      (candidate) => candidate.id === field.id,
    );
    const weatherFactor = transplantWeatherFactor(
      'farmbench',
      readyClock.day,
      readyClock.yearIndex,
    );
    expect(usedField?.transplantHealthPct).toBeCloseTo(50 * weatherFactor, 6);
    const expected = Math.round(0.02 * 10_000 * 0.5 * weatherFactor) / 10_000;
    expect(usedField?.transplantBonusPct).toBeCloseTo(expected, 6);
    expect(
      raiseTransplants(state, field.id, 'pumpkin', 10, state.clock, 140).ok,
    ).toBe(false);
  });
});
