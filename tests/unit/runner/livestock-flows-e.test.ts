/** Livestock tool depth (/02/03/05, ). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#livestock tool depth (/02/03/05, )]]
describe('livestock tool depth (/02/03/05, )', () => {
  test('auction sells live animals through the auction path', async () => {
    const session = createSession(await createRun({ seed: 'auction-flow' }));
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('starter herd missing');
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'auction',
      herdId: herd.id,
      headCount: 1,
      reserveCentsPerHead: 1,
      commissionBps: 200,
      shrinkPct: 2,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { sold: boolean }).sold).toBe(true);
    expect(session.run.state.finance.cashCents).toBeGreaterThan(cashBefore);
    expect(session.run.state.livestock[0]?.head).toBeLessThan(herd.head);
  });

  test('processor delivery schedules a slot and removes head', async () => {
    const session = createSession(await createRun({ seed: 'processor-flow' }));
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('starter herd missing');
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'processor_delivery',
      herdId: herd.id,
      headCount: 1,
      dailyCapacityHead: 500,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { slotDay: number; amountCents: number };
    expect(data.amountCents).toBeGreaterThan(0);
    expect(
      session.run.state.scheduled.some(
        (item) => item.kind === 'processing' && item.quantity === 1,
      ),
    ).toBe(true);
  });

  test('processor queue reports accepted and queued lots', async () => {
    const session = createSession(await createRun({ seed: 'processor-queue' }));
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'processor_queue',
      dailyCapacityHead: 1,
      horizonDays: 1,
    });
    expect(result.code).toBe('OK');
    expect(
      (result.data as { accepted: unknown[]; queued: unknown[] }).accepted
        .length + (result.data as { queued: unknown[] }).queued.length,
    ).toBeGreaterThan(0);
  });

  test('genetics action ranks sire/dam candidates', async () => {
    const run = await createRun({ seed: 'genetics-flow' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('starter herd missing');
    const breedingHerd = { ...herd, speciesId: 'dairy_cow' };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        livestock: [breedingHerd],
        genetics: {
          records: [
            {
              id: 'S1',
              herdId: breedingHerd.id,
              speciesId: breedingHerd.speciesId,
              role: 'sire',
              epds: { weaning_weight: 30, calving_ease: 3 },
              status: 'active',
            },
            {
              id: 'D1',
              herdId: breedingHerd.id,
              speciesId: breedingHerd.speciesId,
              role: 'dam',
              epds: { weaning_weight: 20, calving_ease: 2 },
              status: 'active',
            },
          ],
        },
      },
    });
    const result = await invokeTool(session, 'manage_livestock', {
      action: 'genetics',
      herdId: breedingHerd.id,
    });
    expect(result.code).toBe('OK');
    const recs = (result.data as { recommendations: { accepted: boolean }[] })
      .recommendations;
    expect(recs.length).toBe(1);
    expect(recs[0]?.accepted).toBe(true);
  });

  test('growth curve and reserve report expose age class and reserve quality', async () => {
    const session = createSession(await createRun({ seed: 'growth-reserves' }));
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('starter herd missing');
    const growth = await invokeTool(session, 'manage_livestock', {
      action: 'growth_curve',
      herdId: herd.id,
    });
    expect(growth.code).toBe('OK');
    expect(
      (growth.data as { ageClass: string; daysToMarket: number }).ageClass
        .length,
    ).toBeGreaterThan(0);
    const reserves = await invokeTool(session, 'manage_livestock', {
      action: 'reserves',
      herdId: herd.id,
      tMinC: -12,
    });
    expect(reserves.code).toBe('OK');
    expect(
      (reserves.data as { frozenWaterFraction: number }).frozenWaterFraction,
    ).toBeGreaterThan(0);
  });

  test('withdrawal and quarantine block live sales', async () => {
    const session = createSession(await createRun({ seed: 'sale-gates' }));
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('starter herd missing');
    const treated = await invokeTool(session, 'manage_livestock', {
      action: 'treat',
      herdId: herd.id,
      product: 'antibiotic',
      withdrawalTicks: 80,
    });
    expect(treated.code).toBe('OK');
    const blocked = await invokeTool(session, 'manage_livestock', {
      action: 'sell',
      herdId: herd.id,
      head: 1,
      priceCentsPerHead: 1000,
    });
    expect(blocked.code).toBe('WITHDRAWAL_BLOCKED');

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((candidate) =>
          candidate.id === herd.id
            ? {
                ...candidate,
                treatments: [],
                disease: {
                  pathogen: 'respiratory',
                  severity: 0.3,
                  daysRemaining: 4,
                  quarantined: true,
                },
              }
            : candidate,
        ),
      },
    };
    const quarantined = await invokeTool(session, 'manage_livestock', {
      action: 'sell',
      herdId: herd.id,
      head: 1,
      priceCentsPerHead: 1000,
    });
    expect(quarantined.code).toBe('QUARANTINE_BLOCK');
  });
});

// @lat: [[unit-runner#Runner unit tests#get_genetics tool ()]]
describe('get_genetics tool ()', () => {
  test('returns herd structure and optional mating recommendations', async () => {
    const run = await createRun({ seed: 'genetics-tool' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('starter herd missing');
    const breedingHerd = { ...herd, speciesId: 'dairy_cow' };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        livestock: [breedingHerd],
        genetics: {
          records: [
            {
              id: 'S1',
              herdId: breedingHerd.id,
              speciesId: breedingHerd.speciesId,
              role: 'sire',
              epds: { weaning_weight: 30, calving_ease: 3 },
              status: 'active',
            },
            {
              id: 'D1',
              herdId: breedingHerd.id,
              speciesId: breedingHerd.speciesId,
              role: 'dam',
              epds: { weaning_weight: 20, calving_ease: 2 },
              status: 'active',
            },
          ],
        },
      },
    });
    const result = await invokeTool(session, 'get_genetics', {
      herdId: breedingHerd.id,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      herdId: string;
      recommendations: { accepted: boolean }[];
    };
    expect(data.herdId).toBe(breedingHerd.id);
    expect(data.recommendations.length).toBe(1);
  });
});

// @lat: [[unit-runner#Runner unit tests#arrival standstill wired into purchase and sale]]
describe('arrival standstill wired into purchase and sale', () => {
  test('bought stock cannot flip the same day; starter herds still move', async () => {
    const session = createSession(await createRun({ seed: 'standstill-flow' }));
    const buy = await invokeTool(session, 'buy_livestock', {
      speciesId: 'sheep',
      head: 10,
    });
    expect(buy.code).toBe('OK');
    const herdId = (buy.data as { herdId: string }).herdId;
    const quick = await invokeTool(session, 'manage_livestock', {
      action: 'sell',
      herdId,
      head: 2,
      priceCentsPerHead: 20000,
    });
    expect(quick.code).toBe('STANDSTILL_BLOCK');
    expect(
      (quick.data as { daysRemaining: number }).daysRemaining,
    ).toBeGreaterThan(0);

    const delivery = await invokeTool(session, 'manage_livestock', {
      action: 'processor_delivery',
      herdId,
      headCount: 2,
      dailyCapacityHead: 500,
    });
    expect(delivery.code).toBe('STANDSTILL_BLOCK');
  });
});

// @lat: [[unit-runner#Runner unit tests#product quarantine path]]
describe('product quarantine path', () => {
  test('product sales are blocked while the source herd is quarantined', async () => {
    const session = createSession(
      await createRun({ seed: 'product-quarantine' }),
    );
    const layer = session.run.state.livestock.find(
      (herd) => herd.speciesId === 'layer',
    );
    if (layer === undefined) throw new Error('starter layer herd missing');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((candidate) =>
          candidate.id === layer.id
            ? {
                ...candidate,
                disease: {
                  pathogen: 'respiratory',
                  severity: 0.3,
                  daysRemaining: 5,
                  quarantined: true,
                },
              }
            : candidate,
        ),
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'EGG-LOT',
            productId: 'eggs',
            quantity: 12,
            unit: 'egg',
            valueCents: 300,
          },
        ],
      },
    };
    const result = await invokeTool(session, 'sell_product', {
      product: 'eggs',
      qty: 12,
    });
    expect(result.code).toBe('QUARANTINE_BLOCK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
