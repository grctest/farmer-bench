/**
 * Fresh (2026-12-31) fixed-seed dispatcher probe for the 53 solar-wind-energy
 * findings after the implementation pass. Confirms F-53-1..F-53-5 on the
 * current tree (whole-field conversion, closed tool schema).
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/53-solar-wind-electricity-farmer/probes/probe-energy-loop.current.ts
 */
import { PHASES_PER_DAY } from '../../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const seed = '1';
const run = await createRun({ seed });
const base = buildStartingState(catalog);
const dayClock = clockAtTick(0);
const ledger = postLedgerEntry(base.ledger, dayClock, 'probe funding', [
  { accountId: 'cash', direction: 'debit', amountCents: 500_000_000 },
  { accountId: 'owner_equity', direction: 'credit', amountCents: 500_000_000 },
]);
const state = {
  ...run.state,
  clock: dayClock,
  ledger,
  finance: {
    ...run.state.finance,
    cashCents: accountBalanceCents(ledger, 'cash'),
  },
  fields: run.state.fields.map(({ cropStand: _cropStand, ...field }) => field),
};
const session = createSession({ ...run, state });

const opening = await invokeTool(session, 'get_observation', {});
const openingData = opening.data as any;
const orientation = {
  code: opening.code,
  contractTerms: openingData?.diversified?.contractTerms,
  energySiteStatusBefore: openingData?.diversified?.energySiteStatus,
};

const fieldId = state.fields[0]?.id ?? 'F-001';
const conversion = await invokeTool(session, 'convert_field_to_energy', {
  fieldId,
  technology: 'solar',
});
const conversionCheck = {
  code: conversion.code,
  dataCashCents: (conversion.data as any)?.cashCents,
  stateCashCents: session.run.state.finance.cashCents,
  ledgerCashCents: accountBalanceCents(session.run.state.ledger, 'cash'),
};

const due = createSession({
  ...run,
  state: {
    ...session.run.state,
    clock: clockAtTick((365 - 1) * PHASES_PER_DAY),
  },
});
const rejectedRevenue = await invokeTool(due, 'settle_energy_contracts', {
  revenueCents: 1,
});
const settlement = await invokeTool(due, 'settle_energy_contracts', {});
const settlementData = settlement.data as any;
const cashBeforeExport = due.run.state.finance.cashCents;
const sellExport = await invokeTool(due, 'sell_power_export', {});
const reconciliation = {
  settlementCode: settlement.code,
  revenueCents: settlementData?.revenueCents,
  exportKwh: settlementData?.exportKwh,
  exportTariffCentsPerKwh: settlementData?.exportTariffCentsPerKwh,
  exportCreditCents: settlementData?.exportCreditCents,
  totalEnergyRevenueCents: settlementData?.totalEnergyRevenueCents,
  exportSellCode: sellExport.code,
  exportSellCashDelta: due.run.state.finance.cashCents - cashBeforeExport,
};

const after = await invokeTool(due, 'get_observation', {});
const afterData = after.data as any;
const siteStatusAfter = afterData?.diversified?.energySiteStatus;
const status = await invokeTool(due, 'get_enterprise_status', {});
const statusData = status.data as any;

console.log(
  JSON.stringify(
    {
      seed,
      orientation,
      conversion: conversionCheck,
      revenueCentsRejected: {
        code: rejectedRevenue.code,
        data: rejectedRevenue.data,
      },
      reconciliation,
      observationSiteAfter: siteStatusAfter,
      decommissionDischargeTrigger:
        statusData?.energyWeather?.decommissionDischargeTrigger,
      decommissionLiabilityCentsAfter:
        afterData?.diversified?.contractTerms?.decommissionLiabilityCents,
    },
    null,
    2,
  ),
);
