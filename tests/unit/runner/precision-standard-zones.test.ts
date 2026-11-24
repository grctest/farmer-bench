/** Precision zone reads and variable-rate apply must work under standard rules. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

describe('precision zones under standard rules', () => {
  test('precision soil test zones are readable and variable-rate applicable', async () => {
    const run = await createRun({ seed: 'precision-standard-zones' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('missing field');

    const tested = await invokeTool(session, 'soil_test', {
      fieldId,
      samplingMode: 'precision_grid',
    });
    expect(tested.code).toBe('OK');
    const zones = (
      tested.data as {
        managementZones?: readonly {
          readonly id: string;
          readonly yieldPotentialPct?: number;
        }[];
      }
    ).managementZones;
    expect(zones !== undefined && zones.length > 0).toBe(true);
    for (const zone of zones ?? []) {
      expect(zone.yieldPotentialPct).toBeLessThanOrEqual(100);
    }
    const zoneIds = (zones ?? []).map((zone) => zone.id);
    const firstZone = zoneIds[0];
    if (firstZone === undefined) throw new TypeError('missing zone');
    expect(session.run.state.fields[0]?.zones).toBeUndefined();

    const detail = await invokeTool(session, 'get_zone_detail', {
      fieldId,
      zoneId: firstZone,
    });
    expect(detail.code).toBe('OK');
    expect((detail.data as { zoneId: string }).zoneId).toBe(firstZone);

    const applied = await invokeTool(session, 'variable_rate_apply', {
      fieldId,
      zoneRates: zoneIds.map((zoneId) => ({
        zoneId,
        productId: 'fertilizer-p2o5',
        ratePerAcre: 40,
      })),
    });
    expect(applied.code).toBe('OK');
    const summary = (
      applied.data as { summary: { ok: number; failed: number } }
    ).summary;
    expect(summary.ok).toBe(zoneIds.length);
    expect(summary.failed).toBe(0);
  });
});
