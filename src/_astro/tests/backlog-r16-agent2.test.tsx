/** Round-16 component-only readouts for the contractor booking wizard and desk. */
import { afterEach, describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import type { GameActionView } from '../src/game/types';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r16-agent2]]
const { Window } = await import('happy-dom');
const window = new Window({ url: 'http://localhost/play?session=A' });
const globals = globalThis as Record<string, unknown>;
globals['window'] = window;
globals['document'] = window.document;
globals['navigator'] = window.navigator;
globals['HTMLElement'] = window.HTMLElement;
globals['Node'] = window.Node;
globals['MutationObserver'] = window.MutationObserver;
globals['getComputedStyle'] = window.getComputedStyle.bind(window);
globals['IS_REACT_ACT_ENVIRONMENT'] = true;

const React = await import('react');
const { createRoot } = await import('react-dom/client');
const { renderToStaticMarkup } = await import('react-dom/server');
const { fireEvent, getByRole, queryAllByText } = await import(
  '@testing-library/dom'
);
const { ContractorBookingWizard } = await import(
  '../src/components/game/contractor-booking-wizard.tsx'
);
const { ContractorDesk } = await import(
  '../src/components/game/contractor-desk.tsx'
);
const { WeatherStrip } = await import(
  '../src/components/game/weather-strip.tsx'
);
const { CounterpartyPanel } = await import(
  '../src/components/game/counterparty-panel.tsx'
);
const { DayRecapDialog } = await import(
  '../src/components/game/day-recap-dialog.tsx'
);
const { WaterDesk } = await import(
  '../src/components/game/water-desk.tsx'
);
const { harnessContext } = await import('../src/dev/dialog-context.ts');
const { auctionRows } = await import('../src/game/land-plan.ts');
const { LandDesk } = await import('../src/components/game/land-desk.tsx');
const { ProcessingDesk } = await import(
  '../src/components/game/processing-desk.tsx'
);
const { EquipmentDesk } = await import(
  '../src/components/game/equipment-desk.tsx'
);
const { PerennialDesk } = await import(
  '../src/components/game/perennial-desk.tsx'
);

const act = React.act;

const quote = {
  firstWeek: 6,
  weeks: [
    {
      weekIndex: 6,
      quotedRateCents: 4_500,
      baseRateCents: 4_200,
      remainingCapacityPct: 0,
      availableCrewDays: 0,
      poolCrewDays: 10,
      bookedCrewDays: 10,
    },
    {
      weekIndex: 7,
      quotedRateCents: 5_000,
      baseRateCents: 4_600,
      remainingCapacityPct: 60,
      availableCrewDays: 6,
      poolCrewDays: 10,
      bookedCrewDays: 4,
    },
  ],
  nextAvailableWeek: 7,
  nextWeekWithCapacity: 7,
  peakWeek: 6,
  nextAction: 'hire_contractor',
};

const bookings = [
  {
    id: 'BK-1',
    kind: 'contractor_booking',
    dueDay: 50,
    dueYearIndex: 0,
    amountCents: 100_000,
    service: 'trucking',
    weekIndex: 6,
    crewDays: 2,
    lockedCostCents: 100_000,
    ratePerAcre: 5_000,
    cancellationPenaltyCents: 25_000,
    status: 'booked',
    standStage: 'reproductive',
    recordedOnly: true,
    nextEnablingTool: 'haul_load',
  },
  {
    id: 'BK-2',
    kind: 'contractor_booking',
    dueDay: 60,
    dueYearIndex: 0,
    amountCents: 50_000,
    service: 'spraying',
    standStage: 'vegetative',
  },
];

function context(): TurnContext {
  return {
    session: { day: 42, roundsLeft: 4 },
    observation: {},
    weather: { today: null, days: [] },
    alerts: [],
    deadlines: [],
    fields: [
      {
        fieldId: 'F-001',
        acres: 40,
        cropId: 'corn',
        stage: 'vegetative',
        soilTemperatureC: 8.5,
        minSoilTempC: 10,
        plantingGateOpen: false,
        soilWaterMm: 25,
        trafficable: true,
      },
      {
        fieldId: 'F-002',
        acres: 80,
        cropId: 'wheat',
        stage: 'tillering',
        trafficable: false,
        trafficabilityReason: 'saturated',
      },
    ],
    herds: [],
    workOrders: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    finance: { cashCents: 500_000, debtCents: 0, operatingLineCents: 0 },
    desks: {
      contractor: {
        bookings,
        quotes: { trucking: quote, spraying: quote },
        contractorScore: 62,
        contractorBand: 'steady',
        contractorAllocationFactor: 1.05,
        npcContractorCapacityPct: 40,
      },
    },
  } as unknown as TurnContext;
}

const hireAction: GameActionView = {
  id: 'hire_contractor',
  toolName: 'hire_contractor',
  label: 'Hire contractor',
  description: 'Hire a contractor crew by the acre.',
  available: true,
  propertyKeys: ['field_id', 'service', 'start_day', 'acres'],
  suggestedValues: {},
  targets: [],
  inputs: [],
} as unknown as GameActionView;

let mounted:
  | {
      readonly root: ReturnType<typeof createRoot>;
      readonly container: HTMLElement;
    }
  | undefined;

async function render(element: React.ReactElement): Promise<HTMLElement> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  mounted = { root, container };
  await act(async () => {
    root.render(element);
  });
  return container;
}

async function interact(run: () => void): Promise<void> {
  await act(async () => {
    run();
  });
}

afterEach(() => {
  mounted?.root.unmount();
  mounted?.container.remove();
  mounted = undefined;
});

function wizard(actions: readonly GameActionView[]): React.ReactElement {
  return React.createElement(ContractorBookingWizard, {
    context: context(),
    actions,
    onOpenAction: () => undefined,
    onClose: () => undefined,
  });
}

async function goToWeekStep(container: HTMLElement): Promise<void> {
  await interact(() =>
    fireEvent.click(getByRole(container, 'button', { name: 'Review' })),
  );
  await interact(() =>
    fireEvent.click(getByRole(container, 'button', { name: 'Review' })),
  );
}

describe('contractor booking wizard readouts', () => {
  test('renders published field soil, gate, water and trafficability', async () => {
    const container = await render(wizard([hireAction]));
    expect(container.textContent).toContain('soil 8.5°C / min 10°C');
    expect(container.textContent).toContain('gate closed');
    expect(container.textContent).toContain('25 mm water');
    expect(container.textContent).toContain(
      'not trafficable (saturated)',
    );
  });

  test('week step shows date span, peak, next available week and 44px targets', async () => {
    const container = await render(wizard([hireAction]));
    await goToWeekStep(container);
    expect(container.textContent).toContain('day 43–49');
    expect(container.textContent).toContain('day 50–56');
    expect(container.textContent).toContain('peak');
    expect(container.textContent).toContain('Next week with capacity: week 7');
    expect(container.textContent).toContain('full — pick another week');
    const weekSeven = getByRole(container, 'button', { name: /week 7/ });
    expect(weekSeven.getAttribute('aria-pressed')).toBe('true');
    expect(weekSeven.className).toContain('min-h-11');
  });

  test('preview names recorded-only hire and open crew-days', async () => {
    const container = await render(wizard([hireAction]));
    await interact(() =>
      fireEvent.click(getByRole(container, 'button', { name: 'Review' })),
    );
    await interact(() =>
      fireEvent.click(getByRole(container, 'button', { name: 'Trucking' })),
    );
    await interact(() =>
      fireEvent.click(getByRole(container, 'button', { name: 'Review' })),
    );
    await interact(() =>
      fireEvent.click(getByRole(container, 'button', { name: 'Review' })),
    );
    expect(container.textContent).toContain('This is a recorded-only hire');
    expect(container.textContent).toContain('haul_load');
    expect(container.textContent).toContain('Open crew-days this week: 6');
  });

  test('names the missing hire action instead of a silent no-op', async () => {
    const container = await render(wizard([]));
    await goToWeekStep(container);
    expect(container.textContent).toContain(
      'hire_contractor is not offered in this phase',
    );
    const next = getByRole(container, 'button', { name: 'Review' });
    expect((next as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('weather strip climate regime', () => {
  test('renders the published ClimateDeskView regime and extreme pack', () => {
    const html = renderToStaticMarkup(
      React.createElement(WeatherStrip, {
        weather: undefined,
        climate: {
          regime: {
            regimeId: 'drought',
            kind: 'drought',
            severity: 2,
            endsYearIndex: 1,
            endsDay: 120,
          },
          enabledExtremePack: ['heatWave', 'dustStorm'],
          truncated: true,
        },
      }),
    );
    expect(html).toContain('climate drought');
    expect(html).toContain('severity 2');
    expect(html).toContain('ends day 120');
    expect(html).toContain('extreme pack: heatWave, dustStorm');
    expect(html).toContain('extreme pack truncated');
  });
});

describe('counterparty neighbour distance', () => {
  test('renders published neighbour distance and bearing on the row', () => {
    const html = renderToStaticMarkup(
      React.createElement(CounterpartyPanel, {
        records: [],
        community: {
          neighbours: [
            {
              id: 'N-1',
              name: 'Valley Food Bank',
              kind: 'food_bank',
              distanceKm: 12.4,
              bearing: 135,
              standing: 60,
            },
          ],
        },
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('12.4 km');
    expect(html).toContain('135°');
  });
});

describe('day recap cancelled work orders', () => {
  test('renders night.cancelledWorkOrders with its reason', () => {
    const html = renderToStaticMarkup(
      React.createElement(DayRecapDialog, {
        open: true,
        day: 12,
        nextDay: 13,
        delta: { cashDeltaCents: 0, newMessages: 0 } as never,
        suggestions: [],
        context: {
          session: { phase: 'morning' },
          nightClose: {
            day: 12,
            completedWorkOrders: [],
            cancelledWorkOrders: [
              {
                id: 'WO-9',
                operation: 'spraying',
                fieldId: 'F-1',
                reason: 'auto-cancelled after 7 paused days',
              },
            ],
          },
        } as never,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('Cancelled:');
    expect(html).toContain('spraying WO-9 - auto-cancelled after 7 paused days');
  });
});

describe('day recap tool labels', () => {
  test('renders a night-close tool as a player label with the raw id as a title', () => {
    const html = renderToStaticMarkup(
      React.createElement(DayRecapDialog, {
        open: true,
        day: 12,
        nextDay: 13,
        delta: { cashDeltaCents: 0, newMessages: 0 } as never,
        suggestions: [],
        context: {
          session: { phase: 'morning' },
          reviewBacklog: { criticalUnreviewed: 1, taskIds: ['T-1'] },
        } as never,
        onClose: () => undefined,
      }),
    );
    expect(html).toContain('Check task queue');
    expect(html).toContain('title="get_task_queue"');
  });
});

describe('water desk winterisation projected fields', () => {
  test('renders infrastructure winterisation projectedFields', () => {
    const base = harnessContext();
    const context = {
      ...base,
      desks: {
        ...(base.desks ?? {}),
        infrastructure: {
          winterisation: {
            deadlineDay: 300,
            dueCount: 1,
            burstCostEstimateCents: 50_000,
            forecastMinC: -3,
            freezeRiskTonight: true,
            exposureBand: 'high',
            basis: 'engine',
            settlementInput: true,
            projectedFields: ['F-001', 'F-002'],
          },
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      React.createElement(WaterDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Projected fields: F-001, F-002');
    expect(html).toContain('exposure high');
  });
});

describe('land auction neighbour bids', () => {
  test('reads neighbour bid fields and renders the auction columns', () => {
    const rows = auctionRows([
      {
        id: 'LOT-1',
        kind: 'land_auction',
        fields: {
          openingBidCents: 10_000,
          reserveCents: 20_000,
          reserveCentsPerAcre: 500,
          topNeighbourBidCentsPerAcre: 150_000,
          neighbourBidCount: 3,
          isOpen: true,
          windowCode: 'OK',
          daysUntilClose: 4,
        },
      } as never,
    ]);
    expect(rows[0]?.topNeighbourBidCentsPerAcre).toBe(150_000);
    expect(rows[0]?.neighbourBidCount).toBe(3);
    expect(rows[0]?.isOpen).toBe(true);
    expect(rows[0]?.windowCode).toBe('OK');
    expect(rows[0]?.daysUntilClose).toBe(4);
    expect(rows[0]?.reserveCentsPerAcre).toBe(500);
    const base = harnessContext();
    const html = renderToStaticMarkup(
      React.createElement(LandDesk, {
        context: {
          ...base,
          records: [
            {
              id: 'LOT-1',
              kind: 'land_auction',
              fields: {
                openingBidCents: 10_000,
                reserveCents: 20_000,
                topNeighbourBidCentsPerAcre: 150_000,
                neighbourBidCount: 3,
              },
            },
          ],
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Top neighbour bid /ac');
    expect(html).toContain('$1,500.00');
  });
});

describe('processing batch queue', () => {
  test('renders every published batch with age, expiry and spoiled state', () => {
    const base = harnessContext();
    const context = {
      ...base,
      desks: {
        valueAdded: {
          hasLines: true,
          lineCount: 1,
          maxLines: 4,
          batchCount: 2,
          batchesInFlight: 2,
          spoiledBatches: 1,
          lines: [],
          batches: [
            {
              id: 'BATCH-1',
              lineId: 'LINE-1',
              outputLotId: 'LOT-1',
              kind: 'cheese',
              producedYearIndex: 0,
              producedDay: 10,
              shelfLifeDays: 30,
              spoiled: false,
              ageDays: 5,
              daysToExpiry: 25,
              outputQuantity: 40,
              outputUnit: 'kg',
              outputGrade: 'A',
            },
            {
              id: 'BATCH-2',
              lineId: 'LINE-1',
              outputLotId: 'LOT-2',
              kind: 'butter',
              producedYearIndex: 0,
              producedDay: 2,
              shelfLifeDays: 10,
              spoiled: true,
              ageDays: 12,
              daysToExpiry: -2,
            },
          ],
          finishedLots: [],
          lineCatalog: [],
        },
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      React.createElement(ProcessingDesk, {
        context,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Batch queue · 2 in flight · 1 spoiled');
    expect(html).toContain('Batch 1');
    expect(html).toContain('age 5 d');
    expect(html).toContain('25 d left');
    expect(html).toContain('spoiled');
  });
});

describe('grain dryer air temperature', () => {
  test('renders the published airTemperatureC on the dryer card', () => {
    const base = harnessContext();
    const html = renderToStaticMarkup(
      React.createElement(EquipmentDesk, {
        context: {
          ...base,
          desks: {
            equipment: {
              dryer: {
                id: 'DRY-1',
                capacityBuPerHour: 200,
                fuelLitresPerBu: 0.4,
                airTemperatureC: 55,
              },
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Drying air');
    expect(html).toContain('55 °C');
  });
});

describe('perennial agritourism offerings', () => {
  test('renders the published offering calendar rows', () => {
    const base = harnessContext();
    const html = renderToStaticMarkup(
      React.createElement(PerennialDesk, {
        context: {
          ...base,
          desks: {
            catalogues: {
              agritourismOfferings: [
                {
                  id: 'AG-1',
                  label: 'Orchard picking weekend',
                  pricePerHeadCents: 2_500,
                  labourMinutesPerHead: 15,
                  maxHeadsPerDay: 40,
                  seasonStartDay: 120,
                  seasonEndDay: 200,
                  standingDelta: 2,
                },
              ],
            },
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Agritourism offerings');
    expect(html).toContain('Orchard picking weekend');
    expect(html).toContain('25.00');
    expect(html).toContain('max 40 heads/day');
    expect(html).toContain('day 120–200');
  });
});

describe('contractor desk booking stand stage', () => {
  test('renders the published standStage on booking rows', async () => {
    const container = await render(
      React.createElement(ContractorDesk, {
        context: context(),
        detail: undefined,
        actions: [hireAction],
        onOpenAction: () => undefined,
      }),
    );
    expect(container.textContent).toContain('reproductive');
    expect(container.textContent).toContain('vegetative');
    expect(container.textContent).toContain('$50.00');
    expect(queryAllByText(container, 'Stand').length).toBe(2);
  });
});

describe('contractor desk week booking', () => {
  test('a quote week opens hire_contractor preflagged to that week', async () => {
    const opened: Array<{
      id: string;
      prefill?: Record<string, unknown>;
    }> = [];
    const container = await render(
      React.createElement(ContractorDesk, {
        context: context(),
        detail: undefined,
        actions: [hireAction],
        onOpenAction: (id, prefill) => opened.push({ id, prefill }),
      }),
    );
    const weekButtons = queryAllByText(container, 'W7');
    expect(weekButtons.length).toBeGreaterThan(0);
    await interact(() => fireEvent.click(weekButtons[0] as HTMLElement));
    expect(opened[0]?.id).toBe('hire_contractor');
    expect(opened[0]?.prefill).toEqual({
      service: 'spraying',
      start_day: 50,
    });
  });
});

describe('equipment desk next fit window', () => {
  test('estimates the first dry forecast day honestly', () => {
    const base = harnessContext();
    const html = renderToStaticMarkup(
      React.createElement(EquipmentDesk, {
        context: {
          ...base,
          weather: {
            today: null,
            days: [
              {
                offset: 0,
                day: 10,
                tMinC: 5,
                tMaxC: 16,
                precipMm: 3,
                windMs: 2,
                relativeHumidityPct: 80,
                solarMj: 8,
                basis: 'settled',
              },
              {
                offset: 1,
                day: 11,
                tMinC: 4,
                tMaxC: 18,
                precipMm: 0,
                windMs: 2,
                relativeHumidityPct: 60,
                solarMj: 12,
                basis: 'engine-band',
              },
            ],
          },
        } as unknown as TurnContext,
        detail: undefined,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Next fit window (est.): day 11 (+1d)');
  });
});
