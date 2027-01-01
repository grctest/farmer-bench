import { describe, expect, test } from 'bun:test';
import {
  buildLensEvidence,
  LENS_ARTIFACT_PATH,
  readLensEvidence,
} from '../src/lens-evidence.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#lens-evidence]]
const HASH_A = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);

describe('lens evidence', () => {
  test('reads the committed artifact and reconciles every lens', async () => {
    const evidence = await readLensEvidence();
    expect(evidence).toBeDefined();
    if (evidence === undefined) return;
    expect(evidence.artifactPath).toBe(LENS_ARTIFACT_PATH);
    expect(evidence.entries).toHaveLength(120);
    expect(evidence.summary.lenses).toBe(120);
    expect(evidence.summary.uniquePairs).toBe(62);
    expect(evidence.summary.duplicateLenses).toBe(77);
    expect(evidence.summary.passCount).toBe(120);
    expect(evidence.publishedSeed).toBe('3');
    expect(evidence.seedPolicy).toBe('fixture-public');
    for (const entry of evidence.entries) {
      expect(entry.verdicts.map((verdict) => verdict.id)).toEqual([
        'flag',
        'sign',
        'hash',
        'claim',
      ]);
      expect(entry.verdicts[0]?.state).toBe('match');
      expect(entry.verdicts[1]?.state).toBe('unsupported');
      expect(entry.verdicts[2]?.state).toBe('not-replayed');
      expect(entry.verdicts[3]?.state).toBe('unsupported');
      expect(entry.seedProfitable).toBe(false);
    }
  });

  test('discloses the unprofitable fixture seed instead of grading it', async () => {
    const evidence = await readLensEvidence();
    const seed = evidence?.seeds.find((row) => row.seed === '3');
    expect(seed?.profitable).toBe(false);
    expect(seed?.graded).toBe(false);
    expect(seed?.reason).toContain('not profitable');
    expect(
      evidence?.seeds.filter((row) => row.graded).map((row) => row.seed),
    ).toEqual([]);
  });

  test('a flipped pass flag is a mismatch, never hidden', () => {
    const evidence = buildLensEvidence({
      lensCounterfactuals: [
        {
          lens: 'flipped',
          seed: '3',
          metric: 'nav',
          deltaCents: 10,
          carefulHash: HASH_A,
          controlHash: HASH_B,
          pass: false,
        },
      ],
    });
    expect(evidence?.entries[0]?.verdicts[0]).toMatchObject({
      id: 'flag',
      recorded: 'false',
      recomputed: 'true',
      state: 'mismatch',
    });
    expect(evidence?.entries[0]?.seedProfitable).toBeUndefined();
  });

  test('equal arms are a hash mismatch', () => {
    const evidence = buildLensEvidence({
      lensCounterfactuals: [
        {
          lens: 'same-arms',
          seed: '3',
          metric: 'cash',
          deltaCents: 5,
          carefulHash: HASH_A,
          controlHash: HASH_A,
          pass: true,
        },
      ],
    });
    expect(evidence?.entries[0]?.verdicts[2]).toMatchObject({
      id: 'hash',
      state: 'mismatch',
    });
  });

  test('same arms with different deltas are flagged, not averaged', () => {
    const base = {
      seed: '3',
      metric: 'nav',
      carefulHash: HASH_A,
      controlHash: HASH_B,
      pass: true,
    };
    const evidence = buildLensEvidence({
      lensCounterfactuals: [
        { ...base, lens: 'one', deltaCents: 10 },
        { ...base, lens: 'two', deltaCents: 20 },
      ],
    });
    expect(evidence?.pairs).toHaveLength(1);
    expect(evidence?.pairs[0]?.consistentDelta).toBe(false);
    expect(evidence?.pairs[0]?.lensIds).toEqual(['one', 'two']);
  });

  test('an artifact with no lens rows is unavailable, not empty evidence', () => {
    expect(buildLensEvidence({})).toBeUndefined();
    expect(buildLensEvidence({ lensCounterfactuals: [] })).toBeUndefined();
  });
});
