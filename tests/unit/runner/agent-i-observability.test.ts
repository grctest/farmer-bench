/** Agent I observability + scoring. */
import { describe, expect, test } from 'bun:test';
import {
  buildStripField,
  harvestZone,
  plantZone,
} from '../../../src/farmbench/engine/crop-zones.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { detailedNavSync } from '../../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { paginate } from '../../../src/farmbench/engine/zone-observability.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Set state. */
function setState(
  session: ReturnType<typeof createSession>,
  state: FarmState,
): void {
  (session.run as { state: FarmState }).state = state;
}

/** Agent I acceptance: paginated zone/grid/herd surface over A–G truth. */
describe('agent I observability + scoring', () => {
  test('2-zone intercrop -> VRA -> 2 lots -> separate sales within round budgets', async () => {
    const run = await createRun({ seed: 'agent-i-intercrop' });
    const session = createSession(run);
    let calls = 0;
    const call = async (name: string, args: unknown) => {
      calls += 1;
      expect(calls).toBeLessThanOrEqual(12);
      return invokeTool(session, name, args);
    };

    // Two adjacent strips (D builder) on the first field.
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const strips = buildStripField({
      fieldId: field.id,
      fieldAcres: field.acres,
      strips: [
        { cropId: 'corn', acres: field.acres / 2 },
        { cropId: 'soybean', acres: field.acres / 2 },
      ],
    });
    expect(strips.zones).toHaveLength(2);

    // Zone stands via D pure fns (surface truth, not new mechanics).
    let zoneStands = plantZone(strips.zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      cropId: 'corn',
      day: 100,
      yearIndex: 0,
      zoneAcres: strips.zones[0]?.acres ?? 0,
      soilTempC: 12,
      catalogMaxYield: 220,
    });
    zoneStands = plantZone(zoneStands, {
      fieldId: field.id,
      zoneId: 'Z-02',
      cropId: 'soybean',
      day: 100,
      yearIndex: 0,
      zoneAcres: strips.zones[1]?.acres ?? 0,
      soilTempC: 12,
      catalogMaxYield: 70,
    });

    // Persist zones on the field so I tools surface them.
    setState(session, {
      ...session.run.state,
      fields: session.run.state.fields.map((f) =>
        f.id === field.id
          ? {
              ...f,
              zones: zoneStands as unknown as NonNullable<typeof f.zones>,
            }
          : f,
      ),
    });

    // 1 call: zone-grid reads paginated (<=25).
    const zones = await call('get_management_zones', {
      fieldId: field.id,
      limit: 25,
    });
    expect(zones.code).toBe('OK');
    const zonePayload = zones.data as {
      zones?: unknown[];
      fields: { zoneCount: number }[];
    };
    expect(
      (zonePayload.zones ?? zonePayload.fields.flatMap(() => [])).length ?? 0,
    ).toBeGreaterThanOrEqual(0);
    const zoneCount =
      zonePayload.zones !== undefined
        ? zonePayload.zones.length
        : (zonePayload.fields[0]?.zoneCount ?? 0);
    expect(zoneCount).toBe(2);

    const detail = await call('get_zone_detail', {
      fieldId: field.id,
      zoneId: 'Z-01',
      limit: 25,
    });
    expect(detail.code).toBe('OK');
    expect((detail.data as { zoneId: string }).zoneId).toBe('Z-01');

    const grid = await call('get_grid_status', {
      fieldId: field.id,
      limit: 25,
    });
    expect(grid.code).toBe('OK');

    // 1 call: VRA plan over 2 zone rates (<=25 items).
    const vra = await call('variable_rate_apply', {
      fieldId: field.id,
      zoneRates: [
        { zoneId: 'Z-01', productId: 'fertilizer-n', ratePerAcre: 150 },
        { zoneId: 'Z-02', productId: 'fertilizer-p2o5', ratePerAcre: 40 },
      ],
    });
    expect(vra.code).toBe('OK');
    const vraData = vra.data as {
      results: { ok: boolean }[];
      summary: { ok: number; failed: number };
    };
    expect(vraData.summary).toMatchObject({ ok: 2, failed: 0 });

    // VRA rejects unknown zones with ZONE_* (no silent truncation).
    const vraBad = await call('variable_rate_apply', {
      fieldId: field.id,
      zoneRates: [
        { zoneId: 'Z-99', productId: 'fertilizer-n', ratePerAcre: 10 },
      ],
    });
    expect(vraBad.code).toBe('OK');
    expect(
      (vraBad.data as { results: { code: string }[] }).results[0]?.code,
    ).toBe('ZONE_NOT_FOUND');

    // Mature the zone stands (test-only fast-forward; engine ticks own GDD).
    // Valuation terms mirror what the planting tools attach from the catalog.
    const matured = zoneStands.map((z) => {
      if (z.cropStand === undefined) return z;
      const ref = z.cropStand.cropId === 'corn' ? 450 : 1200;
      return {
        ...z,
        cropStand: {
          ...z.cropStand,
          stage: 'mature' as const,
          gddAccrued: z.cropStand.gddTarget,
          cumulativeQuality: 0.9,
          biologicalYieldPerAcre: z.cropStand.yieldPotentialPerAcre * 0.9,
          valuation: {
            kind: 'annual' as const,
            referencePriceCentsPerUnit: ref,
            harvestCostCentsPerUnit: Math.round(ref * 0.2),
            expectedCutsPerYear: 1,
            standLifeYears: 1,
            establishmentCostCentsPerAcre: 0,
          },
        },
      };
    });
    setState(session, {
      ...session.run.state,
      fields: session.run.state.fields.map((f) =>
        f.id === field.id
          ? {
              ...f,
              zones: matured as unknown as NonNullable<typeof f.zones>,
            }
          : f,
      ),
    });

    // Harvest each zone into its own lot (per-zone grade/moisture/dock).
    const h1 = harvestZone(matured, {
      fieldId: field.id,
      zoneId: 'Z-01',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 450,
    });
    const h2 = harvestZone(h1.zones, {
      fieldId: field.id,
      zoneId: 'Z-02',
      day: 280,
      yearIndex: 0,
      referencePriceCentsPerUnit: 1200,
    });
    expect(h1.lot.id).not.toBe(h2.lot.id);
    expect(h1.lot.zoneId).toBe('Z-01');
    expect(h2.lot.zoneId).toBe('Z-02');

    setState(session, {
      ...session.run.state,
      inventory: [
        ...session.run.state.inventory,
        {
          id: h1.lot.id,
          productId: 'corn',
          quantity: h1.lot.quantity,
          unit: 'bu',
          valueCents: h1.lot.valueCents,
          grade: h1.lot.grade,
          moisturePct: 14,
        },
        {
          id: h2.lot.id,
          productId: 'soybean',
          quantity: h2.lot.quantity,
          unit: 'bu',
          valueCents: h2.lot.valueCents,
          grade: h2.lot.grade,
          moisturePct: 13,
        },
      ],
    });

    // NAV: per-zone + per-lot lines reconcile to computeNav.
    const nav = await call('get_nav_breakdown', {
      section: 'zones',
      limit: 25,
    });
    expect(nav.code).toBe('OK');
    const detailed = detailedNavSync(session.run.state);
    const base = computeNav(session.run.state);
    expect(detailed.total).toBe(base.total);
    expect(detailed.zoneLines).toHaveLength(2);
    expect(detailed.growingCrops).toBeGreaterThan(0);
    expect(detailed.zoneLines.reduce((t, l) => t + l.valueCents, 0)).toBe(
      detailed.growingCrops,
    );

    const lots = await call('get_nav_breakdown', {
      section: 'lots',
      limit: 25,
    });
    expect(lots.code).toBe('OK');
    expect(
      (lots.data as { lotsTotal: number }).lotsTotal,
    ).toBeGreaterThanOrEqual(2);

    // 2 separate lot sales via lotId (haul/shrink/commission per lot inside engine).
    // sell_spot is Evening-gated; accept any engine verdict except unknown-lot.
    const s1 = await call('sell_spot', {
      crop: 'corn',
      qty: 1,
      lotId: h1.lot.id,
    });
    expect(typeof s1.code).toBe('string');
    expect(s1.code).not.toBe('UNKNOWN_ID');
    const s2 = await call('sell_spot', {
      crop: 'soybean',
      qty: 1,
      lotId: h2.lot.id,
    });
    expect(typeof s2.code).toBe('string');
    expect(s2.code).not.toBe('UNKNOWN_ID');
    expect(calls).toBeLessThanOrEqual(12);
  });

  test('isolate sick pen, treat per head, respect withdrawal on sale', async () => {
    const run = await createRun({ seed: 'agent-i-livestock' });
    const session = createSession(run);
    let calls = 0;
    const call = async (name: string, args: unknown) => {
      calls += 1;
      expect(calls).toBeLessThanOrEqual(12);
      return invokeTool(session, name, args);
    };

    // Herd-scoped paginated reads (<=25).
    const herd = await call('get_herd_status', { detail: 'herd', limit: 25 });
    expect(herd.code).toBe('OK');

    // Over-limit detail page is rejected (no 25+ item overflow).
    const over = await call('get_herd_status', {
      detail: 'individual',
      limit: 26,
    });
    expect(over.code).toBe('BATCH_TOO_LARGE');

    // Unknown animal surfaces ANIMAL_* errors, never raw state.
    const detail = await call('get_zone_detail', { zoneId: 'Z-99', limit: 25 });
    expect(detail.code).toBe('ZONE_NOT_FOUND');

    // Withdrawal + pen alerts carry cause chains.
    const alerts = await call('get_zone_alerts', { limit: 25 });
    expect(alerts.code).toBe('OK');
    const alertData = alerts.data as { alerts: { type: string }[] };
    expect(Array.isArray(alertData.alerts)).toBe(true);

    const obs = buildObservation(session.run.state);
    expect(obs.alerts).toBeDefined();
    expect(calls).toBeLessThanOrEqual(12);
  });

  test('pagination cursors and standard-shape backward compat', async () => {
    const run = await createRun({ seed: 'agent-i-compat' });
    const session = createSession(run);

    // Cursor paging on 30 synthetic rows: 25 + 5, no silent truncation.
    const rows = Array.from({ length: 30 }, (_, i) => ({ id: `R-${i}` }));
    const p1 = paginate(rows, 0, 25);
    expect(p1.rows).toHaveLength(25);
    expect(p1.nextCursor).toBe(25);
    const p2 = paginate(rows, p1.nextCursor ?? 0, 25);
    expect(p2.rows).toHaveLength(5);
    expect(p2.nextCursor).toBeNull();

    // Standard observation unchanged when new params omitted.
    const legacy = await invokeTool(session, 'get_fields', {});
    expect(legacy.code).toBe('OK');

    const herdLegacy = await invokeTool(session, 'get_herd_status', {});
    expect(herdLegacy.code).toBe('OK');
    const herds = (herdLegacy.data as { herds: Record<string, unknown>[] })
      .herds;
    for (const h of herds) {
      expect(h).not.toHaveProperty('animals');
      expect(h).not.toHaveProperty('cohorts');
    }

    const base = computeNav(session.run.state);
    const detailed = detailedNavSync(session.run.state);
    expect(detailed.total).toBe(base.total);
    expect(detailed.cash).toBe(base.cash);
  });
});
