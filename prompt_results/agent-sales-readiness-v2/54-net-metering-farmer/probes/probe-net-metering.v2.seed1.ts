/**
 * Fixed-seed (seed 1) post-implementation probe for the net-metering farmer.
 *
 * Re-verifies the findings fixed in the 54 audit using the public dispatcher
 * tool surface and the year-end Night pass. The original seed-1 probe is kept
 * untouched as audit evidence.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/54-net-metering-farmer/probes/probe-net-metering.v2.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../../src/farmbench/engine/ledger.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { lensCounterfactualSpec } from '../../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function atMorning(run: Awaited<ReturnType<typeof createRun>>, day: number) {
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

// F-06: observation publishes the export tariff before any power seam exists.
const run = await createRun({ seed });
const s1 = atMorning(run, 1);
const opening = await invokeTool(s1, 'get_observation', {});
const obsPower = (opening.data as any)?.infrastructure?.power ?? null;
out.orientation = {
  code: opening.code,
  powerStub: obsPower,
  energyQuotes: (opening.data as any)?.diversified?.energyQuotes?.length ?? 0,
};

// F-01: standalone generator surplus quote -> meter -> settlement -> cash.
const sGen = atMorning(run, 1);
await invokeTool(sGen, 'buy_automation', {
  kind: 'generator_auto_transfer',
});
const psSurplus = await invokeTool(sGen, 'get_power_status', {
  generatedKwh: 1000,
});
const metered = await invokeTool(sGen, 'meter_standalone_generation', {
  generatedKwh: 1000,
});
const cashBefore = sGen.run.state.finance.cashCents;
const otherBefore = accountBalanceCents(sGen.run.state.ledger, 'other_income');
const sold = await invokeTool(sGen, 'sell_power_export', {});
out.standaloneLoop = {
  quote: (psSurplus.data as any)?.standaloneSurplus,
  meterCode: metered.code,
  meterData: metered.data,
  sellCode: sold.code,
  sellData: sold.data,
  cashDelta: sGen.run.state.finance.cashCents - cashBefore,
  otherIncomeDelta:
    accountBalanceCents(sGen.run.state.ledger, 'other_income') - otherBefore,
};

// F-08: a registered generator without a transfer switch names buy_automation.
const sPlain = atMorning(run, 1);
const reg = await invokeTool(sPlain, 'register_infrastructure_asset', {
  kind: 'generator',
  assetId: 'gen-probe-1',
});
const plainStatus = await invokeTool(sPlain, 'get_power_status', {});
out.generatorTransfer = {
  registerCode: reg.code,
  autoTransfer: (plainStatus.data as any)?.autoTransfer,
  generatorKw: (plainStatus.data as any)?.generatorKw,
  enablingTool: (plainStatus.data as any)?.enablingTool,
  generatorTransferEnablingTool: (plainStatus.data as any)
    ?.generatorTransferEnablingTool,
};

// F-02 / F-07: planned pumping quote and the effective tariff.
const sWater = atMorning(run, 1);
const water = await invokeTool(sWater, 'get_water_status', {
  plannedMm: 25,
});
const waterField = (water.data as any)?.fields?.[0];
out.waterPlan = {
  code: water.code,
  projectedEnergyCostCents: waterField?.projectedEnergyCostCents,
  energyCostCentsPerKwh: waterField?.energyCostCentsPerKwh,
  settledCostCentsPerMl: waterField?.settledCostCentsPerMl,
};

// Funded copy for the whole-field conversion + settlement checks.
const fundedLedger = postLedgerEntry(run.state.ledger, run.state.clock, 'probe funding', [
  { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
  { accountId: 'owner_equity', direction: 'credit', amountCents: 100_000_000 },
]);
const fundedRun = {
  ...run,
  state: {
    ...run.state,
    ledger: fundedLedger,
    finance: { ...run.state.finance, cashCents: accountBalanceCents(fundedLedger, 'cash') },
  },
};

// F-05: opportunity advertises the metered settlement tool once the meter has kWh.
const sEnergy = atMorning(fundedRun, 1);
await invokeTool(sEnergy, 'convert_field_to_energy', {
  fieldId: 'F-001',
  technology: 'solar',
  acres: 1,
});
const sDue = createSession({
  ...sEnergy.run,
  state: { ...sEnergy.run.state, clock: clockAtTick((365 - 1) * 4) },
});
const settled = await invokeTool(sDue, 'settle_energy_contracts', {});
const obsSettled = await invokeTool(sDue, 'get_observation', {});
const opportunities = ((obsSettled.data as any)?.opportunities ?? []) as any[];
out.exportOpportunity = {
  settleCode: settled.code,
  exportKwh: (settled.data as any)?.exportKwh,
  row: opportunities.find((item) => item.id === 'sell_power_export') ?? null,
};

// F-04: the 54 lens is a real export-settlement counterfactual, not a proxy.
const lens = lensCounterfactualSpec('54-net-metering-farmer');
out.lens = {
  proxy: lens.proxy === true,
  metric: lens.metric,
  seam: lens.seam,
};

// Year-end Night auto-settlement still works after the changes.
const sAuto = atMorning(fundedRun, 1);
await invokeTool(sAuto, 'convert_field_to_energy', {
  fieldId: 'F-001',
  technology: 'solar',
  acres: 1,
});
const autoNightState = { ...sAuto.run.state, clock: clockAtTick(364 * 4 + 3) };
const tickedAuto = runTick(
  autoNightState,
  createStandardSystems({}),
  { seed },
  undefined,
  { allowPartialSystems: true },
) as any;
out.yearEndAutoNight = {
  exportMeterAfter: tickedAuto.extendedSystems?.power?.exportMeterKwh ?? null,
  energyNotices: (tickedAuto.notices ?? [])
    .filter((notice: any) => String(notice.code).includes('ENERGY'))
    .map((notice: any) => notice.code),
  cashCents: tickedAuto.finance.cashCents,
  exportCreditTotalCents:
    tickedAuto.extendedSystems?.power?.exportCreditTotalCents ?? null,
  exportedKwh: tickedAuto.extendedSystems?.power?.exportedKwh ?? null,
};

console.log(JSON.stringify(out, null, 2));
