/** Narrow dead-seam wiring: processor payout, lot temperature, piglet catalog, certification audit. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  createCertificationApplication,
  ORGANIC_TRANSITIONAL_DEFINITION,
} from '../../src/farmbench/engine/certifications.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { createFinanceSystem } from '../../src/farmbench/engine/finance-system.ts';
import { processorTransportSettlement } from '../../src/farmbench/engine/livestock-processing.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#narrow-seams]]
describe('processor payout uses the transport settlement multiplier', () => {
  test('send_to_processing pays from the derived processor transport outcome', async () => {
    const run = await createRun({ seed: 'seam-proc-multiplier' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        livestock: [
          {
            id: 'H-PROC-SEAM',
            speciesId: 'layer',
            head: 10,
            valueCents: 0,
          },
        ],
      },
    });
    const result = await invokeTool(session, 'send_to_processing', {
      species: 'layer',
      headCount: 10,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      basePayoutCents: number;
      payoutCents: number;
      effectiveHead: number;
      transportPayoutMultiplier: number;
      welfareScore: number;
    };
    const settlement = processorTransportSettlement({
      condition: 'standard',
      hours: 4,
      head: 10,
      welfareScore: data.welfareScore,
    });
    expect(data.transportPayoutMultiplier).toBe(settlement.payoutMultiplier);
    const payoutPerHead = data.basePayoutCents / 10;
    expect(data.payoutCents).toBe(
      Math.round(
        payoutPerHead * data.effectiveHead * data.transportPayoutMultiplier,
      ),
    );
  });

  test('send_to_processing honors transport inputs and rejects unsafe journeys', async () => {
    const run = await createRun({ seed: 'seam-proc-poor-transport' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        livestock: [
          {
            id: 'H-PROC-TRANSPORT',
            speciesId: 'layer',
            head: 10,
            valueCents: 0,
          },
        ],
      },
    });
    const result = await invokeTool(session, 'send_to_processing', {
      species: 'layer',
      headCount: 10,
      transportCondition: 'poor',
      transportHours: 12,
    });
    expect(result.code).toBe('DELIVERY_REJECTED');
    expect(
      (result.data as { transportScore: number }).transportScore,
    ).toBeLessThan(45);
    expect(session.run.state.livestock[0]?.head).toBe(10);
  });
});

describe('spot sale risk reads real storage temperature', () => {
  const sellWithTemperature = async (
    binTemperatureC: number | undefined,
  ): Promise<Record<string, unknown>> => {
    const run = await createRun({ seed: 'seam-sell-spot-temp' });
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: { ...run.state.clock, phase: 'evening' as const },
        inventory: [
          {
            id: 'LOT-WARM',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 50_000,
            moisturePct: 16,
            wetHoldingHours: 60,
            ...(binTemperatureC === undefined ? {} : { binTemperatureC }),
          },
        ],
      },
    });
    const result = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 100,
      lotId: 'LOT-WARM',
    });
    expect(result.code).toBe('OK');
    return result.data as Record<string, unknown>;
  };

  test('a warm bin grades sample while the neutral fallback stays clean', async () => {
    const warm = await sellWithTemperature(32);
    expect(warm['mycotoxinSuspect']).toBe(true);
    expect(warm['grade']).toBe('sample');
    const neutral = await sellWithTemperature(undefined);
    expect(neutral['mycotoxinSuspect']).toBe(false);
    expect(neutral['grade']).toBe('US No. 1');
  });
});

describe('piglet young stock is catalog-representable', () => {
  test('the piglet product is mapped from the swine species', async () => {
    const catalog = await loadCatalogBundle();
    const piglet = catalog.products.products.find(
      (product) => product.id === 'piglet',
    );
    expect(piglet).toBeDefined();
    expect(piglet?.base_price.unit).toBe('head');
    expect(piglet?.base_price.amount_cents).toBeGreaterThan(0);
    const swine = catalog.animals.animals.find(
      (animal) => animal.id === 'swine',
    );
    expect(swine?.products).toContain('piglet');
  });
});

describe('certification night audit runs in the live night pass', () => {
  test('an active claim is audited while a default night stays untouched', async () => {
    const run = await createRun({ seed: 'seam-cert-night' });
    const clock = {
      ...run.state.clock,
      day: 50,
      phase: 'night' as const,
      ticks: 199,
    };
    const application = createCertificationApplication({
      id: 'CERT-NIGHT-SEAM',
      definition: ORGANIC_TRANSITIONAL_DEFINITION,
      clock,
      acres: 1,
    });
    const crafted: FarmState = {
      ...run.state,
      clock,
      extendedSystems: {
        ...run.state.extendedSystems,
        certifications: { applications: [application] },
      },
    };
    const audited = createFinanceSystem().run(crafted, {
      completedClock: clock,
      seed: 'seam-cert-night',
    });
    expect(
      audited.programsState?.applications.some((entry) =>
        entry.startsWith('certification_audited:'),
      ),
    ).toBe(true);
    const plain = createFinanceSystem().run(
      { ...run.state, clock },
      { completedClock: clock, seed: 'seam-cert-night' },
    );
    expect(
      plain.programsState?.applications.some((entry) =>
        entry.startsWith('certification_audited:'),
      ),
    ).toBe(false);
  });
});
