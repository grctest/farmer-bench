/**
 * Seed-1 probe: does the enabling tool named by a deadline or alert still
 * appear in the text `Available tools:` line after trimming, including when a
 * real model-derived window is used (tool schemas counted against the budget)?
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-06-enabling-tool-survival.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { cachedObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { buildDayPrompt, providerToolsForSession } from '../../../../../src/farmbench/providers/prompt.ts';
import { ScriptedProvider } from '../../../../../src/farmbench/providers/scripted.ts';
import { runProviderDay } from '../../../../../src/farmbench/providers/session.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;

const started: any = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  field_id: 'F-001',
});
const order = session.run.state.workOrders[0];
const paused = {
  ...order,
  status: 'paused_operator' as const,
  pausedReason: 'machine breakdown',
};
session.run = {
  ...session.run,
  state: { ...session.run.state, workOrders: [paused] },
};
const observation: any = cachedObservation(session.run.state, {
  seed: session.run.seed,
  systemNames: session.expectedSystems,
  navCents: 0,
});
const workOrderAlert = observation.alerts.find(
  (alert: any) => alert.kind === 'work_order',
);
const { prompt } = buildDayPrompt(session, 0, 12_000, undefined, [], {
  minPromptChars: 4_000,
});
const toolLine =
  prompt.split('\n').find((line) => line.startsWith('Available tools:')) ?? '';
const schemaChars = JSON.stringify(providerToolsForSession(session, 'baseline')).length;

const realAdapter = new ScriptedProvider(() => ({ calls: [] }), {
  models: [{ id: 'scripted-model', contextTokens: 32768, supportsTools: true }],
});
const dayResult = await runProviderDay(createSession(await createRun({ seed, catalog })), realAdapter, {
  model: 'scripted-model',
  maxRoundsPerPhase: 1,
});

console.log(
  JSON.stringify(
    {
      seed,
      startWorkOrder: { ok: started.ok, code: started.code },
      workOrderAlert: workOrderAlert
        ? {
            id: workOrderAlert.id,
            message: workOrderAlert.message,
            enablingTool: workOrderAlert.enablingTool,
          }
        : null,
      alertEnablingToolsInToolLine: [...new Set(
        observation.alerts
          .map((alert: any) => alert.enablingTool)
          .filter((name: any) => typeof name === 'string'),
      )].map((name: any) => [name, toolLine.includes(name)]),
      repairMachineInToolLine: toolLine.includes('repair_machine'),
      activateWorkOrderInToolLine: toolLine.includes('activate_work_order'),
      schemaChars,
      modelDerivedWindow: {
        contextSource: dayResult.contextSource,
        contextTokens: dayResult.contextTokens,
        promptChars: dayResult.transcript[0]?.promptChars,
        maxPromptChars: (dayResult.transcript[0] as any)?.maxPromptChars,
        toolSchemaChars: (dayResult.transcript[0] as any)?.toolSchemaChars,
        truncated: (dayResult.transcript[0] as any)?.truncated === true,
      },
    },
    null,
    2,
  ),
);
