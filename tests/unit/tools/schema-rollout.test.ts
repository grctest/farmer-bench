import { describe, expect, test } from 'bun:test';
import {
  installSchemaRolloutTools,
  schemaRolloutComplete,
  schemaRolloutReport,
} from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { TOOL_REGISTRY } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#schema-rollout]]
installSchemaRolloutTools(TOOL_REGISTRY);

describe('tool schema rollout', () => {
  test('every registered tool has an input schema', () => {
    const report = schemaRolloutReport();
    expect(report.total).toBe(TOOL_REGISTRY.length);
    expect(report.byStatus.permissive).toBe(0);
    expect(report.byStatus['hand-written'] + report.byStatus.generated).toBe(
      report.total,
    );
    expect(schemaRolloutComplete()).toBe(true);
  });
});
