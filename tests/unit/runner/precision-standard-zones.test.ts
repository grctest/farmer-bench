/** Precision zone reads and variable-rate apply must work under standard rules. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { settleSoilTestNitrateCredits } from '../../../src/farmbench/engine/soil-test.ts';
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
    const pendingZones =
      (
        record as unknown as {
          pendingManagementZones?: readonly { id: string }[];
        }
      ).pendingManagementZones ?? [];
    expect(pendingZones.length).toBeGreaterThan(0);
    const pendingZoneId = pendingZones[0]?.id;
    if (pendingZoneId === undefined)
      throw new TypeError('missing pending zone');
    // Zones are held on the pending record until the lab result is available.
    expect(session.run.state.fields[0]?.managementZones).toBeUndefined();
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
      zoneId: pendingZoneId,
    });
    expect(pendingDetail.code).toBe('SOIL_TEST_PENDING');

    const availableTick =
      (record.availableAt.yearIndex * 365 + record.availableAt.day - 1) * 4;
    session.run = {
      ...session.run,
      state: settleSoilTestNitrateCredits({
        ...session.run.state,
        clock: clockAtTick(availableTick),
      }),
    };
    const zones = session.run.state.fields[0]?.managementZones;
    expect(zones !== undefined && zones.length > 0).toBe(true);
    for (const zone of zones ?? []) {
      expect(zone.yieldPotentialPct).toBeLessThanOrEqual(100);
    }
    const zoneIds = (zones ?? []).map((zone) => zone.id);
    expect(session.run.state.fields[0]?.zones?.length ?? 0).toBeGreaterThan(0);
    const firstZone = zoneIds[0];
    if (firstZone === undefined) throw new TypeError('missing zone');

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

  test('a zone page carries only that zone cells and continues', async () => {
    const run = await createRun({ seed: 'zone-page-share' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const zoneId = 'Z-PAGE';
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: session.run.state.fields.map((candidate) =>
          candidate.id === field.id
            ? {
                ...candidate,
                zones: [
                  { id: zoneId, acres: candidate.acres / 2, cropId: 'corn' },
                ],
              }
            : candidate,
        ),
      } as typeof session.run.state,
    };
    const page = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId,
      limit: 5,
    });
    expect(page.code).toBe('OK');
    const data = page.data as {
      cells: readonly { cellIdx: number; zoneId: string }[];
      cellsTotal: number;
      nextCursor: number | null;
      pageAudit: {
        pages: number;
        cellsCovered: number;
        cellsTotal: number;
        complete: boolean;
        duplicate: boolean;
      };
    };
    // Half the field's acres, so the zone page is a proper subset.
    expect(data.cells.length).toBe(5);
    expect(data.cells.every((cell) => cell.zoneId === zoneId)).toBe(true);
    expect(data.cellsTotal).toBeGreaterThan(data.cells.length);
    // The audit walks every page and its verdict is derived, not asserted:
    // no cell repeats and more than one page is needed.
    expect(data.pageAudit.duplicate).toBe(false);
    expect(data.pageAudit.pages).toBeGreaterThan(1);
    expect(data.pageAudit.cellsTotal).toBe(data.cellsTotal);
    expect(data.pageAudit.complete).toBe(
      data.pageAudit.cellsCovered === data.pageAudit.cellsTotal &&
        !data.pageAudit.duplicate,
    );
    const next = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId,
      limit: 5,
      cursor: data.nextCursor ?? 0,
    });
    const nextData = next.data as { cells: readonly { cellIdx: number }[] };
    expect(nextData.cells[0]?.cellIdx).toBe(
      (data.cells.at(-1)?.cellIdx ?? 0) + 1,
    );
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
