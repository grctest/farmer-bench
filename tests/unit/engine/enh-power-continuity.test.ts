/**
 * P-05-2 power continuity: generator reserve hours at the engine's own load,
 * the automation an outage pauses, and the once-keyed export settlement.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import {
  AUTOMATION_CONDITION_WEAR_PER_NIGHT,
  type AutomationAssetKind,
  automationLoadKw,
  pausedAutomationAssetsForState,
} from '../../../src/farmbench/engine/automation-assets.ts';
import {
  convertFieldToEnergy,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  advancePowerNight,
  creditPowerExportMeter,
  generatorBurnForNight,
  generatorReserveHoursForState,
  installGenerator,
  lowGeneratorReserveAlert,
  powerAvailable,
  powerExportQuoteCents,
  powerExportSettlementOnceKey,
  reportGridOutage,
  settlePowerExport,
  standalonePowerSurplusKwh,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

interface PowerReadout {
  readonly generatorReserveHours: number;
  readonly installedAutomationLoadKw: number;
  readonly pausedAutomation: readonly {
    readonly assetId: string;
    readonly kind: string;
    readonly loadKw: number;
    readonly reason: string;
  }[];
  readonly pausedAutomationAssetIds: readonly string[];
}

/** Adds serviced automation assets without touching any other seam. */
function withAssets(
  state: FarmState,
  kinds: readonly AutomationAssetKind[],
  wornOut: readonly AutomationAssetKind[] = [],
): FarmState {
  const assets = [
    ...kinds.map((kind, index) => ({
      id: `AUTO-ASSET-${index + 1}`,
      kind,
      installedYearIndex: 0,
      installedDay: 0,
      conditionPct: 100,
    })),
    ...wornOut.map((kind, index) => ({
      id: `AUTO-ASSET-WORN-${index + 1}`,
      kind,
      installedYearIndex: 0,
      installedDay: 0,
      conditionPct: 0,
    })),
  ];
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      automationAssets: { assets },
    },
  };
}

function powerReadout(state: FarmState): PowerReadout {
  const power = buildObservation(state).infrastructure?.power;
  if (power === undefined || power === null) {
    throw new Error('missing power readout');
  }
  return power as unknown as PowerReadout;
}

/** A funded farm with crop-free fields, as the energy settlement tests use. */
function funded(): FarmState {
  const base = buildStartingState(catalog);
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
    {
      accountId: 'owner_equity',
      direction: 'credit',
      amountCents: 100_000_000,
    },
  ]);
  return {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
    runConfig: { ...base.runConfig, weatherSeed: 'power-continuity-seed' },
  };
}

function convertedSolar(acres = 1): FarmState {
  const before = funded();
  const fieldId = before.fields[0]?.id;
  if (fieldId === undefined) throw new Error('missing field');
  const result = convertFieldToEnergy(
    before,
    fieldId,
    'solar',
    before.clock,
    acres,
  );
  if (!result.ok) throw new TypeError('energy conversion failed');
  return result.state;
}

function oncePostings(
  state: FarmState,
  prefix: string,
): readonly { readonly onceKey?: string }[] {
  return state.ledger.postings.filter((posting) =>
    posting.onceKey?.startsWith(prefix),
  );
}

// @lat: [[tests/unit#Automation and energy readiness fixes#Power continuity and generator reserve]]
describe('power continuity', () => {
  test('GAT-07: reserve hours derive from the generator capacity burn, not load', () => {
    const powered = installGenerator(buildStartingState(catalog), 20, 100);
    const state = withAssets(powered, ['auto_feeder', 'security_camera']);
    const loadKw = automationLoadKw(state);
    expect(loadKw).toBe(3.5);
    const expectedHours = (100 / generatorBurnForNight(20)) * 24;
    expect(generatorReserveHoursForState(state)).toBe(expectedHours);
    // A zero-load switch still reports real hours, matching its alert.
    expect(generatorReserveHoursForState(powered)).toBe(expectedHours);
    expect(generatorReserveHoursForState(buildStartingState(catalog))).toBe(0);

    const fresh = installGenerator(buildStartingState(catalog), 20, 200);
    expect(generatorReserveHoursForState(fresh)).toBe(
      (200 / generatorBurnForNight(20)) * 24,
    );
    expect(lowGeneratorReserveAlert(fresh)).toBeUndefined();

    const nearlyEmpty = installGenerator(buildStartingState(catalog), 20, 1);
    expect(generatorReserveHoursForState(nearlyEmpty)).toBe(24);
    expect(lowGeneratorReserveAlert(nearlyEmpty)?.nightsRemaining).toBe(1);
  });

  test('GAT-05: a carried outage wears the transfer switch without any rule', () => {
    const base = installGenerator(buildStartingState(catalog), 20, 100);
    const initialPower = base.extendedSystems?.power;
    if (initialPower === undefined) throw new Error('missing power seam');
    let state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: { ...initialPower, gridUp: false, outageDaysRemaining: 20 },
        automationAssets: {
          assets: [
            {
              id: 'AUTO-SW-GAT05',
              kind: 'generator_auto_transfer',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    for (let night = 0; night < 20; night += 1) {
      const power = state.extendedSystems?.power;
      if (power === undefined) throw new Error('missing power seam');
      state = advancePowerNight({
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          power: {
            ...power,
            gridUp: false,
            outageDaysRemaining: 20 - night,
          },
        },
      });
    }
    expect(
      state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBeCloseTo(100 - 20 * AUTOMATION_CONDITION_WEAR_PER_NIGHT, 6);
  });

  test('F1: a rule-bound generator switch wears exactly one profile wear point per carried outage Night', () => {
    const base = installGenerator(buildStartingState(catalog), 20, 100);
    const initialPower = base.extendedSystems?.power;
    if (initialPower === undefined) throw new Error('missing power seam');
    const state: FarmState = {
      ...base,
      automation: {
        rules: [
          {
            id: 'R-gen',
            kind: 'security',
            assetId: 'AUTO-SW-F1',
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
      extendedSystems: {
        ...base.extendedSystems,
        power: { ...initialPower, gridUp: false, outageDaysRemaining: 2 },
        automationAssets: {
          assets: [
            {
              id: 'AUTO-SW-F1',
              kind: 'generator_auto_transfer',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    const first = runNightAutomations(state, {
      ...state.clock,
      phase: 'night',
    });
    const afterFirst = first.state.extendedSystems?.automationAssets?.assets[0];
    expect(afterFirst?.conditionPct).toBeCloseTo(
      100 - AUTOMATION_CONDITION_WEAR_PER_NIGHT,
      6,
    );
    const firstWear = first.state.extendedSystems?.lastAutomationNight?.wears;
    expect(firstWear).toHaveLength(1);
    expect(firstWear?.[0]?.assetId).toBe('AUTO-SW-F1');
    expect(firstWear?.[0]?.wearPct).toBeCloseTo(
      AUTOMATION_CONDITION_WEAR_PER_NIGHT,
      6,
    );

    const second = runNightAutomations(first.state, {
      ...first.state.clock,
      phase: 'night',
    });
    expect(
      second.state.extendedSystems?.automationAssets?.assets[0]?.conditionPct,
    ).toBeCloseTo(100 - 2 * AUTOMATION_CONDITION_WEAR_PER_NIGHT, 6);
    expect(
      second.state.extendedSystems?.lastAutomationNight?.wears?.[0]?.wearPct,
    ).toBeCloseTo(AUTOMATION_CONDITION_WEAR_PER_NIGHT, 6);
  });

  test('MEX-01: a populated automation seam without a transfer switch is not usable backup', () => {
    const base = installGenerator(buildStartingState(catalog), 20, 100);
    const noSwitch: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-FEEDER-1',
              kind: 'auto_feeder',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
        },
      },
    };
    const outage = reportGridOutage(noSwitch, 1);
    if (!outage.ok) throw new Error(outage.code);
    expect(powerAvailable(outage.state)).toBe(false);

    // A healthy infrastructure generator still supplies the seam on its own.
    const withGenerator: FarmState = {
      ...outage.state,
      extendedSystems: {
        ...outage.state.extendedSystems,
        infrastructure: {
          ...outage.state.extendedSystems?.infrastructure,
          assets: [
            {
              id: 'IF-generator',
              kind: 'generator',
              conditionPct: 100,
              dueDay: 365,
              repairCostCents: 1_000,
            },
          ],
        },
      },
    };
    expect(powerAvailable(withGenerator)).toBe(true);
  });

  test('GAT-04: a healthy infrastructure generator survives a worn transfer switch', () => {
    const base = installGenerator(buildStartingState(catalog), 20, 100);
    const withWornSwitch: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-TRANSFER-WORN',
              kind: 'generator_auto_transfer',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 0,
            },
          ],
        },
      },
    };
    const outage = reportGridOutage(withWornSwitch, 1);
    if (!outage.ok) throw new Error(outage.code);
    expect(outage.state.extendedSystems?.power?.gridUp).toBe(false);
    expect(powerAvailable(outage.state)).toBe(false);

    const withHealthyGenerator: FarmState = {
      ...outage.state,
      extendedSystems: {
        ...outage.state.extendedSystems,
        infrastructure: {
          ...outage.state.extendedSystems?.infrastructure,
          assets: [
            {
              id: 'IF-generator',
              kind: 'generator',
              conditionPct: 100,
              dueDay: 365,
              repairCostCents: 1_000,
            },
          ],
        },
      },
    };
    expect(powerAvailable(withHealthyGenerator)).toBe(true);
  });

  test('an outage pauses exactly the power-gated automation', () => {
    const powered = withAssets(
      installGenerator(buildStartingState(catalog), 20, 0),
      ['auto_feeder', 'generator_auto_transfer', 'security_camera'],
      ['ventilation_controller'],
    );
    const reported = reportGridOutage(powered, 2);
    if (!reported.ok) throw new Error(reported.code);

    expect(powerReadout(powered).pausedAutomation).toEqual([]);
    expect(
      pausedAutomationAssetsForState(powered).map((asset) => asset.assetId),
    ).toEqual([]);

    const readout = powerReadout(reported.state);
    expect(readout.pausedAutomation).toEqual([
      {
        assetId: 'AUTO-ASSET-1',
        kind: 'auto_feeder',
        loadKw: 3,
        reason: 'power_unavailable',
      },
      {
        assetId: 'AUTO-ASSET-3',
        kind: 'security_camera',
        loadKw: 0.5,
        reason: 'power_unavailable',
      },
    ]);
    expect(readout.pausedAutomationAssetIds).toEqual([
      'AUTO-ASSET-1',
      'AUTO-ASSET-3',
    ]);
    expect(readout.installedAutomationLoadKw).toBe(3.5);
    expect(readout.generatorReserveHours).toBe(0);

    const fuelled = withAssets(
      installGenerator(buildStartingState(catalog), 20, 100),
      ['auto_feeder', 'generator_auto_transfer', 'security_camera'],
    );
    const fuelledOutage = reportGridOutage(fuelled, 2);
    if (!fuelledOutage.ok) throw new Error(fuelledOutage.code);
    expect(powerReadout(fuelledOutage.state).pausedAutomation).toEqual([]);
  });

  test('a failed generator adds no exportable surplus and a down grid cannot export', () => {
    const powered = installGenerator(buildStartingState(catalog), 20, 100);
    expect(standalonePowerSurplusKwh(powered, 10_000)).toBe(480);
    const failedGenerator: FarmState = {
      ...powered,
      extendedSystems: {
        ...powered.extendedSystems,
        infrastructure: {
          ...powered.extendedSystems?.infrastructure,
          assets: [
            {
              id: 'IF-generator',
              kind: 'generator',
              conditionPct: 10,
              dueDay: 365,
              repairCostCents: 1_000,
            },
          ],
        },
      },
    };
    expect(standalonePowerSurplusKwh(failedGenerator, 10_000)).toBe(0);

    const metered = creditPowerExportMeter(powered, 100);
    const outage = reportGridOutage(metered, 2);
    if (!outage.ok) throw new Error(outage.code);
    const refused = settlePowerExport(outage.state, outage.state.clock);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('GRID_DOWN');
    expect(outage.state.extendedSystems?.power?.exportMeterKwh).toBe(100);
  });

  test('a metered export is zero unless a site settlement exists', () => {
    const state = installGenerator(buildStartingState(catalog), 20, 100);
    expect(powerExportQuoteCents(state).exportableKwh).toBe(0);
    const refused = settlePowerExport(state, state.clock);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('NO_POWER_EXPORT');
    expect(oncePostings(state, 'power-export-settlement:')).toHaveLength(0);

    const siteState = convertedSolar();
    const settled = settleEnergyContracts(
      siteState,
      { ...siteState.clock, day: 365 },
      { solarMjSeasonTotal: 1_000 },
    );
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const metered = settled.state.extendedSystems?.power?.exportMeterKwh ?? 0;
    expect(metered).toBeGreaterThan(0);
    expect(powerExportQuoteCents(settled.state).exportableKwh).toBe(metered);
  });

  test('settlement replay posts once per year and meter sequence', () => {
    const siteState = convertedSolar();
    const settled = settleEnergyContracts(
      siteState,
      { ...siteState.clock, day: 365 },
      { solarMjSeasonTotal: 1_000 },
    );
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;

    const first = settlePowerExport(settled.state, settled.state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const firstSequence =
      settled.state.extendedSystems?.power?.exportCreditSequence;
    expect(oncePostings(first.state, 'power-export-settlement:')).toHaveLength(
      1,
    );
    expect(
      oncePostings(first.state, 'power-export-settlement:')[0]?.onceKey,
    ).toBe(
      powerExportSettlementOnceKey(
        first.state.clock.yearIndex,
        firstSequence ?? 0,
      ),
    );

    const replay = settlePowerExport(first.state, first.state.clock);
    expect(replay.ok).toBe(false);
    if (replay.ok) return;
    expect(replay.code).toBe('NO_POWER_EXPORT');

    const power = first.state.extendedSystems?.power;
    if (power === undefined) throw new Error('missing power state');
    const forged: FarmState = {
      ...first.state,
      extendedSystems: {
        ...first.state.extendedSystems,
        power: { ...power, exportMeterKwh: first.data.exportKwh },
      },
    };
    const forgedReplay = settlePowerExport(forged, forged.clock);
    expect(forgedReplay.ok).toBe(false);
    if (forgedReplay.ok) return;
    expect(forgedReplay.code).toBe('ALREADY_SETTLED');
    expect(oncePostings(forged, 'power-export-settlement:')).toHaveLength(1);

    const recredited = creditPowerExportMeter(first.state, 10);
    const second = settlePowerExport(recredited, recredited.clock);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(oncePostings(second.state, 'power-export-settlement:')).toHaveLength(
      2,
    );
    expect(
      oncePostings(second.state, 'power-export-settlement:').map(
        (posting) => posting.onceKey,
      ),
    ).toEqual([
      powerExportSettlementOnceKey(
        first.state.clock.yearIndex,
        firstSequence ?? 0,
      ),
      powerExportSettlementOnceKey(
        second.state.clock.yearIndex,
        (firstSequence ?? 0) + 1,
      ),
    ]);
  });
});
