/**
 * Fixed-seed dispatcher probe (seed 1): Night clock progression with a
 * protected structure, with and without the climate seam enabled.
 * Run: bun prompt_results/agent-environmental-readiness-v2/greenhouse-climate-ipm-farmer/probes/probe-night-clock-stall.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

async function walk(enable: boolean) {
  const run = await createRun({ seed });
  const session = createSession(run);
  const fieldId = session.run.state.fields[0]?.id ?? '';
  await invokeTool(session, 'build_protected_structure', {
    fieldId,
    structureKind: 'greenhouse',
  });
  if (enable) {
    await invokeTool(session, 'manage_greenhouse', {
      action: 'enable',
      fieldId,
    });
    await invokeTool(session, 'manage_greenhouse', {
      action: 'climate',
      fieldId,
      mode: 'heat',
      setpointC: 20,
      targetHumidityPct: 70,
    });
  }
  const clocks: string[] = [];
  const energyPostings: Array<Record<string, unknown>> = [];
  for (let index = 0; index < 6; index += 1) {
    const result = await invokeTool(session, 'end_phase');
    clocks.push(
      `${result.code}:day${session.run.state.clock.day}:${session.run.state.clock.phase}:ticks${session.run.state.clock.ticks}`,
    );
  }
  for (const posting of session.run.state.ledger.postings) {
    if (!/greenhouse|protected-structure energy/i.test(posting.memo)) continue;
    energyPostings.push({
      memo: posting.memo,
      day: posting.day,
      phase: posting.phase,
      amountCents: posting.entries.find(
        (entry: any) => entry.accountId === 'cash',
      )?.amountCents,
    });
  }
  const humidity = session.run.state.fields[0]?.greenhouseClimate?.humidityPct;
  return { clocks, energyPostings, humidityPct: humidity };
}

out.climateDisabled = await walk(false);
out.climateEnabled = await walk(true);

console.log(JSON.stringify(out, null, 2));
