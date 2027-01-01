/** Scoring policy identity is visible, authoritative, and bound into sealed cards. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  FORCED_LIQUIDATION_HAIRCUTS,
  SCORING_POLICY_HASH,
  SCORING_POLICY_VERSION,
  scoreFarmRun,
  scoringPolicyIdentity,
} from '../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  assertResultRecordScoringPolicy,
  buildResultProvenance,
  createRunResultRecord,
  createSealedRunResultRecord,
  loadRunResultRecords,
  verifySealedRunResultRecord,
  writeRunResultRecord,
} from '../../src/farmbench/runner/results.ts';

const liveIdentity = scoringPolicyIdentity();

function policyProvenance(scoringHash: string) {
  return buildResultProvenance({
    rulesHash: 'rules',
    catalogHash: 'catalog',
    scoringHash,
    engineBuildHash: 'engine',
    cliRunnerIdentity: 'farmbench test',
    provider: 'scripted',
    modelKey: 'local',
    modelSettings: { seedSource: 'test' },
    horizonDays: 1,
    seasonCommitment: 'season-identity',
    bundleHash: 'bundle',
  });
}

async function openSession(seed: string) {
  const run = await createRun({ seed });
  const opening = run.state;
  const session = createSession(run);
  return { opening, session };
}

// @lat: [[provenance-integrity#Provenance and integrity#Canonical hashing]]
describe('scoring policy identity', () => {
  test('agent tools expose the live policy version, hash and forced haircuts', async () => {
    const { session } = await openSession('1');
    for (const tool of [
      'get_observation',
      'get_nav_breakdown',
      'get_validity_status',
    ]) {
      const result = await invokeTool(session, tool, {});
      expect(result.code).toBe('OK');
      const data = result.data as Record<string, unknown>;
      const policy = data['scoringPolicy'] as Record<string, unknown>;
      expect(policy).toBeDefined();
      expect(policy['version']).toBe(SCORING_POLICY_VERSION);
      expect(policy['hash']).toBe(SCORING_POLICY_HASH);
      expect(policy['forcedHaircuts']).toEqual(FORCED_LIQUIDATION_HAIRCUTS);
      expect(policy['outcomeBasis']).toEqual(liveIdentity.outcomeBasis);
    }
  });

  test('get_nav_breakdown reports the same marks scoreFarmRun publishes', async () => {
    const { opening, session } = await openSession('1');
    for (let step = 0; step < 8; step += 1) {
      await invokeTool(session, 'end_phase', {});
    }
    const terminal = sessionState(session);
    const score = scoreFarmRun(opening, terminal, 'completed');
    const breakdown = await invokeTool(session, 'get_nav_breakdown', {});
    expect(breakdown.code).toBe('OK');
    const data = breakdown.data as Record<string, unknown>;
    const holding = data['holding'] as Record<string, unknown>;
    const forced = data['forced'] as Record<string, unknown>;
    expect(holding['totalCents']).toBe(score.terminalBases?.holding.total);
    expect(forced['totalCents']).toBe(score.terminalBases?.forced.total);
    const components = data['components'] as Record<string, number>;
    expect(components['fieldTileNavCents']).toBe(
      score.terminal.fieldTileNavCents ?? 0,
    );
  });

  test('a live scoreFarmRun breakdown seals and verifies', async () => {
    const { opening } = await openSession('1');
    const score = scoreFarmRun(opening, opening, 'completed');
    const record = createRunResultRecord(
      {
        seasonId: 'season-identity',
        runId: 'run-identity',
        provider: 'scripted',
        modelKey: 'local',
      },
      score,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      policyProvenance(SCORING_POLICY_HASH),
    );
    const sealed = createSealedRunResultRecord(
      record,
      policyProvenance(SCORING_POLICY_HASH),
    );
    expect(verifySealedRunResultRecord(sealed).runId).toBe('run-identity');
  });

  test('cards sealed under a foreign scoring policy are rejected at ingest', async () => {
    const { opening } = await openSession('1');
    const score = scoreFarmRun(opening, opening, 'completed');
    const record = createRunResultRecord(
      {
        seasonId: 'season-identity',
        runId: 'run-foreign',
        provider: 'scripted',
        modelKey: 'local',
      },
      score,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      policyProvenance('stale-scoring-hash'),
    );
    expect(record.provenance?.scoringHash).toBe('stale-scoring-hash');
    expect(() => assertResultRecordScoringPolicy(record)).toThrow(
      /scoringHash stale-scoring-hash does not match live scoring policy/,
    );
    expect(() =>
      assertResultRecordScoringPolicy({
        runId: 'run-live',
        provenance: policyProvenance(SCORING_POLICY_HASH),
      }),
    ).not.toThrow();

    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-policy-ingest-'));
    try {
      await writeRunResultRecord(dataDir, record);
      await expect(
        loadRunResultRecords(dataDir, 'season-identity'),
      ).rejects.toThrow(/scoring policy/);
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });
});
