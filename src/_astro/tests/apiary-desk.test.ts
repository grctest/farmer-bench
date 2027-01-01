import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { ApiaryDesk, forageRainCaution } from '../src/components/game/apiary-desk.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#apiary-desk]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    session: {
      day: 100,
      yearIndex: 1,
      horizonDays: 365,
      phase: 'morning',
      roundsLeft: 3,
    },
    finance: { cashCents: 100_000, debtCents: 0, operatingLineCents: 0 },
    weather: {
      today: {
        tMaxC: 24,
        tMinC: 12,
        windMs: 3,
        precipMm: 0,
        relativeHumidityPct: 55,
      },
      days: [],
    },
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
    alerts: [],
    deadlines: [],
    workOrders: [],
    tools: [],
    roundBudget: { used: 0, left: 3, max: 3 },
    desks: {},
    ...overrides,
  } as unknown as TurnContext;
}

function render(props: Parameters<typeof ApiaryDesk>[0]): Window {
  const markup = renderToStaticMarkup(createElement(ApiaryDesk, props));
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

const HIVE = {
  colonyId: 'B-001',
  healthPct: 82,
  honeyKg: 12.5,
  queenStatus: 'queenright',
  inBloom: true,
  forageIndex: 0.65,
  waterL: 18,
  waterStressed: false,
  winterRisk: 'low',
  bloomCalendar: [{ startDay: 60, endDay: 80, active: true }],
  nectarWindow: {
    bloomActive: true,
    cutBlackoutUntilDay: null,
    basis: 'blooming stand',
  },
  driftGeometry: {
    placement: 'near_bloom',
    nearestTargetDistanceKm: 2.5,
    exposureFactor: 0.8,
    basis: 'stock-proof siting',
  },
};

describe('apiary desk', () => {
  test('renders an empty state with the placement actions', () => {
    const window = render({
      context: context(),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    });
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Apiary desk');
    expect(text).toContain('No hives yet.');
    expect(text).toContain('Hives');
    expect(text).toContain('Siting');
  });

  test('renders hive cards with engine readings', () => {
    const window = render({
      context: context({ desks: { apiary: [HIVE] } }),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    });
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Hive 1');
    expect(window.document.querySelector('[title="B-001"]')).not.toBeNull();
    expect(text).toContain('in bloom');
    expect(text).toContain('health 82%');
    expect(text).toContain('12.5 kg');
    expect(text).toContain('forage 65%');
    expect(window.document.querySelectorAll('[role="tab"]').length).toBe(6);
    expect(window.document.querySelectorAll('button').length).toBeGreaterThan(
      0,
    );
  });

  test('keeps the desk honest when a hive slice is absent', () => {
    const text = render({
      context: context(),
      detail: undefined,
      actions: [],
      onOpenAction: () => undefined,
    }).document.body.textContent;
    expect(text).toContain('Honey: 0 kg');
    expect(text).not.toContain('undefined');
  });
});

describe('apiary rain-on-bloom caution', () => {
  test('names the rain gate when blooms are open and rain settled', () => {
    const caution = forageRainCaution(
      { rain: 0.4, grounded: false },
      3,
      true,
    );
    expect(caution).toContain('rain gate ×40%');
    expect(caution).toContain('settled 3 mm');
  });

  test('warns that driving rain grounds foragers', () => {
    const caution = forageRainCaution(
      { rain: 0, grounded: true },
      8,
      true,
    );
    expect(caution).toContain('driving rain grounds foragers');
  });

  test('stays silent without bloom or rain', () => {
    expect(forageRainCaution({ rain: 1, grounded: false }, 0, true)).toBeUndefined();
    expect(forageRainCaution({ rain: 0.4, grounded: false }, 3, false)).toBeUndefined();
  });
});
