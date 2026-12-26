/** Round-21 farm/market: published herd and field facts surface in the pickers. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FarmDesk } from '../src/components/game/farm-desk.tsx';
import { buildEntityOptions } from '../src/game/entity-options.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r21-agent2]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 12, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0 },
    alerts: [],
    deadlines: [],
    workOrders: [],
    fields: [],
    herds: [],
    ...overrides,
  } as unknown as TurnContext;
}

describe('round-21 entity picker detail rows', () => {
  test('herd options carry the published production and condition facts', () => {
    const options = buildEntityOptions(
      context({
        herds: [
          {
            id: 'H-001',
            speciesId: 'dairy',
            head: 40,
            healthPct: 96,
            productUnits: 320,
            avgWeightKg: 610,
            lactationDay: 120,
            feedReserveKg: 2_400,
            waterReserveL: 1_800,
            thi: 72,
          },
        ],
        housings: [],
        desks: {},
      }),
    );
    const detail = options['herdId']?.[0]?.detail ?? '';
    expect(detail).toContain('320 product units');
    expect(detail).toContain('avg 610 kg');
    expect(detail).toContain('lactation day 120');
    expect(detail).toContain('feed 2400 kg');
    expect(detail).toContain('water 1800 L');
    expect(detail).toContain('THI 72');
  });

  test('field options carry the GDD progress and RMA final planting day', () => {
    const options = buildEntityOptions(
      context({
        fields: [
          {
            fieldId: 'F-001',
            acres: 40,
            gddFraction: 0.42,
            finalPlantingDay: 150,
            trafficable: true,
          },
        ],
      }),
    );
    const detail = options['fieldId']?.[0]?.detail ?? '';
    expect(detail).toContain('GDD 42%');
    expect(detail).toContain('final planting day 150');
  });

  test('FarmDesk herd care row shows the published product units', () => {
    const html = renderToStaticMarkup(
      createElement(FarmDesk, {
        context: context({
          herds: [
            {
              id: 'H-001',
              speciesId: 'dairy',
              head: 40,
              productUnits: 320,
            },
          ],
          desks: {
            readiness: {
              herdCare: [
                {
                  herdId: 'H-001',
                  due: [],
                  withdrawalTicks: 0,
                  blockedCapabilities: [],
                  alternatives: [],
                },
              ],
            },
          },
        }),
        actions: [],
      }),
    );
    expect(html).toContain('320 product units');
  });
});
