/** Atomic durable file writes: temp file + fsync + rename.
 *
 * A crash mid-write must never leave a truncated JSON artifact that later
 * parses as valid-ish garbage. `rename` is atomic within a filesystem, so the
 * destination is either the previous complete file or the new complete file.
 */

import { randomUUID } from 'node:crypto';
import { link, open, rename, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';

// @lat: [[persistence-formats#Persistence formats#Atomic writes]]
/** Writes `contents` to `path` atomically (temp + fsync + rename). */
export async function writeFileAtomic(
  path: string,
  contents: string,
): Promise<void> {
  const temp = join(dirname(path), `.${randomUUID()}.tmp`);
  const handle = await open(temp, 'wx', 0o600);
  let closed = false;
  try {
    await handle.writeFile(contents, 'utf8');
    await handle.sync();
    await handle.close();
    closed = true;
    await rename(temp, path);
  } catch (error) {
    try {
      if (!closed) await handle.close();
    } catch {
      // Preserve the original failure; cleanup is best-effort.
    }
    try {
      await unlink(temp);
    } catch {
      // Temp file may not exist if open() failed; ignore.
    }
    throw error;
  }
}

/**
 * Writes an artifact atomically, failing instead of replacing an existing
 * destination. Returns true when created, false when the destination already
 * exists. The temporary file is always removed.
 */
export async function writeFileAtomicExclusive(
  path: string,
  contents: string,
): Promise<boolean> {
  const temp = join(dirname(path), `.${randomUUID()}.tmp`);
  const handle = await open(temp, 'wx', 0o600);
  let closed = false;
  try {
    await handle.writeFile(contents, 'utf8');
    await handle.sync();
    await handle.close();
    closed = true;
    try {
      await link(temp, path);
      return true;
    } catch (error) {
      if (
        error instanceof Error &&
        'code' in error &&
        (error as NodeJS.ErrnoException).code === 'EEXIST'
      ) {
        return false;
      }
      throw error;
    }
  } catch (error) {
    try {
      if (!closed) await handle.close();
    } catch {
      // Preserve the original failure.
    }
    throw error;
  } finally {
    try {
      await unlink(temp);
    } catch {
      // Best effort: the temp file may already be gone.
    }
  }
}
