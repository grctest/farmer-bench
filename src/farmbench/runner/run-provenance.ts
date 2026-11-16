/**
 * Canonical run-mode provenance shared by scenarios, lifecycle drivers and
 * persisted manifests. Labels are descriptive only: they never change the
 * engine, scoring formula or tool semantics.
 */
import type {
  DifficultyTier,
  FarmState,
  PerturbationProfileId,
  RulesetId,
  RunConfigState,
} from '../engine/state/types.ts';
import type { ObservabilityLevel } from './observability.ts';

/** Default difficulty preserves the canonical standard run. */
export const DEFAULT_DIFFICULTY: DifficultyTier = 'standard';

/** Default information fidelity preserves the canonical standard run. */
export const DEFAULT_OBSERVABILITY: ObservabilityLevel = 'full';

/** Default prompt/interface profile preserves canonical call semantics. */
export const DEFAULT_PERTURBATION: PerturbationProfileId = 'baseline';

// @lat: [[runner-internals#Runner internals#Results and provenance]]
/** Structured run provenance exchanged between run provenance callers. */
export interface RunProvenance {
  readonly rulesetId: RulesetId;
  readonly difficulty: DifficultyTier;
  readonly observabilityLevel: ObservabilityLevel;
  readonly perturbationProfile: PerturbationProfileId;
  readonly profileIds: readonly string[];
}

/** Optional labels that a driver or scenario may stamp explicitly. */
export interface RunProvenanceOptions {
  readonly difficulty?: DifficultyTier;
  readonly observabilityLevel?: ObservabilityLevel;
  readonly perturbationProfile?: PerturbationProfileId;
  readonly rulesetId?: RulesetId;
}

/** Unique profile ids. */
function uniqueProfileIds(ids: readonly string[]): readonly string[] {
  return [...new Set(ids.filter((id) => id.length > 0))];
}

/** Reads persisted run-config labels, filling canonical defaults. */
export function runProvenanceFromConfig(
  config: RunConfigState | undefined,
): RunProvenance {
  const rulesetId: RulesetId =
    config?.rulesetId === 'realism_v1' ? 'realism_v1' : 'standard';
  return {
    rulesetId,
    difficulty: config?.difficulty ?? DEFAULT_DIFFICULTY,
    observabilityLevel: config?.observability ?? DEFAULT_OBSERVABILITY,
    perturbationProfile: config?.perturbationProfile ?? DEFAULT_PERTURBATION,
    profileIds: uniqueProfileIds(config?.profileIds ?? []),
  };
}

/** Reads run provenance from a farm state's optional run-config seam. */
export function runProvenanceFromState(state: FarmState): RunProvenance {
  return runProvenanceFromConfig(state.runConfig);
}

/** Merges explicit provenance options with an existing run-config record. */
export function mergeRunProvenance(
  existing: RunConfigState | undefined,
  options: RunProvenanceOptions = {},
): RunProvenance {
  const base = runProvenanceFromConfig(existing);
  const difficulty = options.difficulty ?? base.difficulty;
  const observabilityLevel =
    options.observabilityLevel ?? base.observabilityLevel;
  const perturbationProfile =
    options.perturbationProfile ?? base.perturbationProfile;
  const rulesetId = options.rulesetId ?? base.rulesetId;
  return {
    rulesetId,
    difficulty,
    observabilityLevel,
    perturbationProfile,
    profileIds: uniqueProfileIds([
      ...base.profileIds,
      `difficulty:${difficulty}`,
      `observability:${observabilityLevel}`,
      `perturbation:${perturbationProfile}`,
    ]),
  };
}

/**
 * Stamps provenance labels onto a state without changing capital, mechanics or
 * any other farm field. The older `missing` observability experiment is stored
 * in the result provenance but not forced into the state seam, whose published
 * union only carries full/noisy/delayed.
 */
export function applyRunProvenanceToState(
  state: FarmState,
  provenance: RunProvenance,
): FarmState {
  const existing = state.runConfig;
  return {
    ...state,
    runConfig: {
      ...existing,
      rulesetId: provenance.rulesetId,
      difficulty: provenance.difficulty,
      ...(provenance.observabilityLevel === 'missing'
        ? existing?.observability === undefined
          ? {}
          : { observability: existing.observability }
        : { observability: provenance.observabilityLevel }),
      perturbationProfile: provenance.perturbationProfile,
      profileIds: provenance.profileIds,
    },
  };
}

/** True when an explicit option was supplied and therefore should be stamped. */
export function hasExplicitRunProvenance(
  options: RunProvenanceOptions,
): boolean {
  return (
    options.difficulty !== undefined ||
    options.observabilityLevel !== undefined ||
    options.perturbationProfile !== undefined ||
    options.rulesetId !== undefined
  );
}
