/**
 * Fixed-seed (seed 1) dispatcher probe for the biogas-revenue farmer after the
 * sales-readiness implementation. Mirrors the original probe but records the
 * fixed contract: real NAV delta, feedstock debit, day-365 settlement, and the
 * unbudgeted observation digester status.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/55-biogas-revenue-farmer/probes/probe-biogas-revenue.seed1.fixed.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { herdManureKg } from '../../../../src/farmbench/engine/manure-storage.ts';
import {
  DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
  ENERGY_SETTLEMENT_DAYS,
} from '../../../../src/farmbench/engine/diversified-enterprises.ts';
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

function seedManure(session: any) {
  const head = totalHead(session.run.state);
  session.run.state = {
    ...session.run.state,
    livestock: session.run.state.livestock.map((herd: any) => ({
      ...herd,
      manureKg: head * DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
    })),
  };
}

// ---- stage 1: orientation ------------------------------------------------
const run = await createRun({ seed });
const s1 = atDay(run, 1);
const openingObs = await invokeTool(s1, 'get_observation', {});
const obsData = openingObs.data as any;
out.orientation = {
  code: openingObs.code,
  herdHead: totalHead(s1.run.state),
  obsPower: obsData?.infrastructure?.power ?? null,
  obsDigesterStatus: obsData?.diversified?.digesterStatus ?? null,
};
const levers = await invokeTool(s1, 'get_profit_levers', {});
out.profitLeversAt60Head = (levers.data as any)?.opportunityReport?.find(
  (row: any) => row.id === 'digester',
);

// ---- stage 2: build gate (herd, power, cash) -----------------------------
const sGate = atDay(run, 1);
const smallHerdBuild = await invokeTool(sGate, 'build_digester', {});
out.herdGate = { code: smallHerdBuild.code, data: smallHerdBuild.data };

const sPower = atDay(run, 1);
await invokeTool(sPower, 'buy_livestock', { species: 'sheep', head: 50 });
await invokeTool(sPower, 'report_grid_outage', { days: 2 });
const powerBuild = await invokeTool(sPower, 'build_digester', {});
const ps = await invokeTool(sPower, 'get_power_status', {});
out.powerGate = {
  buildCode: powerBuild.code,
  buildData: powerBuild.data,
  available: (ps.data as any)?.available,
};

const sBuild = atDay(run, 1);
await invokeTool(sBuild, 'buy_livestock', { species: 'sheep', head: 50 });
const navBeforeBuild = computeNav(sBuild.run.state);
const cashBeforeBuild = sBuild.run.state.finance.cashCents;
const built = await invokeTool(sBuild, 'build_digester', {});
const navAfterBuild = computeNav(sBuild.run.state);
const structure = sBuild.run.state.structures.find(
  (item: any) => item.id === (built.data as any)?.digesterId,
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
  navDeltaMatchesAdvertised:
    navAfterBuild.total - navBeforeBuild.total ===
    (built.data as any)?.navDeltaCents,
};
const rebuild = await invokeTool(sBuild, 'build_digester', {});
out.rebuild = { code: rebuild.code };

const obsAfter = await invokeTool(sBuild, 'get_observation', {});
out.orientationAfterBuild = {
  digesterStatus: (obsAfter.data as any)?.diversified?.digesterStatus ?? null,
  salesEnergyExport: (obsAfter.data as any)?.sales?.energyExport ?? null,
};
const esAfter = await invokeTool(sBuild, 'get_enterprise_status', {});
out.digesterStatusAfterBuild = (esAfter.data as any)?.digesterStatus ?? null;

// ---- stage 3/4: feedstock and flat revenue --------------------------------
const sSettle = atDay(run, 1);
await invokeTool(sSettle, 'buy_livestock', { species: 'sheep', head: 50 });
await invokeTool(sSettle, 'build_digester', {});
const earlySettle = await invokeTool(sSettle, 'settle_biogas_revenue', {});
out.settleBeforeDueDay = { code: earlySettle.code, data: earlySettle.data };

const sDue = atDay(run, ENERGY_SETTLEMENT_DAYS);
await invokeTool(sDue, 'buy_livestock', { species: 'sheep', head: 50 });
seedManure(sDue);
const head = totalHead(sDue.run.state);
await invokeTool(sDue, 'build_digester', {});
const manureBefore = herdManureKg(sDue.run.state);
const cash0 = sDue.run.state.finance.cashCents;
const other0 = accountBalanceCents(sDue.run.state.ledger, 'other_income');
const settled = await invokeTool(sDue, 'settle_biogas_revenue', {});
const data = settled.data as any;
out.settle = {
  head,
  code: settled.code,
  grossRevenueCents: data?.grossRevenueCents,
  annualRevenueCents: data?.annualRevenueCents,
  netCashCents: data?.netCashCents,
  cashDelta: sDue.run.state.finance.cashCents - cash0,
  otherIncomeDelta:
    accountBalanceCents(sDue.run.state.ledger, 'other_income') - other0,
  feedstockRequiredKg: data?.feedstockRequiredKg,
  feedstockKg: data?.feedstockKg,
  herdManureKgBefore: manureBefore,
  herdManureKgAfter: herdManureKg(sDue.run.state),
  digestateKg: data?.digestateKg,
  digestateValueCents: data?.digestateValueCents,
  digestateCostCents: data?.digestateCostCents,
};
const replay = await invokeTool(sDue, 'settle_biogas_revenue', {});
out.settleReplay = { code: replay.code };

// ---- stage 5: resale share ------------------------------------------------
const sSell = atDay(run, 1);
await invokeTool(sSell, 'buy_livestock', { species: 'sheep', head: 50 });
const bSell = await invokeTool(sSell, 'build_digester', {});
const digesterId = (bSell.data as any)?.digesterId;
const sellStructure = await invokeTool(sSell, 'sell_structure', {
  structureId: digesterId,
});
const structureResaleValueCents =
  sSell.run.state.structures.find((item: any) => item.id === digesterId)
    ?.resaleValueCents ?? null;
const retireCashBefore = sSell.run.state.finance.cashCents;
const retire = await invokeTool(sSell, 'retire_enterprise', {
  target: 'digester',
});
out.resaleShare = {
  structureResaleValueCents,
  sellStructure: { code: sellStructure.code, data: sellStructure.data },
  retire: { code: retire.code, data: retire.data },
  retireCashDelta: sSell.run.state.finance.cashCents - retireCashBefore,
};

// ---- stage 6: digestate soil effect ---------------------------------------
const sDig = atDay(run, ENERGY_SETTLEMENT_DAYS);
await invokeTool(sDig, 'buy_livestock', { species: 'sheep', head: 50 });
seedManure(sDig);
await invokeTool(sDig, 'build_digester', {});
const noLot = await invokeTool(sDig, 'apply_digestate', { fieldId: 'F-001' });
await invokeTool(sDig, 'settle_biogas_revenue', {});
const field0 = sDig.run.state.fields[0];
const soilBefore = JSON.parse(JSON.stringify(field0.soil));
const apply = await invokeTool(sDig, 'apply_digestate', { fieldId: 'F-001' });
const fieldAfter = sDig.run.state.fields[0];
const applyAgain = await invokeTool(sDig, 'apply_digestate', {
  fieldId: 'F-001',
});
out.digestate = {
  noLot: { code: noLot.code, data: noLot.data },
  code: apply.code,
  data: apply.data,
  nitrogenKgHaDelta:
    (fieldAfter.soil?.nitrogenKgHa ?? 0) - (soilBefore?.nitrogenKgHa ?? 0),
  residueKgHaAfter: fieldAfter.residueKgHa ?? null,
  sameDayReplay: { code: applyAgain.code, data: applyAgain.data },
};

// ---- stage 7: caller price rejected ---------------------------------------
const sPrice = atDay(run, ENERGY_SETTLEMENT_DAYS);
await invokeTool(sPrice, 'buy_livestock', { species: 'sheep', head: 50 });
seedManure(sPrice);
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

// ---- stage 8: persistence check (year-end auto-settlement is covered by tests/unit/engine/v6-diversified-ancillary-fixes.test.ts) ----
const sTick = atDay(run, 1);
await invokeTool(sTick, 'buy_livestock', { species: 'sheep', head: 50 });
await invokeTool(sTick, 'build_digester', {});
let ticked: any = sTick.run.state;
const systems = createStandardSystems({});
const t0 = Date.now();
for (let i = 0; i < 8; i += 1)
  ticked = runTick(ticked, systems, { seed }, undefined, {
    allowPartialSystems: true,
  });
out.tickProbe = {
  ticks: 8,
  ms: Date.now() - t0,
  digesterStillInstalled:
    (ticked.extendedSystems?.diversified?.digesters ?? []).length === 1,
  lastSettledYearIndex:
    ticked.extendedSystems?.diversified?.digesters?.[0]?.lastSettledYearIndex ??
    null,
};

console.log(JSON.stringify(out, null, 2));
