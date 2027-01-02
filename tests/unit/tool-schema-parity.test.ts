import { describe, expect, test } from 'bun:test';
import { sharedAjv } from '../../src/farmbench/catalog/validate.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { IGNORED_SALE_PRICE_ARGS } from '../../src/farmbench/engine/markets.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import {
  ALL_TOOL_ARG_KEYS,
  COMMON_TOOL_ARG_KEYS,
  ENV_TOOL_NAME_ALIASES,
  fallbackArgKeysFor,
  PRICE_ARGS_USED_BY_TOOL,
  REJECTED_PRICE_ARG_KEYS,
  toolArgSchema,
} from '../../src/farmbench/tools/input-schema-fallbacks.ts';
import { PRODUCT_PRICE_ARGS } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import { FINISHED_GOOD_PRICE_ARGS } from '../../src/farmbench/tools/registry/markets.ts';
import {
  exportToolSchemas,
  findTool,
  listTools,
} from '../../src/farmbench/tools/registry.ts';
import { TOOL_ARG_ALIASES } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#tool-schema-parity]]
const generated = listTools().filter(
  (tool) => tool.inputSchemaGenerated === true,
);
const providerSchemas = new Map(
  exportToolSchemas().map((entry) => [entry.name, entry] as const),
);

/**
 * True when the surface carries `key` under either spelling. The provider
 * projection collapses an alias pair to one canonical spelling, so a parity
 * check must ask about the concept, not one spelling.
 */
function hasArg(
  keys: readonly string[] | Record<string, unknown>,
  key: string,
): boolean {
  const has = Array.isArray(keys)
    ? (candidate: string) => keys.includes(candidate)
    : (candidate: string) => Object.hasOwn(keys, candidate);
  if (has(key)) return true;
  const camel = TOOL_ARG_ALIASES[key];
  if (camel !== undefined && has(camel)) return true;
  return Object.entries(TOOL_ARG_ALIASES).some(
    ([snake, camel]) => camel === key && has(snake),
  );
}

const HANDLER_ARGS: Readonly<Record<string, readonly string[]>> = {
  sign_specialty_contract: ['programme_id', 'programme', 'program', 'action'],
  file_specialty_document: ['document', 'doc', 'documentId', 'contract_id'],
  sample_lot: ['programmeId'],
  get_specialty_terms: ['programme_id', 'programme'],
  record_isolation: [
    'distanceM',
    'distance',
    'fieldId',
    'field_id',
    'lotId',
    'lot_id',
  ],
  enroll_ecosystem_market: ['programId', 'practice', 'acres'],
  enroll_ecosystem_market_season: ['programId', 'practice', 'acres'],
  verify_ecosystem_credits: ['practice'],
  apply_grant: ['programId', 'acres'],
  close_program_documents: ['programId'],
  file_acreage_report: ['programId', 'acres'],
  get_fsa_payment: ['programId'],
  appeal_contract_default: [
    'evidence',
    'evidenceType',
    'notes',
    'reason',
    'buyer',
    'buyerId',
  ],
  haul_load: ['bushels', 'dest'],
  schedule_delivery: ['bushels', 'dest'],
  get_elevator_matrix: ['bushels', 'quantityBu', 'dest'],
  settle_elevator: ['inspect', 'quantityBu', 'dest', 'enforceDelivery'],
  sell_spot: ['enforceDelivery', 'dest'],
  manage_storage: ['bushels'],
  place_limit_order: ['priceCents'],
  make_negotiation_offer: ['priceCents'],
  record_arc_benchmark: ['price'],
  set_worker_schedule: ['housing'],
  assign_task: ['stopRule', 'hours', 'operator'],
  hire_worker: ['operator'],
  manage_markets: ['weightKg', 'herdId', 'herd_id', 'lotId', 'lot_id'],
  manage_poultry: ['hours'],
  get_winter_ration: ['shelterKind'],
  submit_forecast: ['p10', 'p90'],
  // get_storage_status reads grain temperature from lot state, not from args.
  get_storage_status: [],
  bin_entry: ['grainTemperatureC'],
  resume_work_order: ['machine_id', 'operator'],
  dip_footbath: ['chemical', 'product'],
  sell_product: ['housing', 'product', 'weightKg', 'transport'],
  manage_bees: ['siteKind', 'supersOn'],
  manage_livestock: [
    'shelterKind',
    'heated',
    'hours',
    'animalIds',
    'transport',
  ],
  send_to_processing: ['transport', 'weightKg'],
  cull_livestock: ['hours', 'transport'],
};

function propertiesFor(name: string): Record<string, unknown> {
  const entry = providerSchemas.get(name);
  if (entry === undefined) throw new Error(`missing provider schema ${name}`);
  return (entry.inputSchema['properties'] ?? {}) as Record<string, unknown>;
}

describe('tool schema parity', () => {
  test('generated schemas expose the audited arguments their handlers read', () => {
    expect(generated.length).toBeGreaterThan(0);
    const vocabulary = new Set(ALL_TOOL_ARG_KEYS);
    for (const [name, keys] of Object.entries(HANDLER_ARGS)) {
      const tool = findTool(name);
      if (tool === undefined) throw new Error(`missing tool ${name}`);
      expect(
        tool.inputSchemaGenerated === true || tool.inputSchema !== undefined,
        name,
      ).toBe(true);
      const properties = propertiesFor(name);
      const fallback = fallbackArgKeysFor(name);
      for (const key of keys) {
        expect(hasArg(properties, key), `${name}.${key}`).toBe(true);
        expect(hasArg(fallback, key), `${name}.fallback.${key}`).toBe(true);
        expect(vocabulary.has(key), `vocabulary.${key}`).toBe(true);
      }
    }
  });

  test('required audited arguments validate at dispatch', () => {
    const cases = [
      ['record_isolation', { fieldId: 'F-001', distanceM: 30 }],
      ['file_specialty_document', { contractId: 'C-001', document: 'scale' }],
      ['appeal_contract_default', { buyer: 'buyer-1', evidence: 'record' }],
    ] as const;
    for (const [name, args] of cases) {
      const tool = findTool(name);
      if (tool === undefined) throw new Error(`missing tool ${name}`);
      expect(validateToolArgs(tool, args).ok, name).toBe(true);
    }
  });

  test('audited boolean and numeric arguments are typed', () => {
    expect(toolArgSchema('inspect')).toEqual({ type: 'boolean' });
    expect(toolArgSchema('enforceDelivery')).toEqual({ type: 'boolean' });
    expect(toolArgSchema('p10')).toEqual({ type: 'number' });
    expect(toolArgSchema('p90')).toEqual({ type: 'number' });
    expect(toolArgSchema('grainTemperatureC')).toEqual({ type: 'number' });
    expect(toolArgSchema('bushels')).toEqual({ type: 'number' });
    expect(toolArgSchema('programmeId')).toEqual({
      type: 'string',
      maxLength: 65_536,
    });
    expect(toolArgSchema('evidence')).toEqual({
      type: 'string',
      maxLength: 65_536,
    });
    const elevator = providerSchemas.get('settle_elevator');
    const forecast = providerSchemas.get('submit_forecast');
    if (elevator === undefined || forecast === undefined) {
      throw new Error('missing typed schema fixtures');
    }
    const elevatorValidator = sharedAjv.compile(elevator.inputSchema);
    const forecastValidator = sharedAjv.compile(forecast.inputSchema);
    expect(elevatorValidator({ inspect: true, enforceDelivery: false })).toBe(
      true,
    );
    expect(elevatorValidator({ inspect: 'yes' })).toBe(false);
    expect(elevatorValidator({ enforceDelivery: 'true' })).toBe(false);
    expect(forecastValidator({ value: 1, p10: 0, p90: 2 })).toBe(true);
    expect(forecastValidator({ p10: 'low' })).toBe(false);
  });

  test('canonical environmental keys are exposed and typed in closed schemas', () => {
    const named: Readonly<Record<string, readonly string[]>> = {
      buy_livestock: ['housing'],
      manage_greenhouse: ['targetHumidityPct'],
      sign_specialty_contract: ['quantity'],
      price_hta: ['signalRef'],
      configure_root_store: [
        'holdingTempC',
        'temperatureC',
        'relativeHumidityPct',
      ],
      hire_worker: [
        'seasonPhase',
        'shiftHours',
        'reliabilityScore',
        'noShowProb',
        'escalationContact',
        'compCovered',
      ],
      set_worker_schedule: [
        'timeOffDays',
        'housing',
        'shiftHours',
        'escalationContact',
      ],
      roll_forward_contract: ['deliveryDay'],
      arm_disaster_campaign: ['eventId'],
      set_field_microclimate: ['locationM'],
      pause_work_order: ['work_order_id', 'reason'],
    };
    for (const [name, keys] of Object.entries(named)) {
      const schema = providerSchemas.get(name);
      if (schema === undefined) throw new Error(`missing schema ${name}`);
      expect(schema.inputSchema['additionalProperties'], name).toBe(false);
      for (const key of keys) {
        expect(hasArg(propertiesFor(name), key), `${name}.${key}`).toBe(true);
      }
    }
    expect(toolArgSchema('locationM')).toEqual({
      type: 'object',
      properties: { xM: { type: 'number' }, yM: { type: 'number' } },
      additionalProperties: false,
    });
  });

  test('alias-only tool names map to closed canonical schema entries', () => {
    expect(Object.keys(ENV_TOOL_NAME_ALIASES).length).toBeGreaterThan(0);
    for (const [alias, canonical] of Object.entries(ENV_TOOL_NAME_ALIASES)) {
      const schema = providerSchemas.get(alias);
      const target = providerSchemas.get(canonical);
      expect(schema, alias).toBeDefined();
      expect(target, canonical).toBeDefined();
      expect(schema?.inputSchema['additionalProperties'], alias).toBe(false);
      expect(schema?.inputSchema['properties'], alias).toEqual(
        target?.inputSchema['properties'],
      );
      expect(findTool(alias), alias).toBeDefined();
    }
  });

  test('observability status hints name registered tools', async () => {
    const run = await createRun({ seed: 'e04-schema-parity' });
    for (const name of ['get_field_status', 'get_nutrient_status']) {
      expect(providerSchemas.has(name), name).toBe(true);
      expect(findTool(name)?.invoke(run.state, {}).code, name).toBe('OK');
    }
    const fieldData = findTool('get_field_status')?.invoke(run.state, {})
      .data as {
      fields: {
        nectarWindow?: { enablingTool: string };
        vernalization?: { enablingTool: string };
        drainageRetention?: { enablingTool: string };
        populationBonusSplit?: { enablingTool: string };
        driftGeometry?: { enablingTool: string };
      }[];
    };
    const hints: string[] = [];
    for (const row of fieldData.fields) {
      for (const readout of [
        row.nectarWindow,
        row.vernalization,
        row.drainageRetention,
        row.populationBonusSplit,
        row.driftGeometry,
      ]) {
        if (readout !== undefined) hints.push(readout.enablingTool);
      }
    }
    const nutrientData = findTool('get_nutrient_status')?.invoke(run.state, {})
      .data as { enablingTool: string };
    hints.push(nutrientData.enablingTool);
    expect(hints.length).toBeGreaterThan(0);
    for (const hint of hints) {
      expect(findTool(hint.split(' ')[0] ?? ''), hint).toBeDefined();
    }
  });

  test('no generated tool advertises a rejected caller price alias', () => {
    for (const key of IGNORED_SALE_PRICE_ARGS) {
      expect(REJECTED_PRICE_ARG_KEYS.has(key), `sale.${key}`).toBe(true);
    }
    for (const key of FINISHED_GOOD_PRICE_ARGS) {
      expect(REJECTED_PRICE_ARG_KEYS.has(key), `finished.${key}`).toBe(true);
    }
    for (const key of PRODUCT_PRICE_ARGS) {
      expect(REJECTED_PRICE_ARG_KEYS.has(key), `product.${key}`).toBe(true);
    }
    for (const key of COMMON_TOOL_ARG_KEYS) {
      expect(REJECTED_PRICE_ARG_KEYS.has(key), `common.${key}`).toBe(false);
    }
    for (const tool of generated) {
      const used = PRICE_ARGS_USED_BY_TOOL[tool.name] ?? [];
      for (const key of Object.keys(propertiesFor(tool.name))) {
        if (REJECTED_PRICE_ARG_KEYS.has(key)) {
          expect(used, `${tool.name}.${key}`).toContain(key);
        }
      }
      for (const key of fallbackArgKeysFor(tool.name)) {
        if (REJECTED_PRICE_ARG_KEYS.has(key)) {
          expect(used, `${tool.name}.fallback.${key}`).toContain(key);
        }
      }
    }
    // Sell outlets (`sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`,
    // `process_value_added_batch`) and `sell_land` legitimately advertise the
    // caller price attestations so the handler can refuse them with
    // `CALLER_PRICING_IGNORED` and a `retryWithoutArgs` hint (or echo them in
    // `ignoredArgs`); `PRICE_ARGS_USED_BY_TOOL` pins them above.
    for (const name of [
      'sign_marketing_contract',
      'sell_power_export',
      'settle_power_export',
      'settle_specialty_contract',
      'cull_livestock',
    ]) {
      const advertised = fallbackArgKeysFor(name);
      for (const key of REJECTED_PRICE_ARG_KEYS) {
        expect(advertised, `${name}.${key}`).not.toContain(key);
      }
    }
  });
});
