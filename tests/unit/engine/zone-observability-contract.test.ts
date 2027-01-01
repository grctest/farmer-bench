/**
 * Zone-observability contract regressions:
 * - scout_field resolves a zone-only stand (no field-level cropStand);
 * - legacy observations stay additive with no zone/pen detail;
 * - get_zone_detail pageAudit is arithmetic (complete at small limits, O(1));
 * - zone cell pages publish the real strip membership.
 */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  zoneBriefingAlerts,
  zoneWorkOrderSlice,
} from '../../../src/farmbench/engine/realism/zone-observation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { buildZoneAlerts } from '../../../src/farmbench/engine/zone-observability.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

function cornStand(cropId = 'corn') {
  return createCropStand({
    cropId,
    baseTempC: 10,
    gddTarget: 1400,
    plantingDay: 120,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 180,
    yieldUnit: 'bu',
  } as Parameters<typeof createCropStand>[0]);
}

describe('zone observability contract', () => {
  test('scout_field resolves a stand from the zone when the field has none', async () => {
    const run = await createRun({ seed: 'zone-only-scout' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const zoneId = field.zones?.[0]?.id;
    if (zoneId === undefined) throw new TypeError('missing zone');
    const { cropStand: _dropped, ...fieldWithoutStand } = field;
    void _dropped;
    const stand = cornStand();
    const otherId = field.zones?.[1]?.id;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          {
            ...fieldWithoutStand,
            zones: (field.zones ?? []).map((zone) =>
              zone.id === zoneId
                ? { ...zone, cropStand: stand, pestLevel: 0.8 }
                : zone.id === otherId
                  ? { ...zone, cropStand: cornStand('soybean') }
                  : zone,
            ),
          },
        ],
      } as FarmState,
    };
    const scouted = await invokeTool(session, 'scout_field', {
      fieldId: field.id,
      zoneId,
    });
    expect(scouted.code).toBe('OK');
    // The scoped zone's own stand wins over the sibling zone's crop.
    expect((scouted.data as { cropId?: string }).cropId).toBe('corn');
    const afterZone = session.run.state.fields[0]?.zones?.find(
      (zone) => zone.id === zoneId,
    );
    expect(afterZone?.lastScoutedDay).not.toBeUndefined();
    expect(afterZone?.pestLevel).not.toBe(0.8);
  });

  test('scout_field still refuses bare ground with neither field nor zone stand', async () => {
    const run = await createRun({ seed: 'bare-ground-scout' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const { cropStand: _dropped, ...fieldWithoutStand } = field;
    void _dropped;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [
          {
            ...fieldWithoutStand,
            zones: (field.zones ?? []).map((zone) => {
              const { cropStand: _zoneStand, ...rest } = zone;
              void _zoneStand;
              return rest;
            }),
          },
        ],
      } as FarmState,
    };
    const scouted = await invokeTool(session, 'scout_field', {
      fieldId: field.id,
    });
    expect(scouted.code).toBe('NO_CROP');
  });

  test('legacy work order with coverage gains no zone slice or doneAcres', async () => {
    const run = await createRun({ seed: 'legacy-order-slice' });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const order = {
      id: 'WO-LEGACY-1',
      fieldId: field.id,
      operation: 'spray',
      status: 'active',
      acres: field.acres,
      progressPct: 50,
      coverage: { doneAcres: 20, doneRuns: 1 },
      dueDay: null,
      dueYearIndex: 0,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: 0,
      machineId: null,
      operatorId: null,
    };
    expect(zoneWorkOrderSlice(order as never)).toEqual({});
    const state = {
      ...run.state,
      fields: run.state.fields.map((candidate) => {
        const { zones: _z, gridRef: _g, ...rest } = candidate;
        void _z;
        void _g;
        return rest;
      }),
      workOrders: [order],
    } as unknown as FarmState;
    const observation = buildObservation(state);
    const observed = observation.workOrders.find(
      (candidate) => candidate.id === 'WO-LEGACY-1',
    );
    expect(observed).toBeDefined();
    expect(observed?.doneAcres).toBeUndefined();
    expect(Object.keys(zoneWorkOrderSlice(order as never))).toEqual([]);
  });

  test('zoned work order keeps its doneAcres slice', async () => {
    const run = await createRun({ seed: 'zoned-order-slice' });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const order = {
      id: 'WO-ZONED-1',
      fieldId: field.id,
      operation: 'spray',
      status: 'active',
      acres: field.acres,
      progressPct: 50,
      zoneId: field.zones?.[0]?.id,
      coverage: { doneAcres: 20, doneRuns: 1 },
    };
    expect(zoneWorkOrderSlice(order as never)).toMatchObject({
      zoneId: field.zones?.[0]?.id,
      doneAcres: 20,
    });
  });

  test('legacy herd with treatments and no pen detail raises no withdrawal alert', async () => {
    const run = await createRun({ seed: 'legacy-herd-alert' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const legacy = {
      ...run.state,
      livestock: [
        {
          ...herd,
          treatments: [{ id: 'T-1', day: 0, productId: 'probe' }],
        },
      ],
    } as unknown as FarmState;
    expect(buildZoneAlerts(legacy)).toEqual([]);
    expect(zoneBriefingAlerts(legacy)).toEqual([]);
  });

  test('herd with pen detail and a treatment still raises the withdrawal alert', async () => {
    const run = await createRun({ seed: 'herd-detail-alert' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const detailed = {
      ...run.state,
      livestock: [
        {
          ...herd,
          cohorts: [],
          individuals: [],
          treatments: [{ id: 'T-1', day: 0, productId: 'probe' }],
        },
      ],
    } as unknown as FarmState;
    const alert = buildZoneAlerts(detailed).find(
      (candidate) => candidate.type === 'WITHDRAWAL_ACTIVE',
    );
    expect(alert?.id).toBe(`WITHDRAWAL_ACTIVE:${herd.id}`);
  });

  test('get_zone_detail pageAudit is complete at small limits and arithmetic', async () => {
    const run = await createRun({ seed: 'zone-audit-small-limit' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const zoneId = field.zones?.[0]?.id;
    if (zoneId === undefined) throw new TypeError('missing zone');
    const page = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId,
      limit: 5,
    });
    expect(page.code).toBe('OK');
    const data = page.data as {
      cellsTotal: number;
      pageAudit: {
        pages: number;
        cellsCovered: number;
        cellsTotal: number;
        complete: boolean;
        duplicate: boolean;
      };
    };
    expect(data.pageAudit.complete).toBe(true);
    expect(data.pageAudit.duplicate).toBe(false);
    expect(data.pageAudit.cellsCovered).toBe(data.pageAudit.cellsTotal);
    expect(data.pageAudit.pages).toBe(Math.ceil(data.cellsTotal / 5));
  });

  test('get_zone_detail publishes the zone strip membership beside the cell page', async () => {
    const run = await createRun({ seed: 'zone-strip-membership' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const zoneId = field.zones?.[0]?.id;
    if (zoneId === undefined) throw new TypeError('missing zone');
    const page = await invokeTool(session, 'get_zone_detail', {
      fieldId: field.id,
      zoneId,
      limit: 25,
    });
    expect(page.code).toBe('OK');
    const grid = (
      page.data as {
        grid: { strips?: readonly { startRow: number; rows: number }[] };
      }
    ).grid;
    expect(Array.isArray(grid.strips)).toBe(true);
    expect((grid.strips ?? []).length).toBeGreaterThan(0);
  });
});
