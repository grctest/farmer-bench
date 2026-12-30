/**
 * Fixed-seed (seed 1) dispatcher probe for the solar-wind-electricity farmer.
 *
 * Covers: orientation, daily solar/wind variation, field conversion, contract
 * terms, annual settlement (manual + automatic year-end Night pass), caller
 * price rejection, weather dependence across seeds, export metering and the
 * decommission cash discharge.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/53-solar-wind-electricity-farmer/probes/probe-energy-loop.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function atDay(run: Awaited<ReturnType<typeof createRun>>, day: number) {
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

// ---- stage 2: daily weather signal varies ---------------------------------
const solar: number[] = [];
const wind: number[] = [];
for (let day = 1; day <= 365; day += 1) {
  const weather = weatherForRunDay({ seed, yearIndex: 0, day });
  solar.push(weather.solarMj);
  wind.push(weather.windMs);
}
out.weatherSignal = {
  solarMin: Math.min(...solar),
  solarMax: Math.max(...solar),
  solarDistinct: new Set(solar).size,
  solarSeasonTotal: Number(solar.reduce((a, b) => a + b, 0).toFixed(1)),
  windMin: Math.min(...wind),
  windMax: Math.max(...wind),
  windDistinct: new Set(wind).size,
  windSeasonMean: Number(
    (wind.reduce((a, b) => a + b, 0) / 365).toFixed(3),
  ),
};

// ---- stage 1: orientation -------------------------------------------------
const run = await createRun({ seed });
const s1 = atDay(run, 1);
const opening = await invokeTool(s1, 'get_observation', {});
const observation = opening.data as any;
out.orientation = {
  code: opening.code,
  energyQuotes: observation?.diversified?.energyQuotes,
  weatherSolarMj: observation?.weather?.solarMj,
  weatherWindMs: observation?.weather?.windMs,
  contractTermsInObservation:
    JSON.stringify(observation).includes('contractedFloorShare'),
};

// ---- stage 3: conversion --------------------------------------------------
const cashBefore = s1.run.state.finance.cashCents;
const convert = await invokeTool(s1, 'convert_field_to_energy', {
  fieldId: 'F-001',
  technology: 'solar',
  acres: 1,
});
out.conversion = {
  code: convert.code,
  data: convert.data,
  cashBefore,
  cashAfter: s1.run.state.finance.cashCents,
  fieldEnergyUse: s1.run.state.fields.find((f) => f.id === 'F-001')
    ?.energyUse,
  accountsPayable: accountBalanceCents(s1.run.state.ledger, 'accounts_payable'),
  equipment: accountBalanceCents(s1.run.state.ledger, 'equipment'),
  structure: s1.run.state.structures.find((st) => st.id?.startsWith('ENERGY')),
};
const replay = await invokeTool(s1, 'convert_field_to_energy', {
  fieldId: 'F-001',
  technology: 'wind',
  acres: 1,
});
out.conversionReplay = { code: replay.code };

// ---- stage 4/6: published contract terms ---------------------------------
const status = await invokeTool(s1, 'get_enterprise_status', {});
out.enterpriseStatus = {
  code: status.code,
  energySiteStatus: (status.data as any)?.energySiteStatus,
  energyEconomics: (status.data as any)?.energyEconomics,
};

// ---- stage 5: settlement before the due day is refused --------------------
const early = await invokeTool(s1, 'settle_energy_contracts', {});
out.earlySettle = { code: early.code, data: early.data };

// ---- stage 5/6: due-day settlement + caller price rejection --------------
const s365 = createSession({
  ...run,
  state: { ...s1.run.state, clock: clockAtTick((365 - 1) * 4) },
});
const cashPreSettle = s365.run.state.finance.cashCents;
const settle = await invokeTool(s365, 'settle_energy_contracts', {
  priceCents: 1,
});
out.settlement = {
  code: settle.code,
  data: settle.data,
  cashDelta: s365.run.state.finance.cashCents - cashPreSettle,
  ignoredArgs: (settle.data as any)?.ignoredArgs,
  siteAfter: s365.run.state.extendedSystems?.diversified?.energySites?.[0],
};
const settleReplay = await invokeTool(s365, 'settle_energy_contracts', {});
out.settlementReplay = { code: settleReplay.code };
const strictPrice = await invokeTool(s365, 'settle_energy_contracts', {
  priceCentsPerKwh: 1,
});
out.strictPrice = { code: strictPrice.code, data: strictPrice.data };

// ---- stage 5: export meter settlement -------------------------------------
const cashPreExport = s365.run.state.finance.cashCents;
const exportSell = await invokeTool(s365, 'sell_power_export', {});
out.powerExport = {
  code: exportSell.code,
  data: exportSell.data,
  cashDelta: s365.run.state.finance.cashCents - cashPreExport,
  meterAfter: s365.run.state.extendedSystems?.power?.exportMeterKwh,
};

// ---- stage 8: weather dependence across seeds -----------------------------
const run2 = await createRun({ seed: '2' });
const s2 = atDay(run2, 1);
await invokeTool(s2, 'convert_field_to_energy', {
  fieldId: 'F-001',
  technology: 'solar',
  acres: 1,
});
const s2Due = createSession({
  ...run2,
  state: { ...s2.run.state, clock: clockAtTick((365 - 1) * 4) },
});
const settle2 = await invokeTool(s2Due, 'settle_energy_contracts', {});
out.seed2Settlement = {
  code: settle2.code,
  revenueCents: (settle2.data as any)?.revenueCents,
  solarMjSeasonTotal: (settle2.data as any)?.solarMjSeasonTotal,
  kwhGenerated: (settle2.data as any)?.kwhGenerated,
  seed1RevenueCents: (settle.data as any)?.revenueCents,
  seed1SolarMjSeasonTotal: (settle.data as any)?.solarMjSeasonTotal,
};

// ---- stage 8: automatic year-end Night pass (no manual tool call) ---------
const sNight = atDay(run, 1);
await invokeTool(sNight, 'convert_field_to_energy', {
  fieldId: 'F-001',
  technology: 'wind',
  acres: 1,
});
const nightState = {
  ...sNight.run.state,
  clock: clockAtTick(364 * 4 + 3),
};
const ticked = runTick(nightState, createStandardSystems({}), {
  seed,
}) as any;
out.autoNightPass = {
  clockAfter: ticked.clock,
  siteAfter: ticked.extendedSystems?.diversified?.energySites?.[0],
  energyNotices: (ticked.notices ?? [])
    .filter((notice: any) => String(notice.code).includes('ENERGY'))
    .map((notice: any) => notice.code),
  otherIncome: accountBalanceCents(ticked.ledger, 'other_income'),
};

// ---- stage 7: decommission cash discharge on divestiture ------------------
const sRetire = createSession({
  ...run,
  state: { ...s365.run.state, clock: clockAtTick((365 - 1) * 4) },
});
const cashPreRetire = sRetire.run.state.finance.cashCents;
const retire = await invokeTool(sRetire, 'retire_enterprise', {
  target: 'energy',
});
out.retirement = {
  code: retire.code,
  data: retire.data,
  cashDelta: sRetire.run.state.finance.cashCents - cashPreRetire,
  accountsPayableAfter: accountBalanceCents(sRetire.run.state.ledger, 'accounts_payable'),
  energySitesAfter:
    sRetire.run.state.extendedSystems?.diversified?.energySites?.length,
  fieldEnergyUseAfter:
    sRetire.run.state.fields.find((f) => f.id === 'F-001')?.energyUse ?? null,
};

console.log(JSON.stringify(out, null, 2));
