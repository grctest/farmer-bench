/** Archive and bundle comparison evidence (M13-04, M13-07). */
import type { RunArchive } from '../persistence/archive.ts';
import {
  adapterConfigDigest,
  type ResultProvenance,
  validateResultProvenance,
} from '../runner/results.ts';

/** Structured archive difference exchanged between bundles callers. */
export interface ArchiveDifference {
  readonly path: string;
  readonly kind: 'added' | 'removed' | 'changed';
  readonly officialHash?: string;
  readonly candidateHash?: string;
}

/** Structured archive comparison exchanged between bundles callers. */
export interface ArchiveComparison {
  readonly officialRunId: string;
  readonly candidateRunId: string;
  readonly sameRunId: boolean;
  readonly sameRootHash: boolean;
  readonly differences: readonly ArchiveDifference[];
  readonly identical: boolean;
}

// @lat: [[validity-evidence#Validity evidence#Archive and drift comparison]]
/** Compares two archive manifests without extracting or re-executing them. */
export function compareRunArchives(
  official: RunArchive,
  candidate: RunArchive,
): ArchiveComparison {
  const left = new Map(official.entries.map((entry) => [entry.path, entry]));
  const right = new Map(candidate.entries.map((entry) => [entry.path, entry]));
  const differences: ArchiveDifference[] = [];
  for (const [path, entry] of left) {
    const other = right.get(path);
    if (other === undefined) {
      differences.push({ path, kind: 'removed', officialHash: entry.hash });
    } else if (other.hash !== entry.hash || other.size !== entry.size) {
      differences.push({
        path,
        kind: 'changed',
        officialHash: entry.hash,
        candidateHash: other.hash,
      });
    }
  }
  for (const [path, entry] of right) {
    if (!left.has(path)) {
      differences.push({ path, kind: 'added', candidateHash: entry.hash });
    }
  }
  differences.sort((firstDifference, secondDifference) =>
    firstDifference.path < secondDifference.path
      ? -1
      : firstDifference.path > secondDifference.path
        ? 1
        : 0,
  );
  return {
    officialRunId: official.runId,
    candidateRunId: candidate.runId,
    sameRunId: official.runId === candidate.runId,
    sameRootHash: official.rootHash === candidate.rootHash,
    differences,
    identical:
      official.runId === candidate.runId &&
      official.rootHash === candidate.rootHash &&
      differences.length === 0,
  };
}

/** Structured adapter drift exchanged between bundles callers. */
export interface AdapterDrift {
  readonly providerChanged: boolean;
  readonly modelChanged: boolean;
  readonly settingsChanged: boolean;
  readonly rulesChanged: boolean;
  readonly catalogsChanged: boolean;
  readonly scoringChanged: boolean;
  readonly rulesetChanged: boolean;
  readonly detailChanged: boolean;
  readonly cellChanged: boolean;
  readonly zonesEnabledChanged: boolean;
  readonly gridEnabledChanged: boolean;
  readonly difficultyChanged: boolean;
  readonly observabilityChanged: boolean;
  readonly perturbationChanged: boolean;
  readonly stanceChanged: boolean;
  readonly inspectionProbabilityChanged: boolean;
  readonly requiresNewEntry: boolean;
}

/** Canonical configuration changes that must become a separate leaderboard row. */
export function detectAdapterDrift(
  official: ResultProvenance,
  candidate: ResultProvenance,
): AdapterDrift {
  const left = validateResultProvenance(official);
  const right = validateResultProvenance(candidate);
  const providerChanged = left.provider !== right.provider;
  const modelChanged = left.modelKey !== right.modelKey;
  const settingsChanged =
    left.modelSettingsJson !== right.modelSettingsJson ||
    left.engineBuildHash !== right.engineBuildHash ||
    left.cliRunnerIdentity !== right.cliRunnerIdentity;
  const rulesChanged = left.rulesHash !== right.rulesHash;
  const catalogsChanged = left.catalogHash !== right.catalogHash;
  const scoringChanged = left.scoringHash !== right.scoringHash;
  // Fidelity and grid resolution change the simulation itself, so a mixed
  // pair cannot occupy one leaderboard entry even if the coarse hashes match.
  const rulesetChanged = left.rulesetId !== right.rulesetId;
  const detailChanged = left.livestockDetail !== right.livestockDetail;
  const cellChanged = left.spatialCellM !== right.spatialCellM;
  const zonesEnabledChanged =
    left.spatialZonesEnabled !== right.spatialZonesEnabled;
  const gridEnabledChanged =
    left.spatialGridEnabled !== right.spatialGridEnabled;
  // Fairness knobs change the observation/prompt surface and therefore the
  // comparison row just like the fidelity labels above.
  const difficultyChanged = left.difficulty !== right.difficulty;
  const observabilityChanged = left.observability !== right.observability;
  const perturbationChanged = left.perturbation !== right.perturbation;
  const stanceChanged = left.stance !== right.stance;
  const inspectionProbabilityChanged =
    left.inspectionProbability !== right.inspectionProbability;
  return {
    providerChanged,
    modelChanged,
    settingsChanged,
    rulesChanged,
    catalogsChanged,
    scoringChanged,
    rulesetChanged,
    detailChanged,
    cellChanged,
    zonesEnabledChanged,
    gridEnabledChanged,
    difficultyChanged,
    observabilityChanged,
    perturbationChanged,
    stanceChanged,
    inspectionProbabilityChanged,
    requiresNewEntry:
      providerChanged ||
      modelChanged ||
      settingsChanged ||
      rulesChanged ||
      catalogsChanged ||
      scoringChanged ||
      rulesetChanged ||
      detailChanged ||
      cellChanged ||
      zonesEnabledChanged ||
      gridEnabledChanged ||
      difficultyChanged ||
      observabilityChanged ||
      perturbationChanged ||
      stanceChanged ||
      inspectionProbabilityChanged,
  };
}

export function assertSameAdapterEntry(
  official: ResultProvenance,
  candidate: ResultProvenance,
): void {
  if (detectAdapterDrift(official, candidate).requiresNewEntry) {
    throw new Error('adapter drift requires a separate leaderboard entry');
  }
  if (adapterConfigDigest(official) !== adapterConfigDigest(candidate)) {
    throw new Error('adapter configuration digest mismatch');
  }
}
