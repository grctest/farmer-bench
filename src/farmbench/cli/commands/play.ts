/** Runs the human play loop or a non-interactive command script. */

import {
  isObservabilityLevel,
  OBSERVABILITY_LEVELS,
} from '../../runner/observability.ts';
import {
  isPerturbationProfile,
  PERTURBATION_PROFILE_IDS,
} from '../../runner/perturbation.ts';
import type { PlayOptions, PlaySession } from '../../runner/play.ts';
import { isStance, STANCES } from '../../runner/stance.ts';
import {
  type CliFlagSpec,
  enumFlag,
  intFlag,
  parseCliOptions,
  switchFlag,
} from '../args.ts';

/** Play-loop flags; values are post-processed below (JSON, script files). */
const PLAY_SEED_SPEC: CliFlagSpec = {
  flag: '--seed',
  key: 'seed',
  parse: (value) => value,
};
const PLAY_COMMANDS_SPEC: CliFlagSpec = {
  flag: '--commands',
  key: 'commands',
  parse: (value) => value,
};
const PLAY_SCRIPT_SPEC: CliFlagSpec = {
  flag: '--script',
  key: 'script',
  parse: (value) => value,
};
const PLAY_OBSERVABILITY_SPEC = enumFlag(
  '--observability',
  'observability',
  OBSERVABILITY_LEVELS,
  '--observability must be full, noisy, delayed or missing.',
);
const PLAY_PERTURBATION_SPEC = enumFlag(
  '--perturbation',
  'perturbation',
  PERTURBATION_PROFILE_IDS,
  '--perturbation must be a supported profile id.',
);
const PLAY_STANCE_SPEC = enumFlag(
  '--stance',
  'stance',
  STANCES,
  '--stance must be a supported stance label.',
);
const PLAY_MAX_TOOL_NAMES_SPEC = intFlag(
  '--max-tool-names',
  'maxToolNames',
  1,
  1000,
);
const PLAY_INCLUDE_MEMORY_SPEC = switchFlag(
  '--include-memory',
  'includeMemory',
);
const PLAY_FULL_SPEC = switchFlag('--full', 'full');
const PLAY_REFLECT_SPEC = switchFlag('--reflect', 'reflect');
const PLAY_PARITY_SPEC = switchFlag('--parity', 'parity');

// @lat: [[cli-and-operations#CLI and operations#Human play]]
/** Runs the human play loop or a non-interactive command script. */
export async function runPlayCommand(
  args: readonly string[],
  writeOutput: (text: string) => void,
  writeError: (text: string) => void,
): Promise<number> {
  if (args.includes('--help') || args.includes('-h')) {
    const { PLAY_HELP } = await import('../../runner/play.ts');
    writeOutput(PLAY_HELP);
    return 0;
  }
  let parsed: Record<string, string | number>;
  try {
    parsed = parseCliOptions(args, 'play', [
      PLAY_SEED_SPEC,
      PLAY_COMMANDS_SPEC,
      PLAY_SCRIPT_SPEC,
      PLAY_OBSERVABILITY_SPEC,
      PLAY_PERTURBATION_SPEC,
      PLAY_STANCE_SPEC,
      PLAY_MAX_TOOL_NAMES_SPEC,
      PLAY_INCLUDE_MEMORY_SPEC,
      PLAY_FULL_SPEC,
      PLAY_REFLECT_SPEC,
      PLAY_PARITY_SPEC,
    ]);
  } catch (error) {
    writeError(
      error instanceof Error ? error.message : 'Invalid play options.',
    );
    return 2;
  }
  let seed = 'play';
  let inlineCommands: string[] | undefined;
  let scriptPath: string | undefined;
  if (typeof parsed['seed'] === 'string') seed = parsed['seed'];
  if (typeof parsed['commands'] === 'string') {
    const commands = parsePlayCommandList(parsed['commands'], writeError);
    if (commands === null) return 2;
    inlineCommands = commands;
  }
  if (typeof parsed['script'] === 'string') scriptPath = parsed['script'];
  const level = parsed['observability'];
  const profile = parsed['perturbation'];
  const stance = parsed['stance'];
  const maxToolNames = parsed['maxToolNames'];
  const playOptions: PlayOptions = {
    ...(parsed['full'] === 1
      ? { observability: 'full' as const }
      : typeof level === 'string' && isObservabilityLevel(level)
        ? { observability: level }
        : {}),
    ...(typeof profile === 'string' && isPerturbationProfile(profile)
      ? { perturbation: profile }
      : {}),
    ...(typeof stance === 'string' && isStance(stance) ? { stance } : {}),
    ...(parsed['includeMemory'] === 1 ? { includeMemory: true } : {}),
    ...(typeof maxToolNames === 'number' ? { maxToolNames } : {}),
  };
  const { advancePlayReflection, playPromptParityReport, runPlayCli } =
    await import('../../runner/play.ts');
  async function finish(play: PlaySession): Promise<number> {
    if (parsed['reflect'] === 1) {
      const reflected = await advancePlayReflection(play);
      writeOutput(`Reflected to day ${reflected.session.run.state.clock.day}.`);
    }
    if (parsed['parity'] === 1) {
      writeOutput(JSON.stringify(playPromptParityReport(play, playOptions)));
    }
    return 0;
  }
  let commands = inlineCommands;
  if (scriptPath !== undefined) {
    if (commands !== undefined) {
      writeError('play accepts either --commands or --script, not both.');
      return 2;
    }
    try {
      const { readFile } = await import('node:fs/promises');
      commands = (await readFile(scriptPath, 'utf8'))
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0 && !line.startsWith('#'));
    } catch (error) {
      writeError(
        error instanceof Error ? error.message : `Could not read ${scriptPath}`,
      );
      return 2;
    }
  }
  if (commands !== undefined) {
    const result = await runPlayCli({
      seed,
      input: commands,
      write: writeOutput,
      playOptions,
    });
    return finish(result.play);
  }
  if (process.stdin.isTTY !== true) {
    writeError(
      'play requires a TTY; use --commands <json> or --script <file> for non-interactive runs.',
    );
    return 2;
  }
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
    write: writeOutput,
    playOptions,
  });
  return finish(result.play);
}

/** Parses a JSON array of play command strings. */
function parsePlayCommandList(
  value: string,
  writeError: (text: string) => void,
): string[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    writeError('--commands must be a JSON array of play command strings.');
    return null;
  }
  if (
    !Array.isArray(parsed) ||
    !parsed.every((line) => typeof line === 'string')
  ) {
    writeError('--commands must be a JSON array of play command strings.');
    return null;
  }
  return parsed;
}
