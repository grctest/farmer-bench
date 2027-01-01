/**
 * Post-fix fixed-seed public-dispatcher probe for the custom-hauling audit.
 * Re-runs the F-04/F-05/F-06/F-07/F-08/F-09/F-10 behaviors that were fixed.
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { contractorWeekQuote } from '../../../../../src/farmbench/engine/contractor-capacity.ts';
import { clockAtTick } from '../../../../../src/farmbench/engine/clock.ts';

const SEED = 'contractors-custom-hauling-probe-2026-12-28';
const catalog = await loadCatalogBundle();
const report: Record<string, unknown> = { seed: SEED, ruleset: 'standard', postfix: true };

async function fresh() {
  const run = await createRun({ seed: SEED, catalog });
  return createSession(run);
}

// 1. Discovery agreement across market, machinery status and shared market.
{
  const session = await fresh();
  const market = await invokeTool(session, 'get_contractor_market', {});
  const shared = await invokeTool(session, 'get_shared_market', { service: 'hauling' });
  const pick = (rows: any[]) => rows?.find((row) => row.service === 'hauling');
  const marketHauling = pick((market.data as any).quotes);
  const sharedHauling = pick((shared.data as any).contractorCapacity);
  report.discovery = {
    marketFirstWeek: marketHauling?.weeks?.[0],
    sharedHauling,
    agree:
      marketHauling?.weeks?.[0]?.remainingCapacityPct === sharedHauling?.remainingCapacityPct &&
      marketHauling?.weeks?.[0]?.quotedRateCents === sharedHauling?.quotedRateCents,
    contractorSource: (shared.data as any).contractorSource,
  };
}

// 2. Horizon (9-week scan) and endDay overhang.
{
  const session = await fresh();
  const fieldId = session.run.state.fields[0]?.id;
  const inside = await invokeTool(session, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    startDay: 57,
    bookOnly: true,
  });
  const overhangSession = await fresh();
  const overhangField = overhangSession.run.state.fields[0]?.id;
  const overhang = await invokeTool(overhangSession, 'hire_contractor', {
    service: 'hauling',
    fieldId: overhangField,
    startDay: 8,
    endDay: 120,
    acres: 40,
    bookOnly: true,
  });
  report.horizon = {
    ninthWeek: { code: inside.code, data: inside.data },
    endDayOverhang: { code: overhang.code, data: overhang.data },
  };
}

// 3. Hauling observation alert and recorded-only immediate hire without lot.
{
  const session = await fresh();
  const fieldId = session.run.state.fields[0]?.id;
  const booking = await invokeTool(session, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    startDay: 5,
    bookOnly: true,
  });
  const observation = buildObservation(session.run.state, { seed: SEED, catalog });
  const id = session.run.state.scheduled.find((item) => item.kind === 'contractor_booking')?.id;
  const alert = (observation.alerts as any[]).find((row) => row.id === `contractor:hauling:${id}`);
  const immediate = await invokeTool(session, 'hire_contractor', {
    service: 'hauling',
    fieldId,
    acres: 10,
  });
  report.bookingAndImmediate = {
    bookingCode: booking.code,
    alertId: alert?.id ?? null,
    alertEnablingTool: alert?.enablingTool ?? null,
    alertMessage: alert?.message ?? null,
    immediateCode: immediate.code,
    immediateData: immediate.data,
  };
}

// 4. Late-year quote normalization.
{
  const session = await fresh();
  const state = {
    ...session.run.state,
    clock: clockAtTick(359 * 4),
  };
  session.run.state = state;
  const market = await invokeTool(session, 'get_contractor_market', {});
  const hauling = ((market.data as any).quotes as any[])?.find((row) => row.service === 'hauling');
  const explicit = contractorWeekQuote(SEED, 'hauling', 0, 1);
  report.yearRollover = {
    firstWeek: (market.data as any).firstWeek,
    scannedWeek1: hauling?.weeks?.[1]?.poolCrewDays,
    explicitNextYearWeek0: explicit.poolCrewDays,
    agree: hauling?.weeks?.[1]?.poolCrewDays === explicit.poolCrewDays,
  };
}

console.log(JSON.stringify(report, null, 2));
