/**
 * Seed-1 schema probe: the provider-visible schema for the automation tools.
 * No dispatcher call is needed; this is the same export used when building the
 * prompt/tool schema surface.
 */
import { exportToolSchemas } from '../../../../../src/farmbench/tools/registry.ts';

const schemas = exportToolSchemas();
for (const name of ['set_automation', 'buy_automation', 'service_automation', 'get_automation_status']) {
  const schema = schemas.find((entry) => entry.name === name) as
    | { inputSchema?: Record<string, unknown> }
    | undefined;
  const input = (schema?.inputSchema ?? {}) as Record<string, unknown>;
  const props = Object.keys((input['properties'] ?? {}) as Record<string, unknown>);
  console.log(name, 'additionalProperties=', input['additionalProperties'], 'propertyCount=', props.length);
  console.log('  keys:', props.join(', '));
  console.log('  has camelCase ruleType/ruleId/fieldId/herdId:',
    ['ruleType', 'ruleId', 'fieldId', 'herdId'].filter((key) => props.includes(key)).join(',') || '(none)');
}
