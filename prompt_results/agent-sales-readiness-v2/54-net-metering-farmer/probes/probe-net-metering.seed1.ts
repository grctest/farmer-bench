/**
 * Fixed-seed (seed 1) dispatcher probe for the net-metering farmer.
 *
 * Covers: orientation, power availability gating, outage handling with real
 * fuel burn, the buy-only electricity tariff, the metered export path, caller
 * price rejection and the year-end automatic Night settlement.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/54-net-metering-farmer/probes/probe-net-metering.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function atMorning(run: Awaited<ReturnType<typeof createRun>>, day: number) {
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

// ---- stage 1: orientation ------------------------------------------------
const run = await createRun({ seed });
const s1 = atMorning(run, 1);
const opening = await invokeTool(s1, 'get_observation', {});
const openingObs = opening.data as any;
out.orientation = {
  code: opening.code,
  obsPower: openingObs?.infrastructure?.power ?? null,
  energyQuotes: openingObs?.diversified?.energyQuotes?.length ?? 0,
};
const ps0 = await invokeTool(s1, 'get_power_status', {});
out.openingPowerStatus = {
  code: ps0.code,
  power: (ps0.data as any)?.power,
  available: (ps0.data as any)?.available,
  exportQuote: (ps0.data as any)?.exportQuote,
  gridExportShare: (ps0.data as any)?.gridExportShare,
  settlementDueDay: (ps0.data as any)?.settlementDueDay,
};

// ---- stage 2: outage with no generator gates an operation ----------------
const sOutageOnly = atMorning(run, 1);
const reportNoGen = await invokeTool(sOutageOnly, 'report_grid_outage', {
  days: 2,
});
const powerGate = await invokeTool(sOutageOnly, 'install_security_control', {
  siteId: 'yard',
  controlId: 'lighting',
});
const psNoGen = await invokeTool(sOutageOnly, 'get_power_status', {});
out.outageNoGenerator = {
  reportCode: reportNoGen.code,
  reportData: reportNoGen.data,
  gatedOperation: { code: powerGate.code, data: powerGate.data },
  available: (psNoGen.data as any)?.available,
  power: (psNoGen.data as any)?.power,
  exportQuote: (psNoGen.data as any)?.exportQuote,
};

// ---- stage 3: generator + outage handling --------------------------------
const sGen = atMorning(run, 1);
const buy = await invokeTool(sGen, 'buy_automation', {
  kind: 'generator_auto_transfer',
});
out.generatorPurchase = {
  code: buy.code,
  assetKind: (buy.data as any)?.assetKind,
  costCents: (buy.data as any)?.costCents,
  generatorKw: sGen.run.state.extendedSystems?.power?.generatorKw,
  generatorFuelL: sGen.run.state.extendedSystems?.power?.generatorFuelL,
  autoTransfer: sGen.run.state.extendedSystems?.power?.autoTransfer,
};
const psGen = await invokeTool(sGen, 'get_power_status', {});
out.generatorStatus = {
  generatorKw: (psGen.data as any)?.generatorKw,
  generatorFuelL: (psGen.data as any)?.generatorFuelL,
  autoTransfer: (psGen.data as any)?.autoTransfer,
  available: (psGen.data as any)?.available,
};
// standalone generator surplus quote is NOT credited to the export meter
const psSurplus = await invokeTool(sGen, 'get_power_status', {
  generatedKwh: 1000,
});
out.standaloneSurplusQuote = {
  standaloneSurplus: (psSurplus.data as any)?.standaloneSurplus,
  meterAfterQuote: sGen.run.state.extendedSystems?.power?.exportMeterKwh ?? null,
};
const settleStandalone = await invokeTool(sGen, 'sell_power_export', {});
out.settleStandaloneNoMeter = {
  code: settleStandalone.code,
  data: settleStandalone.data,
};

// report outage, verify observation, then carry one real night
const cashBeforeNight = sGen.run.state.finance.cashCents;
const utilBeforeNight = accountBalanceCents(sGen.run.state.ledger, 'utilities');
const report = await invokeTool(sGen, 'report_grid_outage', { days: 2 });
out.outageReport = { code: report.code, data: report.data };
const obsDown = await invokeTool(sGen, 'get_observation', {});
out.observationDuringOutage = {
  gridUp: (obsDown.data as any)?.infrastructure?.power?.gridUp,
  outageDaysRemaining: (obsDown.data as any)?.infrastructure?.power
    ?.outageDaysRemaining,
  exportGridDown: (obsDown.data as any)?.infrastructure?.power?.exportGridDown,
  exportCreditCents: (obsDown.data as any)?.infrastructure?.power
    ?.exportCreditCents,
};
const nightState = { ...sGen.run.state, clock: clockAtTick(3) };
const ticked = runTick(nightState, createStandardSystems({}), {
  seed,
}) as any;
out.outageNight = {
  clockAfter: ticked.clock,
  power: ticked.extendedSystems?.power,
  cashDelta: ticked.finance.cashCents - cashBeforeNight,
  utilitiesDelta:
    accountBalanceCents(ticked.ledger, 'utilities') - utilBeforeNight,
};

// ---- stage 4/5: bought electricity is catalog-less and cost-only ----------
const sWater = atMorning(run, 1);
const market = await invokeTool(sWater, 'get_input_market', {});
const products = ((market.data as any)?.products ?? []) as any[];
out.inputMarket = {
  code: market.code,
  productCount: products.length,
  categories: [...new Set(products.map((product) => product.category))],
  utilityProducts: products
    .filter((product) => product.category === 'utility')
    .map((product) => product.productId),
};
const electricityOrder = await invokeTool(sWater, 'order_input', {
  productId: 'electricity',
  quantity: 10,
});
out.electricityOrder = {
  code: electricityOrder.code,
  data: electricityOrder.data,
};
const water0 = await invokeTool(sWater, 'get_water_status', {});
out.waterStatusNoArgs = {
  code: water0.code,
  projectedEnergyCostCents: (water0.data as any)?.fields?.[0]
    ?.projectedEnergyCostCents,
};
const waterPlan = await invokeTool(sWater, 'get_water_status', {
  plannedMm: 25,
});
out.waterStatusWithPlannedMm = {
  code: waterPlan.code,
  data: waterPlan.data,
};

// ---- stage 6: energy-site export meter path -------------------------------
const sEnergy = atMorning(run, 1);
const convert = await invokeTool(sEnergy, 'convert_field_to_energy', {
  fieldId: 'F-001',
  technology: 'solar',
  acres: 1,
});
out.conversion = { code: convert.code, siteId: (convert.data as any)?.siteId };
const early = await invokeTool(sEnergy, 'settle_energy_contracts', {});
out.earlySettlement = { code: early.code, data: early.data };

const sDue = createSession({
  ...sEnergy.run,
  state: { ...sEnergy.run.state, clock: clockAtTick((365 - 1) * 4) },
});
const cashPre = sDue.run.state.finance.cashCents;
const settled = await invokeTool(sDue, 'settle_energy_contracts', {});
const meterAfterSettle =
  sDue.run.state.extendedSystems?.power?.exportMeterKwh ?? 0;
const receivablesAfterSettle = computeNav(sDue.run.state).receivables;
out.energySettlement = {
  code: settled.code,
  revenueCents: (settled.data as any)?.revenueCents,
  kwhGenerated: (settled.data as any)?.kwhGenerated,
  exportKwh: (settled.data as any)?.exportKwh,
  cashDelta: sDue.run.state.finance.cashCents - cashPre,
  meterAfterSettle,
  receivablesAfterSettle,
};

// ---- stage 7: caller price rejected, engine tariff used ------------------
const cashPreExport = sDue.run.state.finance.cashCents;
const otherBefore = accountBalanceCents(sDue.run.state.ledger, 'other_income');
const exportTool = await invokeTool(sDue, 'sell_power_export', {
  priceCents: 1,
  tariffCentsPerKwh: 99,
  exportKwh: 999999,
});
out.powerExport = {
  code: exportTool.code,
  data: exportTool.data,
  cashDelta: sDue.run.state.finance.cashCents - cashPreExport,
  otherIncomeDelta:
    accountBalanceCents(sDue.run.state.ledger, 'other_income') - otherBefore,
  meterAfter: sDue.run.state.extendedSystems?.power?.exportMeterKwh ?? 0,
};
const exportReplay = await invokeTool(sDue, 'settle_power_export', {});
out.powerExportReplay = { code: exportReplay.code };

// ---- stage 8: year-end automatic Night settlement -------------------------
const sAuto = atMorning(run, 1);
await invokeTool(sAuto, 'convert_field_to_energy', {
  fieldId: 'F-001',
  technology: 'solar',
  acres: 1,
});
const autoNightState = { ...sAuto.run.state, clock: clockAtTick(364 * 4 + 3) };
const tickedAuto = runTick(autoNightState, createStandardSystems({}), {
  seed,
}) as any;
out.yearEndAutoNight = {
  clockAfter: tickedAuto.clock,
  exportMeterAfter: tickedAuto.extendedSystems?.power?.exportMeterKwh ?? null,
  energyNotices: (tickedAuto.notices ?? [])
    .filter((notice: any) => String(notice.code).includes('ENERGY'))
    .map((notice: any) => notice.code),
  otherIncome: accountBalanceCents(tickedAuto.ledger, 'other_income'),
  exportedKwh: tickedAuto.extendedSystems?.power?.exportedKwh ?? null,
  exportCreditTotalCents:
    tickedAuto.extendedSystems?.power?.exportCreditTotalCents ?? null,
};

console.log(JSON.stringify(out, null, 2));