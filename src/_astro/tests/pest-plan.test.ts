import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  beneficialRelease,
  pestGroups,
  plantBackWindow,
  type ResistanceBand,
  type ResistanceHistoryEntry,
  resistanceAdvice,
  resistanceHistory,
  resistanceRisk,
  thresholdStatus,
  wildlifeControls,
} from '../src/game/pest-plan.ts';

function record(
  kind: string,
  id: string,
  fields?: Readonly<Record<string, string | number | boolean>>,
): EntityRecordView {
  return fields === undefined ? { kind, id } : { kind, id, fields };
}

describe('pest groups', () => {
  test('groups pest-domain records by kind and keeps scalar fields', () => {
    const groups = pestGroups([
      record('pest', 'P-1', { pressure: 0.4, host: 'corn' }),
      record('beneficial', 'B-1', { target: 'aphid' }),
      record('scoutingObservation', 'S-1', { pressure: 0.2 }),
      record('inventory', 'I-1', { quantity: 4 }),
    ]);
    expect(groups.map((group) => group.kind)).toEqual([
      'pest',
      'beneficial',
      'pressure',
    ]);
    expect(groups[0]?.records[0]?.fields['pressure']).toBe(0.4);
  });
});

describe('threshold status', () => {
  test('flags pressure above the threshold with readable text', () => {
    const status = thresholdStatus({ pressure: 62, threshold: 55 });
    expect(status.status).toBe('above');
    expect(status.pressure).toBe(62);
    expect(status.threshold).toBe(55);
    expect(status.text).toBe('Pressure 62 is above threshold 55');
  });

  test('flags pressure near the threshold', () => {
    expect(thresholdStatus({ pressure: 48, threshold: 55 }).status).toBe(
      'near',
    );
  });

  test('flags pressure below the threshold', () => {
    expect(thresholdStatus({ pressure: 20, threshold: 55 }).status).toBe(
      'below',
    );
  });

  test('reads level and limit aliases', () => {
    expect(thresholdStatus({ level: 70, limit: 60 }).status).toBe('above');
  });

  test('returns unknown when either side is missing', () => {
    expect(thresholdStatus({}).status).toBe('unknown');
    expect(thresholdStatus({ pressure: 20 }).status).toBe('unknown');
    expect(thresholdStatus({ threshold: 20 }).status).toBe('unknown');
    expect(thresholdStatus(undefined).text).toContain('No pressure');
  });
});

describe('resistance risk', () => {
  test('counts distinct modes per target and warns from two', () => {
    const risks = resistanceRisk([
      record('spray', 'S-1', { target: 'aphid', modeOfAction: 'pyrethroid' }),
      record('spray', 'S-2', {
        target: 'aphid',
        modeOfAction: 'organophosphate',
      }),
      record('spray', 'S-3', { target: 'aphid', modeOfAction: 'pyrethroid' }),
      record('spray', 'S-4', { target: 'blight', modeOfAction: 'strobilurin' }),
    ]);
    const aphid = risks.find((risk) => risk.target === 'aphid');
    const blight = risks.find((risk) => risk.target === 'blight');
    expect(aphid?.count).toBe(2);
    expect(aphid?.warn).toBe(true);
    expect(aphid?.text).toContain('rotate');
    expect(blight?.count).toBe(1);
    expect(blight?.warn).toBe(false);
    expect(risks[0]?.target).toBe('aphid');
  });

  test('counts extra mode history for the same target', () => {
    const risks = resistanceRisk(
      [record('spray', 'S-1', { target: 'aphid', modeOfAction: 'pyrethroid' })],
      [{ target: 'aphid', mode: 'neonicotinoid' }],
    );
    expect(risks[0]?.count).toBe(2);
    expect(risks[0]?.warn).toBe(true);
  });
});

describe('resistance history', () => {
  test('groups treatments by target and counts each mode', () => {
    const history = resistanceHistory([
      record('spray', 'S-1', {
        target: 'aphid',
        modeOfAction: 'pyrethroid',
        day: 10,
      }),
      record('spray', 'S-2', {
        target: 'aphid',
        modeOfAction: 'pyrethroid',
        day: 14,
      }),
      record('spray', 'S-3', {
        target: 'aphid',
        modeOfAction: 'neonicotinoid',
        day: 12,
      }),
      record('spray', 'S-4', { target: 'blight', modeOfAction: 'strobilurin' }),
      record('inventory', 'I-1', { productId: 'seed', crop: 'corn' }),
    ]);
    expect(history.map((entry) => entry.target)).toEqual(['aphid', 'blight']);
    const aphid = history[0];
    expect(aphid?.distinctModes).toBe(2);
    expect(aphid?.risk).toBe('watch');
    expect(aphid?.modes).toEqual([
      { mode: 'pyrethroid', count: 2, lastDay: 14 },
      { mode: 'neonicotinoid', count: 1, lastDay: 12 },
    ]);
    expect(history[1]?.risk).toBe('low');
  });

  test('marks a mode repeated three times as high risk', () => {
    const [entry] = resistanceHistory([
      record('spray', 'S-1', { target: 'mite', mode: 'abamectin', day: 3 }),
      record('spray', 'S-2', { target: 'mite', mode: 'abamectin', day: 5 }),
      record('spray', 'S-3', { target: 'mite', mode: 'abamectin', day: 8 }),
    ]);
    expect(entry?.risk).toBe('high');
    expect(entry?.note).toContain('abamectin');
    expect(entry?.modes[0]?.lastDay).toBe(8);
  });

  test('marks two modes as watch', () => {
    const [entry] = resistanceHistory([
      record('treatment', 'T-1', { pest: 'aphid', activeIngredient: 'A' }),
      record('treatment', 'T-2', { pest: 'aphid', activeIngredient: 'B' }),
    ]);
    expect(entry?.distinctModes).toBe(2);
    expect(entry?.risk).toBe('watch');
  });

  test('gives one sentence of advice per risk band', () => {
    const entryFor = (risk: ResistanceBand): ResistanceHistoryEntry => ({
      target: 'aphid',
      modes: [{ mode: 'pyrethroid', count: risk === 'high' ? 3 : 1 }],
      distinctModes: risk === 'watch' ? 2 : 1,
      risk,
      note: '',
    });
    expect(resistanceAdvice(entryFor('high'))).toContain(
      'High resistance risk',
    );
    expect(resistanceAdvice(entryFor('watch'))).toContain('Watch resistance');
    expect(resistanceAdvice(entryFor('low'))).toContain('Low resistance risk');
  });

  test('is empty when no treatments are recorded', () => {
    expect(resistanceHistory([])).toEqual([]);
    expect(
      resistanceHistory([record('scouting', 'S-1', { pressure: 0.4 })]),
    ).toEqual([]);
  });
});

describe('beneficial releases', () => {
  test('computes the total as price per acre times acres', () => {
    const [card] = beneficialRelease([
      record('beneficialRelease', 'BR-1', {
        target: 'aphid',
        centsPerAcre: 250,
        acres: 40,
        durationDays: 12,
        status: 'active',
      }),
    ]);
    expect(card?.id).toBe('BR-1');
    expect(card?.targets).toEqual(['aphid']);
    expect(card?.centsPerAcre).toBe(250);
    expect(card?.acres).toBe(40);
    expect(card?.totalCents).toBe(10_000);
    expect(card?.durationDays).toBe(12);
    expect(card?.status).toBe('active');
  });

  test('keeps a reported total over the computed one', () => {
    const [card] = beneficialRelease([
      record('beneficial', 'BR-2', {
        centsPerAcre: 100,
        acres: 10,
        totalCents: 900,
      }),
    ]);
    expect(card?.totalCents).toBe(900);
  });

  test('reports no total when price or acres is missing', () => {
    const [card] = beneficialRelease([
      record('beneficial', 'BR-3', { centsPerAcre: 100 }),
    ]);
    expect(card?.totalCents).toBeUndefined();
  });
});

describe('wildlife controls', () => {
  test('summarizes the installed-control cap', () => {
    const summary = wildlifeControls([
      record('wildlifeControl', 'W-1', { controlId: 'fence', efficacy: 0.7 }),
      record('wildlifeControl', 'W-2', {
        controlId: 'scare',
        efficacy: 0.4,
        daysLeft: 2,
        habituated: true,
      }),
      record('wildlifeControl', 'W-3', { controlId: 'net', efficacy: 0.9 }),
      record('wildlife', 'CAP-1', { maxControls: 4 }),
    ]);
    expect(summary.rows.map((row) => row.id)).toEqual(['W-1', 'W-2', 'W-3']);
    expect(summary.used).toBe(3);
    expect(summary.cap).toBe(4);
    expect(summary.text).toBe('3 of 4');
    expect(summary.rows.find((row) => row.id === 'W-2')?.habituated).toBe(true);
    expect(summary.rows.find((row) => row.id === 'W-2')?.daysLeft).toBe(2);
  });

  test('derives days left from an expiry and today', () => {
    const summary = wildlifeControls([
      record('trap', 'W-4', { expiresDay: 30, today: 26 }),
    ]);
    expect(summary.rows[0]?.daysLeft).toBe(4);
  });

  test('has an empty summary without controls', () => {
    const summary = wildlifeControls([]);
    expect(summary.rows).toEqual([]);
    expect(summary.text).toBe('0');
  });
});

describe('plant-back window', () => {
  test('is empty when no field carries a safe-day value', () => {
    expect(plantBackWindow([])).toBeUndefined();
    expect(
      plantBackWindow([{ fieldId: 'F-1', crop: 'corn', acres: 40 }]),
    ).toBeUndefined();
  });

  test('returns the earliest direct safe day', () => {
    expect(
      plantBackWindow([
        { fieldId: 'F-1', safeDay: 12 },
        { fieldId: 'F-2', safeDay: 9 },
      ]),
    ).toEqual({ fieldId: 'F-2', safeDay: 9, basis: 'safeDay' });
  });

  test('adds plant-back days to the applied day', () => {
    expect(
      plantBackWindow([{ fieldId: 'F-1', appliedDay: 5, plantBackDays: 14 }]),
    ).toEqual({
      fieldId: 'F-1',
      safeDay: 19,
      basis: 'appliedDay + plantBackDays',
    });
  });
});
