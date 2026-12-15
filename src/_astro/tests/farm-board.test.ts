import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import { FarmBoard } from '../src/components/game/farm-board.tsx';
import { buildFarmView } from '../src/game/view-model.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#farm-board]]
function render(props: Parameters<typeof FarmBoard>[0]): Window {
  const markup = renderToStaticMarkup(createElement(FarmBoard, props));
  const window = new Window();
  window.document.body.innerHTML = markup;
  return window;
}

function farmContext(overrides: Record<string, unknown>): TurnContext {
  return {
    session: {
      day: 12,
      yearIndex: 1,
      horizonDays: 365,
      phase: 'day',
      roundsLeft: 2,
    },
    finance: { cashCents: 100_000, debtCents: 0 },
    weather: { today: null },
    fields: [],
    herds: [],
    housings: [],
    ...overrides,
  } as unknown as TurnContext;
}

describe('farm board', () => {
  test('renders acre-sized fields, herds, buildings, and selection', () => {
    const window = render({
      fields: [
        { id: 'F-001', label: 'F-001', crop: 'corn', acres: 40 },
        { id: 'F-002', label: 'F-002', acres: 10 },
      ],
      herds: [{ id: 'H-001', label: 'H-001', species: 'layer', head: 60 }],
      buildings: [{ id: 'B-001', label: 'Barn', capacity: 100 }],
      selection: { kind: 'field', id: 'F-001' },
      onSelect: () => undefined,
    });
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('F-001');
    expect(text).toContain('corn');
    expect(text).toContain('Laying hens');
    expect(text).toContain('Barn');
    expect(
      window.document.querySelectorAll('button[data-farm-entity="field"]')
        .length,
    ).toBe(2);
    expect(
      window.document
        .querySelector('button[data-farm-entity="field"][aria-pressed="true"]')
        ?.textContent,
    ).toContain('F-001');
  });

  test('derives a species glyph per herd instead of a shared letter chip', () => {
    const window = render({
      fields: [],
      herds: [
        { id: 'H-001', label: 'H-001', species: 'layer', head: 60 },
        { id: 'H-002', label: 'H-002', species: 'dairy', head: 24 },
      ],
      buildings: [],
      selection: undefined,
      onSelect: () => undefined,
    });
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Laying hens');
    expect(text).toContain('Dairy cows');
    expect(text).toContain('60 head');
    expect(text).toContain('24 head');
  });

  test('shows a health band chip and worded alerts, with an accessible name', () => {
    const window = render({
      fields: [],
      herds: [
        {
          id: 'H-001',
          label: 'H-001',
          species: 'dairy',
          head: 24,
          healthPct: 92,
          healthBand: 'good',
          heatDanger: true,
          beddingDry: false,
          withdrawalBlocked: true,
          withdrawalTicksRemaining: 3,
        },
      ],
      buildings: [],
      selection: { kind: 'herd', id: 'H-001' },
      onSelect: () => undefined,
    });
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('Good 92%');
    expect(text).toContain('Heat danger');
    expect(text).toContain('Bedding stale');
    expect(text).toContain('Withdrawal hold');
    const button = window.document.querySelector('button');
    expect(button?.getAttribute('title')).toContain('Dairy cows');
    expect(button?.getAttribute('title')).toContain('24 head');
    expect(button?.getAttribute('title')).toContain('Heat danger');
    expect(button?.className).toContain('ring-2');
  });

  test('exposes the apiary from the farmstead map with hive counts', () => {
    const window = render({
      fields: [],
      herds: [],
      buildings: [],
      apiary: { hives: 3, inBloom: 1, needsAttention: 2 },
      selection: undefined,
      onSelect: () => undefined,
      onOpenApiary: () => undefined,
    });
    const text = window.document.body.textContent ?? '';
    expect(text).toContain('3 hives');
    expect(text).toContain('1 in bloom');
    expect(text).toContain('2 need attention');
    const button = [...window.document.querySelectorAll('button')].find(
      (entry) => (entry.textContent ?? '').includes('Apiary'),
    );
    expect(button?.getAttribute('aria-label')).toContain('3 hives');
    expect(button?.getAttribute('aria-label')).toContain('1 in bloom');
    expect(button?.getAttribute('aria-label')).toContain('2 need attention');
  });

  test('keeps every herd field consumers already use and adds the richer ones', () => {
    const view = buildFarmView(
      farmContext({
        herds: [
          {
            herdId: 'H-001',
            name: 'North milker',
            speciesId: 'dairy',
            head: 24,
            healthPct: 92,
            feedReserveKg: 120.5,
            waterReserveL: 340,
            beddingDry: false,
            heatDanger: true,
            welfare: {
              score: 82,
              band: 'good',
              premiumMultiplier: 1.1,
              eligible: true,
            },
            calvingDue: { dueDay: 44, dueYearIndex: 1 },
            productUnits: 18,
            withdrawal: { ticksRemaining: 3, blocked: true },
          },
        ],
      }),
    );
    const tile = view?.herds[0];
    expect(tile?.id).toBe('H-001');
    expect(tile?.label).toBe('North milker');
    expect(tile?.species).toBe('dairy');
    expect(tile?.speciesId).toBe('dairy');
    expect(tile?.head).toBe(24);
    expect(tile?.healthPct).toBe(92);
    expect(tile?.healthBand).toBe('good');
    expect(tile?.feedReserveKg).toBe(120.5);
    expect(tile?.waterReserveL).toBe(340);
    expect(tile?.beddingDry).toBe(false);
    expect(tile?.heatDanger).toBe(true);
    expect(tile?.welfareBand).toBe('good');
    expect(tile?.calvingDueDay).toBe(44);
    expect(tile?.calvingDueYearIndex).toBe(1);
    expect(tile?.productUnits).toBe(18);
    expect(tile?.withdrawalBlocked).toBe(true);
    expect(tile?.withdrawalTicksRemaining).toBe(3);
  });

  test('bounds projected herd and building values', () => {
    const view = buildFarmView(
      farmContext({
        herds: [
          {
            herdId: 'H-002',
            speciesId: 'x'.repeat(80),
            head: -5,
            healthPct: 140,
            feedReserveKg: 12.345,
          },
        ],
        housings: [
          {
            housingId: 'B-001',
            name: 'Barn (B-001)',
            capacityHead: 80,
            condition: 73,
          },
        ],
      }),
    );
    const tile = view?.herds[0];
    expect(tile?.speciesId?.length).toBe(40);
    expect(tile?.head).toBe(0);
    expect(tile?.healthPct).toBe(100);
    expect(tile?.healthBand).toBe('good');
    expect(tile?.feedReserveKg).toBe(12.3);
    expect(view?.buildings[0]).toMatchObject({
      id: 'B-001',
      label: 'Barn (B-001)',
      capacity: 80,
      condition: 73,
    });
  });
});

describe('field risk on the farm view', () => {
  test('projects pest pressure and resistance onto the field tile', () => {
    const view = buildFarmView(
      farmContext({
        fields: [
          {
            fieldId: 'F-1',
            acres: 40,
            pestPressure: {
              profileId: 'corn_rootworm',
              profileName: 'Corn rootworm',
              kind: 'insect',
              pressure: 0.3,
              actionThreshold: 0.2,
            },
            sprayResistance: { sameModeResistance: 0.12 },
          },
        ],
      }),
    );
    const risk = view?.fields[0]?.risk ?? [];
    expect(risk.map((chip) => chip.id)).toEqual([
      'pest-pressure',
      'spray-resistance',
    ]);
    expect(risk[0]?.value).toContain('above threshold');
    expect(risk[0]?.authority).toBe('advisory');
    expect(risk[1]?.authority).toBe('persisted');
  });

  test('leaves risk absent on a clean field', () => {
    const view = buildFarmView(
      farmContext({ fields: [{ fieldId: 'F-1', acres: 10 }] }),
    );
    expect(view?.fields[0]?.risk).toBeUndefined();
  });
});

describe('field sensors on the farm view', () => {
  test('binds field devices to their field and keeps farm-wide ones last', () => {
    const view = buildFarmView(
      farmContext({
        fields: [{ fieldId: 'F-1', acres: 40 }],
        records: [
          { kind: 'sensor', id: 'S-W', fields: { active: true } },
          {
            kind: 'sensor',
            id: 'S-1',
            fields: {
              fieldId: 'F-1',
              expiresYearIndex: 1,
              expiresDay: 40,
              lastReadingYearIndex: 1,
              lastReadingDay: 10,
              value: 28,
              unit: '%',
              noiseMultiplier: 0.62,
              coverageAcres: 60,
            },
          },
        ],
      }),
    );
    const sensors = view?.fields[0]?.sensors ?? [];
    expect(sensors.map((entry) => entry.id)).toEqual(['S-1', 'S-W']);
    expect(sensors[0]).toMatchObject({
      id: 'S-1',
      farmWide: false,
      daysLeft: 28,
      value: 28,
      unit: '%',
      lastRead: 'year 1 day 10',
      noiseMultiplier: 0.62,
      coverageAcres: 60,
    });
    expect(sensors[1]).toMatchObject({ id: 'S-W', farmWide: true });
  });

  test('leaves the sensor slice off a field with no device', () => {
    const view = buildFarmView(
      farmContext({ fields: [{ fieldId: 'F-1', acres: 10 }] }),
    );
    expect(view?.fields[0]?.sensors).toBeUndefined();
  });
});
