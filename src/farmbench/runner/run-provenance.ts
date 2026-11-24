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

/** Non-enumerable seam: descriptive labels stay out of canonical farm state. */
const STATE_PROVENANCE_KEY = '__farmbenchRunProvenance';

/** Narrows an unknown value to a complete run-provenance record. */
function isRunProvenance(value: unknown): value is RunProvenance {
  if (value === null || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record['rulesetId'] === 'string' &&
    typeof record['difficulty'] === 'string' &&
    typeof record['observabilityLevel'] === 'string' &&
    typeof record['perturbationProfile'] === 'string' &&
    Array.isArray(record['profileIds'])
  );
}

/** Reads run provenance from a farm state's optional out-of-band seam. */
export function runProvenanceFromState(state: FarmState): RunProvenance {
  const direct = (state as unknown as Record<string, unknown>)[
    STATE_PROVENANCE_KEY
  ];
  if (isRunProvenance(direct)) return direct;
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
 * Records provenance labels out of band so identical seed/actions keep the
 * same canonical hash. The labels remain readable via `runProvenanceFromState`
 * and are persisted in run manifests/envelopes, never in hashed farm state.
 */
export function applyRunProvenanceToState(
  state: FarmState,
  provenance: RunProvenance,
): FarmState {
  const existing = runProvenanceFromState(state);
  const merged: RunProvenance = {
    rulesetId: provenance.rulesetId ?? existing.rulesetId,
    difficulty: provenance.difficulty ?? existing.difficulty,
    observabilityLevel:
      provenance.observabilityLevel ?? existing.observabilityLevel,
    perturbationProfile:
      provenance.perturbationProfile ?? existing.perturbationProfile,
    profileIds: uniqueProfileIds([
      ...existing.profileIds,
      ...provenance.profileIds,
    ]),
  };
  Object.defineProperty(state, STATE_PROVENANCE_KEY, {
    value: merged,
    enumerable: false,
    configurable: true,
    writable: false,
  });
  return state;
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
