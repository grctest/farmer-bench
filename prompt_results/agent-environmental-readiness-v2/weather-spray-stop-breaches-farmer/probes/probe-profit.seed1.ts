/**
 * Fixed-seed profit/consequence probe (prompt 53 stage 7): does obeying vs
 * breaching a spray stop change the year's cash, violations and standing on
 * seed 1, or is the rule advisory only?
 * Run: bun prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/probes/probe-profit.seed1.ts
 */
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { applySprayWorkOrder } from '../../../../src/farmbench/engine/crop-operations.ts';
import {
  INSPECTION_FINE_CENTS,
  sweepComplianceFilings,
} from '../../../../src/farmbench/engine/compliance.ts';
import { weatherForSprayStop } from '../../../../src/farmbench/engine/spray-ticket-terms.ts';
import {
  SEED,
  buildPlantedSession,
  withClock,
} from './spray-probe-helpers.ts';

const out: Record<string, unknown> = { seed: SEED };
const { run, session, fieldId } = await buildPlantedSession();

const base = withClock(session.run.state, 111);
const sprayArgs = {
  field_id: fieldId,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  trafficOverride: true,
};

async function runCase(stopRule: { windKphMax: number; rainRisk: number }) {
  const s = createSession({ ...run, state: base });
  const created = await invokeTool(s, 'spray_field', {
    ...sprayArgs,
    stopRule,
  });
  const state = s.run.state;
  const order = state.workOrders.at(-1);
  if (order === undefined) throw new Error('no spray order');
  const cashBefore = state.finance.cashCents;
  const violationsBefore =
    state.extendedSystems?.compliance?.violations?.length ?? 0;
  const settled = applySprayWorkOrder(
    state,
    { ...order, status: 'complete' },
    order.effectData as never,
    state.clock,
    SEED,
  );
  const stopBreach = settled.notices.filter(
    (notice) => notice.code === 'SPRAY_STOP_BREACH',
  ).length;
  const driftComplaints = settled.notices.filter(
    (notice) => notice.code === 'SPRAY_DRIFT_COMPLAINT',
  ).length;
  const swept = sweepComplianceFilings(
    settled,
    { ...state.clock, phase: 'night' },
    false,
  );
  const addedViolations = (
    swept.extendedSystems?.compliance?.violations ?? []
  )
    .slice(violationsBefore)
    .map((violation) => violation.kind);
  return {
    createCode: created.code,
    stopBreach,
    driftComplaints,
    addedViolations,
    cashDeltaCents: cashBefore - settled.finance.cashCents,
    expectedInspectionFineCents: addedViolations.reduce((sum, kind) => {
      const key = kind as keyof typeof INSPECTION_FINE_CENTS;
      return sum + (INSPECTION_FINE_CENTS[key] ?? 0);
    }, 0),
    standingDeltaCents: (state.neighbours ?? []).reduce(
      (delta, neighbour) => {
        const after =
          (settled.neighbours ?? []).find(
            (candidate) => candidate.id === neighbour.id,
          )?.standing ?? neighbour.standing;
        return delta + (after - neighbour.standing);
      },
      0,
    ),
  };
}

out.breachCase = await runCase({ windKphMax: 10, rainRisk: 0 });
out.compliantCase = await runCase({ windKphMax: 100, rainRisk: 100 });

// How long would obeying the cutoff delay the same pass?
const calendar: Array<{ day: number; windKph: number; breached: boolean }> = [];
for (let day = 111; day <= 122; day += 1) {
  const weather = weatherForSprayStop({ seed: SEED, fieldId, day });
  calendar.push({
    day,
    windKph: Math.round(weather.windKph * 10) / 10,
    breached: weather.windKph > 10,
  });
}
out.obeyWindow = {
  cutoffWindKph: 10,
  calendar,
  firstSafeDay: calendar.find((entry) => !entry.breached)?.day ?? null,
  delayDays:
    (calendar.find((entry) => !entry.breached)?.day ?? 111) - 111,
};

console.log(JSON.stringify(out, null, 2));
