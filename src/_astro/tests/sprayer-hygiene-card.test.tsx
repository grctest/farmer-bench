import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { SprayerHygieneCard } from '../src/components/game/sprayer-hygiene-card.tsx';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#sprayer-hygiene-card]]
function context(desks: Record<string, unknown> = {}): TurnContext {
  return {
    session: { day: 10, yearIndex: 0, horizonDays: 365, phase: 'morning' },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    weather: { today: null, days: [] },
    fields: [],
    herds: [],
    machines: [],
    workers: [],
    housings: [],
    inventory: [],
    crops: [],
    products: [],
    records: [],
    marketPrices: [],
    alerts: [
      {
        id: 'crop:bloom_drift:F-1',
        message:
          'F-1 bloom insecticide with hives foraging risks pollination loss',
      },
    ],
    deadlines: [],
    workOrders: [],
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks,
    ...({} as Record<string, unknown>),
  } as unknown as TurnContext;
}

const HYGIENE = {
  machines: [
    {
      machineId: 'SPRAYER-1',
      residueProductId: 'herbicide-grass',
      residueMode: 'grass',
      lastCleanoutDay: 4,
      changeoverRequirement: 'UNCLEANED_CHANGEOVER',
    },
  ],
  storage: [],
  notices: [],
  rinsate: [
    {
      id: 'RINSE-0-9-SPRAYER-1',
      machineId: 'SPRAYER-1',
      yearIndex: 0,
      day: 9,
      legal: true,
      detected: false,
      costCents: 1_500,
      fineCents: 0,
    },
  ],
  contamination: [],
  boomSpills: [],
  cleanoutCostCents: 4_000,
  cleanoutLabourHours: 0.5,
  cleanoutWaterLitres: 200,
  rinsateDisposalCostCents: 1_500,
  illegalRinsateFineCents: 25_000,
  rinsateDetectionProbability: 0.25,
  noticeValidDays: 30,
  enablingTool: 'manage_sprayer',
  unpublished: [],
};

const CLEAN_ACTION = {
  id: 'tool:manage_sprayer',
  available: true,
  label: 'Manage sprayer',
} as unknown as GameActionView;

function render(props: Parameters<typeof SprayerHygieneCard>[0]): Window {
  const markup = renderToStaticMarkup(createElement(SprayerHygieneCard, props));
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

describe('sprayer hygiene card', () => {
  test('shows the changeover requirement, cleanout cost line and rinsate drawer', () => {
    const window = render({
      context: context({ sprayerHygiene: HYGIENE }),
      actions: [CLEAN_ACTION],
      onOpenAction: () => undefined,
    });
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Changeover required: UNCLEANED_CHANGEOVER');
    expect(text).toContain('Cleanout $40.00');
    expect(text).toContain('0.5 crew h');
    expect(text).toContain('200 L water');
    expect(text).toContain('Rinsate drawer · 1 record');
    expect(text).toContain('Illegal dump: $250.00 fine at 25% detection');
    expect(text).toContain('Bloom spray alert:');
    expect(text).toContain('A notice stays effective for 30 days');
    expect(text).not.toContain('undefined');
  });

  test('offers a rinsate disposal control per machine, not only the first', () => {
    const twoMachines = {
      ...HYGIENE,
      machines: [
        {
          machineId: 'SPRAYER-1',
          residueProductId: 'herbicide-grass',
          residueMode: 'grass',
        },
        { machineId: 'SPRAYER-2' },
      ],
    };
    const window = render({
      context: context({ sprayerHygiene: twoMachines }),
      actions: [CLEAN_ACTION],
      onOpenAction: () => undefined,
    });
    const html = window.document.body.innerHTML;
    expect((html.match(/Dispose legally/g) ?? []).length).toBe(2);
    expect(html).toContain('title="SPRAYER-1"');
    expect(html).toContain('title="SPRAYER-2"');
  });

  test('keeps the register empty state when no sprayer exists', () => {
    const text = render({
      context: context(),
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('No sprayer registered yet.');
  });
});

describe('sprayer label pre-flight clocks', () => {
  const labelCheck = {
    stage: 'vegetative',
    productId: 'herbicide-grass',
    rateLbPerAcre: 1,
    annualAppliedLbPerAcre: 2,
    bufferM: 30,
    hoursSinceApplication: 12,
    plantBackElapsedDays: 3,
    plantBackRequiredDays: 10,
    modeOfAction: 'HRAC 1',
    strict: true,
    reasons: [],
  };

  test('shows the plant-back countdown and hours since application', () => {
    const text = render({
      context: context({
        sprayerHygiene: { ...HYGIENE, labelCheck },
      }),
      actions: [CLEAN_ACTION],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Plant-back');
    expect(text).toContain('7 days left');
    expect(text).toContain('3 of 10 days elapsed');
    expect(text).toContain('12 h');
  });

  test('resolves product ids to catalog names, keeping the id in a title', () => {
    const withCatalog = {
      ...context({ sprayerHygiene: { ...HYGIENE, labelCheck } }),
      products: [{ productId: 'herbicide-grass', name: 'Grass Herbicide 41' }],
    } as unknown as TurnContext;
    const window = render({
      context: withCatalog,
      actions: [CLEAN_ACTION],
      onOpenAction: () => undefined,
    });
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Grass Herbicide 41');
    expect(text).not.toContain('Residue: herbicide-grass');
    expect(window.document.body.innerHTML).toContain('title="herbicide-grass"');
  });

  test('an absent remaining time reads Not published, never zero', () => {
    const text = render({
      context: context({
        sprayerHygiene: {
          ...HYGIENE,
          labelCheck: {
            ...labelCheck,
            plantBackElapsedDays: undefined,
            plantBackRequiredDays: undefined,
            hoursSinceApplication: undefined,
          },
        },
      }),
      actions: [CLEAN_ACTION],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Not published');
    expect(text).not.toContain('0 days left');
  });
});

describe('sprayer label gate countdowns', () => {
  const gate = {
    fieldId: 'F-1',
    cropId: 'corn',
    stage: 'vegetative',
    productId: 'herbicide-grass',
    rateLbPerAcre: 1,
    maxRateLbPerAcre: 2,
    annualAppliedLbPerAcre: 0,
    annualMaxRateLbPerAcre: 10,
    bufferM: 30,
    distanceToSensitiveM: 100,
    windMaxMph: 10,
    observedWindMph: 4,
    reiHours: 12,
    hoursSinceApplication: 2,
    phiDays: 21,
    harvestDay: 110,
    plantBackDays: 10,
    plantBackElapsedDays: 3,
    modeOfAction: 'HRAC 1',
    reasons: [],
    strict: true,
    enablingTool: 'manage_sprayer',
    notPublished: [],
  };

  test('computes earliest re-entry and harvest countdowns from the gate row', () => {
    const text = render({
      context: context({
        sprayerHygiene: { ...HYGIENE, labelCheckRows: [gate] },
      }),
      actions: [CLEAN_ACTION],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Earliest re-entry');
    expect(text).toContain('in 10 h');
    expect(text).toContain('Earliest harvest');
    expect(text).toContain('in 100 d');
  });
});
