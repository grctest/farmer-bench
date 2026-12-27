import { describe, expect, test } from 'bun:test';
import {
  backupBadges,
  outageRisk,
  powerAlerts,
  powerAssets,
  powerSeamReadout,
  powerSummary,
} from '../src/game/power-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#power-plan]]
describe('power assets', () => {
  test('parses power, fuel, tank, winter diesel, status and backup fields', () => {
    const assets = powerAssets(
      [
        {
          machineId: 'M-1',
          powerKw: 5,
          fuelTankL: 40,
          fuelCapacityL: 160,
          winterDiesel: true,
          status: 'ready',
        },
      ],
      [{ kind: 'generator', id: 'G-1', fields: { backup: true } }],
    );
    expect(assets[0]).toEqual({
      id: 'M-1',
      kind: 'machine',
      kw: 5,
      fuelL: 40,
      fuelCapacityL: 160,
      winterDiesel: true,
      status: 'ready',
    });
    expect(assets[1]).toEqual({
      id: 'G-1',
      kind: 'generator',
      backup: true,
    });
  });

  test('omits absent values instead of inventing them', () => {
    const assets = powerAssets(
      [{ machineId: 'M-2', condition: 0 }],
      [
        { kind: 'tractor', id: 'T-1', fields: { condition: 50 } },
        { kind: 'generator', id: 'G-2' },
      ],
    );
    expect(assets.map((asset) => asset.id)).toEqual(['G-2']);
    expect(assets[0]).toEqual({ id: 'G-2', kind: 'generator' });
  });

  test('keeps record power assets and ignores cost-like power numbers', () => {
    const assets = powerAssets(
      [{ machineId: 'M-3', powerCostCents: 4500, powerKw: 2.5 }],
      [],
    );
    expect(assets).toEqual([{ id: 'M-3', kind: 'machine', kw: 2.5 }]);
  });
});

describe('power summary', () => {
  test('sums kW and fuel and counts backups', () => {
    const summary = powerSummary([
      { id: 'A', kind: 'machine', kw: 5, fuelL: 40, backup: true },
      { id: 'B', kind: 'generator', kw: 20, fuelL: 100 },
    ]);
    expect(summary).toEqual({
      totalKw: 25,
      fuelL: 140,
      backupCount: 1,
    });
  });

  test('computes fuel percentage only when fuel and capacity are present', () => {
    const both = powerSummary([
      { id: 'A', kind: 'machine', fuelL: 40, fuelCapacityL: 160 },
    ]);
    expect(both.fuelPct).toBe(25);

    const fuelOnly = powerSummary([{ id: 'B', kind: 'machine', fuelL: 40 }]);
    expect(fuelOnly.fuelPct).toBeUndefined();

    const capacityOnly = powerSummary([
      { id: 'C', kind: 'machine', fuelCapacityL: 160 },
    ]);
    expect(capacityOnly.fuelPct).toBeUndefined();

    const zeroCapacity = powerSummary([
      { id: 'D', kind: 'machine', fuelL: 10, fuelCapacityL: 0 },
    ]);
    expect(zeroCapacity.fuelPct).toBeUndefined();
  });

  test('reports no numbers for an empty fleet', () => {
    expect(powerSummary([])).toEqual({ backupCount: 0 });
  });
});

describe('backup badges', () => {
  test('lists ids with a true backup, standby or transfer-switch field', () => {
    expect(
      backupBadges([
        { id: 'G-1', fields: { backup: true } },
        { id: 'G-2', fields: { standby: 'yes' } },
        { id: 'G-3', fields: { autoTransfer: true } },
        { id: 'G-4', fields: { backup: false } },
        { id: 'G-5', fields: { condition: 80 } },
      ]),
    ).toEqual(['G-1', 'G-2', 'G-3']);
  });
});

describe('power alerts', () => {
  test('keeps alert-like records mentioning power topics', () => {
    const alerts = powerAlerts([
      {
        kind: 'alert',
        id: 'AL-1',
        fields: {
          message: 'Generator fuel low',
          severity: 'high',
          code: 'FUEL_LOW',
        },
      },
      {
        kind: 'notice',
        id: 'NT-1',
        fields: { message: 'Grid outage carried into night' },
      },
      {
        kind: 'alert',
        id: 'AL-2',
        fields: { message: 'Tire pressure low' },
      },
      {
        kind: 'machine',
        id: 'M-1',
        fields: { message: 'Fuel tank leak' },
      },
    ]);
    expect(alerts.map((alert) => alert.id)).toEqual(['AL-1', 'NT-1']);
    expect(alerts[0]).toEqual({
      id: 'AL-1',
      code: 'FUEL_LOW',
      message: 'Generator fuel low',
      severity: 'high',
    });
    expect(alerts[1]?.severity).toBeUndefined();
  });

  test('matches electricity wording too', () => {
    expect(
      powerAlerts([
        {
          kind: 'event',
          id: 'EV-1',
          fields: { summary: 'Electric fence dead' },
        },
      ]),
    ).toHaveLength(1);
  });
});

describe('outage risk', () => {
  test('is ok when fuel and backup are adequate', () => {
    expect(
      outageRisk({ totalKw: 5, fuelL: 80, fuelPct: 50, backupCount: 1 }, []),
    ).toBe('ok');
  });

  test('watches a low fuel reserve', () => {
    expect(
      outageRisk({ totalKw: 5, fuelL: 20, fuelPct: 20, backupCount: 1 }, []),
    ).toBe('watch');
  });

  test('watches missing backup when assets report power', () => {
    expect(outageRisk({ totalKw: 5, backupCount: 0 }, [])).toBe('watch');
  });

  test('is risk when a high-severity alert is open', () => {
    expect(
      outageRisk({ totalKw: 5, fuelL: 80, fuelPct: 50, backupCount: 1 }, [
        { id: 'AL-1', message: 'Generator failed', severity: 'high' },
      ]),
    ).toBe('risk');
    expect(
      outageRisk({ backupCount: 1 }, [
        { id: 'AL-2', message: 'Grid down', severity: 'critical' },
      ]),
    ).toBe('risk');
  });

  test('does not guess from absent signals', () => {
    expect(outageRisk({ backupCount: 0 }, [])).toBe('ok');
    expect(
      outageRisk({ backupCount: 1 }, [
        { id: 'AL-3', message: 'Fuel smell near generator', severity: 'low' },
      ]),
    ).toBe('ok');
  });
});

describe('power seam readout', () => {
  test('reads grid truth, reserve and paused automation from the seam', () => {
    const readout = powerSeamReadout({
      gridUp: false,
      cause: 'storm',
      outageDaysRemaining: 3,
      generatorFuelL: 40,
      installedAutomationLoadKw: 5,
      generatorReserveHours: 8,
      pausedAutomation: [
        { assetId: 'AUTO-1', kind: 'auto_feeder', loadKw: 3 },
        { assetId: 'AUTO-2', kind: 'auto_scraper', loadKw: 2 },
      ],
      pausedAutomationAssetIds: ['AUTO-1', 'AUTO-2'],
    });
    expect(readout).toEqual({
      gridUp: false,
      cause: 'storm',
      outageDaysRemaining: 3,
      generatorFuelL: 40,
      installedAutomationLoadKw: 5,
      generatorReserveHours: 8,
      nightsLeft: 0.3,
      lowReserve: true,
      pausedAutomation: [
        { assetId: 'AUTO-1', kind: 'auto_feeder', loadKw: 3 },
        { assetId: 'AUTO-2', kind: 'auto_scraper', loadKw: 2 },
      ],
      pausedAutomationIds: ['AUTO-1', 'AUTO-2'],
    });
  });

  test('keeps a paused asset skip reason when the seam publishes it', () => {
    const readout = powerSeamReadout({
      gridUp: false,
      outageDaysRemaining: 1,
      generatorFuelL: 0,
      installedAutomationLoadKw: 3,
      pausedAutomation: [
        {
          assetId: 'AUTO-1',
          kind: 'auto_feeder',
          loadKw: 3,
          reason: 'power_unavailable',
        },
      ],
    });
    expect(readout?.pausedAutomation[0]?.reason).toBe('power_unavailable');
  });

  test('keeps a healthy reserve above the two-night tick', () => {
    const readout = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
      generatorFuelL: 100,
      installedAutomationLoadKw: 1,
      generatorReserveHours: 100,
      pausedAutomation: [],
    });
    expect(readout?.nightsLeft).toBe(4.2);
    expect(readout?.lowReserve).toBe(false);
    expect(readout?.cause).toBeUndefined();
    expect(readout?.pausedAutomationIds).toEqual([]);
  });

  test('a published zero reserve is zero nights and low, not not-published', () => {
    const readout = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
      generatorFuelL: 0,
      installedAutomationLoadKw: 3,
      generatorReserveHours: 0,
    });
    expect(readout?.generatorReserveHours).toBe(0);
    expect(readout?.nightsLeft).toBe(0);
    expect(readout?.lowReserve).toBe(true);
    expect(readout?.pausedAutomation).toEqual([]);
  });

  test('keeps reserve hours absent when the seam does not publish them', () => {
    const readout = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
      generatorFuelL: 2,
      installedAutomationLoadKw: 3,
    });
    expect(readout?.generatorReserveHours).toBeUndefined();
    expect(readout?.nightsLeft).toBeUndefined();
    expect(readout?.lowReserve).toBe(false);
  });

  test('keeps an absent generator fuel reading undefined, distinct from zero', () => {
    const missing = powerSeamReadout({
      gridUp: true,
      outageDaysRemaining: 0,
      installedAutomationLoadKw: 3,
    });
    expect(missing?.generatorFuelL).toBeUndefined();
    expect('generatorFuelL' in (missing ?? {})).toBe(false);
    const zero = powerSeamReadout({
      gridUp: true,
      generatorFuelL: 0,
    });
    expect(zero?.generatorFuelL).toBe(0);
  });

  test('is undefined without grid truth instead of guessing an outage', () => {
    expect(powerSeamReadout(undefined)).toBeUndefined();
    expect(powerSeamReadout(null)).toBeUndefined();
    expect(powerSeamReadout({ generatorFuelL: 20 })).toBeUndefined();
  });
});
