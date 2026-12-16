/** W3 power/automation regressions: fuel cost, threshold parity, pause kinds, alerts. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  AUTOMATION_SERVICE_DUE_CONDITION_PCT,
  automationAssetConditionAlerts,
  automationServiceObservation,
} from '../../src/farmbench/engine/automation-assets.ts';
import { fuelDeliveryCostCents } from '../../src/farmbench/engine/machinery.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import {
  advancePowerNight,
  generatorBurnForNight,
  generatorNightFuelLitres,
  installGenerator,
  lowGeneratorReserveAlert,
  reportGridOutage,
} from '../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  AUTO_CANCEL_PAUSED_DAYS,
  autoResumeDecision,
  isPastAutoCancelThreshold,
  isPausedKind,
  pausedKindForReason,
} from '../../src/farmbench/engine/scheduler/carry-over.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  pauseWorkOrder,
  reserveWorkOrder,
  type WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';

// @lat: [[unit#Unit test suite#w3-power]]
const catalog = await loadCatalogBundle();

/** A generator-equipped farm in the middle of a two-night reported outage. */
function outageState(fuelL = 100) {
  const powered = installGenerator(buildStartingState(catalog), 20, fuelL);
  const reported = reportGridOutage(powered, 2);
  if (!reported.ok) throw new Error(reported.code);
  return reported.state;
}

/** A simple operator-paused order with a known pause day. */
function pausedOrder(pausedDay: number): WorkOrderState {
  const plan = planOperation(
    { acres: 40, widthM: 200, lengthM: 809 },
    { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
  );
  const created = createWorkOrder({
    id: 'WO-W3',
    operation: 'plant',
    fieldId: 'F-W3',
    acres: 40,
    plan,
    createdTick: 0,
  });
  const active = activateWorkOrder(
    reserveWorkOrder(created, 'M-W3', 'W-W3'),
    pausedDay * 4,
  );
  return pauseWorkOrder(active, 'operator', 'operator gap', pausedDay, 0);
}

describe('w3 power and automation', () => {
  test('RP-10: a carried outage night posts generator fuel to utilities/cash', () => {
    const before = outageState();
    const after = advancePowerNight(before);
    const litres = generatorNightFuelLitres(20, 100);
    const costCents = fuelDeliveryCostCents(litres);

    expect(generatorBurnForNight(20)).toBe(1);
    expect(litres).toBe(1);
    expect(after.ledger.postings.length).toBe(
      before.ledger.postings.length + 1,
    );
    const posting = after.ledger.postings.at(-1);
    expect(posting?.memo).toBe('Generator fuel: outage night');
    expect(posting?.entries).toEqual([
      { accountId: 'utilities', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ]);
    expect(after.finance.cashCents).toBe(before.finance.cashCents - costCents);
    expect(after.extendedSystems?.power?.generatorFuelL).toBe(99);
  });

  test('RP-10: no fuel cost is posted when the generator does not carry load', () => {
    const powered = installGenerator(buildStartingState(catalog), 20, 100);
    const after = advancePowerNight(powered);
    expect(after.ledger.postings.length).toBe(powered.ledger.postings.length);
    expect(after.finance.cashCents).toBe(powered.finance.cashCents);
  });

  test('S4: autoResumeDecision and the night helper share one cancel boundary', () => {
    expect(isPastAutoCancelThreshold(AUTO_CANCEL_PAUSED_DAYS - 1)).toBe(false);
    expect(isPastAutoCancelThreshold(AUTO_CANCEL_PAUSED_DAYS)).toBe(true);
    expect(
      autoResumeDecision(pausedOrder(0), {
        currentDay: AUTO_CANCEL_PAUSED_DAYS - 1,
        windowOpen: true,
        operatorAvailable: true,
        allowOperatorResume: true,
      }).action,
    ).toBe('resume');
    const atCap = autoResumeDecision(pausedOrder(0), {
      currentDay: AUTO_CANCEL_PAUSED_DAYS,
      windowOpen: true,
      operatorAvailable: true,
      allowOperatorResume: true,
    });
    expect(atCap.action).toBe('cancel');
    if (atCap.action !== 'cancel')
      throw new Error('expected a cancel decision');
    expect(atCap.code).toBe('WEATHER_WINDOW_CLOSED');
  });

  test('RP-08: pause reasons map to a paused kind rather than literal operator', () => {
    expect(pausedKindForReason('weather delay')).toBe('weather');
    expect(pausedKindForReason('storm warning')).toBe('weather');
    expect(pausedKindForReason('zone blocked by neighbour')).toBe(
      'zone_blocked',
    );
    expect(pausedKindForReason('machine breakdown')).toBe('operator');
    expect(pausedKindForReason('machine refuel — tank dry')).toBe('operator');
    expect(pausedKindForReason(undefined)).toBe('operator');
    expect(isPausedKind('zone_blocked')).toBe(true);
    expect(isPausedKind('other')).toBe(false);

    const plan = planOperation(
      { acres: 40, widthM: 200, lengthM: 809 },
      { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
    );
    const active = createWorkOrder({
      id: 'WO-W3-KIND',
      operation: 'plant',
      fieldId: 'F-W3',
      acres: 40,
      plan,
      createdTick: 0,
    });
    const bound = activateWorkOrder(
      reserveWorkOrder(active, 'M-W3-KIND', 'W-W3-KIND'),
      4,
    );
    expect(
      pauseWorkOrder(
        bound,
        pausedKindForReason('weather delay'),
        'weather delay',
        1,
        0,
      ).status,
    ).toBe('paused_weather');
  });

  test('RP-17: condition data and alerts name their enabling tools', () => {
    const base = buildStartingState(catalog);
    const worn = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        automationAssets: {
          assets: [
            {
              id: 'AUTO-ASSET-1',
              kind: 'auto_feeder' as const,
              installedYearIndex: 0,
              installedDay: 0,
              conditionPct: AUTOMATION_SERVICE_DUE_CONDITION_PCT - 1,
            },
          ],
        },
      },
    };
    const observation = automationServiceObservation(worn);
    expect(observation.serviceDueCount).toBe(1);
    expect(observation.assets[0]?.enablingTool).toBe('service_automation');
    const alerts = automationAssetConditionAlerts(worn);
    expect(alerts).toHaveLength(1);
    expect(alerts[0]?.code).toBe('AUTOMATION_SERVICE_DUE');
    expect(alerts[0]?.enablingTool).toBe('service_automation');
  });

  test('RP-05: a low generator reserve alerts with refuel_generator', () => {
    const state = installGenerator(buildStartingState(catalog), 20, 1);
    const alert = lowGeneratorReserveAlert(state, 0, 10);
    expect(alert?.code).toBe('GENERATOR_LOW_RESERVE');
    expect(alert?.enablingTool).toBe('refuel_generator');
    expect(alert?.runsOutDay).toBe(11);
    expect(
      lowGeneratorReserveAlert(
        installGenerator(buildStartingState(catalog), 20, 100),
      ),
    ).toBeUndefined();
  });
});
