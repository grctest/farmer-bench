/** Weather-driven processor pickup preview, shrink/grade, and manage_pickup. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  PICKUP_FORCED_MISS_PRECIP_MM,
  PICKUP_GRADE_DOWNGRADE_PCT,
  PICKUP_WEATHER_SHRINK_MAX_PCT,
  processorPickupOutcome,
  processorPickupRisk,
  processorPickupRiskPreview,
} from '../../../src/farmbench/engine/livestock-health.ts';
import { processorPickupFromSale } from '../../../src/farmbench/engine/livestock-processing.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

describe('processor pickup weather risk', () => {
  test('preview is unknown beyond the 7-day forecast horizon', () => {
    const far = processorPickupRiskPreview({
      seed: 'seed1',
      yearIndex: 0,
      day: 1,
      dueDay: 15,
    });
    expect(far.riskBand).toBe('unknown');
    expect(far.missProbability).toBeNull();
    expect(far.forecastAvailable).toBe(false);

    const nextYear = processorPickupRiskPreview({
      seed: 'seed1',
      yearIndex: 0,
      day: 360,
      dueDay: 3,
      dueYearIndex: 1,
    });
    expect(nextYear.riskBand).toBe('unknown');
    expect(nextYear.missProbability).toBeNull();
  });

  test('preview within 7 days uses the forecast, not future truth', () => {
    const near = processorPickupRiskPreview({
      seed: 'seed1',
      yearIndex: 0,
      day: 1,
      dueDay: 3,
    });
    expect(near.forecastAvailable).toBe(true);
    expect(near.riskBand).not.toBe('unknown');
    expect(typeof near.missProbability).toBe('number');
    expect(near.horizonDays).toBe(2);
  });

  test('forced heat applies a payment cut, capped shrink and grade downgrade', () => {
    let outcome = processorPickupOutcome({
      seed: 'heat-pickup',
      day: 1,
      yearIndex: 0,
      phase: 'night',
      itemId: 'PROC-HEAT',
      welfareScore: 80,
      precipMm: 0,
      tMaxC: 40,
    });
    if (!outcome.missed) {
      for (let index = 0; index < 100 && !outcome.missed; index += 1) {
        outcome = processorPickupOutcome({
          seed: 'heat-pickup',
          day: 1,
          yearIndex: 0,
          phase: 'night',
          itemId: `PROC-HEAT-${index}`,
          welfareScore: 80,
          precipMm: 0,
          tMaxC: 40,
        });
      }
    }
    expect(outcome.missed).toBe(true);
    expect(outcome.reason).toBe('WEATHER');
    expect(outcome.penaltyPct).toBe(20);
    expect(outcome.shrinkPct).toBe(PICKUP_WEATHER_SHRINK_MAX_PCT);
    expect(outcome.gradeDowngrade).toBe(true);
    expect(
      processorPickupRisk({ precipMm: PICKUP_FORCED_MISS_PRECIP_MM }).shrinkPct,
    ).toBeLessThanOrEqual(PICKUP_WEATHER_SHRINK_MAX_PCT);
    expect(PICKUP_GRADE_DOWNGRADE_PCT).toBeGreaterThan(0);
  });

  test('product pickup rows carry the sold unit and restore provenance', () => {
    const eggs = processorPickupFromSale({
      herdId: 'H-LAYER',
      species: 'layer',
      head: 120,
      unit: 'egg',
      amountCents: 3_309,
      yearIndex: 0,
      day: 1,
      scheduledCount: 0,
      soldProductId: 'eggs',
      inventoryUnit: 'egg',
      inventoryBookValueCents: 2_000,
    });
    expect(eggs.unit).toBe('egg');
    expect(eggs.soldProductId).toBe('eggs');
    const head = processorPickupFromSale({
      herdId: 'H-LAYER',
      species: 'layer',
      head: 5,
      amountCents: 752,
      yearIndex: 0,
      day: 1,
      scheduledCount: 0,
    });
    expect(head.unit).toBe('head');
  });

  test('get_herd_status returns unknown for a 14-day pickup', async () => {
    const session = createSession(await createRun({ seed: 'seed1' }));
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        scheduled: [
          ...session.run.state.scheduled,
          {
            id: 'PROC-FAR',
            dueDay: Math.min(365, session.run.state.clock.day + 14),
            dueYearIndex: session.run.state.clock.yearIndex,
            kind: 'processing',
            amountCents: 1_000,
            productId: herd.speciesId,
            quantity: 1,
            unit: 'head',
          },
        ],
      },
    };
    const status = await invokeTool(session, 'get_herd_status', {
      herdId: herd.id,
    });
    const rows = (status.data as { herds?: Record<string, unknown>[] }).herds;
    const row = rows?.[0];
    expect(row?.['processorPickupRisk']).toBe('unknown');
    expect(row?.['processorPickupMissProbability']).toBeNull();
    expect(Array.isArray(row?.['processorPickups'])).toBe(true);
  });

  test('observation reports unknown risk and carries the full readout', async () => {
    const run = await createRun({ seed: 'pickup-risk-observation' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    const observation = buildObservation({
      ...run.state,
      scheduled: [
        ...run.state.scheduled,
        {
          id: 'PROC-OBS',
          dueDay: Math.min(365, run.state.clock.day + 14),
          dueYearIndex: run.state.clock.yearIndex,
          kind: 'processing' as const,
          amountCents: 1_000,
          productId: herd.speciesId,
          quantity: 1,
          unit: 'head',
        },
      ],
    }) as unknown as {
      herds?: readonly {
        processorPickupRisk?: string;
        processorPickupMissProbability?: number | null;
        processorPickupForcedMiss?: boolean;
        processorPickupForecastAvailable?: boolean;
      }[];
    };
    const block = observation.herds?.[0];
    expect(block?.processorPickupRisk).toBe('unknown');
    expect(block?.processorPickupMissProbability).toBeNull();
    expect(block?.processorPickupForcedMiss).toBe(false);
    expect(block?.processorPickupForecastAvailable).toBe(false);
  });

  test('manage_pickup reschedules and cancels a booked pickup', async () => {
    const session = createSession(await createRun({ seed: 'manage-pickup' }));
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('missing herd');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        scheduled: [
          ...session.run.state.scheduled,
          {
            id: 'PROC-MANAGE',
            dueDay: session.run.state.clock.day + 3,
            dueYearIndex: session.run.state.clock.yearIndex,
            kind: 'processing',
            amountCents: 1_000,
            productId: herd.speciesId,
            quantity: 1,
            unit: 'head',
            soldProductId: 'eggs',
            inventoryUnit: 'egg',
            inventoryBookValueCents: 400,
            sourceHerdId: herd.id,
            headAlreadyRemoved: 0,
          },
        ],
      },
    };
    const moved = await invokeTool(session, 'manage_pickup', {
      action: 'reschedule_pickup',
      id: 'PROC-MANAGE',
      pickupDay: session.run.state.clock.day + 5,
    });
    expect(moved.code).toBe('OK');
    const rescheduled = session.run.state.scheduled.find(
      (item) => item.id === 'PROC-MANAGE',
    );
    expect(rescheduled?.dueDay).toBe(session.run.state.clock.day + 5);
    const cancelled = await invokeTool(session, 'manage_pickup', {
      action: 'cancel_pickup',
      id: 'PROC-MANAGE',
    });
    expect(cancelled.code).toBe('OK');
    expect(
      session.run.state.scheduled.some((item) => item.id === 'PROC-MANAGE'),
    ).toBe(false);
  });
});
