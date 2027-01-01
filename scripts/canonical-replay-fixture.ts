/** Captures or verifies the committed seed-1 canonical-replay fixture.
 *
 * The fixture pins one short dispatcher horizon so a seeded replay can be
 * re-derived end-to-end in CI without waiting for the ~95-minute full year:
 * the terminal canonical state hash, the sealed manifest bytes hash and the
 * replay-frame sequence (raw snapshot hash plus canonical crosswalk).
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHASES_PER_DAY } from '../src/farmbench/core/calendar.ts';
import { sha256HexUtf8 } from '../src/farmbench/core/canonical.ts';
import { createRun, snapshot } from '../src/farmbench/engine/facade.ts';
import { writeRunManifest } from '../src/farmbench/persistence/run-manifest.ts';
import { openRunStore } from '../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeTool,
} from '../src/farmbench/runner/dispatcher.ts';
import { openReplayCursor } from '../src/farmbench/runner/replay-cursor.ts';

export const CANONICAL_REPLAY_FIXTURE_SEED = '1';
export const CANONICAL_REPLAY_FIXTURE_HORIZON_DAYS = 1;

export interface CanonicalReplayFrameSummary {
  readonly index: number;
  readonly tick: number;
  readonly day: number;
  readonly phase: string;
  readonly stateHash: string;
  readonly canonicalStateHash: string;
}

export interface CanonicalReplayFixture {
  readonly kind: 'canonical-replay-fixture';
  readonly schemaVersion: 1;
  readonly driver: 'noop_loop';
  readonly seed: string;
  readonly horizonDays: number;
  readonly terminalStateHash: string;
  readonly terminalNavCents: number;
  readonly manifestSha256: string;
  readonly replayFrames: readonly CanonicalReplayFrameSummary[];
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Path to the committed canonical-replay fixture artifact. */
export const CANONICAL_REPLAY_FIXTURE_PATH = join(
  root,
  'docs/reference/canonical-replay-fixture.json',
);

/** Runs the seeded dispatcher horizon and captures its replay evidence. */
export async function captureCanonicalReplayFixture(
  seed: string = CANONICAL_REPLAY_FIXTURE_SEED,
  horizonDays: number = CANONICAL_REPLAY_FIXTURE_HORIZON_DAYS,
): Promise<CanonicalReplayFixture> {
  const directory = mkdtempSync(join(tmpdir(), 'canonical-replay-fixture-'));
  const store = openRunStore(join(directory, 'run.sqlite'));
  try {
    const run = await createRun({ seed });
    const runId = `canonical-replay-${seed}`;
    store.createRun(
      {
        runId,
        seed,
        catalogHash: run.catalogHash,
        createdAt: '2026-01-01T00:00:00.000Z',
        status: 'running',
      },
      run.state,
    );
    const session = createSession(run, undefined, { runId, store });
    const initialTicks = session.run.state.clock.ticks;
    const requestedTicks = horizonDays * PHASES_PER_DAY;
    while (session.run.state.clock.ticks - initialTicks < requestedTicks) {
      // Mirror `runDispatcherNoopYears`: a reflection window closes with
      // `end_day`, every other phase advances with `end_phase`.
      const tool = session.reflectionPhase ? 'end_day' : 'end_phase';
      const result = await invokeTool(session, tool);
      if (!result.ok) {
        throw new Error(
          `canonical replay fixture ${tool} failed: ${result.code}`,
        );
      }
    }
    const terminal = snapshot(session.run);
    await writeRunManifest(
      directory,
      runId,
      session.run.state,
      run.catalogHash,
    );
    const manifestSha256 = sha256HexUtf8(
      readFileSync(join(directory, 'manifest.json'), 'utf8'),
    );
    const cursor = openReplayCursor(store, runId);
    return {
      kind: 'canonical-replay-fixture',
      schemaVersion: 1,
      driver: 'noop_loop',
      seed,
      horizonDays,
      terminalStateHash: terminal.stateHash,
      terminalNavCents: terminal.navCents,
      manifestSha256,
      replayFrames: cursor.frames.map((frame) => ({
        index: frame.index,
        tick: frame.tick,
        day: frame.day,
        phase: frame.phase,
        stateHash: frame.stateHash,
        canonicalStateHash: frame.canonicalStateHash,
      })),
    };
  } finally {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Re-derives the fixture and reports every field that drifted. */
export async function checkCanonicalReplayFixture(
  fixturePath: string = CANONICAL_REPLAY_FIXTURE_PATH,
): Promise<{
  readonly matches: boolean;
  readonly differences: readonly string[];
  readonly frameCount: number;
}> {
  const committed = JSON.parse(
    readFileSync(fixturePath, 'utf8'),
  ) as CanonicalReplayFixture;
  const fresh = await captureCanonicalReplayFixture(
    committed.seed,
    committed.horizonDays,
  );
  const differences: string[] = [];
  for (const field of [
    'kind',
    'schemaVersion',
    'driver',
    'seed',
    'horizonDays',
    'terminalStateHash',
    'terminalNavCents',
    'manifestSha256',
  ] as const) {
    if (committed[field] !== fresh[field]) {
      differences.push(
        `${field}: committed ${String(committed[field])} != fresh ${String(fresh[field])}`,
      );
    }
  }
  if (committed.replayFrames.length !== fresh.replayFrames.length) {
    differences.push(
      `replayFrames length: committed ${committed.replayFrames.length} != fresh ${fresh.replayFrames.length}`,
    );
  }
  for (const [index, frame] of fresh.replayFrames.entries()) {
    const recorded = committed.replayFrames[index];
    if (recorded === undefined) {
      differences.push(`replayFrames[${index}]: missing in committed fixture`);
      continue;
    }
    for (const field of [
      'index',
      'tick',
      'day',
      'phase',
      'stateHash',
      'canonicalStateHash',
    ] as const) {
      if (recorded[field] !== frame[field]) {
        differences.push(
          `replayFrames[${index}].${field}: committed ${String(recorded[field])} != fresh ${String(frame[field])}`,
        );
      }
    }
  }
  return {
    matches: differences.length === 0,
    differences,
    frameCount: fresh.replayFrames.length,
  };
}

if (import.meta.main) {
  if (process.argv.includes('--help')) {
    console.log(
      [
        'Usage: bun scripts/canonical-replay-fixture.ts [--write]',
        '  --write   regenerate docs/reference/canonical-replay-fixture.json',
        '  --help    print this message',
        'With no flags the committed fixture is re-derived and compared.',
      ].join('\n'),
    );
    process.exit(0);
  }
  if (process.argv.includes('--write')) {
    const fixture = await captureCanonicalReplayFixture();
    writeFileSync(
      CANONICAL_REPLAY_FIXTURE_PATH,
      `${JSON.stringify(fixture, null, 2)}\n`,
    );
    console.log(
      `wrote ${CANONICAL_REPLAY_FIXTURE_PATH} (seed ${fixture.seed}, ${fixture.horizonDays} day, ${fixture.replayFrames.length} frames)`,
    );
    process.exit(0);
  }
  const result = await checkCanonicalReplayFixture();
  if (!result.matches) {
    console.error('Canonical replay fixture drift detected:');
    for (const difference of result.differences) {
      console.error(`  - ${difference}`);
    }
    process.exit(1);
  }
  console.log(
    `Canonical replay fixture verified (seed ${CANONICAL_REPLAY_FIXTURE_SEED}, ${CANONICAL_REPLAY_FIXTURE_HORIZON_DAYS} day, ${result.frameCount} frames).`,
  );
}
