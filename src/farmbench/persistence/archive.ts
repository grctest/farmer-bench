/** Exports and imports portable run archives with integrity and schema validation. */
import {
  lstat,
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  rename,
  rm,
  writeFile,
} from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { canonicalHash } from '../core/canonical.ts';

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
const TRANSIENT_FILES = new Set(['run.sqlite-wal', 'run.sqlite-shm']);

/** Builds an archive manifest for a run directory. */
export async function buildRunArchive(
  runDirectory: string,
  runId: string,
): Promise<RunArchive> {
  const entries: ArchiveEntry[] = [];
  await walk(runDirectory, runDirectory, entries);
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
      await walk(root, full, entries);
    } else if (item.isFile()) {
      const info = await lstat(full);
      const bytes = await Bun.file(full).arrayBuffer();
      const hash = canonicalHash(Array.from(new Uint8Array(bytes)));
      entries.push({
        path: relative(root, full).split(sep).join('/'),
        size: info.size,
        hash,
      });
    } else {
      throw new Error(`Unsupported file type in run directory: ${full}`);
    }
  }
}

/** Writes a checksum manifest for a finalized run directory. */
export async function writeRunArchiveManifest(
  runDirectory: string,
  runId: string,
): Promise<RunArchive> {
  const archive = await buildRunArchive(runDirectory, runId);
  await writeFile(
    join(runDirectory, ARCHIVE_FILENAME),
    JSON.stringify(archive, null, 2),
    'utf8',
  );
  return archive;
}

/** Verifies the saved archive manifest and every recorded file. */
export async function verifyRunArchiveManifest(
  runDirectory: string,
  expectedRunId: string,
): Promise<boolean> {
  let raw: string;
  try {
    raw = await readFile(join(runDirectory, ARCHIVE_FILENAME), 'utf8');
  } catch (error) {
    if (isErrnoException(error) && error.code === 'ENOENT') return false;
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    if (error instanceof SyntaxError) return false;
    throw error;
  }
  if (!isRunArchive(parsed) || parsed.runId !== expectedRunId) return false;
  return verifyRunArchive(runDirectory, parsed);
}

/** Verifies an archive manifest against the directory. */
export async function verifyRunArchive(
  runDirectory: string,
  archive: RunArchive,
): Promise<boolean> {
  const rebuilt = await buildRunArchive(runDirectory, archive.runId);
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

  const files: Record<string, Uint8Array | string> = {};
  await collectBundleFiles(root, root, files);
  files[ARCHIVE_FILENAME] = await readFile(join(root, ARCHIVE_FILENAME));
  const bundle = await new Bun.Archive(files, { compress: 'gzip' }).bytes();

  const handle = await open(output, 'wx');
  try {
    await handle.writeFile(bundle);
  } catch (error) {
    await handle.close();
    await rm(output, { force: true });
    throw error;
  }
  await handle.close();
  return archive;
}

/** Verifies a portable bundle from saved checksums without extracting it. */
export async function verifyRunBundle(bundlePath: string): Promise<RunArchive> {
  const bundle = await readFile(resolve(bundlePath));
  const tar = new Bun.Archive(bundle);
  const files = await tar.files();
  const manifestFile = files.get(ARCHIVE_FILENAME);
  if (manifestFile === undefined) {
    throw new Error('Run bundle does not contain archive.json.');
  }
  const parsed: unknown = JSON.parse(await manifestFile.text());
  if (!isRunArchive(parsed) || !hasValidRootHash(parsed)) {
    throw new Error('Run bundle contains an invalid archive manifest.');
  }
  await verifyBundledFiles(files, parsed);
  return parsed;
}

/** Imports a bundle into a new directory only after validating all saved checksums. */
export async function importRunBundle(
  bundlePath: string,
  destinationDirectory: string,
): Promise<RunArchive> {
  const bundle = await readFile(bundlePath);
  const tar = new Bun.Archive(bundle);
  const files = await tar.files();
  const manifestFile = files.get(ARCHIVE_FILENAME);
  if (manifestFile === undefined) {
    throw new Error('Run bundle does not contain archive.json.');
  }

  const parsed: unknown = JSON.parse(await manifestFile.text());
  if (!isRunArchive(parsed) || !hasValidRootHash(parsed)) {
    throw new Error('Run bundle contains an invalid archive manifest.');
  }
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
    await tar.extract(staging);
    if (!(await verifyRunArchiveManifest(staging, parsed.runId))) {
      throw new Error('Imported run archive checksum verification failed.');
    }
    await rename(staging, destination);
    return parsed;
  } catch (error) {
    await rm(staging, { recursive: true, force: true });
    throw error;
  }
}

/** Reads regular run files into the archive bundle, excluding transient files. */
async function collectBundleFiles(
  root: string,
  dir: string,
  files: Record<string, Uint8Array | string>,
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
  const parsed: unknown = JSON.parse(
    await readFile(join(runDirectory, ARCHIVE_FILENAME), 'utf8'),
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
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (canonicalHash(Array.from(bytes)) !== entry.hash) {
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
