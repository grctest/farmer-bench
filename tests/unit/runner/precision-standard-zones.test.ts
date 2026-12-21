/** Precision zone reads and variable-rate apply must work under standard rules. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#precision-standard-zones]]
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
    expect(tested.data).toMatchObject({ prescriptionsPending: true });
    expect(
      (tested.data as { managementZones?: readonly unknown[] }).managementZones,
    ).toBeUndefined();
    const record = session.run.state.fields[0]?.soilTests?.[0];
    if (record === undefined) throw new TypeError('missing soil-test record');
    const firstZone = session.run.state.fields[0]?.managementZones?.[0]?.id;
    if (firstZone === undefined) throw new TypeError('missing zone');
    const pendingStatus = await invokeTool(session, 'get_field_status', {
      fieldId,
      include_zones: true,
    });
    const pendingField = (
      pendingStatus.data as {
        fields: readonly {
          prescriptionsPending?: boolean;
          zoneCount?: number;
          zones?: readonly unknown[];
        }[];
      }
    ).fields[0];
    expect(pendingField?.prescriptionsPending).toBe(true);
    expect(pendingField?.zoneCount).toBe(0);
    expect(pendingField?.zones).toBeUndefined();
    const pendingDetail = await invokeTool(session, 'get_zone_detail', {
      fieldId,
      zoneId: firstZone,
    });
    expect(pendingDetail.code).toBe('SOIL_TEST_PENDING');

    const availableTick =
      (record.availableAt.yearIndex * 365 + record.availableAt.day - 1) * 4;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(availableTick),
      },
    };
    const zones = session.run.state.fields[0]?.managementZones;
    expect(zones !== undefined && zones.length > 0).toBe(true);
    for (const zone of zones ?? []) {
      expect(zone.yieldPotentialPct).toBeLessThanOrEqual(100);
    }
    const zoneIds = (zones ?? []).map((zone) => zone.id);
    expect(session.run.state.fields[0]?.zones).toBeUndefined();

    const detail = await invokeTool(session, 'get_zone_detail', {
      fieldId,
      zoneId: firstZone,
    });
    expect(detail.code).toBe('OK');
    expect((detail.data as { zoneId: string }).zoneId).toBe(firstZone);
    expect(
      (detail.data as { prescriptionsPending?: boolean }).prescriptionsPending,
    ).toBeUndefined();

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

  test('a zone read reports the zone stand before the field stand', async () => {
    const run = await createRun({ seed: 'zone-stand-authority' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const stand = (cropId: string, stage: 'vegetative' | 'flowering') => ({
      ...createCropStand({
        cropId,
        baseTempC: 10,
        gddTarget: 1000,
        plantingDay: 60,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 150,
        yieldUnit: 'bu',
      }),
      stage,
    });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((candidate) =>
          candidate.id === field.id
            ? {
                ...candidate,
                cropStand: stand('corn', 'vegetative'),
                zones: [
                  {
                    id: 'Z-AUTHORITY',
                    acres: Math.min(5, candidate.acres),
                    cropId: 'corn',
                    cropStand: stand('soybean', 'flowering'),
                  },
                ],
              }
            : candidate,
        ),
      } as typeof session.run.state,
    };
    const detail = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId: 'Z-AUTHORITY',
    });
    expect(detail.code).toBe('OK');
    expect(detail.data).toMatchObject({
      cropId: 'soybean',
      stage: 'flowering',
    });
  });
});
