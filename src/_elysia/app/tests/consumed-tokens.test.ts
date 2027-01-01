/** One-time operator token ledger: claim files are collected at expiry. */
import { describe, expect, test } from 'bun:test';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  CONSUMED_TOKENS_FILE,
  ConsumedTokenStore,
} from '../src/auth/consumed-tokens.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#consumed-tokens]]
function claimsDir(dataDir: string): string {
  return join(dataDir, `${CONSUMED_TOKENS_FILE}.claims`);
}

function claimFile(dataDir: string, tokenId: string): string {
  return join(claimsDir(dataDir), `${encodeURIComponent(tokenId)}.claim`);
}

describe('consumed token claim files', () => {
  test('pruning an expired id removes its claim file but keeps live claims', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'farmbench-consumed-'));
    try {
      let now = 1_000;
      const store = new ConsumedTokenStore(dataDir, { now: () => now });
      expect(store.consume('expired-id', now + 10)).toBe(true);
      expect(store.consume('live-id', now + 10_000)).toBe(true);
      expect(existsSync(claimFile(dataDir, 'expired-id'))).toBe(true);
      expect(existsSync(claimFile(dataDir, 'live-id'))).toBe(true);

      now += 11;
      expect(store.has('expired-id')).toBe(false);
      expect(existsSync(claimFile(dataDir, 'expired-id'))).toBe(false);
      expect(existsSync(claimFile(dataDir, 'live-id'))).toBe(true);

      // The live id remains consumed and cannot be replayed.
      expect(store.consume('live-id', now + 20_000)).toBe(false);
    } finally {
      await rm(dataDir, { recursive: true, force: true });
    }
  });

  test('an orphaned expired claim file is swept', async () => {
    const dataDir = await mkdtemp(join(tmpdir(), 'farmbench-consumed-'));
    try {
      mkdirSync(claimsDir(dataDir), { recursive: true });
      writeFileSync(
        claimFile(dataDir, 'orphan'),
        JSON.stringify({ expiresAtSeconds: 500 }),
      );
      const store = new ConsumedTokenStore(dataDir, { now: () => 1_000 });
      expect(store.has('orphan')).toBe(false);
      expect(existsSync(claimFile(dataDir, 'orphan'))).toBe(false);
      expect(readdirSync(claimsDir(dataDir))).toEqual([]);
    } finally {
      await rm(dataDir, { recursive: true, force: true });
    }
  });
});
