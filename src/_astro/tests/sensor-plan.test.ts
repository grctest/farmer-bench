import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  adviceSourceRows,
  coverageMatrix,
  forecastSkill,
  readBands,
  sensorRows,
  stripTrial,
  subscriptionPlans,
  subscriptionStatus,
} from '../src/game/sensor-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#sensor-plan]]
const sensor = (overrides: Partial<EntityRecordView>): EntityRecordView => ({
  kind: 'sensor',
  id: 'S-1',
  ...overrides,
});

describe('sensor rows', () => {
  test('keeps sensor, station and probe records only', () => {
    const rows = sensorRows([
      sensor({
        fields: {
          fieldId: 'F-1',
          status: 'active',
          lastReadDay: 12,
          lifetimeDays: 1460,
          value: 34,
          unit: '%',
        },
      }),
      sensor({ kind: 'weather_station', id: 'S-2', fields: { active: true } }),
      sensor({ kind: 'probe', id: 'S-3', fields: {} }),
      sensor({ kind: 'loan', id: 'L-1', fields: {} }),
    ]);
    expect(rows.map((row) => row.id)).toEqual(['S-1', 'S-2', 'S-3']);
    expect(rows[0]).toEqual({
      id: 'S-1',
      kind: 'sensor',
      fieldId: 'F-1',
      status: 'active',
      lastRead: '12',
      lastReadDay: 12,
      lifetimeDays: 1460,
      value: 34,
      unit: '%',
    });
    expect(rows[1]?.status).toBe('active');
    expect('fieldId' in (rows[1] ?? {})).toBe(false);
  });

  test('never invents a missing value', () => {
    const [row] = sensorRows([sensor({ fields: {} })]);
    expect(row).toEqual({ id: 'S-1', kind: 'sensor' });
  });

  test('dates a last read from the published year and day', () => {
    const [row] = sensorRows([
      sensor({
        fields: {
          lastReadingYearIndex: 2,
          lastReadingDay: 87,
          expiresYearIndex: 3,
          expiresDay: 40,
          noiseMultiplier: 0.62,
          coverageAcres: 60,
        },
      }),
    ]);
    expect(row).toEqual({
      id: 'S-1',
      kind: 'sensor',
      lastRead: 'year 2 day 87',
      lastReadDay: 87,
      expiresYearIndex: 3,
      expiresDay: 40,
      noiseMultiplier: 0.62,
      coverageAcres: 60,
    });
  });

  test('counts days left on the 365-day calendar and marks an expired device', () => {
    const rows = sensorRows(
      [
        sensor({ id: 'S-1', fields: { expiresYearIndex: 1, expiresDay: 10 } }),
        sensor({ id: 'S-2', fields: { expiresYearIndex: 0, expiresDay: 300 } }),
      ],
      { yearIndex: 1, day: 5 },
    );
    expect(rows[0]).toMatchObject({ daysLeft: 5, expired: false });
    expect(rows[1]).toMatchObject({ daysLeft: -70, expired: true });
  });

  test('judges expiry only with both a published date and the clock', () => {
    const [noClock] = sensorRows([
      sensor({ fields: { expiresYearIndex: 1, expiresDay: 10 } }),
    ]);
    expect(noClock).toEqual({
      id: 'S-1',
      kind: 'sensor',
      expiresYearIndex: 1,
      expiresDay: 10,
    });
    const [noExpiry] = sensorRows([sensor({ fields: {} })], {
      yearIndex: 1,
      day: 5,
    });
    expect(noExpiry).toEqual({ id: 'S-1', kind: 'sensor' });
  });
});

describe('coverage matrix', () => {
  test('lists the sensor kinds covering each field', () => {
    const rows = coverageMatrix(
      sensorRows([
        sensor({ id: 'S-1', kind: 'soil_probe', fields: { fieldId: 'F-1' } }),
        sensor({ id: 'S-2', kind: 'weather_station' }),
      ]),
      [{ id: 'F-1' }, { id: 'F-2' }, { fieldId: 'F-1' }],
    );
    expect(rows.map((row) => row.fieldId)).toEqual(['F-1', 'F-2']);
    expect(rows[0]?.kinds).toEqual(['soil_probe', 'weather_station']);
    expect(rows[1]?.kinds).toEqual(['weather_station']);
  });

  test('reports an empty field as uncovered', () => {
    const rows = coverageMatrix(
      sensorRows([sensor({ fields: { fieldId: 'F-9' } })]),
      [{ id: 'F-1' }],
    );
    expect(rows[0]?.kinds).toEqual([]);
  });
});

describe('subscription status', () => {
  test('counts days left from the current day', () => {
    const rows = subscriptionStatus(
      [
        sensor({
          kind: 'subscription',
          id: 'SUB-1',
          fields: { expiresDay: 210, durationDays: 365 },
        }),
        sensor({
          kind: 'subscriptionRecord',
          id: 'SUB-2',
          fields: { expiresDay: 100, status: 'expired' },
        }),
        sensor({ kind: 'subscription', id: 'SUB-3', fields: {} }),
      ],
      200,
    );
    expect(rows[0]).toEqual({
      id: 'SUB-1',
      term: 365,
      expiresDay: 210,
      daysLeft: 10,
      active: true,
    });
    expect(rows[1]?.daysLeft).toBe(-100);
    expect(rows[1]?.active).toBe(false);
    expect(rows[2]).toEqual({ id: 'SUB-3', active: true });
  });

  test('compares expiry on the absolute day when the record carries a year index', () => {
    const rows = subscriptionStatus(
      [
        sensor({
          kind: 'subscription',
          id: 'SUB-Y0',
          fields: { expiresDay: 10, expiresYearIndex: 0 },
        }),
        sensor({
          kind: 'subscription',
          id: 'SUB-Y1',
          fields: { expiresDay: 10, expiresYearIndex: 1 },
        }),
      ],
      350,
      [],
      0,
    );
    // expiresYearIndex 0 day 10 is already past on year 0 day 350.
    expect(rows[0]?.daysLeft).toBe(-340);
    expect(rows[0]?.active).toBe(false);
    // expiresYearIndex 1 day 10 is 25 days out.
    expect(rows[1]?.daysLeft).toBe(25);
    expect(rows[1]?.active).toBe(true);
  });

  test('joins the plan catalogue for the term the record does not carry', () => {
    const plans = subscriptionPlans({
      availableSubscriptions: [
        {
          id: 'market_news',
          costCents: 24000,
          noiseMultiplier: 0.65,
          durationDays: 365,
          coveredSourceIds: ['market_analyst'],
          enablingTool: 'subscribe',
        },
      ],
    });
    expect(plans).toEqual([
      {
        id: 'market_news',
        costCents: 24000,
        noiseMultiplier: 0.65,
        durationDays: 365,
        coveredSourceIds: ['market_analyst'],
        enablingTool: 'subscribe',
      },
    ]);
    const rows = subscriptionStatus(
      [
        sensor({
          kind: 'subscriptionRecord',
          id: 'market_news',
          fields: {
            expiresDay: 210,
            lagReductionDays: 1,
            noiseMultiplier: 0.65,
          },
        }),
      ],
      200,
      plans,
    );
    expect(rows[0]).toEqual({
      id: 'market_news',
      term: 365,
      expiresDay: 210,
      daysLeft: 10,
      active: true,
      lagReductionDays: 1,
      noiseMultiplier: 0.65,
    });
  });

  test('keeps an unpublished term honest instead of guessing one', () => {
    const plans = subscriptionPlans({ availableSubscriptions: [] });
    const rows = subscriptionStatus(
      [sensor({ kind: 'subscription', id: 'SUB-9', fields: {} })],
      200,
      plans,
    );
    expect(rows[0]).toEqual({ id: 'SUB-9', active: true });
    expect(subscriptionPlans(undefined)).toEqual([]);
  });

  test('parses the expected noise narrowing the engine publishes', () => {
    const plans = subscriptionPlans({
      availableSubscriptions: [
        {
          id: 'market_news',
          costCents: 24000,
          noiseMultiplier: 0.65,
          expectedNoiseMultiplier: 0.423,
          expectedNoiseReductionPct: 35,
          durationDays: 365,
          coveredSourceIds: ['market_analyst'],
          enablingTool: 'subscribe',
        },
      ],
    });
    expect(plans[0]?.expectedNoiseMultiplier).toBe(0.423);
    expect(plans[0]?.expectedNoiseReductionPct).toBe(35);
  });
});

describe('advice sources', () => {
  test('keeps published terms and drops nameless rows', () => {
    const rows = adviceSourceRows({
      adviceSources: [
        {
          id: 'crop_consultant',
          kind: 'agronomist',
          accuracy: 0.86,
          bias: 0.12,
          costCents: 15000,
          lagDays: 1,
          ownerHours: 1,
          sellsRecommendation: true,
        },
        { kind: 'analyst', accuracy: 0.6 },
      ],
    });
    expect(rows).toEqual([
      {
        id: 'crop_consultant',
        kind: 'agronomist',
        accuracy: 0.86,
        bias: 0.12,
        costCents: 15000,
        lagDays: 1,
        ownerHours: 1,
        sellsRecommendation: true,
      },
    ]);
  });

  test('never fills an absent term with a default', () => {
    const [row] = adviceSourceRows({
      adviceSources: [{ id: 'neighbour_coffee' }],
    });
    expect(row).toEqual({
      id: 'neighbour_coffee',
      kind: 'advisor',
      sellsRecommendation: false,
    });
    expect(adviceSourceRows(undefined)).toEqual([]);
  });
});

describe('read bands', () => {
  test('reads present numeric values with inferred units and bands', () => {
    const rows = readBands({
      nitrateNitrogenKgHa: 22,
      nitrateNitrogenKgHaHigh: 40,
      ph: 6.4,
      soilWaterMm: 18,
      empty: null,
      texture: 'loam',
    });
    expect(rows.map((row) => row.analyte)).toEqual([
      'Nitrate Nitrogen',
      'Ph',
      'Soil Water',
    ]);
    expect(rows[0]).toEqual({
      analyte: 'Nitrate Nitrogen',
      value: 22,
      unit: 'kg/ha',
      band: { high: 40 },
      status: 'in band',
    });
    expect(rows[1]?.unit).toBe('');
    expect(rows[2]?.unit).toBe('mm');
  });

  test('flags values outside their band', () => {
    const high = readBands({ ph: 7.9, phHigh: 7 });
    expect(high[0]?.status).toBe('high');
    const low = readBands({ ph: 5, phLow: 6 });
    expect(low[0]?.status).toBe('low');
  });

  test('accepts a nested analyte object', () => {
    const [row] = readBands({
      moisture: { value: 28, unit: '%', low: 20, high: 35, status: 'ok' },
    });
    expect(row).toEqual({
      analyte: 'Moisture',
      value: 28,
      unit: '%',
      band: { low: 20, high: 35 },
      status: 'ok',
    });
  });
});

describe('strip trials', () => {
  test('maps published intervals and confidence', () => {
    const rows = stripTrial([
      {
        kind: 'stripTrial',
        id: 'T-1',
        label: 'Corn strips',
        fields: { p10: 120, p90: 140, confidence: 0.6, replicatesNeeded: 2 },
      },
      { kind: 'forecast', id: 'F-1', fields: {} },
    ]);
    expect(rows).toEqual([
      {
        id: 'T-1',
        subject: 'Corn strips',
        intervalLow: 120,
        intervalHigh: 140,
        confidence: 0.6,
        replicatesNeeded: 2,
      },
    ]);
  });

  test('omits unpublished optional fields', () => {
    const [row] = stripTrial([{ kind: 'trial', id: 'T-2', fields: {} }]);
    expect(row).toEqual({ id: 'T-2', subject: 'T-2' });
    expect('confidence' in (row ?? {})).toBe(false);
  });
});

describe('forecast skill', () => {
  test('groups forecasts by topic with mean error', () => {
    const rows = forecastSkill([
      { kind: 'forecast', id: 'F-1', fields: { topic: 'price', error: 4 } },
      { kind: 'forecast', id: 'F-2', fields: { topic: 'price', error: 6 } },
      { kind: 'forecast', id: 'F-3', fields: { topic: 'weather' } },
    ]);
    expect(rows).toEqual([
      { topic: 'price', forecasts: 2, resolved: 2, error: 5 },
      { topic: 'weather', forecasts: 1, resolved: 0 },
    ]);
  });
});
