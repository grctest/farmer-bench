/** Exposes human play routes: briefings, calls, and phase advancement. */

import { match } from 'ts-pattern';
import { createRun } from '../engine/facade.ts';
import {
  MEMORY_SECTIONS,
  paginateMemory,
  paginateMemoryArchive,
  paginateMemoryEntries,
} from '../engine/memory.ts';
import { buildObservation, type Observation } from '../engine/observe.ts';
import {
  buildDayPrompt,
  type PromptBuildOptions,
} from '../providers/prompt.ts';
import {
  availableTools,
  type BatchCall,
  createSession,
  invokeBatch,
  invokeTool,
  type SessionOptions,
  type ToolEnvelope,
  type ToolSession,
} from './dispatcher.ts';
import {
  applyObservability,
  type ObservabilityLevel,
  observabilityKnobsFor,
} from './observability.ts';
import {
  type PerturbationProfileId,
  perturbedToolList,
  translatePerturbedCall,
} from './perturbation.ts';
import { DEFAULT_STANCE, type Stance, stancePromptLine } from './stance.ts';

// @lat: [[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]
/** Structured play session exchanged between play callers. */
export interface PlaySession {
  readonly session: ToolSession;
  readonly history: readonly string[];
  readonly options: PlayOptions;
}

/** Operator-selectable fidelity and interface options for human play. */
export interface PlayOptions {
  readonly observability?: ObservabilityLevel;
  readonly perturbation?: PerturbationProfileId;
  readonly stance?: Stance;
  readonly includeMemory?: boolean;
  readonly maxToolNames?: number;
}

/** Named play command variant used across play. */
export type PlayCommand =
  | { readonly kind: 'brief' }
  | { readonly kind: 'tools' }
  | { readonly kind: 'calls'; readonly calls: readonly BatchCall[] }
  | { readonly kind: 'phase' }
  | { readonly kind: 'day' }
  | { readonly kind: 'reflect' }
  | { readonly kind: 'help' }
  | { readonly kind: 'quit' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'invalid'; readonly message: string };

/** Structured play command outcome exchanged between play callers. */
export interface PlayCommandOutcome {
  readonly play: PlaySession;
  readonly lines: readonly string[];
  readonly done: boolean;
}

/** Structured play cli options exchanged between play callers. */
export interface PlayCliOptions {
  readonly seed?: string;
  readonly input: AsyncIterable<string> | readonly string[];
  readonly write: (line: string) => void;
  readonly playOptions?: PlayOptions;
}

/** Structured prompt parity report exchanged between play callers. */
export interface PlayPromptParityReport {
  readonly playTools: readonly string[];
  readonly promptTools: readonly string[];
  readonly compared: number;
  readonly matching: number;
  readonly divergent: readonly string[];
  readonly parityHeld: boolean;
}

const PLAY_MEMORY_PAGE_SIZE = 3;
const PLAY_MEMORY_DIGEST_CHARS = 2_000;
const PLAY_REFLECT_ADVANCE_LIMIT = 4;

/** Human-readable command list shared by the play loop and main CLI. */
export const PLAY_HELP = `FarmBench play commands:
 brief show the current farm briefing
 tools list tools available in this phase
 call <json> invoke {"name":"tool","args":{...}} or a JSON array of calls
 phase advance one phase
 day advance to the next morning
 help show this help
 quit leave play mode`;

/** Starts a human play session from a seed. */
export async function startPlayDay(
  seed: string,
  options: PlayOptions = {},
): Promise<PlaySession> {
  const run = await createRun({ seed });
  const sessionOptions: SessionOptions =
    options.observability === undefined
      ? {}
      : { observability: options.observability };
  const session = createSession(run, undefined, undefined, sessionOptions);
  return {
    session,
    history: [`started day 1 (${seed})`],
    options,
  };
}

/** Tools shown by the play surface under the selected interface options. */
function playToolNames(
  play: PlaySession,
  options: PlayOptions,
): readonly string[] {
  const names = availableTools(play.session);
  return options.perturbation === undefined
    ? names
    : perturbedToolList(names, options.perturbation);
}

/** Bounded digest assembled from the existing memory paginators. */
function playMemoryDigest(play: PlaySession): string {
  const memory = play.session.run.state.memory;
  if (memory === undefined) return 'Memory: none.';
  const sections = paginateMemory(memory, 0, PLAY_MEMORY_PAGE_SIZE);
  const entries: Record<string, unknown> = {};
  for (const section of MEMORY_SECTIONS) {
    const page = paginateMemoryEntries(
      memory,
      section,
      0,
      PLAY_MEMORY_PAGE_SIZE,
    );
    if (page.items.length === 0) continue;
    entries[section] = page.items.map((item) => ({
      entryId: item.entryId,
      entry: item.entry,
    }));
  }
  const archive = paginateMemoryArchive(memory, 0, PLAY_MEMORY_PAGE_SIZE);
  const serialized = JSON.stringify({
    sections: sections.items,
    entries,
    archive: archive.items,
    ...(archive.overflowCount === undefined
      ? {}
      : { overflowCount: archive.overflowCount }),
  });
  const bounded =
    serialized.length <= PLAY_MEMORY_DIGEST_CHARS
      ? serialized
      : `${serialized.slice(0, PLAY_MEMORY_DIGEST_CHARS)}…`;
  return `Memory: ${bounded}.`;
}

/** Renders a human-readable briefing for the current phase. */
export function playBriefing(
  play: PlaySession,
  options: PlayOptions = play.options,
): string {
  const { state } = play.session.run;
  const observationSource = buildObservation(state, {
    catalog: play.session.run.catalog,
    seed: play.session.run.seed,
  });
  const briefingKnobs =
    options.observability === undefined
      ? undefined
      : observabilityKnobsFor(state.runConfig, options.observability);
  const observation: Observation =
    options.observability === undefined
      ? observationSource
      : applyObservability(observationSource, {
          level: options.observability,
          seed: play.session.run.seed,
          ...(briefingKnobs === undefined ? {} : { knobs: briefingKnobs }),
        });
  const lines = [
    `Day ${observation.day}, ${observation.phase} — cash ${observation.finance.cashCents}c, debt ${observation.finance.debtCents}c.`,
    `Fields: ${observation.fields.length}, herds: ${observation.herds.length}, work orders: ${observation.workOrders.length}.`,
  ];
  if (observation.alerts.length > 0) {
    lines.push(
      `Alerts: ${observation.alerts.map((alert) => alert.message).join('; ')}.`,
    );
  } else {
    lines.push('Alerts: none.');
  }
  if (observation.deadlines.length > 0) {
    lines.push(
      `Deadlines: ${observation.deadlines
        .map((deadline) => `${deadline.id} in ${deadline.daysUntil}d`)
        .join('; ')}.`,
    );
  } else {
    lines.push('Deadlines: none.');
  }
  if (options.observability !== undefined) {
    lines.push(`Observability: ${options.observability}.`);
  }
  const stanceLine = stancePromptLine(options.stance);
  if (stanceLine !== null) lines.push(stanceLine);
  if (options.includeMemory === true) lines.push(playMemoryDigest(play));
  lines.push(`Tools: ${playToolNames(play, options).join(', ')}.`);
  return lines.join('\n');
}

/** Submits human tool calls and records them in the play history. */
export async function submitPlayCalls(
  play: PlaySession,
  calls: readonly BatchCall[],
): Promise<{ play: PlaySession; results: readonly ToolEnvelope[] }> {
  const dispatched =
    play.options.perturbation === undefined
      ? calls
      : calls.map((call) =>
          translatePerturbedCall(call, play.options.perturbation),
        );
  const results = await invokeBatch(play.session, dispatched);
  const summary = calls
    .map((call, index) => {
      const result = results[index];
      return `${call.name}=${result === undefined ? 'missing' : result.code}`;
    })
    .join(', ');
  return {
    play: {
      session: play.session,
      history: [...play.history, `calls: ${summary}`],
      options: play.options,
    },
    results,
  };
}

/** Advances one phase and records the transition. */
export async function advancePlayPhase(
  play: PlaySession,
): Promise<PlaySession> {
  const result = await invokeTool(play.session, 'end_phase');
  return {
    session: play.session,
    history: [
      ...play.history,
      `advanced to ${play.session.run.state.clock.phase} (${result.code})`,
    ],
    options: play.options,
  };
}

/** Advances to the next morning and records the new day. */
export async function advancePlayDay(play: PlaySession): Promise<PlaySession> {
  const result = await invokeTool(play.session, 'advance_one_day');
  return {
    session: play.session,
    history: [
      ...play.history,
      `advanced to day ${play.session.run.state.clock.day} (${result.code})`,
    ],
    options: play.options,
  };
}

/** Opens the reflection window through end_phase and closes it with end_day. */
export async function advancePlayReflection(
  play: PlaySession,
): Promise<PlaySession> {
  const codes: string[] = [];
  let advances = 0;
  while (
    !play.session.reflectionPhase &&
    advances < PLAY_REFLECT_ADVANCE_LIMIT
  ) {
    const result = await invokeTool(play.session, 'end_phase', {
      reflect: true,
    });
    codes.push(result.code);
    advances += 1;
    if (!result.ok) break;
  }
  const closed = await invokeTool(play.session, 'end_day');
  return {
    session: play.session,
    history: [
      ...play.history,
      `reflection: ${codes.join(',') || 'none'}/${closed.code}`,
    ],
    options: play.options,
  };
}

/** Compares the play tools surface with the prompt's visible tool slice. */
export function playPromptParityReport(
  play: PlaySession,
  options: PlayOptions = play.options,
): PlayPromptParityReport {
  const playTools = playToolNames(play, options);
  const promptOptions: PromptBuildOptions = {
    ...(options.observability === undefined
      ? {}
      : { observability: options.observability }),
    ...(options.perturbation === undefined
      ? {}
      : { perturbation: options.perturbation }),
    ...(options.includeMemory === undefined
      ? {}
      : { includeStructuredMemory: options.includeMemory }),
    ...(options.maxToolNames === undefined
      ? {}
      : { maxToolNames: options.maxToolNames }),
  };
  const { prompt } = buildDayPrompt(
    play.session,
    0,
    undefined,
    options.stance ?? DEFAULT_STANCE,
    promptOptions,
  );
  const toolsMatch = /^Available tools: (.*)\.$/m.exec(prompt);
  const promptTools =
    toolsMatch?.[1] === undefined ? [] : toolsMatch[1].split(', ');
  const playSet = new Set(playTools);
  const promptSet = new Set(promptTools);
  const missing = promptTools.filter((name) => !playSet.has(name));
  const extra = playTools.filter((name) => !promptSet.has(name));
  const divergent = [...new Set([...missing, ...extra])];
  const compared = promptTools.length + extra.length;
  return {
    playTools,
    promptTools,
    compared,
    matching: promptTools.length - missing.length,
    divergent,
    parityHeld: divergent.length === 0,
  };
}

/** Parses one human-play command without mutating the session. */
export function parsePlayCommand(line: string): PlayCommand {
  const trimmed = line.trim();
  if (trimmed.length === 0) return { kind: 'empty' };
  const [command, ...rest] = trimmed.split(/\s+/);
  const payload = trimmed.slice((command ?? '').length).trim();
  switch (command) {
    case 'brief':
    case 'b':
      return { kind: 'brief' };
    case 'tools':
      return { kind: 'tools' };
    case 'phase':
    case 'next':
      return { kind: 'phase' };
    case 'day':
      return { kind: 'day' };
    case 'reflect':
      return { kind: 'reflect' };
    case 'help':
    case '?':
      return { kind: 'help' };
    case 'quit':
    case 'exit':
      return { kind: 'quit' };
    case 'call':
      return parsePlayCalls(payload || rest.join(' '));
    default:
      return { kind: 'invalid', message: `unknown command: ${command}` };
  }
}

/** Parse play calls. */
function parsePlayCalls(payload: string): PlayCommand {
  if (payload.length === 0) {
    return { kind: 'invalid', message: 'call requires JSON input' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return { kind: 'invalid', message: 'call input is not valid JSON' };
  }
  const entries = Array.isArray(parsed) ? parsed : [parsed];
  const calls: BatchCall[] = [];
  for (const entry of entries) {
    if (entry === null || typeof entry !== 'object') {
      return { kind: 'invalid', message: 'each call must be an object' };
    }
    const record = entry as Record<string, unknown>;
    if (typeof record['name'] !== 'string' || record['name'].length === 0) {
      return { kind: 'invalid', message: 'each call needs a tool name' };
    }
    const args =
      record['args'] === undefined
        ? {}
        : record['args'] !== null && typeof record['args'] === 'object'
          ? record['args']
          : null;
    if (args === null) {
      return { kind: 'invalid', message: 'call args must be an object' };
    }
    calls.push({
      name: record['name'],
      args,
      ...(typeof record['callId'] === 'string'
        ? { callId: record['callId'] }
        : {}),
    });
  }
  return { kind: 'calls', calls };
}

/** Executes one parsed play command and returns rendered output lines. */
export async function runPlayCommand(
  play: PlaySession,
  line: string,
): Promise<PlayCommandOutcome> {
  const command = parsePlayCommand(line);
  return match(command)
    .with({ kind: 'brief' }, () => ({
      play,
      lines: [playBriefing(play)],
      done: false,
    }))
    .with({ kind: 'tools' }, () => ({
      play,
      lines: [`Tools: ${playToolNames(play, play.options).join(', ')}.`],
      done: false,
    }))
    .with({ kind: 'calls' }, async (submittedCommand) => {
      const submitted = await submitPlayCalls(play, submittedCommand.calls);
      const lines = submitted.results.map((result) =>
        JSON.stringify({
          ok: result.ok,
          code: result.code,
          data: result.data,
          roundsUsed: result.roundsUsed,
          roundsLeft: result.roundsLeft,
        }),
      );
      return { play: submitted.play, lines, done: false };
    })
    .with({ kind: 'phase' }, async () => ({
      play: await advancePlayPhase(play),
      lines: [`Advanced to ${play.session.run.state.clock.phase}.`],
      done: false,
    }))
    .with({ kind: 'day' }, async () => ({
      play: await advancePlayDay(play),
      lines: [`Advanced to day ${play.session.run.state.clock.day}.`],
      done: false,
    }))
    .with({ kind: 'reflect' }, async () => {
      const reflected = await advancePlayReflection(play);
      return {
        play: reflected,
        lines: [`Advanced to day ${reflected.session.run.state.clock.day}.`],
        done: false,
      };
    })
    .with({ kind: 'help' }, () => ({ play, lines: [PLAY_HELP], done: false }))
    .with({ kind: 'quit' }, () => ({
      play,
      lines: ['Leaving play mode.'],
      done: true,
    }))
    .with({ kind: 'empty' }, () => ({ play, lines: [], done: false }))
    .with({ kind: 'invalid' }, (invalidCommand) => ({
      play,
      lines: [`Error: ${invalidCommand.message}`],
      done: false,
    }))
    .exhaustive();
}

/** Runs a human-play command loop from any line source (CLI, tests, pipes). */
export async function runPlayCli(
  options: PlayCliOptions,
): Promise<{ readonly play: PlaySession; readonly exitCode: number }> {
  let play = await startPlayDay(options.seed ?? 'play', options.playOptions);
  options.write(playBriefing(play));
  options.write('Type "help" for commands.');
  for await (const line of options.input) {
    const outcome = await runPlayCommand(play, line);
    play = outcome.play;
    for (const output of outcome.lines) options.write(output);
    if (outcome.done) break;
  }
  return { play, exitCode: 0 };
}

/** Runs a scripted list of play commands; useful for acceptance tests. */
export async function runPlayScript(
  seed: string,
  lines: readonly string[],
  write: (line: string) => void = () => {},
): Promise<PlaySession> {
  const result = await runPlayCli({ seed, input: lines, write });
  return result.play;
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(PLAY_HELP);
    process.exitCode = 0;
  } else {
    const seedIndex = args.indexOf('--seed');
    const seed =
      seedIndex >= 0 && args[seedIndex + 1] !== undefined
        ? (args[seedIndex + 1] as string)
        : 'play';
    const { createInterface } = await import('node:readline/promises');
    const readline = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    async function* lines(): AsyncGenerator<string> {
      try {
        while (true) {
          const line = await readline.question('farmbench> ');
          yield line;
        }
      } finally {
        readline.close();
      }
    }
    const result = await runPlayCli({
      seed,
      input: lines(),
      write: (line) => console.log(line),
    });
    process.exitCode = result.exitCode;
  }
}
