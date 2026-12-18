import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  type FarmBenchSettings,
  loadCatalogBundle,
} from '../src/benchmark.ts';
import {
  SessionManager,
  sessionStatusForOutcome,
} from '../src/sessions/manager.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#session-status]]
describe('session status for farm outcome', () => {
  test('only a finished season is completed', () => {
    expect(sessionStatusForOutcome('completed')).toBe('completed');
    expect(sessionStatusForOutcome('bankrupt')).toBe('completed');
    expect(sessionStatusForOutcome('interrupted')).toBe('stopped');
    expect(sessionStatusForOutcome('provider_failure')).toBe('failed');
    expect(sessionStatusForOutcome('agent_failure')).toBe('failed');
  });

  test('a failed run is never reported as completed', () => {
    for (const outcome of ['provider_failure', 'agent_failure'] as const) {
      expect(sessionStatusForOutcome(outcome)).not.toBe('completed');
    }
  });
});

async function harness(maxSessions = 4): Promise<{
  manager: SessionManager;
  dataDir: string;
}> {
  const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-session-'));
  const catalog = await loadCatalogBundle();
  const settings: FarmBenchSettings = {
    dataDir,
    seedMode: 'fixed',
    logLevel: 'error',
    opencodeBaseUrl: 'http://127.0.0.1:0',
    ollamaBaseUrl: 'http://127.0.0.1:0',
    maxParallelRuns: 1,
    validateAlways: false,
  };
  return {
    manager: new SessionManager({
      context: { settings, dataDir, catalog },
      maxSessions,
    }),
    dataDir,
  };
}

async function waitFor(
  predicate: () => boolean,
  label: string,
): Promise<void> {
  const deadline = Date.now() + 20_000;
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${label}`);
    await Bun.sleep(10);
  }
}

describe('session lifecycle', () => {
  test('a branch reports the absolute horizon, not the remaining span', async () => {
    const { manager, dataDir } = await harness();
    try {
      const created = await manager.create({
        mode: 'manual',
        participant: 'local',
        practice: true,
        seed: 'branch-horizon',
      });
      try {
        const source = manager.get(created.sessionId);
        await waitFor(
          () => source.latestTurnContext() !== undefined,
          'the first turn',
        );
        // One played day makes the branch's span (364) differ from the season.
        await manager.advance(created.sessionId, 'day');
        const branch = await manager.branch(created.sessionId);
        expect(branch.day).toBe(2);
        expect(branch.horizonDays).toBe(365);
        await manager.stop(branch.sessionId);
      } finally {
        await manager.stop(created.sessionId);
      }
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('stopping a completed season keeps it completed', async () => {
    const { manager, dataDir } = await harness();
    try {
      const created = await manager.create({
        mode: 'manual',
        participant: 'local',
        seed: 'one-day-season',
        days: 1,
      });
      const session = manager.get(created.sessionId);
      await waitFor(
        () => session.latestTurnContext() !== undefined,
        'the first turn',
      );
      await manager.advance(created.sessionId, 'day');
      await waitFor(
        () => session.view().status === 'completed',
        'the season to complete',
      );
      const stopped = await manager.stop(created.sessionId);
      expect(stopped.status).toBe('completed');
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);

  test('a reserved slot is released when creation fails or the board fills', async () => {
    const { manager, dataDir } = await harness(1);
    try {
      // A rejected request must not keep its reservation: the next create
      // would otherwise hit the one-slot board.
      await expect(
        manager.create({
          mode: 'manual',
          participant: 'local',
          stance: 'bogus',
          seed: 'slot-leak',
        }),
      ).rejects.toThrow('Unknown stance');
      const first = await manager.create({
        mode: 'manual',
        participant: 'local',
        practice: true,
        seed: 'slot-first',
      });
      await expect(
        manager.create({
          mode: 'manual',
          participant: 'local',
          seed: 'slot-second',
        }),
      ).rejects.toThrow('Too many active human sessions');
      await manager.stop(first.sessionId);
      const next = await manager.create({
        mode: 'manual',
        participant: 'local',
        seed: 'slot-third',
      });
      await manager.stop(next.sessionId);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);
});
