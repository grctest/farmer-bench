/** Round-7 field environment rows: texture hydraulics stay on the row. */
import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { fieldEnvironmentRows } from '../src/components/game/field-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r7-agent1]]
describe('round-7 field environment rows', () => {
  test('reads the texture-derived hydraulic conductivity', () => {
    const context = {
      fields: [
        {
          id: 'F-1',
          soilWaterMm: 40,
          fieldCapacityMm: 60,
          wiltingPointMm: 20,
          soilTexture: 'silt_loam',
          infiltrationCapacityMmPerHour: 12.5,
          hydraulicConductivityMmPerHour: 6.2,
        },
      ],
    } as unknown as TurnContext;
    const rows = fieldEnvironmentRows(context);
    expect(rows[0]?.soilTexture).toBe('silt_loam');
    expect(rows[0]?.hydraulicConductivityMmPerHour).toBe(6.2);
  });
});
