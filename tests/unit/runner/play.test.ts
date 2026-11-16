/** Human play entrypoint. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  parsePlayCommand,
  runPlayCommand,
  runPlayScript,
  startPlayDay,
} from '../../../src/farmbench/runner/play.ts';

// @lat: [[unit-runner#Runner unit tests#human play entrypoint]]
describe('human play entrypoint', () => {
  test('a human can brief, call a tool, advance a day and quit without a UI', async () => {
    const output: string[] = [];
    const play = await runPlayScript(
      'play-human-day',
      [
        'brief',
        'tools',
        'call {"name":"get_observation","args":{}}',
        'phase',
        'day',
        'help',
        'quit',
      ],
      (line) => output.push(line),
    );
    expect(play.history[0]).toContain('started day 1');
    expect(
      play.history.some((line) => line.includes('get_observation=OK')),
    ).toBe(true);
    expect(play.session.run.state.clock.day).toBe(2);
    expect(output.join('\n')).toContain('FarmBench play commands');
    expect(output.join('\n')).toContain('OK');
  });

  test('parses commands without throwing and rejects malformed calls', async () => {
    expect(parsePlayCommand('brief')).toEqual({ kind: 'brief' });
    expect(parsePlayCommand('call {bad json}')).toEqual({
      kind: 'invalid',
      message: 'call input is not valid JSON',
    });
    expect(parsePlayCommand('nonsense')).toEqual({
      kind: 'invalid',
      message: 'unknown command: nonsense',
    });
    const play = await startPlayDay('play-parse');
    const outcome = await runPlayCommand(
      play,
      'call {"name":"get_observation"}',
    );
    expect(outcome.lines[0]).toContain('"code":"OK"');
    expect(outcome.done).toBe(false);
  });

  test('help and empty commands leave the session unchanged', async () => {
    const play = await startPlayDay('play-help');
    const help = await runPlayCommand(play, 'help');
    expect(help.lines[0]).toContain('call <json>');
    const empty = await runPlayCommand(play, '   ');
    expect(empty.lines).toEqual([]);
    expect(empty.play.session.run.state.clock.day).toBe(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(parsePlayCommand).not.toBeAny();
expectTypeOf(runPlayCommand).not.toBeAny();
expectTypeOf(runPlayScript).not.toBeAny();
expectTypeOf(startPlayDay).not.toBeAny();
