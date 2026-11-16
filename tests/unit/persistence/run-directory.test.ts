/** Run directories. */
import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  acquireRunLock,
  createRunDirectory,
  runDirectoryPath,
} from '../../../src/farmbench/persistence/run-directory.ts';

const temporaryRoots: string[] = [];

afterEach(async () => {
  for (const root of temporaryRoots.splice(0)) {
    await rm(root, { recursive: true, force: true });
  }
});

/** Create temporary root. */
async function createTemporaryRoot(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'farmbench-test-'));
  temporaryRoots.push(root);
  return root;
}

// @lat: [[unit-persistence#Persistence unit tests#run directories]]
describe('run directories', () => {
  test('encodes provider-controlled identifiers into safe path segments', async () => {
    const root = await createTemporaryRoot();
    const path = runDirectoryPath(root, {
      provider: 'openrouter',
      modelKey: '../../model:name',
      runId: 'run/1',
    });
    expect(relative(join(root, 'runs'), path).split(sep)).toHaveLength(3);
  });

  test('prevents concurrent writers and reopens without replacing existing data', async () => {
    const root = await createTemporaryRoot();
    const identity = {
      provider: 'ollama',
      modelKey: 'local/model',
      runId: 'run-1',
    };
    const directory = await createRunDirectory(root, identity);
    const markerPath = join(directory, 'run.sqlite');
    await Bun.write(markerPath, 'existing run data');

    const lock = await acquireRunLock(directory);
    await expect(acquireRunLock(directory)).rejects.toThrow('already locked');
    await lock.release();
    await lock.release();
    const reopenedLock = await acquireRunLock(directory);
    await reopenedLock.release();

    const reopenedDirectory = await createRunDirectory(root, identity);
    expect(reopenedDirectory).toBe(directory);
    expect(await readFile(markerPath, 'utf8')).toBe('existing run data');

    const secondDirectory = await createRunDirectory(root, {
      ...identity,
      runId: 'run-2',
    });
    expect(secondDirectory).not.toBe(directory);
    expect(await readFile(markerPath, 'utf8')).toBe('existing run data');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(acquireRunLock).not.toBeAny();
expectTypeOf(createRunDirectory).not.toBeAny();
expectTypeOf(runDirectoryPath).not.toBeAny();
