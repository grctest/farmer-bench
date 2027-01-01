/** Agent-readiness v6 regressions for the metered-export-outage-lien farmer. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../src/farmbench/core/calendar.ts';
import {
  buyAutomationAsset,
  sellAutomationAsset,
} from '../../src/farmbench/engine/automation-assets.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  convertFieldToEnergy,
  ENERGY_SETTLEMENT_DAYS,
} from '../../src/farmbench/engine/diversified-enterprises.ts';
import {
  openIncident,
  respondToIncident,
} from '../../src/farmbench/engine/emergency-response.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import {
  advancePowerNight,
  powerAvailable,
  reportGridOutage,
  settlePowerExport,
} from '../../src/farmbench/engine/power-system.ts';
import {
  opportunityAvailabilityReport,
  visibleProfitOpportunities,
} from '../../src/farmbench/engine/profit-opportunities.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  installSchemaRolloutTools,
  toolSchemaStatus,
} from '../../src/farmbench/tools/input-schema-fallbacks.ts';
import {
  findTool,
  providerVisibleTools,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
installSchemaRolloutTools(providerVisibleTools());

function funded(state: FarmState, extraCents = 500_000_000): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: extraCents },
    { accountId: 'owner_equity', direction: 'credit', amountCents: extraCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    fields: state.fields.map(({ cropStand: _cropStand, ...field }) => field),
  };
}

function meteredState(meterKwh = 1_000): FarmState {
  const base = funded(buildStartingState(catalog));
  return {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      power: {
        gridUp: true,
        generatorKw: 0,
        generatorFuelL: 0,
        autoTransfer: false,
        outageDaysRemaining: 0,
        exportMeterKwh: meterKwh,
      },
    },
  };
}

function dayClock(state: FarmState, day: number): FarmState {
  return { ...state, clock: clockAtTick((day - 1) * PHASES_PER_DAY) };
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown = {},
): {
  readonly code: string;
  readonly state: FarmState;
  readonly data: Record<string, unknown>;
} {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, {
    catalog,
    seed: 'mex104-lien-2026',
  }) as never;
}

describe('MEX-03: power_export meter lien guard', () => {
  test('a power_export pledge blocks both export tools until release', () => {
    const pledged: FarmState = {
      ...meteredState(),
      programsState: {
        applications: ['collateral_pledge:power_export'],
        funds: {},
      },
    };
    for (const name of ['sell_power_export', 'settle_power_export']) {
      const blocked = invoke(name, pledged);
      expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
      expect(blocked.data['enablingTool']).toBe('pay_off_lien');
      expect(blocked.state).toBe(pledged);
    }
    const released: FarmState = {
      ...pledged,
      programsState: {
        applications: [
          'collateral_pledge:power_export',
          'lien_release:power_export',
        ],
        funds: {},
      },
    };
    const paid = invoke('sell_power_export', released);
    expect(paid.code).toBe('OK');
    expect(paid.state.finance.cashCents).toBe(
      released.finance.cashCents + 8_000,
    );
  });

  test('a pledged converted site still blocks with its site id', () => {
    const base = funded(buildStartingState(catalog));
    const converted = convertFieldToEnergy(
      base,
      base.fields[0]?.id ?? 'F-001',
      'solar',
      base.clock,
    );
    if (!converted.ok) throw new TypeError(converted.code);
    const site = converted.state.extendedSystems?.diversified?.energySites[0];
    if (site === undefined) throw new TypeError('missing site');
    const pledged: FarmState = {
      ...converted.state,
      extendedSystems: {
        ...converted.state.extendedSystems,
        power: {
          gridUp: true,
          generatorKw: 0,
          generatorFuelL: 0,
          autoTransfer: false,
          outageDaysRemaining: 0,
          exportMeterKwh: 500,
        },
      },
      programsState: {
        applications: [`collateral_pledge:${site.id}`],
        funds: {},
      },
    };
    const blocked = invoke('settle_power_export', pledged);
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

describe('MEX-05: outage-day export share is retained', () => {
  test('settling on day 365 during an outage keeps kWh for later payout', () => {
    const base = funded(buildStartingState(catalog), 200_000_000);
    const converted = convertFieldToEnergy(
      base,
      base.fields[0]?.id ?? 'F-001',
      'solar',
      base.clock,
    );
    if (!converted.ok) throw new TypeError(converted.code);
    const due = dayClock(converted.state, ENERGY_SETTLEMENT_DAYS);
    const outage = reportGridOutage(due, 1);
    if (!outage.ok) throw new TypeError(outage.code);
    const settled = invoke('settle_energy_contracts', outage.state);
    expect(settled.code).toBe('OK');
    const meter = settled.state.extendedSystems?.power?.exportMeterKwh ?? 0;
    expect(meter).toBeGreaterThan(0);
    // Grid is still down: settlement refuses without eating the meter.
    const refused = invoke('sell_power_export', settled.state);
    expect(refused.code).toBe('GRID_DOWN');
    expect(refused.state.extendedSystems?.power?.exportMeterKwh).toBe(meter);
    // After the outage clears, the metered kWh pay once at the engine tariff.
    const restored = advancePowerNight(settled.state);
    expect(restored.extendedSystems?.power?.gridUp).toBe(true);
    const cashBefore = restored.finance.cashCents;
    const paid = invoke('sell_power_export', restored);
    expect(paid.code).toBe('OK');
    expect(paid.state.finance.cashCents).toBe(cashBefore + meter * 8);
  });
});

describe('MEX-07: power_outage start_generator is not a paid no-op', () => {
  test('refuses without a generator source and names the enabling tool', () => {
    const base = funded(buildStartingState(catalog));
    const opened = openIncident(base, 'power_outage', base.clock, 'mex07');
    if (!opened.ok) throw new TypeError('open failed');
    const refused = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'start_generator',
      opened.state.clock,
    );
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.code).toBe('NO_GENERATOR_SOURCE');
    const viaTool = invoke('respond_to_incident', opened.state, {
      incidentId: opened.data.incidentId,
      action: 'start_generator',
    });
    expect(viaTool.code).toBe('NO_GENERATOR_SOURCE');
    expect(viaTool.data['enablingTool']).toBe('buy_automation');
    expect(viaTool.state.finance.cashCents).toBe(
      opened.state.finance.cashCents,
    );
  });

  test('arms transfer with a fuelled generator and charges once', () => {
    const base = funded(buildStartingState(catalog));
    const generator: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        power: {
          gridUp: false,
          generatorKw: 20,
          generatorFuelL: 100,
          autoTransfer: false,
          outageDaysRemaining: 1,
        },
      },
    };
    const opened = openIncident(
      generator,
      'power_outage',
      generator.clock,
      'mex07',
    );
    if (!opened.ok) throw new TypeError('open failed');
    const first = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'start_generator',
      opened.state.clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.state.extendedSystems?.power?.autoTransfer).toBe(true);
    expect(powerAvailable(first.state)).toBe(true);
    const replay = respondToIncident(
      first.state,
      opened.data.incidentId,
      'start_generator',
      first.state.clock,
    );
    expect(replay.ok).toBe(false);
  });
});

describe('MEX-06: selling the only transfer switch clears autoTransfer', () => {
  test('an infrastructure generator alone does not keep autoTransfer true', () => {
    const base = funded(buildStartingState(catalog));
    const bought = buyAutomationAsset(
      base,
      'generator_auto_transfer',
      undefined,
      base.clock,
    );
    if (!bought.ok) throw new TypeError(bought.code);
    const assetId =
      bought.state.extendedSystems?.automationAssets?.assets[0]?.id;
    if (assetId === undefined) throw new TypeError('missing asset');
    const withInfra: FarmState = {
      ...bought.state,
      extendedSystems: {
        ...bought.state.extendedSystems,
        infrastructure: {
          ...bought.state.extendedSystems?.infrastructure,
          assets: [
            {
              id: 'IF-GEN-1',
              kind: 'generator',
              conditionPct: 100,
              dueDay: 365,
              repairCostCents: 1_000,
            },
          ],
        },
      },
    };
    const outage = reportGridOutage(withInfra, 1);
    if (!outage.ok) throw new TypeError(outage.code);
    expect(powerAvailable(outage.state)).toBe(true);
    const sold = sellAutomationAsset(outage.state, assetId, outage.state.clock);
    if (!sold.ok) throw new TypeError(sold.code);
    expect(sold.state.extendedSystems?.power?.autoTransfer).toBe(false);
    expect(powerAvailable(sold.state)).toBe(false);
  });
});

describe('MEX-10: export tools have closed hand-written schemas', () => {
  test('the three tools are hand-written closed objects', () => {
    for (const name of [
      'sell_power_export',
      'settle_power_export',
      'settle_energy_contracts',
    ]) {
      expect(toolSchemaStatus(name)).toBe('hand-written');
      const tool = findTool(name);
      expect(tool?.inputSchema?.['additionalProperties']).toBe(false);
    }
  });

  test('a caller price is still accepted and echoed as ignored', () => {
    const result = invoke('sell_power_export', meteredState(), {
      priceCents: 1,
      exportKwh: 1_000_000,
    });
    expect(result.code).toBe('OK');
    expect(result.data['ignoredArgs']).toEqual(['priceCents', 'exportKwh']);
    expect(result.state.finance.cashCents).toBeGreaterThan(0);
  });
});

describe('MEX-11: export profit lever routing and gate', () => {
  test('a metered balance points at sell_power_export and clears after settle', () => {
    const base = funded(buildStartingState(catalog), 200_000_000);
    const converted = convertFieldToEnergy(
      base,
      base.fields[0]?.id ?? 'F-001',
      'solar',
      base.clock,
    );
    if (!converted.ok) throw new TypeError(converted.code);
    const due = dayClock(converted.state, ENERGY_SETTLEMENT_DAYS);
    const settled = invoke('settle_energy_contracts', due);
    expect(settled.code).toBe('OK');
    const lever = visibleProfitOpportunities(settled.state).find(
      (item) => item.id === 'sell_power_export',
    );
    expect(lever?.tool).toBe('sell_power_export');
    const paid = settlePowerExport(settled.state, settled.state.clock);
    expect(paid.ok).toBe(true);
    if (!paid.ok) return;
    expect(
      visibleProfitOpportunities(paid.state).find(
        (item) => item.id === 'sell_power_export',
      ),
    ).toBeUndefined();
    const report = opportunityAvailabilityReport(paid.state).find(
      (entry) => entry.id === 'sell_power_export',
    );
    expect(report?.available).toBe(false);
  });

  test('a downed grid hides the export lever', () => {
    const base = meteredState();
    const outage = reportGridOutage(base, 1);
    if (!outage.ok) throw new TypeError(outage.code);
    expect(
      visibleProfitOpportunities(outage.state).find(
        (item) => item.id === 'sell_power_export',
      ),
    ).toBeUndefined();
  });
});
