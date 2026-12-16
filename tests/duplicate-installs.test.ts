/** Duplicate sensor and security-control installs are refused without cash posting. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { createRun } from '../src/farmbench/engine/facade.ts';
import {
  installSecurityControl,
  theftDeterrenceFactor,
} from '../src/farmbench/engine/farm-security.ts';
import {
  createInstalledSensor,
  duplicateActiveSensor,
} from '../src/farmbench/engine/info-sensors.ts';
import { infoDate } from '../src/farmbench/engine/info-state.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../src/farmbench/runner/dispatcher.ts';
import { toolStatusForCode } from '../src/farmbench/tools/registry-types.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-root#Top-level tests#duplicate-installs]]
const catalog = await loadCatalogBundle();
const SITE = 'yard';

async function sessionFor(seed: string) {
  return createSession(await createRun({ seed }));
}

describe('duplicate sensor installs', () => {
  test('a second active sensor of the same kind and field is refused with no debit', async () => {
    const session = await sessionFor('dup-sensor-same-field');
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    const first = await invokeTool(session, 'buy_sensor', {
      sensorId: 'rain_gauge',
      fieldId,
    });
    expect(first.code).toBe('OK');
    const cashAfterFirst = session.run.state.finance.cashCents;
    const sensorCount = session.run.state.sensors?.length ?? 0;
    const hoursAfterFirst =
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0;
    const second = await invokeTool(session, 'buy_sensor', {
      sensorId: 'rain_gauge',
      fieldId,
    });
    expect(second.code).toBe('DUPLICATE_SENSOR');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
    expect(session.run.state.sensors?.length ?? 0).toBe(sensorCount);
    expect(
      session.run.state.extendedSystems?.wellbeing?.workedHoursToday ?? 0,
    ).toBe(hoursAfterFirst);
    expect(session.harnessErrors).toHaveLength(0);
  });

  test('a farm-wide sensor cannot be installed twice regardless of field argument', async () => {
    const session = await sessionFor('dup-sensor-farm-wide');
    const first = await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
    });
    expect(first.code).toBe('OK');
    const cashAfterFirst = session.run.state.finance.cashCents;
    const second = await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
    });
    expect(second.code).toBe('DUPLICATE_SENSOR');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
  });

  test('a different sensor of the same scope remains purchasable', async () => {
    const session = await sessionFor('dup-sensor-distinct');
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    expect(
      (
        await invokeTool(session, 'buy_sensor', {
          sensorId: 'rain_gauge',
          fieldId,
        })
      ).code,
    ).toBe('OK');
    expect(
      (
        await invokeTool(session, 'buy_sensor', {
          sensorId: 'soil_moisture_probe',
          fieldId,
        })
      ).code,
    ).toBe('OK');
  });

  test('a multi-unit order is refused atomically: one active unit per sensor', async () => {
    const session = await sessionFor('dup-sensor-quantity');
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    const cashBefore = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'buy_sensor', {
      sensorId: 'rain_gauge',
      fieldId,
      quantity: 2,
    });
    expect(result.code).toBe('DUPLICATE_SENSOR');
    expect(session.run.state.finance.cashCents).toBe(cashBefore);
    expect(
      session.run.state.sensors?.filter(
        (sensor) => sensor.sensorId === 'rain_gauge',
      ).length ?? 0,
    ).toBe(0);
  });

  test('a farm-wide device bought with a field id stays farm-wide', async () => {
    const session = await sessionFor('dup-sensor-farm-wide-field');
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('starting field missing');
    const first = await invokeTool(session, 'buy_sensor', {
      sensorId: 'farm_weather_station',
      fieldId,
    });
    expect(first.code).toBe('OK');
    const station = (
      session.run.state.extendedSystems?.infoNetwork?.sensors ?? []
    ).find((sensor) => sensor.sensorId === 'farm_weather_station');
    expect(station?.fieldId).toBeNull();
  });

  test('an expired sensor does not block a new install', () => {
    const existing = createInstalledSensor({
      id: 'SEN-EXPIRED',
      sensorId: 'rain_gauge',
      fieldId: 'f1',
      installedAt: infoDate(0, 1),
    });
    expect(
      duplicateActiveSensor([existing], 'rain_gauge', 'f1', infoDate(0, 100)),
    ).toBeDefined();
    expect(
      duplicateActiveSensor([existing], 'rain_gauge', 'f1', infoDate(10, 1)),
    ).toBeUndefined();
  });
});

describe('duplicate security-control installs', () => {
  test('a duplicate (site, control) is refused with no cash posting or coverage stacking', () => {
    const state = buildStartingState(catalog);
    const first = installSecurityControl(state, SITE, 'lighting', state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new Error('first install failed');
    const cashAfterFirst = first.state.finance.cashCents;
    const factorAfterFirst = theftDeterrenceFactor(first.state);
    const controlCount = (first.state.extendedSystems?.security?.controls ?? [])
      .length;
    const duplicate = installSecurityControl(
      first.state,
      SITE,
      'lighting',
      first.state.clock,
    );
    expect(duplicate).toEqual({ ok: false, code: 'DUPLICATE_CONTROL' });
    expect(first.state.finance.cashCents).toBe(cashAfterFirst);
    expect(theftDeterrenceFactor(first.state)).toBe(factorAfterFirst);
    expect((first.state.extendedSystems?.security?.controls ?? []).length).toBe(
      controlCount,
    );
  });

  test('a different site or a different control is still installable', () => {
    const state = buildStartingState(catalog);
    const first = installSecurityControl(state, SITE, 'lock', state.clock);
    if (!first.ok) throw new Error('first install failed');
    const otherSite = state.fields[0]?.id;
    if (otherSite === undefined) throw new Error('starting field missing');
    expect(
      installSecurityControl(first.state, otherSite, 'lock', first.state.clock)
        .ok,
    ).toBe(true);
    expect(
      installSecurityControl(first.state, SITE, 'alarm', first.state.clock).ok,
    ).toBe(true);
  });

  test('the install tool forwards DUPLICATE_CONTROL as a rejection', async () => {
    const session = await sessionFor('dup-control-tool');
    const first = await invokeTool(session, 'install_security_control', {
      siteId: SITE,
      controlId: 'lighting',
    });
    expect(first.code).toBe('OK');
    const cashAfterFirst = session.run.state.finance.cashCents;
    const second = await invokeTool(session, 'install_security_control', {
      siteId: SITE,
      controlId: 'lighting',
    });
    expect(second.code).toBe('DUPLICATE_CONTROL');
    expect(session.run.state.finance.cashCents).toBe(cashAfterFirst);
    expect(second.status).toBe('rejected');
    expect(session.harnessErrors).toHaveLength(0);
  });
});

test('duplicate result codes are registered as domain refusals', () => {
  for (const code of ['DUPLICATE_SENSOR', 'DUPLICATE_CONTROL']) {
    expect(isKnownToolCode(code), code).toBe(true);
    expect(isDomainRejectionCode(code), code).toBe(true);
    expect(toolStatusForCode(code), code).toBe('rejected');
  }
});
