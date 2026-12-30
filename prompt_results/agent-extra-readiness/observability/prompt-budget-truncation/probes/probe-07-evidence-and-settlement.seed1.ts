/**
 * Seed-1 probe: drive a busy late-season day through the ScriptedProvider and
 * capture the per-run transcript artifact plus the state settlement of acting
 * on the deadline/enabling tool that survived the trimmed prompt.
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-07-evidence-and-settlement.seed1.ts
 */
import { writeFileSync } from 'node:fs';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/prompt.ts';
import { runProviderDay } from '../../../../../src/farmbench/providers/session.ts';
import { ScriptedProvider } from '../../../../../src/farmbench/providers/scripted.ts';

const seed = '1';
const day = 260;
const machineId = 'row_crop_tractor_150';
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
  state: {
    ...session.run.state,
    clock: {
      ...session.run.state.clock,
      day,
      yearIndex: 0,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    },
    workOrders: [paused],
  },
};

const beforePrompt = buildDayPrompt(session, 0, 12_000, undefined, [], {
  minPromptChars: 4_000,
}).prompt;
const alertLine = beforePrompt
  .split('\n')
  .find((line) => line.includes('machine breakdown')) ?? null;
const toolLine =
  beforePrompt.split('\n').find((line) => line.startsWith('Available tools:')) ??
  '';

const prompts: string[] = [];
const script = Array.from({ length: 8 }, (_, index) => (request: any) => {
  prompts.push(request.prompt);
  if (index === 0) {
    return {
      calls: [
        { name: 'repair_machine', args: { machineId, express: true } },
        { name: 'get_machinery_status', args: { machineId } },
      ],
    };
  }
  return { calls: [] };
});
const result = await runProviderDay(session, new ScriptedProvider(script), {
  model: 'scripted-model',
  maxRoundsPerPhase: 1,
});

const machine = session.run.state.machinery.machines.find(
  (candidate: any) => candidate.machineId === machineId,
);
const transcriptArtifact = result.transcript.map((entry: any) => ({
  tick: entry.tick,
  yearIndex: entry.yearIndex,
  day: entry.day,
  phase: entry.phase,
  round: entry.round,
  promptFingerprint: entry.promptFingerprint,
  toolCalls: [...(entry.toolCalls ?? [])],
  errorCode: entry.errorCode ?? null,
}));
const artifactPath = new URL(
  './probe-07-transcript.seed1.json',
  import.meta.url,
).pathname;
writeFileSync(artifactPath, `${JSON.stringify(transcriptArtifact, null, 2)}\n`);

console.log(
  JSON.stringify(
    {
      seed,
      day,
      startWorkOrder: { ok: started.ok, code: started.code },
      promptEvidence: {
        alertLinePresent: alertLine !== null,
        alertNamesRepairMachine: alertLine?.includes('repair_machine') ?? false,
        alertNamesActivateWorkOrder:
          alertLine?.includes('activate_work_order') ?? false,
        repairMachineInToolLine: toolLine.includes('repair_machine'),
        activateWorkOrderInToolLine: toolLine.includes('activate_work_order'),
      },
      transcript: result.transcript.map((entry: any) => ({
        phase: entry.phase,
        round: entry.round,
        promptChars: entry.promptChars,
        toolCalls: entry.toolCalls,
        errorCode: entry.errorCode,
        trimmedSections: entry.trimmedSections,
        truncated: entry.truncated === true,
        droppedDeadlineAlertIds: entry.droppedDeadlineAlertIds,
        droppedCriticalEnablingTools: entry.droppedCriticalEnablingTools,
      })),
      settlement: {
        machineOutOfService: machine?.outOfService === true,
        readyTick: machine?.readyTick ?? null,
        repairVendor: machine?.repairVendor ?? null,
        postings: session.run.state.ledger.postings.length,
      },
      transcriptArtifact: {
        path: artifactPath,
        entries: transcriptArtifact.length,
        note: 'shape matches TranscriptTimelineEntry consumed by runTimeline; the engine itself never writes transcript.json',
      },
      promptsCaptured: prompts.length,
    },
    null,
    2,
  ),
);
