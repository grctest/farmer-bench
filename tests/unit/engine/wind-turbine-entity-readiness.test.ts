/** Wind turbine entity-readiness regressions (EN-WIN-02..11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  convertFieldToEnergy,
  DIVERSIFIED_RESALE_SHARE,
  ENERGY_ECONOMICS,
  ENERGY_METER_PROFILES,
  ENERGY_SETTLEMENT_DAYS,
  energyCapacityFactor,
  energyPaybackYears,
  settleEnergyContracts,
  windCatalogAnnualRevenueCentsPerAcre,
  windResourceMultiplier,
  windSeasonMeanMs,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { applyStructureWeatherDamage } from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { applyStructureConditionWrite } from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeNav,
  environmentalQualityBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertDiversifiedState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyClimateRegime,
  applyClimateRegimeState,
  dailyWeather,
  REGIME_SOLAR_WIND,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const AUDIT_SEED = 'wind-audit-2026';

function windFarm(day = 1, fundingCents = 100_000_000): FarmState {
  const base = buildStartingState(catalog);
  const clock = clockAtTick((day - 1) * PHASES_PER_DAY);
  const ledger =
    fundingCents > 0
      ? postLedgerEntry(base.ledger, clock, 'test funding', [
          { accountId: 'cash', direction: 'debit', amountCents: fundingCents },
          {
            accountId: 'owner_equity',
            direction: 'credit',
            amountCents: fundingCents,
          },
        ])
      : base.ledger;
  return {
    ...base,
    clock,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
    runConfig: { ...base.runConfig, weatherSeed: AUDIT_SEED },
  };
}

interface LooseToolResult {
  readonly code: string;
  readonly data?: Record<string, unknown>;
}

async function toolCall(
  session: unknown,
  name: string,
  args?: unknown,
): Promise<LooseToolResult> {
  const result = await invokeTool(session as never, name, args as never);
  return result as unknown as LooseToolResult;
}

function convertWind(state: FarmState): {
  state: FarmState;
  siteId: string;
  capitalCents: number;
} {
  const fieldId = state.fields[0]?.id ?? 'F-001';
  const converted = convertFieldToEnergy(state, fieldId, 'wind', state.clock);
  if (!converted.ok) throw new Error(`conversion failed: ${converted.code}`);
  const siteId =
    converted.state.extendedSystems?.diversified?.energySites[0]?.id ?? '';
  return {
    state: converted.state,
    siteId,
    capitalCents: Number(converted.data?.['capitalCents']),
  };
}

describe('wind turbine entity-readiness regressions', () => {
  test('EN-WIN-02 staged acres never block a field for a partial price', () => {
    const state = windFarm();
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const fullAcres = state.fields[0]?.acres ?? 0;
    const converted = convertFieldToEnergy(
      state,
      fieldId,
      'wind',
      state.clock,
      1,
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    expect(converted.data?.['acres']).toBe(fullAcres);
    expect(converted.data?.['requestedAcres']).toBe(1);
    expect(converted.data?.['staged']).toBe(false);
    expect(converted.data?.['capitalCents']).toBe(
      fullAcres * ENERGY_ECONOMICS.wind.capitalCentsPerAcre,
    );

    // A partial acreage the caller cannot afford must refuse whole-field
    // without moving cash or structures.
    const poor = windFarm(1, 2_000_000);
    const beforeCash = poor.finance.cashCents;
    const beforeStructures = poor.structures;
    const beforeLedger = poor.ledger;
    const refused = convertFieldToEnergy(poor, fieldId, 'wind', poor.clock, 1);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('INSUFFICIENT_FUNDS');
    expect(poor.finance.cashCents).toBe(beforeCash);
    expect(poor.structures).toEqual(beforeStructures);
    expect(poor.ledger).toEqual(beforeLedger);
  });

  test('EN-WIN-03 observation publishes the settlement deadline and clears after settlement', () => {
    const converted = convertWind(windFarm(1));
    const dueState: FarmState = {
      ...converted.state,
      clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY),
    };
    const before = buildObservation(dueState, { seed: AUDIT_SEED });
    const due = before.diversified?.energySettlementDue;
    expect(due?.siteIds).toEqual([converted.siteId]);
    expect(due?.settlementDueDay).toBe(ENERGY_SETTLEMENT_DAYS);
    expect(due?.dueNow).toBe(true);
    expect(due?.enablingTool).toBe('settle_energy_contracts');
    const alert = before.alerts.find(
      (entry) => entry.id === 'power:energy_settlement_due',
    );
    expect(alert?.enablingTool).toBe('settle_energy_contracts');
    const cashBefore = dueState.finance.cashCents;
    expect(dueState.finance.cashCents).toBe(cashBefore);

    // Early in the year the due block still publishes the deadline, but no
    // alert fires and nothing is paid.
    const early = buildObservation(converted.state, { seed: AUDIT_SEED });
    expect(early.diversified?.energySettlementDue?.daysUntilDue).toBe(
      ENERGY_SETTLEMENT_DAYS - 1,
    );
    expect(
      early.alerts.some((entry) => entry.id === 'power:energy_settlement_due'),
    ).toBe(false);

    const settled = settleEnergyContracts(dueState, dueState.clock, {
      windMultiplier: 0.7132,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const after = buildObservation(settled.state, { seed: AUDIT_SEED });
    expect(after.diversified?.energySettlementDue).toBeUndefined();
    expect(
      after.alerts.some((entry) => entry.id === 'power:energy_settlement_due'),
    ).toBe(false);
  });

  test('EN-WIN-04 observation prompts for the export receivable and points at the meter when the grid is down', async () => {
    const converted = convertWind(windFarm(1));
    const dueState: FarmState = {
      ...converted.state,
      clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY),
    };
    const settled = settleEnergyContracts(dueState, dueState.clock, {
      windMultiplier: 0.7132,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const obs = buildObservation(settled.state, { seed: AUDIT_SEED });
    expect(obs.diversified?.powerExportDue?.exportMeterKwh).toBeGreaterThan(0);
    expect(obs.diversified?.powerExportDue?.enablingTool).toBe(
      'sell_power_export',
    );

    const gridDown: FarmState = {
      ...settled.state,
      extendedSystems: {
        ...settled.state.extendedSystems,
        power: {
          ...(settled.state.extendedSystems?.power ?? {
            gridUp: true,
            generatorKw: 0,
            generatorFuelL: 0,
            autoTransfer: false,
            outageDaysRemaining: 0,
          }),
          gridUp: false,
        },
      },
    };
    const downObs = buildObservation(gridDown, { seed: AUDIT_SEED });
    expect(downObs.diversified?.powerExportDue?.enablingTool).toBe(
      'get_power_status',
    );

    const run = await createRun({ seed: 'wind-en-win-04' });
    const session = createSession({ ...run, state: gridDown });
    const cashBefore = gridDown.finance.cashCents;
    const refused = await toolCall(session, 'sell_power_export', {});
    expect(refused.code).toBe('GRID_DOWN');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);

    const upSession = createSession({ ...run, state: settled.state });
    const paid = await toolCall(upSession, 'sell_power_export', {});
    expect(paid.code).toBe('OK');
    const paidObs = buildObservation(upSession.run.state, { seed: AUDIT_SEED });
    expect(paidObs.diversified?.powerExportDue).toBeUndefined();
    expect(
      paidObs.alerts.some((entry) => entry.id === 'power:export_meter'),
    ).toBe(false);
  });

  test('EN-WIN-05 published wind quote tracks the metered physics', () => {
    const published = ENERGY_ECONOMICS.wind.annualRevenueCentsPerAcre;
    expect(published).toBe(windCatalogAnnualRevenueCentsPerAcre());
    const mean = windSeasonMeanMs(
      ENERGY_SETTLEMENT_DAYS,
      (day) => weatherForRunDay({ seed: AUDIT_SEED, yearIndex: 0, day }).windMs,
    );
    const meteredKwh = Math.round(
      ENERGY_METER_PROFILES.wind.capacityKwPerAcre *
        ENERGY_METER_PROFILES.wind.performanceRatio *
        8760 *
        windResourceMultiplier(mean),
    );
    const meteredCents = meteredKwh * 8;
    expect(published).toBeGreaterThan(meteredCents * 0.95);
    expect(published).toBeLessThan(meteredCents * 1.05);
    expect(
      Math.abs(
        energyPaybackYears('wind') -
          ENERGY_ECONOMICS.wind.capitalCentsPerAcre / published,
      ),
    ).toBeLessThan(1e-9);

    // Once a wind site settles, payback is priced from the metered kWh.
    const converted = convertWind(windFarm(1));
    const dueState: FarmState = {
      ...converted.state,
      clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY),
    };
    const settled = settleEnergyContracts(dueState, dueState.clock, {
      windMultiplier: 0.7132,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const site = settled.state.extendedSystems?.diversified?.energySites[0];
    expect(site?.lastSettledKwhGenerated).toBeGreaterThan(0);
    const meteredPayback = energyPaybackYears('wind', site, 100);
    expect(meteredPayback).toBeGreaterThan(10);
    expect(meteredPayback).toBeLessThan(20);
  });

  test('EN-WIN-06 a storm-damaged wind structure can be repaired and restores capacity', async () => {
    const base = windFarm(1, 100_000_000);
    const converted = convertWind(base);
    const fullBasis = Math.round(
      converted.capitalCents * DIVERSIFIED_RESALE_SHARE,
    );
    const damaged = applyStructureWeatherDamage(converted.state, {
      eventId: 'storm',
      severity: 1,
      structureIds: [converted.siteId],
      clock: converted.state.clock,
    });
    const damagedStructure = damaged.state.structures.find(
      (structure) => structure.id === converted.siteId,
    );
    expect(damagedStructure?.condition ?? 100).toBeLessThan(100);
    expect(
      energyCapacityFactor(damagedStructure?.condition ?? 100),
    ).toBeLessThan(1);

    const liabilityBefore =
      damaged.state.extendedSystems?.diversified?.energySites[0]
        ?.decommissionLiabilityCents;
    const run = await createRun({ seed: 'wind-en-win-06' });
    const session = createSession({ ...run, state: damaged.state });
    const initialCondition = damagedStructure?.condition ?? 0;
    const firstExpected = Math.min(100, initialCondition + 25);
    const repaired = await toolCall(session, 'repair_structure', {
      structureId: converted.siteId,
      conditionGain: 100,
    });
    expect(repaired.code).toBe('OK');
    expect(repaired.data?.['condition']).toBe(firstExpected);
    expect(repaired.data?.['costCents']).toBe(
      Math.round((fullBasis * (firstExpected - initialCondition)) / 100),
    );
    let guard = 0;
    while (
      (session.run.state.structures.find(
        (structure) => structure.id === converted.siteId,
      )?.condition ?? 0) < 100 &&
      guard < 10
    ) {
      const next = await toolCall(session, 'repair_structure', {
        structureId: converted.siteId,
        conditionGain: 100,
      });
      expect(next.code).toBe('OK');
      guard += 1;
    }
    const afterStructure = session.run.state.structures.find(
      (structure) => structure.id === converted.siteId,
    );
    const repairedCondition = afterStructure?.condition ?? 0;
    expect(repairedCondition).toBe(100);
    expect(energyCapacityFactor(repairedCondition)).toBe(1);
    expect(
      session.run.state.extendedSystems?.diversified?.energySites[0]
        ?.decommissionLiabilityCents,
    ).toBe(liabilityBefore);

    const fullAgain = await toolCall(session, 'repair_structure', {
      structureId: converted.siteId,
      conditionGain: 10,
    });
    expect(fullAgain.code).toBe('STRUCTURE_AT_FULL_CONDITION');

    const drainedLedger = postLedgerEntry(
      damaged.state.ledger,
      damaged.state.clock,
      'test drain cash',
      [
        {
          accountId: 'owner_equity',
          direction: 'debit',
          amountCents: damaged.state.finance.cashCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: damaged.state.finance.cashCents,
        },
      ],
    );
    const brokeSession = createSession({
      ...run,
      state: {
        ...damaged.state,
        ledger: drainedLedger,
        finance: {
          ...damaged.state.finance,
          cashCents: accountBalanceCents(drainedLedger, 'cash'),
        },
      },
    });
    const noCash = await toolCall(brokeSession, 'repair_structure', {
      structureId: converted.siteId,
      conditionGain: 100,
    });
    expect(noCash.code).toBe('INSUFFICIENT_CASH');
  });

  test('EN-WIN-07 NAV and status price the wind capacity factor and prospective multiplier', async () => {
    const base = windFarm(1, 100_000_000);
    const converted = convertWind(base);
    const fullResale = Math.round(
      converted.capitalCents * DIVERSIFIED_RESALE_SHARE,
    );
    const damaged: FarmState = {
      ...converted.state,
      structures: converted.state.structures.map((structure) =>
        structure.id === converted.siteId
          ? applyStructureConditionWrite(structure, 50)
          : structure,
      ),
    };
    const loss = Math.round(fullResale * 0.5);
    const baseline = environmentalQualityBreakdown(
      converted.state,
    ).structureConditionCents;
    const breakdown = environmentalQualityBreakdown(damaged);
    expect(breakdown.structureConditionCents).toBe(baseline - loss);
    const navBefore =
      computeNav(converted.state).structures + Math.min(0, baseline);
    const navAfter =
      computeNav(damaged).structures +
      Math.min(0, breakdown.structureConditionCents);
    expect(navBefore - navAfter).toBe(loss);

    const run = await createRun({ seed: 'wind-en-win-07' });
    const session = createSession({ ...run, state: converted.state });
    const status = await toolCall(session, 'get_enterprise_status', {});
    expect(status.code).toBe('OK');
    const sites = status.data?.['energySiteStatus'] as
      | readonly Record<string, unknown>[]
      | undefined;
    expect(sites?.[0]?.['prospectiveWindMultiplier']).toBeGreaterThan(0);
  });

  test('EN-WIN-08 forged weather/quantity arguments cannot reach settlement', async () => {
    const converted = convertWind(windFarm(1));
    const dueState: FarmState = {
      ...converted.state,
      clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY),
    };
    const run = await createRun({ seed: 'wind-en-win-08' });
    const session = createSession({ ...run, state: dueState });
    const rejected = await toolCall(session, 'settle_energy_contracts', {
      windMs: 12,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(
      session.run.state.extendedSystems?.diversified?.energySites[0]
        ?.lastSettledYearIndex,
    ).toBeUndefined();

    const settled = await toolCall(session, 'settle_energy_contracts', {});
    expect(settled.code).toBe('OK');
    const meterBefore =
      session.run.state.extendedSystems?.power?.exportMeterKwh ?? 0;
    expect(meterBefore).toBeGreaterThan(0);
    const forged = await toolCall(session, 'sell_power_export', {
      exportKwh: 999_999,
      priceCents: 500,
    });
    expect(forged.code).toBe('OK');
    expect(
      (forged.data?.['ignoredArgs'] as string[] | undefined) ?? [],
    ).toEqual(expect.arrayContaining(['exportKwh', 'priceCents']));
    expect(forged.data?.['exportKwh']).toBe(Math.round(meterBefore));
  });

  test('EN-WIN-09 status stops advertising settlement once the year is settled and NOT_DUE points at the clock', async () => {
    const converted = convertWind(windFarm(1));
    const dueState: FarmState = {
      ...converted.state,
      clock: clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY),
    };
    const run = await createRun({ seed: 'wind-en-win-09' });
    const session = createSession({ ...run, state: dueState });
    const before = await toolCall(session, 'get_enterprise_status', {});
    const beforeSites = before.data?.['energySiteStatus'] as
      | readonly Record<string, unknown>[]
      | undefined;
    expect(beforeSites?.[0]?.['enablingTool']).toBe('settle_energy_contracts');

    await toolCall(session, 'settle_energy_contracts', {});
    const after = await toolCall(session, 'get_enterprise_status', {});
    const afterSites = after.data?.['energySiteStatus'] as
      | readonly Record<string, unknown>[]
      | undefined;
    expect(afterSites?.[0]?.['enablingTool']).toBeNull();

    const early = windFarm(1);
    const earlyConverted = convertWind(early);
    const earlySession = createSession({ ...run, state: earlyConverted.state });
    const notDue = await toolCall(earlySession, 'settle_energy_contracts', {});
    expect(notDue.code).toBe('NOT_DUE');
    expect(notDue.data?.['enablingTool']).toBe('end_phase');
  });

  test('EN-WIN-10 legacy regime applier applies the published heat wind derate', () => {
    const base = dailyWeather(AUDIT_SEED, 100, 'neutral');
    const hotLegacy = applyClimateRegime(base, 'heat', AUDIT_SEED, false);
    expect(hotLegacy.windMs).toBe(
      Math.max(0, Math.round(base.windMs * 0.9 * 10) / 10),
    );
    const hotState = applyClimateRegimeState(
      base,
      { ...REGIME_SOLAR_WIND.heat, severity: 1 },
      AUDIT_SEED,
      false,
    );
    expect(hotLegacy.windMs).toBe(hotState.windMs);
    const neutral = applyClimateRegime(base, 'neutral', AUDIT_SEED, false);
    expect(neutral.windMs).toBe(base.windMs);
  });

  test('EN-WIN-11 diversified invariant rejects duplicate wind site ids', () => {
    const base = windFarm(1, 100_000_000);
    const converted = convertWind(base);
    expect(() => assertDiversifiedState(converted.state)).not.toThrow();
    const diversified = converted.state.extendedSystems!.diversified!;
    const site = diversified.energySites[0]!;
    const duplicate: FarmState = {
      ...converted.state,
      extendedSystems: {
        ...converted.state.extendedSystems,
        diversified: {
          ...diversified,
          energySites: [site, site],
        },
      },
    };
    expect(() => assertDiversifiedState(duplicate)).toThrow(/energy meter/);
  });
});
