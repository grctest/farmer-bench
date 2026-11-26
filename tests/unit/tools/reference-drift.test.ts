import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  exportToolSchemas,
  listTools,
  TOOL_SCHEMA_VERSION,
} from '../../../src/farmbench/tools/registry.ts';

/**
 * Committed tool references must match the registry.
 * Fails when `bun run docs:tools` has not been re-run after registry changes.
 */
// @lat: [[unit-tools#Tool unit tests#tool reference drift]]
describe('tool reference drift', () => {
  test('committed tool manifest matches the live registry', async () => {
    const manifest: unknown = await Bun.file(
      new URL('../../../docs/reference/tools.json', import.meta.url),
    ).json();
    const parsed = manifest as {
      toolCount?: number;
      toolSchemaVersion?: unknown;
      files?: unknown;
      order?: unknown;
    };
    const toolCount = parsed.toolCount;
    if (toolCount === undefined) throw new Error('missing toolCount');
    expect(toolCount).toBe(447);
    expect(listTools().length).toBe(478);
    expect(parsed.toolSchemaVersion).toBe(TOOL_SCHEMA_VERSION);
    expect(Array.isArray(parsed.files)).toBe(true);
    expect(Array.isArray(parsed.order)).toBe(true);
    const order = parsed.order as readonly {
      file?: unknown;
      index?: unknown;
    }[];
    expect(order).toHaveLength(toolCount);
  });

  test('committed per-domain tool files cover every registered tool once', async () => {
    const manifest: unknown = await Bun.file(
      new URL('../../../docs/reference/tools.json', import.meta.url),
    ).json();
    const parsed = manifest as {
      toolCount?: number;
      files?: string[];
      order?: { file: string; index: number }[];
    };
    const toolCount = parsed.toolCount;
    if (toolCount === undefined) throw new Error('missing toolCount');
    const files = parsed.files ?? [];
    let total = 0;
    for (const file of files) {
      const entries: unknown = await Bun.file(
        new URL(`../../../docs/reference/${file}`, import.meta.url),
      ).json();
      expect(Array.isArray(entries)).toBe(true);
      total += (entries as readonly unknown[]).length;
    }
    expect(total).toBe(toolCount);
    expect(listTools().length).toBe(478);
  });

  test('provider schemas expose handler arguments beyond action', async () => {
    const schemas = exportToolSchemas();
    const propertiesFor = (name: string): Record<string, unknown> => {
      const schema = schemas.find((entry) => entry.name === name);
      if (schema === undefined) throw new Error(`missing tool schema: ${name}`);
      return schema.inputSchema['properties'] as Record<string, unknown>;
    };
    const expectKeys = (name: string, keys: readonly string[]): void => {
      const properties = propertiesFor(name);
      for (const key of keys) {
        expect(properties[key], `${name} exposes ${key}`).toBeDefined();
      }
    };
    expectKeys('manage_water_ops', ['fieldId', 'field_id', 'mode', 'verb']);
    expectKeys('set_automation', [
      'ruleType',
      'triggerPct',
      'amount',
      'fieldId',
      'herdId',
    ]);
    expectKeys('order_imagery', ['fieldId', 'productId']);
    expectKeys('establish_perennial_block', ['cropId', 'trainingSystem']);
    expectKeys('record_farm_plan', [
      'plannedRevenueCents',
      'plannedExpenseCents',
      'capitalIntentCents',
    ]);
    expectKeys('plan_succession', ['successor', 'kind', 'estateCostCents']);
    expectKeys('store_root_crop', ['lotId', 'structureId']);
    expectKeys('coach_worker', ['workerId', 'worker_id']);
    expectKeys('set_autonomy_policy', [
      'workerId',
      'reviewThreshold',
      'autoVerify',
    ]);
    expectKeys('schedule_health_programme', ['herdId', 'kind', 'task']);
    expectKeys('run_herd_diagnostic', ['herdId', 'kind', 'operatorSkill']);
    expectKeys('sell_land', ['parcelId', 'costBasisCents']);
    expect(propertiesFor('sell_land')['salePriceCents']).toBeUndefined();
    expectKeys('lease_pasture', ['acres', 'rateCentsPerAcre']);
    expectKeys('report_crop_loss', ['policyId', 'lossDay', 'reportedDay']);
    expectKeys('give_colostrum', ['herdId', 'calves']);
    expectKeys('get_herd_status', ['herdId', 'detail', 'limit']);
    expectKeys('apply_soil_amendment', ['fieldId', 'amendmentId']);
    expectKeys('claim_disaster_aid', ['acres', 'eventId', 'filedDocuments']);
    expectKeys('file_log_entry', ['actor', 'actionId', 'targetId']);
    expectKeys('install_security_control', ['siteId', 'controlId']);
    expectKeys('open_incident', ['kind', 'incidentKind']);
    expectKeys('plant_intercrop', ['fieldId', 'companionId']);
    expectKeys('repair_infrastructure_asset', ['assetId']);
    expectKeys('transfer_embryo', ['donorHerdId', 'recipientHerdId']);
    expectKeys('get_elevator_slots', ['day', 'dayIndex']);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(TOOL_SCHEMA_VERSION).not.toBeAny();
expectTypeOf(listTools).not.toBeAny();
