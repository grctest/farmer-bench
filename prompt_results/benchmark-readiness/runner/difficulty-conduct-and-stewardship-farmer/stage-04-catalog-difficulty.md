# Stage 04 — Catalog difficulty

## Promise

`applyDifficultyToCatalog` changes only the documented starting/catalog values, and `difficultyEvidence` exposes the applied tier.

## Observed

`src/farmbench/runner/difficulty.ts#applyDifficultyToCatalog` deep-clones the catalog, multiplies every event `annual_probability` by the tier multiplier (clamped to 1), recomputes the catalog hash and returns the new bundle. `difficultyEvidence` returns the tier, starting capital, shock multiplier, observability and forecast skill.

However, **neither helper has a live production caller**:
- `applyDifficultyToCatalog` appears only in `scenario-library.ts` re-exports and `public/ops-runner.ts`.
- `difficultyEvidence` appears only in `public/ops-runner.ts` and the API manifest.

The tier's event shock frequency is currently applied through `runConfig` / event-system derivation, not through this helper.

## Verdict

**Implementation appears correct; seam is not wired.** A benchmark operator cannot rely on catalog probability baking being live under the current run path.

## Fix

Wire `applyDifficultyToCatalog` into the run-creation path when a non-standard difficulty is requested (or document that event-shock weighting happens exclusively in the event system), and add a fixed catalog test asserting the updated hash and clamped probabilities.
