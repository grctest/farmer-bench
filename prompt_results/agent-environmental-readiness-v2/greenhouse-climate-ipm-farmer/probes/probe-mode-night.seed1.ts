/**
 * Fixed-seed dispatcher probe (seed 1) for stage 2 (mode changes and Night
 * energy charge on an owner-only farm).
 * Run: bun prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/probes/probe-mode-night.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { greenhouseEnergyFactorForDay } from '../../../../src/farmbench/engine/greenhouse-climate.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);
const fieldId = session.run.state.fields[0]?.id ?? '';

out.ownerOnly = session.run.state.labour === undefined;

await invokeTool(session, 'build_protected_structure', {
  fieldId,
  structureKind: 'greenhouse',
});
await invokeTool(session, 'manage_greenhouse', { action: 'enable', fieldId });

const set = await invokeTool(session, 'manage_greenhouse', {
  action: 'climate',
  fieldId,
  mode: 'heat',
  setpointC: 20,
  targetHumidityPct: 70,
});
out.setHeat = { code: set.code, data: set.data };

// Forged extra arguments: humidityPct is not a settable field and a bad mode
// is rejected, leaving stored climate state untouched.
const beforeForged = session.run.state.fields[0]?.greenhouseClimate;
const forgedHumidity = await invokeTool(session, 'manage_greenhouse', {
  action: 'climate',
  fieldId,
  mode: 'heat',
  setpointC: 20,
  targetHumidityPct: 70,
  humidityPct: 5,
});
const afterForged = session.run.state.fields[0]?.greenhouseClimate;
out.forgedHumidity = {
  code: forgedHumidity.code,
  beforeHumidityPct: beforeForged?.humidityPct,
  afterHumidityPct: afterForged?.humidityPct,
  stateHumidityChanged: beforeForged?.humidityPct !== afterForged?.humidityPct,
};
const forgedDegreeHours = await invokeTool(session, 'manage_greenhouse', {
  action: 'climate',
  fieldId,
  mode: 'heat',
  setpointC: 20,
  degreeHours: 600,
});
const afterForgedDegree = session.run.state.fields[0]?.greenhouseClimate;
out.forgedDegreeHours = {
  code: forgedDegreeHours.code,
  beforeDegreeHours: afterForged?.degreeHours,
  afterDegreeHours: afterForgedDegree?.degreeHours,
  stateDegreeHoursChanged:
    afterForged?.degreeHours !== afterForgedDegree?.degreeHours,
};

const badMode = await invokeTool(session, 'manage_greenhouse', {
  action: 'climate',
  fieldId,
  mode: 'turbo',
  setpointC: 20,
});
out.badMode = { code: badMode.code, data: badMode.data };

const badHumidityTarget = await invokeTool(session, 'manage_greenhouse', {
  action: 'climate',
  fieldId,
  mode: 'heat',
  setpointC: 20,
  targetHumidityPct: 10,
});
out.badHumidityTarget = {
  code: badHumidityTarget.code,
  data: badHumidityTarget.data,
};

// Walk morning -> afternoon -> evening -> Night.
out.clockBeforeNightLoop = session.run.state.clock;
const cashBeforeNight = session.run.state.finance.cashCents;
const postingsBefore = session.run.state.ledger.postings.length;
const end1 = await invokeTool(session, 'end_phase');
const clock1 = session.run.state.clock;
const end2 = await invokeTool(session, 'end_phase');
const clock2 = session.run.state.clock;
const ended = await invokeTool(session, 'end_phase');
out.endPhaseTrace = {
  before: out.clockBeforeNightLoop,
  after1: clock1,
  code1: end1.code,
  after2: clock2,
  code2: end2.code,
  after3: session.run.state.clock,
  code3: ended.code,
};
const cashAfterNight = session.run.state.finance.cashCents;
const postings = session.run.state.ledger.postings.slice(postingsBefore);
const climateAfter = session.run.state.fields[0]?.greenhouseClimate;
const expectedEnergyCents =
  climateAfter === undefined
    ? 0
    : Math.round(
        2_400 *
          greenhouseEnergyFactorForDay(seed, 1, {
            mode: climateAfter.mode,
            setpointC: climateAfter.setpointC,
          }),
      );
out.night = {
  endPhaseCode: ended.code,
  clockAfter: session.run.state.clock,
  cashBeforeNight,
  cashAfterNight,
  cashDeltaCents: cashAfterNight - cashBeforeNight,
  expectedHeatBillCents: expectedEnergyCents,
  energyPostings: postings
    .filter((p: any) => /greenhouse|protected/i.test(p.memo ?? ''))
    .map((p: any) => ({
      memo: p.memo,
      day: p.day,
      phase: p.phase,
      entries: p.entries,
    })),
  climateAfterNight: climateAfter ?? null,
};

const statusNow = await invokeTool(session, 'manage_greenhouse', {
  action: 'status',
});
out.statusAtNight = { code: statusNow.code };
out.energyRatePublishedInStatus =
  statusNow.data?.fields?.[0]?.energyRateCentsPerNight ?? null;
out.statusFieldKeys =
  statusNow.data?.fields?.[0] && typeof statusNow.data.fields[0] === 'object'
    ? Object.keys(statusNow.data.fields[0])
    : [];
const energyPostingsBeforeStall = session.run.state.ledger.postings.filter(
  (posting: any) => posting.memo === 'Greenhouse energy: F-001',
).length;
const cashBeforeStall = session.run.state.finance.cashCents;
await invokeTool(session, 'end_phase');
out.afterExtraEndPhase = {
  clock: session.run.state.clock,
  cashDeltaCents: session.run.state.finance.cashCents - cashBeforeStall,
  greenhouseEnergyPostings:
    session.run.state.ledger.postings.filter(
      (posting: any) => posting.memo === 'Greenhouse energy: F-001',
    ).length,
  energyPostingsBeforeStall,
};

console.log(JSON.stringify(out, null, 2));
