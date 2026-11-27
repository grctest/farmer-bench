/** Fixed-seed --seed 1 probe: envelope detail, reflection gating, phase transition. */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  availableTools,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildDayPrompt } from '../../../../src/farmbench/providers/prompt.ts';

async function runAtPhase(target: string) {
  let run = await createRun({ seed: '1' });
  for (let i = 0; i < 8 && run.state.clock.phase !== target; i++) {
    run = endPhase(run);
  }
  return run;
}

function summ(env: Record<string, unknown>) {
  return {
    ok: env['ok'],
    status: env['status'],
    code: env['code'],
    data: env['data'],
    envelopeKeys: Object.keys(env),
    availableToolsIncludesGetInfo: (env['availableTools'] as string[]).includes(
      'get_info_network',
    ),
    availableToolsIncludesScout: (env['availableTools'] as string[]).includes(
      'scout_field_visit',
    ),
    availableToolsCount: (env['availableTools'] as string[]).length,
  };
}

const nightRun = await runAtPhase('night');
const nightSession = createSession(nightRun);
const nightField = nightSession.run.state.fields[0]?.id ?? '';
const nightScout = await invokeTool(nightSession, 'scout_field_visit', {
  fieldId: nightField,
  focus: 'pest',
});
const nightInfo = await invokeTool(nightSession, 'get_info_network', {});

// After failing at night, advance to morning and retry the same tool.
let run = endPhase(nightRun);
const morningSession = createSession(run);
const morningField = morningSession.run.state.fields[0]?.id ?? '';
const morningScout = await invokeTool(morningSession, 'scout_field_visit', {
  fieldId: morningField,
  focus: 'pest',
});

// get_observation shape and whether discovery appears there.
const obs = await invokeTool(morningSession, 'get_observation', {});
const obsData = (obs.ok ? obs.data : {}) as Record<string, unknown>;

// Reflection window: use end_phase until reflectionPhase is entered.
let reflRun = await createRun({ seed: '1' });
let reflSession = createSession(reflRun);
let guard = 0;
while (!reflSession.reflectionPhase && guard < 12) {
  await invokeTool(reflSession, 'end_phase', {});
  guard += 1;
}
const reflAvailable = availableTools(reflSession);
const reflScout = await invokeTool(reflSession, 'scout_field_visit', {
  fieldId: reflSession.run.state.fields[0]?.id ?? '',
  focus: 'pest',
});
const reflInfo = await invokeTool(reflSession, 'get_info_network', {});

// Does the "Available tools:" line equal the native schema set for reflection?
const { prompt: reflPrompt } = buildDayPrompt(reflSession, 1);
const reflLine =
  reflPrompt.split('\n').find((l) => l.startsWith('Available tools:')) ?? '';

console.log(
  JSON.stringify(
    {
      seed: '1',
      night: {
        clockPhase: nightSession.run.state.clock.phase,
        scout: summ(nightScout as unknown as Record<string, unknown>),
        info: summ(nightInfo as unknown as Record<string, unknown>),
      },
      morningAfterNight: {
        clockPhase: morningSession.run.state.clock.phase,
        scout: summ(morningScout as unknown as Record<string, unknown>),
      },
      observation: {
        ok: obs.ok,
        keys: Object.keys(obsData).sort(),
        hasAvailableTools: Object.keys(obsData).some((k) =>
          k.toLowerCase().includes('available'),
        ),
        hasToolList: Object.keys(obsData).some((k) =>
          k.toLowerCase().includes('tool'),
        ),
      },
      reflection: {
        reached: reflSession.reflectionPhase,
        availableCount: reflAvailable.length,
        availableIncludesScout: reflAvailable.includes('scout_field_visit'),
        availableIncludesInfo: reflAvailable.includes('get_info_network'),
        scout: summ(reflScout as unknown as Record<string, unknown>),
        info: summ(reflInfo as unknown as Record<string, unknown>),
        line: reflLine.slice(0, 200),
      },
    },
    null,
    2,
  ),
);
