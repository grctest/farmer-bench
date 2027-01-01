/** Two state-hash families never compare across family. */
import { describe, expect, test } from 'bun:test';
import {
  canonicalHash,
  canonicalStringify,
  sha256HexUtf8,
} from '../../../src/farmbench/core/canonical.ts';
import { createRun, stateHash } from '../../../src/farmbench/engine/facade.ts';
import {
  STATE_HASH_SURFACES,
  stateIdentity,
} from '../../../src/farmbench/validity/state-identity.ts';

// @lat: [[provenance-integrity#Provenance and integrity#Canonical hashing]]
describe('state identity families', () => {
  test('canonical and raw sha256 come from the same canonical bytes', async () => {
    const run = await createRun({ seed: '1' });
    const identity = stateIdentity(run.state);
    expect(identity.canonical).toBe(stateHash(run.state));
    expect(identity.canonical).toBe(canonicalHash(run.state));
    expect(identity.rawSha256).toBe(
      sha256HexUtf8(canonicalStringify(run.state)),
    );
    expect(identity.canonical).not.toBe(identity.rawSha256);
  });

  test('surfaces declare which family they carry', () => {
    expect(STATE_HASH_SURFACES.engineFacadeStateHash).toBe('canonical');
    expect(STATE_HASH_SURFACES.runManifestStateHash).toBe('canonical');
    expect(STATE_HASH_SURFACES.snapshotRowStateHash).toBe('raw-sha256');
    expect(STATE_HASH_SURFACES.openingStateHash).toBe('raw-sha256');
    expect(STATE_HASH_SURFACES.replayCursorFrameStateHash).toBe('raw-sha256');
  });
});
