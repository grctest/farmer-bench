# Findings and fixes

## Medium

### F1. `applyDifficultyToCatalog` has no live caller

- **Evidence:** `rg -n applyDifficultyToCatalog src` returns only the definition, the `scenario-library.ts` re-export and `public/ops-runner.ts` / API manifest. No `createRun` or season path calls it.
- **Impact:** the documented catalog-probability baking for hard/stress tiers is not applied on the normal run path; event shock weighting relies on the event system's tier derivation instead.
- **Fix:** invoke `applyDifficultyToCatalog(catalog, tier)` in `createRun`/run-config resolution when the tier is non-standard, or explicitly document the event-system-only path and remove the dead seam.

### F2. `PERSONA_FALSIFICATION_REPORT` and `difficultyEvidence` are API-only helpers

- **Evidence:** both are exported through `public/ops-runner.ts` and the API manifest, with no callers in `src/` or `tests/`.
- **Impact:** the persona-falsification and difficulty-evidence reporting seams are published but not part of any live gate or report.
- **Fix:** call `PERSONA_FALSIFICATION_REPORT` from the validity evidence assembly and surface `difficultyEvidence` in run provenance; otherwise mark them explicitly API-only.

## Low

### F3. `applyDifficultyToCatalog` mutates event probability only, not market volatility

- **Evidence:** the function JSDoc says "Reweights catalog event probabilities and market volatility for a tier", but the body only maps `clone.events.events`. No market-volatility adjustment exists.
- **Impact:** documentation overstates what the helper changes.
- **Fix:** either add the documented market-volatility reweighting or correct the JSDoc to match the event-only implementation.

### F4. `difficultyRunConfig` omits the shock multiplier for hard/stress

- **Evidence:** `difficultyRunConfig('hard')` returns no `shockFrequencyMultiplier` because the stored field is bounded to `[0,1]`.
- **Impact:** none for current event derivation, but a reader comparing `difficultyEvidence('hard').shockFrequencyMultiplier = 1.5` with `runConfig` sees `undefined`.
- **Fix:** add an explicit `derivedShockFrequencyMultiplier` or documentation note on `RunConfigState` so consumers know to read the tier.

## Implementation status

All four findings are implemented and verified in the current tree. The original audit evidence above is preserved unchanged.

### F1. `applyDifficultyToCatalog` has no live caller — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/run-config.ts#weightCatalogEventsForDifficulty`, `#shockMultiplierForTier` (new engine-owned catalog weighting helper).
  - `src/farmbench/engine/facade.ts#createRun` and `#restoreRun` now weight the run catalog for the resolved difficulty tier.
  - `src/farmbench/catalog/schemas.ts#EventsCatalogSchema` gained the optional `weighted_for_tier` field.
  - `src/farmbench/engine/events.ts#createEventSystem` (and the staged-notice call) skips its dynamic shock multiplier when the catalog is already tier-weighted, preventing double weighting.
  - `src/farmbench/runner/difficulty.ts#applyDifficultyToCatalog` now delegates to the same engine helper, so the published helper and the live run path share one implementation.
- **Evidence:** `tests/unit/runner/difficulty-conduct-wiring.test.ts` — `applyDifficultyToCatalog weights and clamps event probabilities with a new hash`, `createRun bakes the tier catalog and restores against the weighted hash` (both pass).
- **Comparability impact:** hard/stress runs now pin a tier-weighted catalog hash and scale catalog event probabilities to `min(1, base * 1.5)` / `min(1, base * 2.5)`; the event system no longer applies the multiplier a second time. Standard-tier runs are byte-identical (catalog returned unchanged, same hash). Existing hard/stress reference hashes will differ and were intentionally not regenerated.
- **Root-cause note:** engine code cannot import the runner layer, so the live weighting lives in `engine/run-config.ts` and the published `applyDifficultyToCatalog` is a thin delegate to it.

### F2. `PERSONA_FALSIFICATION_REPORT` and `difficultyEvidence` are API-only helpers — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/tools/registry/foundation.ts#runConfigReport` now returns `difficultyEvidence` for the active difficulty tier; live through the `get_run_config` tool.
  - `src/farmbench/validity/evidence.ts#collectStanceSeparabilityEvidence` calls `PERSONA_FALSIFICATION_REPORT` with the live persona results and `findStrictlyDominated` and attaches the verdict as `falsification`.
  - `src/farmbench/runner/conduct.ts#StanceSeparabilityReport` gained the optional `falsification?: PersonaFalsificationReport`.
  - `src/farmbench/validity/gates.ts` requires `falsifiable === true` when a falsification verdict is attached.
  - `lat.md/runner-scripts.md` and `lat.md/validity-evidence.md` updated to describe the live wiring.
- **Evidence:** `tests/unit/runner/difficulty-conduct-wiring.test.ts` — `get_run_config publishes difficultyEvidence for the active tier` and `stance separability evidence carries the persona falsification verdict` (both pass).
- **Comparability impact:** `get_run_config` output gains an additive `difficultyEvidence` field; the stance separability report gains an additive `falsification` field. Validity evidence produced after this change is stricter: attached falsification must pass for V1.

### F3. `applyDifficultyToCatalog` JSDoc overstated market volatility — Implemented and verified

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/runner/difficulty.ts#applyDifficultyToCatalog` JSDoc and `src/farmbench/engine/run-config.ts#weightCatalogEventsForDifficulty` JSDoc now state that only event annual probabilities are reweighted (clamped to 1) and market volatility is untouched.
- **Evidence:** JSDoc matches the implementation exercised by `tests/unit/runner/difficulty-conduct-wiring.test.ts` (only `events.events[*].annual_probability` changes).

### F4. `difficultyRunConfig` omits the shock multiplier for hard/stress — Implemented and verified

- **Status:** Implemented and verified (documented contract + live exposure).
- **Files/symbols changed:**
  - `src/farmbench/engine/state/advanced-systems-state.ts#RunConfigState.shockFrequencyMultiplier` documents the `[0, 1]` storage bound and points consumers at `shockFrequencyMultiplierFor(config)` / `difficultyEvidence(tier)`.
  - `src/farmbench/runner/difficulty.ts#difficultyRunConfig` comment updated.
  - `get_run_config` now exposes `difficultyEvidence` (see F2) so a consumer can read `shockFrequencyMultiplier` = 1/1.5/2.5 for standard/hard/stress directly.
- **Evidence:** `get_run_config publishes difficultyEvidence for the active tier` asserts hard = 1.5 and stress = 2.5 while `difficultyRunConfig` keeps the stored field bounded.
