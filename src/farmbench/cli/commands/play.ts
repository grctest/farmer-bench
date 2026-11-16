/** Runs the human play loop or a non-interactive command script. */
import { type CliFlagSpec, parseCliOptions } from '../args.ts';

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
  const { runPlayCli } = await import('../../runner/play.ts');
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
    });
    return result.exitCode;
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
  });
  return result.exitCode;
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
