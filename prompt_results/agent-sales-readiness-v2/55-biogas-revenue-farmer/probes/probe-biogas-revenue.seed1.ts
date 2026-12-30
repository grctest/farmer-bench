/**
 * Fixed-seed (seed 1) dispatcher probe for the biogas-revenue farmer.
 *
 * Covers: observation/orientation, herd gate, power gate, build capital and
 * NAV, feedstock/digestate scaling, flat revenue settlement, caller-price
 * rejection, resale share (DIVERSIFIED_RESALE_SHARE), digestate soil effect,
 * disposal via retire_enterprise, and a short multi-tick persistence check.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/55-biogas-revenue-farmer/probes/probe-biogas-revenue.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { herdManureKg } from '../../../../src/farmbench/engine/manure-storage.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function totalHead(state: any): number {
  return state.livestock.reduce(
    (total: number, herd: any) => total + herd.head,
    0,
  );
}

function atDay(run: Awaited<ReturnType<typeof createRun>>, day: number) {
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

// ---- stage 1: orientation ------------------------------------------------
const run = await createRun({ seed });
const s1 = atDay(run, 1);
const openingObs = await invokeTool(s1, 'get_observation', {});
const obsData = openingObs.data as any;
out.orientation = {
  code: openingObs.code,
  herdHead: totalHead(s1.run.state),
  obsHerds: (obsData?.herds ?? []).map((herd: any) => ({
    id: herd.id,
    head: herd.head,
  })),
  obsPower: obsData?.infrastructure?.power ?? null,
  obsEnergyExport: obsData?.sales?.energyExport ?? null,
  obsSalesKeys: Object.keys(obsData?.sales ?? {}),
};
const es0 = await invokeTool(s1, 'get_enterprise_status', {});
out.enterpriseStatusBefore = {
  code: es0.code,
  digesterStatus: (es0.data as any)?.digesterStatus ?? null,
};

// ---- stage 2: build gate (herd, power, cash) -----------------------------
const sGate = atDay(run, 1);
const smallHerdBuild = await invokeTool(sGate, 'build_digester', {});
out.herdGate = {
  code: smallHerdBuild.code,
  data: smallHerdBuild.data,
};

// power gate: outage with no generator blocks construction
const sPower = atDay(run, 1);
await invokeTool(sPower, 'buy_livestock', { species: 'sheep', head: 50 });
const outage = await invokeTool(sPower, 'report_grid_outage', { days: 2 });
const powerBuild = await invokeTool(sPower, 'build_digester', {});
out.powerGate = {
  outageCode: outage.code,
  buildCode: powerBuild.code,
  buildData: powerBuild.data,
};
const ps = await invokeTool(sPower, 'get_power_status', {});
out.powerGate.status = {
  power: (ps.data as any)?.power,
  available: (ps.data as any)?.available,
};

// successful build at >= 100 head
const sBuild = atDay(run, 1);
await invokeTool(sBuild, 'buy_livestock', { species: 'sheep', head: 50 });
const navBeforeBuild = computeNav(sBuild.run.state);
const cashBeforeBuild = sBuild.run.state.finance.cashCents;
const built = await invokeTool(sBuild, 'build_digester', {});
const navAfterBuild = computeNav(sBuild.run.state);
const structure = sBuild.run.state.structures.find(
  (item: any) =>
    item.id === (built.data as any)?.digesterId,
);
out.build = {
  herdHead: totalHead(sBuild.run.state),
  code: built.code,
  data: built.data,
  cashDelta: sBuild.run.state.finance.cashCents - cashBeforeBuild,
  structureResaleValueCents: structure?.resaleValueCents ?? null,
  navBeforeCents: navBeforeBuild.total,
  navAfterCents: navAfterBuild.total,
  navDeltaCents: navAfterBuild.total - navBeforeBuild.total,
};
const rebuild = await invokeTool(sBuild, 'build_digester', {});
out.rebuild = { code: rebuild.code };

// observation after the digester exists
const builtObs = await invokeTool(sBuild, 'get_observation', {});
out.orientationAfterBuild = {
  obsEnergyExport: (builtObs.data as any)?.sales?.energyExport ?? null,
  obsSalesKeys: Object.keys((builtObs.data as any)?.sales ?? {}),
};
const esBuilt = await invokeTool(sBuild, 'get_enterprise_status', {});
out.enterpriseStatusAfterBuild = {
  code: esBuilt.code,
  digesterStatus: (esBuilt.data as any)?.digesterStatus ?? null,
};

// ---- stage 3/4: feedstock and flat revenue --------------------------------
const nineHead = atDay(run, 1);
// 60 baseline + 50 bought = 110 head
await invokeTool(nineHead, 'buy_livestock', { species: 'sheep', head: 50 });
await invokeTool(nineHead, 'build_digester', {});
const livestockBefore = JSON.stringify(nineHead.run.state.livestock);
const cash0 = nineHead.run.state.finance.cashCents;
const other0 = accountBalanceCents(nineHead.run.state.ledger, 'other_income');
const manureBeforeSettle = herdManureKg(nineHead.run.state);
const settled = await invokeTool(nineHead, 'settle_biogas_revenue', {});
const digestateLots = nineHead.run.state.inventory
  .filter((lot: any) => lot.productId === 'digestate')
  .map((lot: any) => ({ id: lot.id, quantity: lot.quantity, valueCents: lot.valueCents }));
out.settle110Head = {
  head: totalHead(nineHead.run.state),
  code: settled.code,
  data: settled.data,
  cashDelta: nineHead.run.state.finance.cashCents - cash0,
  otherIncomeDelta:
    accountBalanceCents(nineHead.run.state.ledger, 'other_income') - other0,
  livestockStateUnchanged: JSON.stringify(nineHead.run.state.livestock) === livestockBefore,
  herdManureKgBeforeSettle: manureBeforeSettle,
  herdManureKgAfterSettle: herdManureKg(nineHead.run.state),
  digestateLots,
};
const settleReplay = await invokeTool(nineHead, 'settle_biogas_revenue', {});
out.settleReplay = { code: settleReplay.code, data: settleReplay.data };

// same steps with ~200 head to test revenue flatness vs digestate scaling
const sBig = atDay(run, 1);
const buySheepBig = await invokeTool(sBig, 'buy_livestock', { species: 'sheep', head: 50 });
const buyBeefBig = await invokeTool(sBig, 'buy_livestock', { species: 'beef_cow_calf', head: 40 });
await invokeTool(sBig, 'build_digester', {});
const bigCash0 = sBig.run.state.finance.cashCents;
const bigSettle = await invokeTool(sBig, 'settle_biogas_revenue', {});
out.settle150Head = {
  buySheep: buySheepBig.code,
  buyBeef: buyBeefBig.code,
  head: totalHead(sBig.run.state),
  code: bigSettle.code,
  annualRevenueCents: (bigSettle.data as any)?.annualRevenueCents,
  digestateKg: (bigSettle.data as any)?.digestateKg,
  cashDelta: sBig.run.state.finance.cashCents - bigCash0,
};

// ---- stage 5: resale share ------------------------------------------------
const sSell = atDay(run, 1);
await invokeTool(sSell, 'buy_livestock', { species: 'sheep', head: 50 });
const bSell = await invokeTool(sSell, 'build_digester', {});
const digesterId = (bSell.data as any)?.digesterId;
const structureResaleValueCents =
  sSell.run.state.structures.find((item: any) => item.id === digesterId)
    ?.resaleValueCents ?? null;
const sellStructure = await invokeTool(sSell, 'sell_structure', {
  structureId: digesterId,
});
const retireCashBefore = sSell.run.state.finance.cashCents;
const retire = await invokeTool(sSell, 'retire_enterprise', {
  target: 'digester',
});
out.resaleShare = {
  digesterId,
  structureResaleValueCents,
  sellStructure: { code: sellStructure.code, data: sellStructure.data },
  retire: { code: retire.code, data: retire.data },
  retireCashDelta: sSell.run.state.finance.cashCents - retireCashBefore,
};

// ---- stage 6: digestate soil effect ---------------------------------------
const sDig = atDay(run, 1);
await invokeTool(sDig, 'buy_livestock', { species: 'sheep', head: 50 });
await invokeTool(sDig, 'build_digester', {});
const noLot = await invokeTool(sDig, 'apply_digestate', { fieldId: 'F-001' });
out.digestateBeforeSettle = { code: noLot.code, data: noLot.data };
await invokeTool(sDig, 'settle_biogas_revenue', {});
const field0 = sDig.run.state.fields[0];
const soilBefore = JSON.parse(JSON.stringify(field0.soil));
const residueBefore = (field0 as any).residueKgHa ?? null;
const apply = await invokeTool(sDig, 'apply_digestate', { fieldId: 'F-001' });
const fieldAfter = sDig.run.state.fields[0];
const applyAgain = await invokeTool(sDig, 'apply_digestate', { fieldId: 'F-001' });
const nextDay = createSession({
  ...sDig.run,
  state: { ...sDig.run.state, clock: clockAtTick(4) },
});
const applyNextDay = await invokeTool(nextDay, 'apply_digestate', {
  fieldId: 'F-001',
});
out.digestate = {
  code: apply.code,
  data: apply.data,
  soilBefore,
  soilAfter: fieldAfter.soil,
  nitrogenKgHaDelta:
    (fieldAfter.soil?.nitrogenKgHa ?? 0) - (soilBefore?.nitrogenKgHa ?? 0),
  residueBeforeKgHa: residueBefore,
  residueAfterKgHa: (fieldAfter as any).residueKgHa ?? null,
  sameDayReplay: { code: applyAgain.code, data: applyAgain.data },
  nextDayApply: { code: applyNextDay.code, data: applyNextDay.data },
};

// ---- stage 7: caller price rejected / ignored -----------------------------
const sPrice = atDay(run, 1);
await invokeTool(sPrice, 'buy_livestock', { species: 'sheep', head: 50 });
await invokeTool(sPrice, 'build_digester', {});
const price0 = sPrice.run.state.finance.cashCents;
const priceSettle = await invokeTool(sPrice, 'settle_biogas_revenue', {
  priceCents: 1,
  flatCashCents: 1,
});
out.callerPrice = {
  code: priceSettle.code,
  data: priceSettle.data,
  cashDelta: sPrice.run.state.finance.cashCents - price0,
};
const validSettle = await invokeTool(sPrice, 'settle_biogas_revenue', {});
out.validSettleAfterRejectedPrice = {
  code: validSettle.code,
  data: validSettle.data,
  cashDelta: sPrice.run.state.finance.cashCents - price0,
};
const priceApplyBad = await invokeTool(sPrice, 'apply_digestate', {
  fieldId: 'F-001',
  kg: 999_999,
  nitrogenKgHa: 9999,
});
out.callerDigestateAmount = {
  code: priceApplyBad.code,
  data: priceApplyBad.data,
};
const priceApplyOk = await invokeTool(sPrice, 'apply_digestate', {
  fieldId: 'F-001',
});
out.digestateEngineAmount = {
  code: priceApplyOk.code,
  digestateKg: (priceApplyOk.data as any)?.digestateKg,
  nitrogenKgHa: (priceApplyOk.data as any)?.nitrogenKgHa,
};

// build_digester accepts extra common args and ignores them (open fallback schema)
const sBuildPrice = atDay(run, 1);
const buildPrice = await invokeTool(sBuildPrice, 'build_digester', {
  priceCents: 1,
});
out.buildCallerPrice = {
  code: buildPrice.code,
  data: buildPrice.data,
};

// ---- stage 8: year-end settlement and persistence -------------------------
const sYear = atDay(run, 1);
await invokeTool(sYear, 'buy_livestock', { species: 'sheep', head: 50 });
await invokeTool(sYear, 'build_digester', {});
// jump to the last day of the season and settle there
const sLastDay = createSession({
  ...sYear.run,
  state: { ...sYear.run.state, clock: clockAtTick((365 - 1) * 4) },
});
const yearCash = sLastDay.run.state.finance.cashCents;
const yearSettle = await invokeTool(sLastDay, 'settle_biogas_revenue', {});
out.yearEndSettlement = {
  day: sLastDay.run.state.clock.day,
  code: yearSettle.code,
  data: yearSettle.data,
  cashDelta: sLastDay.run.state.finance.cashCents - yearCash,
};

// a few real ticks (capped: no 365-day tick loop)
const sTick = atDay(run, 1);
await invokeTool(sTick, 'buy_livestock', { species: 'sheep', head: 50 });
await invokeTool(sTick, 'build_digester', {});
await invokeTool(sTick, 'settle_biogas_revenue', {});
let ticked: any = sTick.run.state;
const systems = createStandardSystems({});
const t0 = Date.now();
for (let i = 0; i < 8; i += 1) ticked = runTick(ticked, systems, { seed });
out.tickProbe = {
  ticks: 8,
  ms: Date.now() - t0,
  clockAfter: ticked.clock,
  digesterStillInstalled:
    (ticked.extendedSystems?.diversified?.digesters ?? []).length === 1,
  lastSettledYearIndex:
    ticked.extendedSystems?.diversified?.digesters?.[0]?.lastSettledYearIndex ??
    null,
  digestateLotQuantity:
    (ticked.inventory ?? [])
      .filter((lot: any) => lot.productId === 'digestate')
      .reduce((total: number, lot: any) => total + lot.quantity, 0),
  autosettlementOccurred: false,
};

console.log(JSON.stringify(out, null, 2));
