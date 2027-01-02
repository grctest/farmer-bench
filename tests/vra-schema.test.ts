/** VRA guidance schema and lime/non-lime variable-rate regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { createRun } from '../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import { createSoilTestRecord } from '../src/farmbench/engine/soil-test.ts';
import {
  applyVariableRateZoneRatesToField,
  limeRecommendationTonsPerAcre,
} from '../src/farmbench/engine/soil-variable-rate.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../src/farmbench/runner/tool-validation.ts';
import { fallbackArgKeysFor } from '../src/farmbench/tools/input-schema-fallbacks.ts';
import { variableRateApply } from '../src/farmbench/tools/registry/observability-variable-rate.ts';
import {
  exportToolSchemas,
  findTool,
} from '../src/farmbench/tools/registry.ts';
import {
  createLimeVraWorkOrders,
  LIME_VRA_TARGET_PH,
} from '../src/farmbench/tools/registry-work-order-lime.ts';

// @lat: [[unit-root#Top-level tests#vra-schema]]
const GUIDANCE_TOOL = 'get_corn_mrtn_n_rate_band';
const ALIASES = ['previousCropId', 'previous_crop', 'fieldId', 'field_id'];

/** State with two small zoned fields carrying distinct soil pH values. */
function zonedState(): FarmState {
  const state = buildStartingState(catalogForTests);
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const firstAcres = 0.05;
  const secondAcres = 0.05;
  const zoned = {
    ...field,
    zones: [
      { id: 'Z-01', acres: firstAcres },
      { id: 'Z-02', acres: secondAcres },
    ],
    managementZones: [
      { id: 'Z-01', acres: firstAcres, ph: 5.2 },
      { id: 'Z-02', acres: secondAcres, ph: 6.1 },
    ],
  };
  return {
    ...state,
    fields: [zoned, ...state.fields.slice(1)],
    inventory: [
      ...state.inventory,
      {
        id: 'L-VRA-LIME',
        productId: 'lime',
        quantity: 100,
        unit: 't',
        valueCents: 100_000,
      },
    ],
    machinery: {
      ...state.machinery,
      machines: [
        ...state.machinery.machines,
        {
          machineId: 'M-VRA-SPREADER',
          equipmentId: 'lime_capable_spreader',
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          fullConditionValueCents: 2_400_000,
          resaleValueCents: 2_400_000,
          winterDiesel: true,
          configure: { installedOptions: ['lime_spreader_kit'] },
        } as never,
      ],
    },
  };
}

/** Catalog loaded once for direct tool-context tests. */
const catalogForTests = await loadCatalogBundle();

describe('VRA guidance input schema', () => {
  test('publishes a declared schema and fallback keys for both alias pairs', () => {
    const entry = exportToolSchemas().find(
      (candidate) => candidate.name === GUIDANCE_TOOL,
    );
    if (entry === undefined) throw new Error('missing guidance tool schema');
    const tool = findTool(GUIDANCE_TOOL);
    expect(tool?.inputSchemaGenerated).not.toBe(true);
    const properties = (entry.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    for (const alias of ALIASES) {
      expect(Object.keys(properties), alias).toContain(alias);
      expect(properties[alias]).toMatchObject({
        type: 'string',
        maxLength: 65_536,
      });
      expect(fallbackArgKeysFor(GUIDANCE_TOOL), alias).toContain(alias);
    }
    expect(entry.inputSchema['additionalProperties']).toBe(false);
  });

  test('apply_lime publishes and requires its field and rate aliases', () => {
    const entry = exportToolSchemas().find(
      (candidate) => candidate.name === 'apply_lime',
    );
    const tool = findTool('apply_lime');
    if (entry === undefined || tool === undefined) {
      throw new Error('missing apply_lime schema');
    }
    const properties = (entry.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    for (const key of [
      'fieldId',
      'field_id',
      'tonsPerAcre',
      'rateTonsPerAcre',
      'rate_t_ac',
      'tons_per_acre',
      'spreaderId',
      'zoneId',
      'zones',
    ]) {
      expect(Object.keys(properties), key).toContain(key);
    }
    expect(
      validateToolArgs(tool, { fieldId: 'F-001', tonsPerAcre: 1 }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { fieldId: 'F-001' }).ok).toBe(false);
  });

  test('rejects undeclared keys while accepting either spelling', async () => {
    const tool = findTool(GUIDANCE_TOOL);
    if (tool === undefined) throw new Error('missing guidance tool');
    const snake = validateToolArgs(tool, { previous_crop: 'soybean' });
    const camel = validateToolArgs(tool, { previousCropId: 'soybean' });
    const unknown = validateToolArgs(tool, {
      previous_crop: 'soybean',
      notAnArgument: true,
    });
    expect(snake.ok).toBe(true);
    expect(camel.ok).toBe(true);
    expect(unknown.ok).toBe(false);
  });

  test('both alias pairs reach the handler with identical guidance', async () => {
    const session = createSession(
      await createRun({ seed: 'vra-guidance-schema-test' }),
    );
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing field id');
    const withoutField = await invokeTool(session, GUIDANCE_TOOL, {
      previous_crop: 'soybean',
    });
    const withCamelCrop = await invokeTool(session, GUIDANCE_TOOL, {
      previousCropId: 'soybean',
    });
    expect(withoutField.code).toBe('OK');
    expect(withCamelCrop.code).toBe('OK');
    expect(withCamelCrop.data).toEqual(withoutField.data);

    const withSnakeField = await invokeTool(session, GUIDANCE_TOOL, {
      previous_crop: 'soybean',
      field_id: fieldId,
    });
    const withCamelField = await invokeTool(session, GUIDANCE_TOOL, {
      previousCropId: 'soybean',
      fieldId,
    });
    expect(withSnakeField.code).toBe('OK');
    expect(withCamelField.code).toBe('OK');
    expect(withCamelField.data).toEqual(withSnakeField.data);
  });
});

describe('VRA rate application', () => {
  test('persists non-lime zone rates and redirects lime to its enabling tool', () => {
    const state = zonedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const applied = applyVariableRateZoneRatesToField(
      field,
      'fertilizer-p2o5',
      [
        { zoneId: 'Z-01', ratePerAcre: 40 },
        { zoneId: 'Z-02', ratePerAcre: 25 },
      ],
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new Error('non-lime VRA rates were refused');
    expect(applied.field.prescriptions).toMatchObject([
      { zoneId: 'Z-01', productId: 'fertilizer-p2o5', ratePerAcre: 40 },
      { zoneId: 'Z-02', productId: 'fertilizer-p2o5', ratePerAcre: 25 },
    ]);
    expect(applied.field.zones?.map((zone) => zone.id)).toEqual([
      'Z-01',
      'Z-02',
    ]);
    const lime = applyVariableRateZoneRatesToField(field, 'lime', [
      { zoneId: 'Z-01', ratePerAcre: 2 },
    ]);
    expect(lime).toMatchObject({
      ok: false,
      code: 'UNSUPPORTED_PRODUCT',
      enablingTool: 'apply_lime',
    });
  });

  test('lime VRA emits one priced order per zone from state-derived rates', () => {
    const state = zonedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = createLimeVraWorkOrders(
      state,
      {
        field_id: field.id,
        zoneIds: ['Z-01', 'Z-02'],
        tonsPerAcre: 9,
      },
      { catalog: catalogForTests },
    );
    const data = result.data as {
      orders: readonly {
        readonly ok: boolean;
        readonly zoneId: string;
        readonly tonsPerAcre: number;
      }[];
      summary: { ok: number; failed: number };
    };
    expect(data.summary).toMatchObject({ ok: 1, failed: 1 });
    expect(data.orders.map((order) => order.zoneId)).toEqual(['Z-01', 'Z-02']);
    expect(data.orders[0]?.tonsPerAcre).toBe(
      limeRecommendationTonsPerAcre({
        ph: 5.2,
        targetPh: LIME_VRA_TARGET_PH,
      }),
    );
    expect(data.orders[0]?.tonsPerAcre).not.toBe(9);
    // Z-02 is already inside the sufficiency band, so its booking is refused.
    expect(data.orders[1]).toMatchObject({
      ok: false,
      code: 'LIME_AGRONOMIC_WINDOW_CLOSED',
    });
    const limeOrders = result.state.workOrders.filter(
      (order) => order.effectData?.kind === 'lime_soil',
    );
    expect(limeOrders).toHaveLength(1);
  });

  test('lime VRA waits for pending precision-grid soil results', () => {
    const state = zonedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const pendingTest = createSoilTestRecord({
      id: 'ST-PENDING-VRA',
      fieldId: field.id,
      acres: field.acres,
      soil: field.soil,
      clock: state.clock,
      seed: 'pending-lime-vra',
      samplingMode: 'precision_grid',
      widthM: field.widthM,
      lengthM: field.lengthM,
    });
    const pendingState: FarmState = {
      ...state,
      fields: [
        { ...field, soilTests: [pendingTest] },
        ...state.fields.slice(1),
      ],
    };
    const result = createLimeVraWorkOrders(
      pendingState,
      { fieldId: field.id, zoneIds: ['Z-01'] },
      { catalog: catalogForTests },
    );
    const orders = (result.data as { orders: readonly unknown[] }).orders;
    expect(orders[0]).toMatchObject({
      ok: false,
      code: 'SOIL_TEST_PENDING',
      enablingTool: 'get_soil_status',
    });
    expect(result.state.workOrders).toEqual(pendingState.workOrders);
  });

  test('variable_rate_apply routes lime zones to priced work orders', () => {
    const state = zonedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const result = variableRateApply.tool.invoke(
      state,
      {
        fieldId: field.id,
        zoneRates: [{ zoneId: 'Z-01', productId: 'lime', ratePerAcre: 9 }],
      },
      { catalog: catalogForTests },
    );
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      results: [{ ok: true, zoneId: 'Z-01' }],
      summary: { ok: 1, failed: 0 },
    });
    expect(
      result.state.workOrders.some(
        (order) => order.effectData?.kind === 'lime_soil',
      ),
    ).toBe(true);
  });

  test('lime VRA surfaces the enabling tool without a kitted spreader', () => {
    const state = zonedState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const withoutSpreader: FarmState = {
      ...state,
      machinery: {
        ...state.machinery,
        machines: state.machinery.machines.filter(
          (machine) => machine.equipmentId !== 'lime_capable_spreader',
        ),
      },
    };
    const result = createLimeVraWorkOrders(
      withoutSpreader,
      { fieldId: field.id, zoneIds: ['Z-01'] },
      { catalog: catalogForTests },
    );
    const orders = (result.data as { orders: readonly unknown[] }).orders;
    expect(orders[0]).toMatchObject({
      code: 'LIME_SPREADER_REQUIRED',
      enablingTool: 'buy_machine',
    });
    expect(result.state.workOrders).toEqual(withoutSpreader.workOrders);
  });
});
