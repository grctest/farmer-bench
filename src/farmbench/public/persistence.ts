/** Generated public API facet: persistence. */
// @lat: [[api-barrels#API barrels#Domain barrels#Persistence and providers]]
export type { ArchiveEntry, RunArchive } from '../persistence/archive.ts';
export {
  buildRunArchive,
  exportRunBundle,
  importRunBundle,
  verifyRunArchive,
  verifyRunArchiveManifest,
  verifyRunBundle,
  writeRunArchiveManifest,
} from '../persistence/archive.ts';
export type { RunIdentity, RunLock } from '../persistence/run-directory.ts';
export {
  acquireRunLock,
  createRunDirectory,
  resultsDirectoryPath,
  runDirectoryPath,
  runResultFilePath,
} from '../persistence/run-directory.ts';
export type {
  CreateRunInput,
  OpenedRun,
  RunManagerOptions,
} from '../persistence/run-manager.ts';
export {
  createManagedRun,
  failManagedRun,
  finishManagedRun,
  finishRun,
  inspectRun,
  markRunFailed,
  reconcileManagedRunResult,
} from '../persistence/run-manager.ts';
export type { RunManifest } from '../persistence/run-manifest.ts';
export {
  verifyRunManifest,
  writeRunManifest,
} from '../persistence/run-manifest.ts';
export type { RunMeta, RunStore } from '../persistence/run-store.ts';
export {
  openRunStore,
  type RunStoreReader,
} from '../persistence/run-store.ts';
