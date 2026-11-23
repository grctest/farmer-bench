/** Fixed-seed --seed 1 probe: tool exposure, schemas, and proposed-order activation. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { TOOL_REGISTRY, providerVisibleTools, exportToolSchemas } from '../../../../src/farmbench/tools/registry.ts';
import { fallbackArgKeysFor, toolArgSchema } from '../../../../src/farmbench/tools/input-schema-fallbacks.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;

const names = TOOL_REGISTRY.map((t: any) => t.name);
const visible = providerVisibleTools(st()).map((t: any) => t.name);
const schemas = exportToolSchemas() as any[];
const schemaFor = (n: string) => schemas.find((s) => s.name === n || s.tool?.name === n);
out.exposure = {
  registryHas: {
    get_action_capacity: names.includes('get_action_capacity'),
    plant_field: names.includes('plant_field'),
    activate_work_order: names.includes('activate_work_order'),
    get_work_orders: names.includes('get_work_orders'),
    start_work_order: names.includes('start_work_order'),
  },
  providerVisible: {
    get_action_capacity: visible.includes('get_action_capacity'),
    plant_field: visible.includes('plant_field'),
    activate_work_order: visible.includes('activate_work_order'),
  },
  plantFieldFallbackKeys: fallbackArgKeysFor('plant_field').sort(),
  activateFallbackKeys: fallbackArgKeysFor('activate_work_order').sort(),
  capacityFallbackKeys: fallbackArgKeysFor('get_action_capacity').sort(),
  plantFieldSchemaKeys: Object.keys((schemaFor('plant_field') as any)?.inputSchema?.properties ?? (schemaFor('plant_field') as any)?.schema?.properties ?? {}).sort(),
  plantFieldSchemaRaw: schemaFor('plant_field') ?? null,
};

// Proposed order via start_work_order, then activate through the public tool.
const start = await invokeTool(session, 'start_work_order', { operation: 'till', field_id: 'F-001' });
const proposed = st().workOrders.at(-1) as any;
const activate = await invokeTool(session, 'activate_work_order', {
  id: proposed?.id, machine_id: 'chisel_plow_12ft', operator: 'W-owner',
});
out.proposedActivation = {
  startCode: start.code,
  proposedStatus: proposed?.status ?? 'absent',
  activateCode: activate.code,
  activateOk: activate.ok,
  activeOrder: st().workOrders.find((o: any) => o.id === proposed?.id)?.status ?? 'absent',
  activeMachine: st().workOrders.find((o: any) => o.id === proposed?.id)?.machineId ?? null,
};
console.log(JSON.stringify(out, null, 2));
