import { access, readdir, readFile, realpath } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import type { JsonValue } from 'type-fest';
import { runDirectoryPath } from './benchmark.ts';
import {
  assertContained,
  assertRunIdentity,
  decodeRunRef,
  encodeRunRef,
  hasControlCharacters,
  isValidSegment,
  type RunRefIdentity,
} from './run-ref.ts';

// @lat: [[operator-dashboard#Operator dashboard#Path safety and redaction#Path containment]]
export {
  assertContained,
  assertRunIdentity,
  decodeRunRef,
  encodeRunRef,
  hasControlCharacters,
  isValidSegment,
  type RunRefIdentity,
};

export const repositoryRoot = resolve(import.meta.dir, '../../../..');

export function resolveRunDirectory(
  dataDir: string,
  identity: RunRefIdentity,
): string {
  const directory = runDirectoryPath(dataDir, assertRunIdentity(identity));
  assertContained(dataDir, directory);
  return directory;
}

export async function assertRealPathContained(
  root: string,
  target: string,
): Promise<void> {
  const realRoot = await realpath(root);
  const realTarget = await realpath(target);
  assertContained(realRoot, realTarget);
}

export async function pathExists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

export async function readJsonFile(
  path: string,
): Promise<JsonValue | undefined> {
  let raw: string;
  try {
    raw = await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return undefined;
    }
    throw error;
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new TypeError(`invalid JSON in ${path}`);
  }
}

async function directoryEntries(path: string): Promise<string[]> {
  try {
    const entries = await readdir(path, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

function decodeSegment(entry: string): string | undefined {
  if (!entry.startsWith('~')) return undefined;
  let decoded: string;
  try {
    decoded = decodeURIComponent(entry.slice(1));
  } catch {
    return undefined;
  }
  return isValidSegment(decoded) ? decoded : undefined;
}

export async function listRunIdentities(
  dataDir: string,
): Promise<{ identity: RunRefIdentity; directory: string }[]> {
  const runsRoot = join(resolve(dataDir), 'runs');
  const found: { identity: RunRefIdentity; directory: string }[] = [];
  for (const providerEntry of await directoryEntries(runsRoot)) {
    const provider = decodeSegment(providerEntry);
    if (provider === undefined) continue;
    for (const modelEntry of await directoryEntries(
      join(runsRoot, providerEntry),
    )) {
      const modelKey = decodeSegment(modelEntry);
      if (modelKey === undefined) continue;
      for (const runEntry of await directoryEntries(
        join(runsRoot, providerEntry, modelEntry),
      )) {
        const runId = decodeSegment(runEntry);
        if (runId === undefined) continue;
        const identity = { provider, modelKey, runId };
        let directory: string;
        try {
          directory = resolveRunDirectory(dataDir, identity);
        } catch {
          continue;
        }
        if (
          resolve(directory) !==
          resolve(join(runsRoot, providerEntry, modelEntry, runEntry))
        ) {
          continue;
        }
        found.push({ identity, directory });
      }
    }
  }
  return found.sort((left, right) =>
    left.directory < right.directory
      ? -1
      : left.directory > right.directory
        ? 1
        : 0,
  );
}

export function assertSeasonId(seasonId: unknown): string {
  if (
    typeof seasonId !== 'string' ||
    seasonId.length === 0 ||
    seasonId.length > 256 ||
    seasonId !== seasonId.trim() ||
    seasonId.includes('/') ||
    seasonId.includes('\\') ||
    hasControlCharacters(seasonId)
  ) {
    throw new RangeError('invalid season id');
  }
  return seasonId;
}

export async function listSeasonIds(dataDir: string): Promise<string[]> {
  const seasonsRoot = join(resolve(dataDir), 'seasons');
  const entries = await directoryEntries(seasonsRoot);
  const ids: string[] = [];
  for (const entry of entries) {
    if (!entry.startsWith('~')) continue;
    let decoded: string;
    try {
      decoded = decodeURIComponent(entry.slice(1));
    } catch {
      continue;
    }
    try {
      assertSeasonId(decoded);
    } catch {
      continue;
    }
    ids.push(decoded);
  }
  return ids.sort();
}

export function redactPath(path: string, root: string): string {
  const rel = relative(resolve(root), resolve(path));
  return rel.length === 0 || rel.startsWith('..') ? '<external>' : rel;
}
