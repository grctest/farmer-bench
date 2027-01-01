/** Exports and imports portable run archives with integrity and schema validation. */

import { Database } from 'bun:sqlite';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  link,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { canonicalHash } from '../core/canonical.ts';
import { clockAtTick } from '../engine/clock.ts';
import { storeTranscriptFingerprint } from '../runner/timeline.ts';
import { writeFileAtomic } from './atomic-write.ts';
import {
  decodeJsonArtifact,
  parsePersistedToolCalls,
} from './persisted-json.ts';

/** Reads an error code without asserting a shape the caught value may not have. */
function errorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  if (!('code' in error)) return undefined;
  return typeof error.code === 'string' ? error.code : undefined;
}

/** Structured archive entry exchanged between archive callers. */
export interface ArchiveEntry {
  readonly path: string;
  readonly size: number;
  readonly hash: string;
}

/** Structured run archive exchanged between archive callers. */
export interface RunArchive {
  readonly runId: string;
  readonly entries: readonly ArchiveEntry[];
  readonly rootHash: string;
}

const ARCHIVE_FILENAME = 'archive.json';
const TRANSCRIPT_FILENAME = 'transcript.json';
const TRANSIENT_FILES = new Set([
  'run.sqlite-wal',
  'run.sqlite-shm',
  'run.lock',
]);
const SQLITE_FILENAME = 'run.sqlite';
type BundleFileValue = Blob | Uint8Array | string;

/** Structured archive limits exchanged between archive callers. */
export interface ArchiveLimits {
  readonly maxEntries: number;
  readonly maxEntryBytes: number;
  readonly maxTotalBytes: number;
  /** Largest compressed bundle accepted for verification/import. */
  readonly maxBundleBytes?: number;
}

// @lat: [[persistence-formats#Persistence formats#Archives and bundles]]
// @lat: [[unit-persistence#Persistence unit tests#archives are complete and bounded]]
/** Default limits: generous for real runs, bounded so a hostile bundle fails. */
export const DEFAULT_ARCHIVE_LIMITS: ArchiveLimits = {
  maxEntries: 10_000,
  maxEntryBytes: 2 * 1024 * 1024 * 1024,
  maxTotalBytes: 8 * 1024 * 1024 * 1024,
  maxBundleBytes: 8 * 1024 * 1024 * 1024,
};

// @lat: [[persistence-formats#Persistence formats#Run lifecycle helpers]]
/** Explicit failure for archive size limits (never silent truncation). */
export class ArchiveLimitError extends Error {
  readonly code = 'ARCHIVE_TOO_LARGE' as const;

  constructor(message: string) {
    super(message);
    this.name = 'ArchiveLimitError';
  }
}

/** Streaming SHA-256 over file bytes (no whole-file JS number arrays). */
async function hashFile(path: string): Promise<string> {
  const hash = createHash('sha256');
  const stream = Bun.file(path).stream();
  for await (const chunk of stream) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

/** SHA-256 over an in-memory buffer (bundled files). */
function hashBytes(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

/** SHA-256 over a bundled Blob/File, streaming large files. */
async function hashBlob(blob: Blob): Promise<string> {
  if (blob.size <= 64 * 1024) {
    return hashBytes(new Uint8Array(await blob.arrayBuffer()));
  }
  const hash = createHash('sha256');
  for await (const chunk of blob.stream()) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

/**
 * Folds any WAL back into the main SQLite file before archiving.
 *
 * WAL mode keeps recent commits in `run.sqlite-wal`, which archives exclude as
 * transient. Checkpointing first (works while a writer is open) guarantees the
 * main file contains every committed row, so an exported bundle is complete.
 */
function checkpointSqlite(runDirectory: string): void {
  const sqlitePath = join(runDirectory, SQLITE_FILENAME);
  if (!existsSync(sqlitePath)) return;
  let db: Database;
  try {
    db = new Database(sqlitePath);
  } catch (error) {
    // A non-SQLite file named run.sqlite is archived as-is (fixtures/tests);
    // there is no WAL to fold in. Real I/O failures still propagate.
    if (errorCode(error) === 'SQLITE_NOTADB') return;
    throw error;
  }
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE);');
  } catch (error) {
    if (errorCode(error) !== 'SQLITE_NOTADB') throw error;
  } finally {
    db.close();
  }
}

// @lat: [[provenance-integrity#Provenance and integrity#Archive roots]]
/** Builds an archive manifest for a run directory. */
export async function buildRunArchive(
  runDirectory: string,
  runId: string,
  limits: ArchiveLimits = DEFAULT_ARCHIVE_LIMITS,
): Promise<RunArchive> {
  // Consistent evidence first: WAL is folded in before any file is hashed.
  checkpointSqlite(runDirectory);
  const entries: ArchiveEntry[] = [];
  await walk(runDirectory, runDirectory, entries, limits, { bytes: 0 });
  entries.sort((left, right) =>
    left.path < right.path ? -1 : left.path > right.path ? 1 : 0,
  );
  const rootHash = canonicalHash({
    runId,
    entries: entries.map((entry) => ({
      path: entry.path,
      size: entry.size,
      hash: entry.hash,
    })),
  });
  return { runId, entries, rootHash };
}

/** Recursively records regular files in a run directory for archive creation. */
async function walk(
  root: string,
  dir: string,
  entries: ArchiveEntry[],
  limits: ArchiveLimits,
  totals: { bytes: number },
): Promise<void> {
  const items = await readdir(dir, { withFileTypes: true });
  for (const item of items) {
    if (
      dir === root &&
      (item.name === ARCHIVE_FILENAME || TRANSIENT_FILES.has(item.name)) &&
      item.isFile()
    ) {
      continue;
    }
    const full = join(dir, item.name);
    if (item.isDirectory()) {
      await walk(root, full, entries, limits, totals);
    } else if (item.isFile()) {
      const info = await lstat(full);
      if (info.size > limits.maxEntryBytes) {
        throw new ArchiveLimitError(
          `archive entry ${relative(root, full)} exceeds ${limits.maxEntryBytes} bytes`,
        );
      }
      entries.push({
        path: relative(root, full).split(sep).join('/'),
        size: info.size,
        hash: await hashFile(full),
      });
      totals.bytes += info.size;
      if (entries.length > limits.maxEntries) {
        throw new ArchiveLimitError(
          `archive has more than ${limits.maxEntries} entries`,
        );
      }
      if (totals.bytes > limits.maxTotalBytes) {
        throw new ArchiveLimitError(
          `archive exceeds ${limits.maxTotalBytes} total bytes`,
        );
      }
    } else {
      throw new Error(`Unsupported file type in run directory: ${full}`);
    }
  }
}

/**
 * Writes the per-run `transcript.json` artifact consumed by `report` and
 * `timeline` from the persisted transcript rows. Directories without a
 * readable transcript table (partial or legacy runs) are left untouched.
 */
async function writeRunTranscriptFile(
  runDirectory: string,
  runId: string,
): Promise<void> {
  const dbPath = join(runDirectory, SQLITE_FILENAME);
  if (!existsSync(dbPath)) return;
  let db: Database | undefined;
  try {
    db = new Database(dbPath, { readonly: true });
    const rows = db
      .query(
        'SELECT id, tick, phase, round, tool_calls_json, error_code FROM transcript_entry WHERE run_id = ? ORDER BY id',
      )
      .all(runId) as {
      id: number;
      tick: number;
      phase: string;
      round: number;
      tool_calls_json: string;
      error_code: string | null;
    }[];
    if (rows.length === 0) return;
    const entries = rows.map((row) => {
      const clock = clockAtTick(row.tick);
      const toolCalls = parsePersistedToolCalls(
        decodeJsonArtifact(row.tool_calls_json, `transcript ${row.id}`),
      );
      return {
        tick: row.tick,
        yearIndex: clock.yearIndex,
        day: clock.day,
        phase: row.phase,
        round: row.round,
        promptFingerprint: storeTranscriptFingerprint({
          seq: row.id,
          tick: row.tick,
          phase: row.phase,
          round: row.round,
          toolCalls,
          errorCode: row.error_code,
        }),
        toolCalls: [...toolCalls],
        errorCode: row.error_code,
        seq: row.id,
      };
    });
    await writeFileAtomic(
      join(runDirectory, TRANSCRIPT_FILENAME),
      JSON.stringify(entries, null, 2),
    );
  } catch {
    // A run directory without a readable transcript table has no artifact.
  } finally {
    db?.close();
  }
}

// @lat: [[architecture#Architecture#Run lifecycle#Run persistence and archival]]
// @lat: [[persistence#Persistence#Manifests and archives]]
/** Writes a checksum manifest for a finalized run directory. */
export async function writeRunArchiveManifest(
  runDirectory: string,
  runId: string,
  limits: ArchiveLimits = DEFAULT_ARCHIVE_LIMITS,
): Promise<RunArchive> {
  await writeRunTranscriptFile(runDirectory, runId);
  const archive = await buildRunArchive(runDirectory, runId, limits);
  await writeFileAtomic(
    join(runDirectory, ARCHIVE_FILENAME),
    JSON.stringify(archive, null, 2),
  );
  return archive;
}

/** Typed reason a run archive manifest failed verification. */
export type ArchiveManifestVerificationCode =
  | 'ARCHIVE_MISSING'
  | 'ARCHIVE_INVALID'
  | 'ARCHIVE_MISMATCH';

/** Detailed archive manifest verdict for callers that surface failure codes. */
export type ArchiveManifestVerificationResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: ArchiveManifestVerificationCode;
      readonly message: string;
    };

/**
 * Verifies the saved archive manifest and every recorded file, reporting a
 * typed code on failure so CLI operators can distinguish absence from tamper.
 */
export async function verifyRunArchiveManifestDetailed(
  runDirectory: string,
  expectedRunId: string,
): Promise<ArchiveManifestVerificationResult> {
  let raw: string;
  try {
    raw = await readFile(join(runDirectory, ARCHIVE_FILENAME), 'utf8');
  } catch (error) {
    if (isErrnoException(error) && error.code === 'ENOENT') {
      return {
        ok: false,
        code: 'ARCHIVE_MISSING',
        message: 'Run archive manifest is missing.',
      };
    }
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return {
        ok: false,
        code: 'ARCHIVE_INVALID',
        message: 'Run archive manifest is not valid JSON.',
      };
    }
    throw error;
  }
  if (!isRunArchive(parsed)) {
    return {
      ok: false,
      code: 'ARCHIVE_INVALID',
      message: 'Run archive manifest is malformed.',
    };
  }
  if (parsed.runId !== expectedRunId) {
    return {
      ok: false,
      code: 'ARCHIVE_MISMATCH',
      message: `Run archive manifest run id does not match ${expectedRunId}.`,
    };
  }
  if (!(await verifyRunArchive(runDirectory, parsed))) {
    return {
      ok: false,
      code: 'ARCHIVE_MISMATCH',
      message: 'Run archive manifest checksum does not match the directory.',
    };
  }
  return { ok: true };
}

/** Verifies the saved archive manifest and every recorded file. */
export async function verifyRunArchiveManifest(
  runDirectory: string,
  expectedRunId: string,
): Promise<boolean> {
  return (await verifyRunArchiveManifestDetailed(runDirectory, expectedRunId))
    .ok;
}

/** Verifies an archive manifest against the directory. */
export async function verifyRunArchive(
  runDirectory: string,
  archive: RunArchive,
  limits: ArchiveLimits = DEFAULT_ARCHIVE_LIMITS,
): Promise<boolean> {
  const rebuilt = await buildRunArchive(runDirectory, archive.runId, limits);
  return canonicalHash(rebuilt) === canonicalHash(archive);
}

/** Exports a verified run directory to a non-overwriting gzip-compressed tar bundle. */
export async function exportRunBundle(
  runDirectory: string,
  bundlePath: string,
): Promise<RunArchive> {
  const root = resolve(runDirectory);
  const output = resolve(bundlePath);
  const outputRelativeToRoot = relative(root, output);
  if (
    outputRelativeToRoot.length === 0 ||
    (outputRelativeToRoot !== '..' &&
      !outputRelativeToRoot.startsWith(`..${sep}`) &&
      !isAbsolute(outputRelativeToRoot))
  ) {
    throw new RangeError(
      'run bundle must be written outside the run directory',
    );
  }

  const archive = await readRunArchiveManifest(root);
  if (!(await verifyRunArchive(root, archive))) {
    throw new Error('Run archive checksum verification failed.');
  }

  // Values are lazy BunFile blobs: Bun.Archive.write streams them to disk
  // instead of materializing the whole run in a single in-memory buffer.
  const files: Record<string, BundleFileValue> = {};
  await collectBundleFiles(root, root, files);
  files[ARCHIVE_FILENAME] = await readFile(join(root, ARCHIVE_FILENAME));
  const temporary = `${output}.${randomUUID()}.tmp`;
  await Bun.Archive.write(temporary, files, { compress: 'gzip' });
  try {
    await link(temporary, output);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EEXIST') {
      throw new Error('Run bundle destination already exists.');
    }
    throw error;
  } finally {
    await rm(temporary, { force: true });
  }
  return archive;
}

/** Verifies a portable bundle from saved checksums without extracting it. */
export async function verifyRunBundle(
  bundlePath: string,
  limits: ArchiveLimits = DEFAULT_ARCHIVE_LIMITS,
): Promise<RunArchive> {
  const bundle = await readBoundedBundle(bundlePath, limits);
  const tar = new Bun.Archive(bundle);
  const manifestFile = (await tar.files()).get(ARCHIVE_FILENAME);
  if (manifestFile === undefined) {
    throw new Error('Run bundle does not contain archive.json.');
  }
  const parsed: unknown = decodeJsonArtifact(
    await manifestFile.text(),
    'run bundle archive manifest',
  );
  if (!isRunArchive(parsed) || !hasValidRootHash(parsed)) {
    throw new Error('Run bundle contains an invalid archive manifest.');
  }
  assertArchiveWithinLimits(parsed, limits);
  // Bound the decompressed entries by their actual lazy File metadata before
  // any content is read or hashed, so a self-consistent bomb cannot materialize.
  const files = await tar.files();
  assertBundleFilesWithinLimits(files, limits);
  await verifyBundledFiles(files, parsed);
  return parsed;
}

/** Imports a bundle into a new directory only after validating all saved checksums. */
export async function importRunBundle(
  bundlePath: string,
  destinationDirectory: string,
  limits: ArchiveLimits = DEFAULT_ARCHIVE_LIMITS,
): Promise<RunArchive> {
  const bundle = await readBoundedBundle(bundlePath, limits);
  const tar = new Bun.Archive(bundle);
  const files = await tar.files();
  const manifestFile = files.get(ARCHIVE_FILENAME);
  if (manifestFile === undefined) {
    throw new Error('Run bundle does not contain archive.json.');
  }
  const parsed: unknown = decodeJsonArtifact(
    await manifestFile.text(),
    'run bundle archive manifest',
  );
  if (!isRunArchive(parsed) || !hasValidRootHash(parsed)) {
    throw new Error('Run bundle contains an invalid archive manifest.');
  }
  // Enforce declared sizes and the real decompressed entry metadata before any
  // content is materialized; the compressed-bundle cap alone cannot stop a bomb.
  assertArchiveWithinLimits(parsed, limits);
  assertBundleFilesWithinLimits(files, limits);
  await verifyBundledFiles(files, parsed);

  const destination = resolve(destinationDirectory);
  const parent = dirname(destination);
  await mkdir(parent, { recursive: true });
  try {
    await lstat(destination);
    throw new Error('Run bundle destination already exists.');
  } catch (error) {
    if (!isErrnoException(error) || error.code !== 'ENOENT') throw error;
  }

  const staging = await mkdtemp(join(parent, '.farmbench-import-'));
  try {
    // Write the exact verified bytes rather than extracting and re-reading:
    // a verify-then-re-read window would let the staged files change in between.
    await writeVerifiedBundledFiles(files, parsed, staging);
    await writeFile(
      join(staging, ARCHIVE_FILENAME),
      JSON.stringify(parsed, null, 2),
      'utf8',
    );
    await assertRegularExtractedFiles(staging);
    await rename(staging, destination);
    return parsed;
  } catch (error) {
    await rm(staging, { recursive: true, force: true });
    throw error;
  }
}

/** Opens a bundle only after checking its compressed size against the cap. */
async function readBoundedBundle(
  bundlePath: string,
  limits: ArchiveLimits,
): Promise<Uint8Array> {
  const path = resolve(bundlePath);
  const info = await stat(path);
  const cap = limits.maxBundleBytes ?? DEFAULT_ARCHIVE_LIMITS.maxBundleBytes;
  if (cap !== undefined && info.size > cap) {
    throw new ArchiveLimitError(
      `run bundle exceeds ${cap} compressed bytes: ${path}`,
    );
  }
  // Materialize only after the stat check; Bun.Archive accepts bytes rather
  // than a Blob, and the compressed-bundle cap bounds the allocation.
  return Bun.file(path).bytes();
}

/** Rejects manifests whose declared uncompressed footprint exceeds limits. */
function assertArchiveWithinLimits(
  archive: RunArchive,
  limits: ArchiveLimits,
): void {
  if (archive.entries.length > limits.maxEntries) {
    throw new ArchiveLimitError(
      `archive has more than ${limits.maxEntries} entries`,
    );
  }
  let total = 0;
  for (const entry of archive.entries) {
    if (entry.size > limits.maxEntryBytes) {
      throw new ArchiveLimitError(
        `archive entry ${entry.path} exceeds ${limits.maxEntryBytes} bytes`,
      );
    }
    total += entry.size;
  }
  if (total > limits.maxTotalBytes) {
    throw new ArchiveLimitError(
      `archive exceeds ${limits.maxTotalBytes} total bytes`,
    );
  }
}

/** Bounds decompressed bundle entries using lazy File metadata before reading content. */
function assertBundleFilesWithinLimits(
  files: Map<string, File>,
  limits: ArchiveLimits,
): void {
  if (files.size > limits.maxEntries + 1) {
    throw new ArchiveLimitError(
      `run bundle has more than ${limits.maxEntries} entries`,
    );
  }
  let total = 0;
  for (const [path, file] of files) {
    if (path === ARCHIVE_FILENAME) continue;
    if (file.size > limits.maxEntryBytes) {
      throw new ArchiveLimitError(
        `run bundle entry ${path} exceeds ${limits.maxEntryBytes} bytes`,
      );
    }
    total += file.size;
  }
  if (total > limits.maxTotalBytes) {
    throw new ArchiveLimitError(
      `run bundle exceeds ${limits.maxTotalBytes} total bytes`,
    );
  }
}

/** Writes the exact bytes hashed for each entry, eliminating a TOCTOU re-read. */
async function writeVerifiedBundledFiles(
  files: Map<string, File>,
  archive: RunArchive,
  root: string,
): Promise<void> {
  const expected = new Map(archive.entries.map((entry) => [entry.path, entry]));
  if (files.size !== expected.size + 1) {
    throw new Error('Run bundle contains unexpected or missing files.');
  }
  for (const [path, file] of files) {
    if (!isSafeArchivePath(path)) {
      throw new Error(`Run bundle contains an unsafe path: ${path}`);
    }
    if (path === ARCHIVE_FILENAME) continue;
    const entry = expected.get(path);
    if (entry === undefined) {
      throw new Error(`Run bundle contains an unexpected file: ${path}`);
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length !== entry.size || hashBytes(bytes) !== entry.hash) {
      throw new Error(`Run bundle checksum mismatch: ${path}`);
    }
    const target = join(root, ...path.split('/'));
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, bytes);
    expected.delete(path);
  }
  if (expected.size !== 0) {
    throw new Error('Run bundle is missing files listed in its manifest.');
  }
}

/** Rejects symlink/hardlink/non-regular entries after staged extraction. */
async function assertRegularExtractedFiles(root: string): Promise<void> {
  const walk = async (dir: string): Promise<void> => {
    for (const item of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, item.name);
      if (item.isDirectory()) {
        await walk(full);
      } else if (!item.isFile()) {
        throw new Error(`Run bundle contains a non-regular entry: ${full}`);
      } else {
        const info = await lstat(full);
        if (!info.isFile()) {
          throw new Error(`Run bundle contains a non-regular entry: ${full}`);
        }
      }
    }
  };
  await walk(root);
}

/** Reads regular run files into the archive bundle, excluding transient files. */
async function collectBundleFiles(
  root: string,
  dir: string,
  files: Record<string, BundleFileValue>,
): Promise<void> {
  const items = await readdir(dir, { withFileTypes: true });
  for (const item of items) {
    if (
      dir === root &&
      (item.name === ARCHIVE_FILENAME || TRANSIENT_FILES.has(item.name)) &&
      item.isFile()
    ) {
      continue;
    }
    const full = join(dir, item.name);
    if (item.isDirectory()) {
      await collectBundleFiles(root, full, files);
    } else if (item.isFile()) {
      // Bun.Archive.write does not stream BunFile/Blob values in all Bun
      // versions; materialize bounded bytes so archived content is never empty.
      files[relative(root, full).split(sep).join('/')] = await readFile(full);
    } else {
      throw new Error(`Unsupported file type in run directory: ${full}`);
    }
  }
}

/** Loads run archive manifest from the current state or persisted store. */
async function readRunArchiveManifest(
  runDirectory: string,
): Promise<RunArchive> {
  const parsed: unknown = decodeJsonArtifact(
    await readFile(join(runDirectory, ARCHIVE_FILENAME), 'utf8'),
    `archive manifest ${join(runDirectory, ARCHIVE_FILENAME)}`,
  );
  if (!isRunArchive(parsed) || !hasValidRootHash(parsed)) {
    throw new Error('Run directory contains an invalid archive manifest.');
  }
  return parsed;
}

/** Verifies that bundled files match the archive manifest's paths, sizes, and hashes. */
async function verifyBundledFiles(
  files: Map<string, File>,
  archive: RunArchive,
): Promise<void> {
  const expected = new Map(archive.entries.map((entry) => [entry.path, entry]));
  if (files.size !== expected.size + 1) {
    throw new Error('Run bundle contains unexpected or missing files.');
  }
  for (const [path, file] of files) {
    if (!isSafeArchivePath(path)) {
      throw new Error(`Run bundle contains an unsafe path: ${path}`);
    }
    if (path === ARCHIVE_FILENAME) continue;
    const entry = expected.get(path);
    if (entry === undefined) {
      throw new Error(`Run bundle contains an unexpected file: ${path}`);
    }
    if (file.size !== entry.size) {
      throw new Error(`Run bundle checksum mismatch: ${path}`);
    }
    if ((await hashBlob(file)) !== entry.hash) {
      throw new Error(`Run bundle checksum mismatch: ${path}`);
    }
    expected.delete(path);
  }
  if (expected.size !== 0) {
    throw new Error('Run bundle is missing files listed in its manifest.');
  }
}

/** Recomputes the archive root hash and checks it against the stored value. */
function hasValidRootHash(archive: RunArchive): boolean {
  return (
    archive.rootHash ===
    canonicalHash({
      runId: archive.runId,
      entries: archive.entries.map((entry) => ({
        path: entry.path,
        size: entry.size,
        hash: entry.hash,
      })),
    })
  );
}

/** Rejects absolute paths, traversal segments, and non-portable separators. */
function isSafeArchivePath(path: string): boolean {
  return (
    path.length > 0 &&
    !path.startsWith('/') &&
    !path.startsWith('\\') &&
    !/^[a-zA-Z]:/.test(path) &&
    !path.includes('\\') &&
    path
      .split('/')
      .every(
        (segment) => segment.length > 0 && segment !== '.' && segment !== '..',
      )
  );
}

/** Validates the archive manifest shape, entry hashes, and unique safe paths. */
function isRunArchive(value: unknown): value is RunArchive {
  if (typeof value !== 'object' || value === null) return false;
  const archive = value as Partial<RunArchive>;
  return (
    typeof archive.runId === 'string' &&
    typeof archive.rootHash === 'string' &&
    Array.isArray(archive.entries) &&
    archive.entries.every(
      (entry) =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof entry.path === 'string' &&
        isSafeArchivePath(entry.path) &&
        entry.path !== ARCHIVE_FILENAME &&
        Number.isSafeInteger(entry.size) &&
        entry.size >= 0 &&
        /^[0-9a-f]{64}$/.test(entry.hash),
    ) &&
    new Set(archive.entries.map((entry) => entry.path)).size ===
      archive.entries.length
  );
}

/** Narrows an unknown error to a Node.js filesystem error with a code. */
function isErrnoException(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && 'code' in error;
}
