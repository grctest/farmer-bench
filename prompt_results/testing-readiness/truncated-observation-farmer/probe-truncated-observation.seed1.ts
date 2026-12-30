/**
 * Fixed-seed (seed 1) probe for the truncated-observation perception path.
 * Run: bun probe-truncated-observation.seed1.ts
 * No live model provider is invoked; the provider day loop uses an in-process
 * stub adapter that returns no tool calls.
 */
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildObservation,
  type Observation,
} from '../../../src/farmbench/engine/observe.ts';
import {
  buildDayPrompt,
  MIN_USABLE_PROMPT_CHARS,
  providerToolsForSession,
  runProviderDay,
} from '../../../src/farmbench/providers/session.ts';
import { truncatePromptToFloor } from '../../../src/farmbench/providers/prompt.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { applyObservability } from '../../../src/farmbench/runner/observability.ts';
import type {
  ProviderAdapter,
  ProviderRequest,
} from '../../../src/farmbench/providers/types.ts';
import { requestFingerprint } from '../../../src/farmbench/providers/types.ts';

const SEED = '1';

function makeEvent(index: number, severity: 'high' | 'low', clock: any) {
  return {
    id: `EVT-${String(index).padStart(3, '0')}`,
    eventId: 'theft',
    name: `Synthetic event ${index} (${severity})`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    startTick: clock.ticks,
    expiresAtTick: clock.ticks + 100,
    severity,
    affectedSystems: [],
  };
}

function makePond(index: number, fieldId: string) {
  return {
    id: `POND-${String(index).padStart(2, '0')}`,
    fieldId,
    acres: 1,
    installedYearIndex: 0,
    installedDay: 1,
    healthPct: 90,
    fingerlings: 500,
    oxygenPct: 20,
  };
}

function parseObservation(prompt: string): any {
  const marker = prompt.indexOf('PROMPT TRUNCATED');
  if (marker >= 0) {
    const start = prompt.indexOf('{', marker);
    try {
      return JSON.parse(prompt.slice(start));
    } catch {
      return {};
    }
  }
  const line = prompt
    .split('\n')
    .find((candidate) => candidate.startsWith('Observation: '));
  if (line === undefined) return {};
  return JSON.parse(line.slice('Observation: '.length));
}

function availableToolsLine(prompt: string): string | undefined {
  return prompt
    .split('\n')
    .find((candidate) => candidate.startsWith('Available tools: '));
}

function toolNames(prompt: string): string[] {
  const line = availableToolsLine(prompt);
  if (line === undefined) return [];
  const body = line
    .replace('Available tools: ', '')
    .replace(/\.$/, '')
    .replace(/ \(\+\d+ more in native schemas\)$/, '');
  return body.split(', ');
}

function stubProvider(models?: { id: string; contextTokens: number }[]): ProviderAdapter {
  return {
    name: 'probe-stub',
    ...(models === undefined ? {} : { listModels: async () => models }),
    invoke: async (request: ProviderRequest) => ({
      text: '',
      model: request.model,
      tokensUsed: 0,
      usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
      latencyMs: 0,
      finishReason: 'stop',
      toolCalls: [],
      promptFingerprint: requestFingerprint(request),
    }),
  } as ProviderAdapter;
}

async function noisyRun() {
  const run = await createRun({ seed: SEED });
  const clock = run.state.clock;
  const fieldId = run.state.fields[0]?.id ?? 'F-001';
  const highEvents = Array.from({ length: 30 }, (_, i) => makeEvent(i, 'high', clock));
  const lowEvents = Array.from({ length: 40 }, (_, i) => makeEvent(100 + i, 'low', clock));
  const notices = Array.from({ length: 150 }, (_, i) => ({
    id: `NOT-${String(i).padStart(3, '0')}`,
    code: i === 3 ? 'MACHINE_BREAKDOWN' : 'FUEL_RESERVE_LOW',
    message:
      i === 3
        ? 'MACHINE_BREAKDOWN high-severity notice inserted early'
        : `Synthetic low-severity notice ${i}`,
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
  }));
  const ponds = Array.from({ length: 12 }, (_, i) => makePond(i, fieldId));
  (run as any).state = {
    ...run.state,
    events: [...run.state.events, ...highEvents, ...lowEvents],
    notices: [...run.state.notices, ...notices],
    extendedSystems: {
      ...(run.state.extendedSystems ?? {}),
      aquaculture: { ponds },
    },
  };
  return run;
}

const out: Record<string, unknown> = { seed: SEED };

// ---------------------------------------------------------------------------
// 0. Baseline observation ordering
// ---------------------------------------------------------------------------
const baseRun = await createRun({ seed: SEED });
const baseObs = buildObservation(baseRun.state, { seed: baseRun.seed });
out[`baselineObservation`] = {
  alerts: baseObs.alerts.length,
  deadlines: baseObs.deadlines.length,
  alertSeverityOrder: baseObs.alerts.map((alert) => alert.severity ?? 'none'),
  deadlineOrder: baseObs.deadlines.map((deadline) => deadline.daysUntil),
  alertOrderIsSeverityFirst: (() => {
    const rank: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
    let last = -1;
    for (const alert of baseObs.alerts) {
      const current = rank[alert.severity ?? ''] ?? 4;
      if (current < last) return false;
      last = current;
    }
    return true;
  })(),
};

// ---------------------------------------------------------------------------
// 1. Flooded world: alert cap, tool-name cap, notice cap, floor, reachability
// ---------------------------------------------------------------------------
const noisy = await noisyRun();
const noisySession = createSession(noisy);
const noisyObs = buildObservation(noisy.state, { seed: noisy.seed });
out[`floodedObservation`] = {
  availableTools: availableTools(noisySession).length,
  alerts: noisyObs.alerts.length,
  alertSeverities: noisyObs.alerts.reduce(
    (acc: Record<string, number>, alert) => {
      const key = alert.severity ?? 'none';
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    },
    {},
  ),
  deadlineBearingAlerts: noisyObs.alerts.filter(
    (alert) => alert.deadlineDay !== undefined,
  ).length,
  deadlines: noisyObs.deadlines.length,
  notices: noisyObs.notices.length,
  noticeCount: noisyObs.noticeCount,
  noticesDropped: noisyObs.noticesDropped,
  highSeverityNoticeKept: noisyObs.notices.some(
    (notice) => notice.code === 'MACHINE_BREAKDOWN',
  ),
  noticeHasSeverityField: noisyObs.notices.some((notice) => 'severity' in notice),
};

const promptRun = buildDayPrompt(noisySession, 0, 12_000, undefined, {
  minPromptChars: MIN_USABLE_PROMPT_CHARS,
});
const promptPayload = parseObservation(promptRun.prompt);
out[`alertCeiling`] = {
  promptChars: promptRun.prompt.length,
  maxObservationChars: promptRun.window.maxObservationChars,
  maxPromptChars: promptRun.window.maxPromptChars,
  truncated: promptRun.window.truncated,
  overflow: promptRun.window.overflow,
  alertsDropped: promptRun.window.alertsDropped,
  criticalAlertsDropped: promptRun.window.criticalAlertsDropped,
  droppedCriticalAlertIds: promptRun.window.droppedCriticalAlertIds,
  droppedCriticalAlertIdsTotal: promptRun.window.droppedCriticalAlertIdsTotal,
  droppedDeadlineAlertIds: promptRun.window.droppedDeadlineAlertIds,
  droppedDeadlineAlertIdsTotal: promptRun.window.droppedDeadlineAlertIdsTotal,
  droppedCriticalEnablingTools: promptRun.window.droppedCriticalEnablingTools,
  droppedCriticalEnablingToolsTotal:
    promptRun.window.droppedCriticalEnablingToolsTotal,
  trimmedSections: promptRun.window.trimmedSections,
  payloadKeys: Object.keys(promptPayload),
  payloadCriticalAlerts: promptPayload.criticalAlerts?.length,
  payloadCriticalSeverities: [
    ...new Set(
      (promptPayload.criticalAlerts ?? []).map((alert: any) => alert.severity),
    ),
  ],
  payloadCriticalEnablingTools: promptPayload.criticalEnablingTools,
  payloadDroppedCritical: promptPayload.droppedCritical?.length,
  payloadDeadlines: promptPayload.deadlines?.length,
  payloadNearestDeadlines: promptPayload.nearestDeadlines?.length,
};

out[`toolNameBudget`] = {
  fullPromptToolNames: toolNames(promptRun.prompt).length,
  toolLineTail: availableToolsLine(promptRun.prompt)?.slice(-70) ?? null,
  hasManageLivestock: toolNames(promptRun.prompt).includes('manage_livestock'),
  hasManageFishPond: toolNames(promptRun.prompt).includes('manage_fish_pond'),
  hasRepairMachine: toolNames(promptRun.prompt).includes('repair_machine'),
  moreSuffixPresent: /\(\+\d+ more in native schemas\)/.test(
    availableToolsLine(promptRun.prompt) ?? '',
  ),
  alertEnablingToolsMissingFromSlice: (() => {
    const names = new Set(toolNames(promptRun.prompt));
    const refs = new Set<string>();
    for (const alert of noisyObs.alerts) if (alert.enablingTool) refs.add(alert.enablingTool);
    return [...refs].filter((ref) => !names.has(ref));
  })(),
};

out[`noticeCap`] = {
  promptNoticeArray: (() => {
    const line = promptRun.prompt
      .split('\n')
      .find((candidate) => candidate.startsWith('Observation: '));
    if (line === undefined) return 'observation line cut by truncation';
    try {
      const parsed = JSON.parse(line.slice('Observation: '.length));
      return {
        count: parsed.notices?.length,
        first: parsed.notices?.[0]?.id,
        last: parsed.notices?.[parsed.notices.length - 1]?.id,
        keptHighSeverity: parsed.notices?.some(
          (notice: any) => notice.code === 'MACHINE_BREAKDOWN',
        ),
      };
    } catch {
      return 'observation line partially cut';
    }
  })(),
};

// The prompt-side 25-notice cap is a trim step. A large budget shows the
// trimmed, untruncated observation so the surviving 25 ids can be read.
const untruncatedTrim = buildDayPrompt(noisySession, 0);
const untruncatedTrimObs = parseObservation(untruncatedTrim.prompt);
out[`noticeCapTrimmed`] = {
  trimmedSections: untruncatedTrim.window.trimmedSections,
  noticesInPrompt: untruncatedTrimObs.notices?.length,
  firstNoticeId: untruncatedTrimObs.notices?.[0]?.id,
  lastNoticeId:
    untruncatedTrimObs.notices?.[untruncatedTrimObs.notices.length - 1]?.id,
  highSeverityNoticeKept: untruncatedTrimObs.notices?.some(
    (notice: any) => notice.code === 'MACHINE_BREAKDOWN',
  ),
};

// Same 150 notices, but the high-severity one is last in insertion order.
const lastHigh = await createRun({ seed: SEED });
const lastClock = lastHigh.state.clock;
(lastHigh as any).state = {
  ...lastHigh.state,
  notices: [
    ...lastHigh.state.notices,
    ...Array.from({ length: 150 }, (_, i) => ({
      id: `NOT-${String(i).padStart(3, '0')}`,
      code: i === 149 ? 'MACHINE_BREAKDOWN' : 'FUEL_RESERVE_LOW',
      message: i === 149 ? 'high-severity machine breakdown notice' : `low ${i}`,
      day: lastClock.day,
      yearIndex: lastClock.yearIndex,
      phase: lastClock.phase,
    })),
  ],
};
const lastHighObs = buildObservation(lastHigh.state, { seed: lastHigh.seed });
out[`noticeCapHighLast`] = {
  keptHighSeverity: lastHighObs.notices.some(
    (notice) => notice.code === 'MACHINE_BREAKDOWN',
  ),
  first: lastHighObs.notices[0]?.id,
  last: lastHighObs.notices[lastHighObs.notices.length - 1]?.id,
};

// ---------------------------------------------------------------------------
// 2. Character floor and overflow
// ---------------------------------------------------------------------------
const floorRun = buildDayPrompt(noisySession, 0, 10, undefined, {
  minPromptChars: MIN_USABLE_PROMPT_CHARS,
});
out[`characterFloor`] = {
  requestedMaxObservationChars: 10,
  floor: MIN_USABLE_PROMPT_CHARS,
  promptChars: floorRun.prompt.length,
  withinBudget: floorRun.prompt.length <= MIN_USABLE_PROMPT_CHARS,
  truncated: floorRun.window.truncated,
  overflow: floorRun.window.overflow,
  hasMarker: floorRun.prompt.includes('PROMPT TRUNCATED'),
};

const overflowRun = buildDayPrompt(noisySession, 0, 10, undefined, {
  minPromptChars: 10,
});
out[`unviableFloor`] = {
  promptChars: overflowRun.prompt.length,
  truncated: overflowRun.window.truncated ?? false,
  overflow: overflowRun.window.overflow,
  hasMarker: overflowRun.prompt.includes('PROMPT TRUNCATED'),
};

// A light world fits the floor payload, so the 4,000 floor is honoured.
const lightFloorSession = createSession(await createRun({ seed: SEED }));
const lightFloorRun = buildDayPrompt(lightFloorSession, 0, 10, undefined, {
  minPromptChars: MIN_USABLE_PROMPT_CHARS,
});
out[`floorSucceedsWhenPayloadFits`] = {
  promptChars: lightFloorRun.prompt.length,
  withinBudget: lightFloorRun.prompt.length <= MIN_USABLE_PROMPT_CHARS,
  truncated: lightFloorRun.window.truncated,
  hasMarker: lightFloorRun.prompt.includes('PROMPT TRUNCATED'),
};

// A floor payload bigger than 4,000 chars cannot be emitted under the floor.
const droppedSynthetic = Array.from({ length: 12 }, (_, i) => ({
  id: `synthetic-critical-${i}`,
  kind: 'event' as const,
  severity: i === 0 ? ('high' as const) : ('critical' as const),
  message: `Dropped critical ${i}`,
  enablingTool: i === 0 ? 'repair_machine' : 'manage_storage',
  deadlineDay: 5 + i,
}));
const cut = truncatePromptToFloor(
  'x'.repeat(9000),
  4000,
  noisyObs as unknown as Observation,
  droppedSynthetic as any,
  {},
);
let cutPayload: any = null;
if (cut !== null) {
  const marker = cut.indexOf('PROMPT TRUNCATED');
  try {
    cutPayload = JSON.parse(cut.slice(cut.indexOf('{', marker)));
  } catch {
    cutPayload = null;
  }
}
out[`floorPayloadRetainsDroppedEnablingTools`] = {
  cutIsNull: cut === null,
  cutLength: cut?.length ?? 0,
  criticalEnablingTools: cutPayload?.criticalEnablingTools,
  droppedCritical: cutPayload?.droppedCritical?.length,
  nearestDeadlines: cutPayload?.nearestDeadlines?.length,
};

// Measure the real flooded dropped-alert payload against the 4,000 floor.
const realDropped = noisyObs.alerts.slice(25);
const realCut4000 = truncatePromptToFloor(
  'x'.repeat(9000),
  4000,
  noisyObs as unknown as Observation,
  realDropped as any,
  {},
);
const realCutBig = truncatePromptToFloor(
  'x'.repeat(9000),
  60_000,
  noisyObs as unknown as Observation,
  realDropped as any,
  {},
);
const bigPayload =
  realCutBig === null
    ? null
    : realCutBig.slice(realCutBig.indexOf('{')).length;
out[`realFloodFloorPayload`] = {
  droppedAlerts: realDropped.length,
  cutAt4000IsNull: realCut4000 === null,
  payloadCharsAtLargeBudget: bigPayload,
};

// ---------------------------------------------------------------------------
// 3. Reachability: buried critical alert + enabling tool
// ---------------------------------------------------------------------------
out[`reachability`] = {
  toolNamesShown: toolNames(promptRun.prompt).length,
  enablingToolSubsetVisible: [
    'manage_livestock',
    'manage_fish_pond',
    'repair_machine',
  ].map((name) => ({ name, visible: toolNames(promptRun.prompt).includes(name) })),
  payloadCriticalEnablingTools: promptPayload.criticalEnablingTools,
  droppedCriticalEnablingTools: promptRun.window.droppedCriticalEnablingTools,
  enablingToolWithEmbeddedAction: (() => {
    const refs = new Set<string>();
    for (const alert of noisyObs.alerts) if (alert.enablingTool) refs.add(alert.enablingTool);
    for (const deadline of noisyObs.deadlines) if (deadline.enablingTool) refs.add(deadline.enablingTool);
    return [...refs].filter((ref) => ref.includes(' '));
  })(),
  enablingToolInAvailableSet: (() => {
    const av = new Set(availableTools(noisySession));
    return [...(noisyObs.alerts.map((alert) => alert.enablingTool).filter(Boolean) as string[])]
      .filter((ref) => !av.has(ref));
  })(),
  dispatch: Object.fromEntries(
    await Promise.all(
      ['manage_livestock', 'manage_fish_pond', 'repair_machine'].map(async (name) => {
        const result = await invokeTool(noisySession, name, {});
        return [name, { code: result.code, status: result.status }];
      }),
    ),
  ),
};

// ---------------------------------------------------------------------------
// 4. Schema-char accounting and provider day loop (stubbed provider)
// ---------------------------------------------------------------------------
const providerTools = providerToolsForSession(noisySession, 'baseline');
const toolSchemaChars = JSON.stringify(providerTools).length;
const schemaRun = buildDayPrompt(noisySession, 0, 12_000, undefined, {
  toolSchemaChars,
  outputTokenReserve: 512,
  minPromptChars: MIN_USABLE_PROMPT_CHARS,
});
out[`schemaCharAccounting`] = {
  providerToolCount: providerTools.length,
  toolSchemaChars,
  maxPromptChars: schemaRun.window.maxPromptChars,
  promptChars: schemaRun.prompt.length,
  truncated: schemaRun.window.truncated ?? false,
  overflow: schemaRun.window.overflow,
  toolNamesShown: toolNames(schemaRun.prompt).length,
  toolLinePresent: availableToolsLine(schemaRun.prompt) !== undefined,
  toolLineTail: availableToolsLine(schemaRun.prompt)?.slice(-80) ?? null,
};

// A normal (non-flooded) world still truncates to the floor when the schema
// chars are counted; inspect what happens to the Available-tools line.
const lightSchemaRun = buildDayPrompt(
  createSession(await createRun({ seed: SEED })),
  0,
  12_000,
  undefined,
  {
    toolSchemaChars,
    outputTokenReserve: 512,
    minPromptChars: MIN_USABLE_PROMPT_CHARS,
  },
);
out[`schemaTruncatedToolLine`] = {
  promptChars: lightSchemaRun.prompt.length,
  truncated: lightSchemaRun.window.truncated ?? false,
  toolsLineCount: toolNames(lightSchemaRun.prompt).length,
  toolsLineLast: toolNames(lightSchemaRun.prompt).slice(-1)[0] ?? null,
  moreSuffixPresent: /\(\+\d+ more in native schemas\)/.test(
    availableToolsLine(lightSchemaRun.prompt) ?? '',
  ),
  headEnd: lightSchemaRun.prompt
    .slice(0, lightSchemaRun.prompt.indexOf('PROMPT TRUNCATED'))
    .slice(-40),
};

const dayDefault = await runProviderDay(noisySession, stubProvider(), {  model: 'probe-model',
  maxRoundsPerPhase: 1,
});
const dayDefaultWindow = dayDefault.transcript[0];
out[`dayLoopDefaultWindow`] = {
  outcome: dayDefault.outcome,
  budgetChars: dayDefaultWindow?.budgetChars,
  maxPromptChars: dayDefaultWindow?.maxPromptChars,
  truncated: dayDefaultWindow?.truncated,
  alertsDropped: dayDefaultWindow?.alertsDropped,
  criticalAlertsDropped: dayDefaultWindow?.criticalAlertsDropped,
  droppedCriticalEnablingTools: dayDefaultWindow?.droppedCriticalEnablingTools,
};

const schemaSession = createSession(await noisyRun());
const daySchema = await runProviderDay(
  schemaSession,
  stubProvider([{ id: 'probe-model', contextTokens: 4000 }]),
  { model: 'probe-model', maxRoundsPerPhase: 1 },
);
const daySchemaWindow = daySchema.transcript[0];
out[`dayLoopSchemaWindow`] = {
  outcome: daySchema.outcome,
  budgetChars: daySchemaWindow?.budgetChars,
  maxPromptChars: daySchemaWindow?.maxPromptChars,
  toolSchemaChars: daySchemaWindow?.toolSchemaChars,
  truncated: daySchemaWindow?.truncated ?? false,
  promptChars: daySchemaWindow?.promptChars,
};

// ---------------------------------------------------------------------------
// 5. Observability levels and unobservable critical alerts
// ---------------------------------------------------------------------------
for (const level of ['noisy', 'delayed', 'missing'] as const) {
  const transformed = applyObservability(noisyObs, { level, seed: SEED });
  const levelRun = buildDayPrompt(
    createSession(await noisyRun()),
    0,
    400_000,
    undefined,
    { observability: level },
  );
  out[`observability_${level}`] = {
    visibleAlerts: transformed.alerts.length,
    visibleNotices: transformed.notices.length,
    reportKeyPresent: transformed.observability?.reportKey !== undefined,
    windowUnobservableCriticalAlerts:
      levelRun.window.unobservableCriticalAlerts?.length ?? 0,
    windowObservability: levelRun.window.observability,
  };
}

console.log(JSON.stringify(out, null, 2));
