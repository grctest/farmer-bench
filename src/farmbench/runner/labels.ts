/** One vocabulary for run-mode labels and their persisted spellings (CS-07). */
import type { ObservabilityLevel } from './observability.ts';
import type { PerturbationProfileId } from './perturbation.ts';
import type { Stance } from './stance.ts';

// @lat: [[runner-internals#Runner internals#Results and provenance]]
/** Canonical runner-facing run-mode labels. */
export interface RunModeLabels {
  readonly observability: ObservabilityLevel;
  readonly perturbation: PerturbationProfileId;
  readonly stance: Stance;
}

/** Persisted spelling used by run provenance/manifests. */
export interface PersistedRunModeLabels {
  readonly observabilityLevel: ObservabilityLevel;
  readonly perturbationProfile: PerturbationProfileId;
  readonly stance: Stance;
}

/** Maps runner labels onto persisted labels. */
export function toPersistedRunModeLabels(
  labels: RunModeLabels,
): PersistedRunModeLabels {
  return {
    observabilityLevel: labels.observability,
    perturbationProfile: labels.perturbation,
    stance: labels.stance,
  };
}

/** Maps persisted labels back onto runner labels. */
export function fromPersistedRunModeLabels(
  labels: PersistedRunModeLabels,
): RunModeLabels {
  return {
    observability: labels.observabilityLevel,
    perturbation: labels.perturbationProfile,
    stance: labels.stance,
  };
}
