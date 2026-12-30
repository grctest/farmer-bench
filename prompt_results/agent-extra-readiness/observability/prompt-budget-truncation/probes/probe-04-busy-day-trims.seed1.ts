/**
 * Seed-1 probe: on a busy late-season day (injected day 260), trace the prompt
 * trim steps and what the notice/alerts slices actually keep.
 * Run: bun prompt_results/agent-extra-readiness/observability/prompt-budget-truncation/probes/probe-04-busy-day-trims.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { cachedObservation } from '../../../../../src/farmbench/engine/observe.ts';
import { buildDayPrompt } from '../../../../../src/farmbench/providers/prompt.ts';

const seed = '1';
const day = 260;
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;

const started: any = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  field_id: 'F-001',
});
const baseOrder = session.run.state.workOrders[0];
const clones = Array.from({ length: 40 }, (_, index) => ({
  ...baseOrder,
  id: `WO-CLONE-${String(index).padStart(2, '0')}`,
  status: 'proposed',
  machineId: null,
  operatorId: null,
}));
const notices = [
  ...Array.from({ length: 50 }, (_, index) => ({
    id: `N-${String(index).padStart(3, '0')}`,
    day: day - 1,
    yearIndex: 0,
    phase: 'morning' as const,
    code: 'MACHINE_BREAKDOWN',
    message: `ACTIONABLE notice ${index}: call repair_machine`,
  })),
  ...Array.from({ length: 50 }, (_, index) => ({
    id: `P-${String(index).padStart(3, '0')}`,
    day: day - 1,
    yearIndex: 0,
    phase: 'morning' as const,
    code: 'GENERAL_NOTE',
    message: `passive note ${index}`,
  })),
];
const state = {
  ...session.run.state,
  clock: {
    ...session.run.state.clock,
    day,
    yearIndex: 0,
    phase: 'morning' as const,
    ticks: (day - 1) * 4,
  },
  workOrders: clones,
  notices,
};
session.run = { ...session.run, state };

const observation: any = cachedObservation(state, {
  seed: session.run.seed,
  systemNames: session.expectedSystems,
  navCents: 0,
});
const { prompt, window } = buildDayPrompt(session, 0, 12_000, undefined, [], {
  minPromptChars: 4_000,
});
const availableNotices = observation.notices.filter((notice: any) =>
  notice.id.startsWith('N-'),
);
const passiveNotices = observation.notices.filter((notice: any) =>
  notice.id.startsWith('P-'),
);
const promptNoticeSlice = observation.notices.slice(-25);
const promptNoticeSliceActionable = promptNoticeSlice.filter(
  (notice: any) => notice.enablingTool !== undefined,
);

console.log(
  JSON.stringify(
    {
      seed,
      day,
      startWorkOrder: { ok: started.ok, code: started.code },
      observation: {
        alerts: observation.alerts.length,
        deadlines: observation.deadlines.length,
        notices: observation.notices.length,
        noticeActionableKeptByEngine: availableNotices.length,
        noticePassiveKeptByEngine: passiveNotices.length,
      },
      noticesStep: {
        keepsLast25Ids: promptNoticeSlice.map((notice: any) => notice.id),
        actionableInLast25: promptNoticeSliceActionable.length,
        passiveInLast25: promptNoticeSlice.length - promptNoticeSliceActionable.length,
      },
      window: {
        promptChars: prompt.length,
        maxPromptChars: window.maxPromptChars,
        estimatedChars: window.estimatedChars,
        overflow: window.overflow,
        truncated: window.truncated === true,
        trimmedSections: window.trimmedSections ?? [],
        alertsDropped: window.alertsDropped ?? 0,
        criticalAlertsDropped: window.criticalAlertsDropped ?? 0,
      },
      promptSurvival: {
        actionableNoticeInPrompt: availableNotices.some((notice: any) =>
          prompt.includes(notice.id),
        ),
        passiveNoticeInPrompt: passiveNotices.some((notice: any) =>
          prompt.includes(notice.id),
        ),
        anyNoticeIdInPrompt: [...availableNotices, ...passiveNotices].some(
          (notice: any) => prompt.includes(notice.id),
        ),
        markerPresent: prompt.includes('[PROMPT TRUNCATED'),
      },
    },
    null,
    2,
  ),
);
