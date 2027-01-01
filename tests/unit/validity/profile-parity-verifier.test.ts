/** V12 profile-parity verification: memoized verifiers keep arguments and production recomputes hashes. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import { commitSeasonSeed } from '../../../src/farmbench/engine/season-seed.ts';
import { createManagedRun } from '../../../src/farmbench/persistence/run-manager.ts';
import { evaluateValidityGates } from '../../../src/farmbench/validity/gates.ts';
import { createProductionVerifiers } from '../../../src/farmbench/validity/production-verifiers.ts';

const disclosureCommitment = commitSeasonSeed('profile-parity-seed');
const disclosureArtifacts = ['{"kind":"probe","value":42}'];
const transcript = [
  {
    day: 1,
    yearIndex: 0,
    tick: 0,
    phase: 'morning',
    round: 0,
    toolCalls: ['get_observation'],
    errorCode: null,
    promptFingerprint: 'a',
    promptChars: 10,
  },
] as never;

function disclosureEvidence(baselineHash: string, perturbedHash: string) {
  return {
    disclosure: {
      commitment: disclosureCommitment,
      publicArtifacts: disclosureArtifacts,
      first: transcript,
      second: transcript,
      profile: { baselineHash, perturbedHash },
    },
  };
}

// @lat: [[unit-validity#Validity unit tests#validity gates]]
describe('profile-parity verification', () => {
  test('memoized verifier receives both hashes and fails a mismatch', () => {
    const received: string[] = [];
    const results = evaluateValidityGates(
      disclosureEvidence('h-base', 'h-other') as never,
      {
        verifyProfileParity: (baselineHash, perturbedHash) => {
          received.push(baselineHash, perturbedHash);
          return baselineHash === perturbedHash;
        },
      },
    );
    const v12 = results.find((result) => result.id === 'V12');
    expect(v12?.pass).toBe(false);
    expect(v12?.evidence).toContain('profileParity=mismatch');
    expect(received).toEqual(['h-base', 'h-other']);
  });

  test('missing profile-parity verifier fails closed', () => {
    const results = evaluateValidityGates(
      disclosureEvidence('h-base', 'h-base') as never,
      {},
    );
    const v12 = results.find((result) => result.id === 'V12');
    expect(v12?.pass).toBe(false);
    expect(v12?.evidence).toContain('verifier missing');
  });

  test('archive verifier receives the archive run id', () => {
    const received: string[] = [];
    const results = evaluateValidityGates(
      {
        v3: {
          archives: [
            {
              runId: 'run-a',
              checksumValid: true,
              requiredRecordsPresent: true,
              reportMatchesSavedScore: true,
              rootHash: 'root-a',
            },
          ],
        },
      },
      {
        verifyArchive: (runId) => {
          received.push(runId);
          return { checksumValid: true, rootHash: 'root-a' };
        },
      },
    );
    expect(results.find((result) => result.id === 'V3')?.pass).toBe(true);
    expect(received).toEqual(['run-a']);
  });

  test('production verifier recomputes both run hashes from persisted snapshots', async () => {
    const root = mkdtempSync(join(tmpdir(), 'farmbench-profile-parity-'));
    try {
      const opening = await createRun({ seed: 'profile-parity-seed' });
      const baseline = await createManagedRun(
        { dataDir: join(root, 'data') },
        {
          provider: 'scripted',
          modelKey: 'local',
          runId: 'run-baseline',
          seed: opening.seed,
          catalogHash: opening.catalogHash,
          state: opening.state,
        },
      );
      const baselineDirectory = baseline.directory;
      await baseline.close();
      const perturbed = await createManagedRun(
        { dataDir: join(root, 'data') },
        {
          provider: 'scripted',
          modelKey: 'local',
          runId: 'run-perturbed',
          seed: opening.seed,
          catalogHash: opening.catalogHash,
          state: opening.state,
        },
      );
      const perturbedDirectory = perturbed.directory;
      await perturbed.close();

      const production = await createProductionVerifiers({
        profileParity: {
          baselineRunId: 'run-baseline',
          baselineDirectory,
          perturbedRunId: 'run-perturbed',
          perturbedDirectory,
        },
      });
      const hash = stateHash(opening.state);
      expect(production.results.profileParity).toEqual({
        baselineHash: hash,
        perturbedHash: hash,
      });
      expect(production.verifiers.verifyProfileParity?.(hash, hash)).toBe(true);
      expect(
        production.verifiers.verifyProfileParity?.(hash, 'different'),
      ).toBe(false);

      const withoutInputs = await createProductionVerifiers({});
      expect(withoutInputs.results.profileParity).toBeNull();
      expect(withoutInputs.verifiers.verifyProfileParity?.(hash, hash)).toBe(
        false,
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
