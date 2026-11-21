/** Exposes human play routes: briefings, calls, and phase advancement. */

import { createRun } from '../engine/facade.ts';
import { buildObservation } from '../engine/observe.ts';
import {
  availableTools,
  type BatchCall,
  createSession,
  invokeBatch,
  invokeTool,
  type ToolEnvelope,
  type ToolSession,
} from './dispatcher.ts';

// @lat: [[runner-internals#Runner internals#Scripted dispatch, competitors, play, stance]]
/** Structured play session exchanged between play callers. */
export interface PlaySession {
  readonly session: ToolSession;
  readonly history: readonly string[];
}

/** Named play command variant used across play. */
export type PlayCommand =
  | { readonly kind: 'brief' }
  | { readonly kind: 'tools' }
  | { readonly kind: 'calls'; readonly calls: readonly BatchCall[] }
  | { readonly kind: 'phase' }
  | { readonly kind: 'day' }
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
}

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
export async function startPlayDay(seed: string): Promise<PlaySession> {
  const run = await createRun({ seed });
  return { session: createSession(run), history: [`started day 1 (${seed})`] };
}

/** Renders a human-readable briefing for the current phase. */
export function playBriefing(play: PlaySession): string {
  const { state } = play.session.run;
  const observation = buildObservation(state);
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
  lines.push(`Tools: ${availableTools(play.session).join(', ')}.`);
  return lines.join('\n');
}

/** Submits human tool calls and records them in the play history. */
export async function submitPlayCalls(
  play: PlaySession,
  calls: readonly BatchCall[],
): Promise<{ play: PlaySession; results: readonly ToolEnvelope[] }> {
  const results = await invokeBatch(play.session, calls);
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
  switch (command.kind) {
    case 'brief':
      return {
        play,
        lines: [playBriefing(play)],
        done: false,
      };
    case 'tools':
      return {
        play,
        lines: [`Tools: ${availableTools(play.session).join(', ')}.`],
        done: false,
      };
    case 'calls': {
      const submitted = await submitPlayCalls(play, command.calls);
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
    }
    case 'phase':
      return {
        play: await advancePlayPhase(play),
        lines: [`Advanced to ${play.session.run.state.clock.phase}.`],
        done: false,
      };
    case 'day':
      return {
        play: await advancePlayDay(play),
        lines: [`Advanced to day ${play.session.run.state.clock.day}.`],
        done: false,
      };
    case 'help':
      return { play, lines: [PLAY_HELP], done: false };
    case 'quit':
      return { play, lines: ['Leaving play mode.'], done: true };
    case 'empty':
      return { play, lines: [], done: false };
    case 'invalid':
      return { play, lines: [`Error: ${command.message}`], done: false };
  }
}

/** Runs a human-play command loop from any line source (CLI, tests, pipes). */
export async function runPlayCli(
  options: PlayCliOptions,
): Promise<{ readonly play: PlaySession; readonly exitCode: number }> {
  let play = await startPlayDay(options.seed ?? 'play');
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
