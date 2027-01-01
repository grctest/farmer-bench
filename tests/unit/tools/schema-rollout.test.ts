import { describe, expect, test } from 'bun:test';
import {
  installSchemaRolloutTools,
  schemaRolloutComplete,
  schemaRolloutReport,
  toolSchemaStatus,
} from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  providerVisibleTools,
  TOOL_REGISTRY,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-tools#Tool unit tests#schema-rollout]]
installSchemaRolloutTools(providerVisibleTools());

describe('tool schema rollout', () => {
  test('every registered tool has an input schema', () => {
    const report = schemaRolloutReport();
    expect(report.total).toBe(providerVisibleTools().length);
    expect(providerVisibleTools().length).toBeGreaterThan(TOOL_REGISTRY.length);
    expect(report.byStatus.permissive).toBe(0);
    expect(report.byStatus['hand-written'] + report.byStatus.generated).toBe(
      report.total,
    );
    expect(schemaRolloutComplete()).toBe(true);
  });

  test('provider-visible alias tools are included in rollout reporting', () => {
    const report = schemaRolloutReport();
    expect(report.total).toBe(providerVisibleTools().length);
    for (const alias of [
      'request_consultation',
      'get_field_weather',
      'get_planting_thermal_advice',
      'get_rain_exposure',
      'pause_spray',
      'resume_spray',
      'set_field_layout',
    ]) {
      expect(toolSchemaStatus(alias)).not.toBe('unknown');
    }
  });
});
