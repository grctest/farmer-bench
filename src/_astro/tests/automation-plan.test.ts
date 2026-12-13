import { describe, expect, test } from 'bun:test';
import {
  automationChoices,
  automationPlan,
  backupAssets,
  powerSummary,
  serviceQueue,
} from '../src/game/automation-plan.ts';

const UNBOUND_RULE = 'No rule bound - nothing will run';

describe('automation plan', () => {
  test('keeps only automation, controller and transfer records', () => {
    const choices = automationChoices([
      {
        kind: 'auto-feeder',
        id: 'A-1',
        label: 'Feeder',
        fields: { status: 'on' },
      },
      { kind: 'ventilation-controller', id: 'A-2', fields: {} },
      { kind: 'security-camera', id: 'A-3' },
      { kind: 'generator-auto-transfer', id: 'A-4', fields: {} },
      { kind: 'tractor', id: 'M-1', fields: { condition: 80 } },
    ]);
    expect(choices.map((choice) => choice.id)).toEqual([
      'A-1',
      'A-2',
      'A-3',
      'A-4',
    ]);
    expect(choices[0]).toEqual({
      id: 'A-1',
      kind: 'auto-feeder',
      label: 'Feeder',
      fields: { status: 'on' },
    });
    expect(choices[2]?.fields).toEqual({});
  });

  test('renders only present fields and formats money and units', () => {
    const plan = automationPlan({
      id: 'A-1',
      kind: 'auto-feeder',
      fields: {
        status: 'running',
        rule: 'feed at dawn',
        target: '2 kg',
        powerKw: 1.5,
        upkeepCents: 1250,
        serviceDueDay: 12,
        condition: 74,
        backup: true,
      },
    });
    expect(plan.ruleBound).toBe(true);
    expect(plan.warnings).toEqual([]);
    expect(plan.lines).toEqual([
      { label: 'Status', value: 'running' },
      { label: 'Rule', value: 'feed at dawn' },
      { label: 'Target', value: '2 kg' },
      { label: 'Power kW', value: '1.5 kW' },
      { label: 'Upkeep', value: '$12.50' },
      { label: 'Service due', value: 'day 12' },
      { label: 'Condition', value: '74%' },
      { label: 'Backup', value: 'yes' },
    ]);
  });

  test('warns when no rule is bound or the rule is empty', () => {
    const missing = automationPlan({
      id: 'A-2',
      kind: 'auto-scraper',
      fields: { status: 'idle' },
    });
    expect(missing.ruleBound).toBe(false);
    expect(missing.warnings).toContain(UNBOUND_RULE);
    expect(missing.lines.map((line) => line.label)).toEqual(['Status']);

    const empty = automationPlan({
      id: 'A-3',
      kind: 'auto-scraper',
      fields: { rule: '   ' },
    });
    expect(empty.ruleBound).toBe(false);
    expect(empty.warnings).toContain(UNBOUND_RULE);
    expect(empty.lines).toEqual([]);

    expect(automationPlan(undefined)).toEqual({
      lines: [],
      warnings: [],
      ruleBound: false,
    });
  });

  test('sums power and fuel and estimates nights only with both inputs', () => {
    expect(powerSummary([{ powerKw: 5, fuelL: 90 }])).toEqual({
      kw: 5,
      fuelL: 90,
    });
    expect(powerSummary([{ fuelL: 90, fuelBurnLPerNight: 9 }])).toEqual({
      fuelL: 90,
      nightsLeft: 10,
    });
    expect(
      powerSummary([{ powerKw: 2 }, { powerKw: 3, fuel: 40, burnPerNight: 8 }]),
    ).toEqual({ kw: 5, fuelL: 40, nightsLeft: 5 });
    expect(powerSummary([{ name: 'Tractor' }])).toEqual({});
    expect(powerSummary([])).toEqual({});
  });

  test('queues service rows by days left with missing days last', () => {
    const rows = serviceQueue([
      {
        id: 'M-1',
        fields: {
          serviceDueDay: 20,
          daysLeft: 8,
          feeCents: 4500,
          resaleCents: 120000,
        },
      },
      {
        id: 'M-2',
        fields: { serviceDueDay: 11, daysLeft: 2, feeCents: 1500 },
      },
      { id: 'M-3', fields: { resaleCents: 30000 } },
      { id: 'M-4', fields: { condition: 50 } },
    ]);
    expect(rows.map((row) => row.id)).toEqual(['M-2', 'M-1', 'M-3']);
    expect(rows[0]).toEqual({
      id: 'M-2',
      serviceDueDay: 11,
      daysLeft: 2,
      feeCents: 1500,
    });
    expect(rows[1]?.resaleCents).toBe(120000);

    const tied = serviceQueue([
      { id: 'B', fields: { daysLeft: 3, serviceDueDay: 9 } },
      { id: 'A', fields: { daysLeft: 3, serviceDueDay: 8 } },
    ]);
    expect(tied.map((row) => row.id)).toEqual(['A', 'B']);
  });

  test('lists ids with a true backup or standby field', () => {
    expect(
      backupAssets([
        { id: 'G-1', fields: { backup: true } },
        { id: 'G-2', fields: { standby: 'yes' } },
        { id: 'G-3', fields: { backup: false } },
        { id: 'G-4', fields: { condition: 80 } },
      ]),
    ).toEqual(['G-1', 'G-2']);
  });
});
