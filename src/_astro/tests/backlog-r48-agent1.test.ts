/** Round-48: the machine dossier field claims read published drift geometry. */
import { describe, expect, test } from 'bun:test';
import { fieldConditions } from '../src/game/machine-dossier.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r48-agent1]]
describe('field conditions drift geometry', () => {
  test('warns when the wind blows toward a sensitive target', () => {
    const warnings = fieldConditions(
      {
        id: 'F-1',
        driftGeometry: {
          windMs: 6,
          windDirectionDeg: 270,
          bufferM: 30,
          setbackM: 120,
          nearestTargetDistanceM: 250,
          depositionFactor: 0.42,
          windTowardSensitive: true,
          enablingTool: 'manage_work_windows',
        },
      },
      {},
    );
    const wind = warnings.find((warning) => warning.topic === 'wind');
    expect(wind?.message).toContain('Spray drift geometry');
    expect(wind?.message).toContain('250 m');
    expect(wind?.message).toContain('120 m setback');
    expect(wind?.message).toContain('deposition ×0.42');
  });

  test('stays silent when no drift geometry is published', () => {
    const warnings = fieldConditions({ id: 'F-1' }, {});
    expect(warnings.some((warning) => warning.topic === 'wind')).toBe(false);
  });
});
