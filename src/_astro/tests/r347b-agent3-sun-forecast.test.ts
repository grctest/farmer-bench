/** Round 347b: energy site card shows the 80% solar forecast band. */
import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { WaterDesk } from '../src/components/game/water-desk.tsx';
import { harnessContext } from '../src/dev/dialog-context.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#r347b-agent3-sun-forecast]]
describe('energy site sun forecast band', () => {
  test('renders the p10-p90 band from the field weather outlook', () => {
    const base = harnessContext() as unknown as TurnContext;
    const context = {
      ...base,
      records: [
        ...(base.records ?? []),
        {
          id: 'ES-1',
          kind: 'energy_site',
          fields: {
            technology: 'solar',
            capacityKw: 10,
            fieldId: 'F-1',
            solarMjToday: 5.2,
            todayKwh: 35,
          },
        },
      ],
      desks: {
        ...(base.desks ?? {}),
        weather: {
          ...(base.desks?.weather ?? {}),
          fieldOutlooks: [
            {
              fieldId: 'F-1',
              day: 3,
              settled: {
                tMinC: 4,
                tMaxC: 16,
                precipMm: 0,
                relativeHumidityPct: 50,
              },
              forecast: {
                basis: 'engine-band',
                settlementInput: false,
                tMinC: 5,
                tMaxC: 17,
                precipMm: 0,
                relativeHumidityPct: 50,
                band: {
                  targetDay: 3,
                  horizonDays: 2,
                  uncertaintyLabel: 'central 80%',
                  basis: 'engine-band',
                  settlementInput: false,
                  tMinC: { p10: 2, p50: 5, p90: 8 },
                  tMaxC: { p10: 14, p50: 17, p90: 20 },
                  precipMm: { p10: 0, p50: 0, p90: 1 },
                  et0Mm: { p10: 1, p50: 2, p90: 3 },
                  solarMj: { p10: 3.1, p50: 4.8, p90: 6.2 },
                  windMs: { p10: 1, p50: 2, p90: 4 },
                  relativeHumidityPct: { p10: 40, p50: 50, p90: 60 },
                },
              },
            },
          ],
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(WaterDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Sun forecast (80%)');
    expect(html).toContain('3.1–6.2 MJ/m²');
  });

  test('renders the published grid export share beside the export credit', () => {
    const base = harnessContext() as unknown as TurnContext;
    const context = {
      ...base,
      desks: {
        ...(base.desks ?? {}),
        sales: {
          ...(base.desks?.sales ?? {}),
          energyExport: {
            exportMeterKwh: 1_000,
            tariffCentsPerKwh: 12,
            creditCents: 12_000,
            exportSharePct: 50,
            enablingTool: 'settle_power_export',
          },
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(WaterDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Export share');
    expect(html).toContain('50% of generation');
    expect(html).toContain('routes 50% of generation to the grid');
  });
});
