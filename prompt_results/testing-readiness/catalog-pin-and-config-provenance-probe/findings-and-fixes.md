# Findings and fixes - catalog-pin and config-provenance probe

Severity-ranked. No guard weakened, no fixture edited.

## F1 - HIGH: provenance hardcodes ruleset/detail/cell size instead of recording the run's config

- Where: `src/farmbench/runner/results.ts#buildResultProvenance` (589-591) sets `rulesetId: 'realism_v1'`, `livestockDetail: 'cohort'`, `spatialCellM: 1`; the matching `ResultProvenanceInput` fields (552-556) are never read.
- Why it matters: the engine defaults to `individual` livestock detail (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`), so published provenance can claim a configuration the run did not use. A sealed result that misstates its own configuration undermines comparability evidence.
- Fix: pass `input.rulesetId`, `input.livestockDetail` and `input.spatialCellM` through (omitting undefined), and have the attempt builder supply the resolved values from `state.runConfig`.

## F2 - MEDIUM: behaviour-affecting run-config flags are absent from provenance and drift detection

- Where: `ResultProvenanceSchema` (`results.ts` 191-248), `#adapterConfigDigest` (680-694), `src/farmbench/validity/bundles.ts#detectAdapterDrift` (86-116); flags set by `src/farmbench/engine/facade.ts#createRun` (172-186) and `run-config.ts`.
- Why it matters: two runs differing only in an opt-in physics/visibility flag (`sprayStandingPricingEnabled`, `strictLODEnforcementEnabled`, `shardParityCheckEnabled`, `variableRegimeEnabled`, `enablePowerAvailabilityBucket`, `reservedRasterKernels`, `polygonCoverageMasking`, `microclimateGridCoupling`, ...) share every provenance hash and digest, so they land on one leaderboard row.
- Fix: add one canonical `runConfigHash` (hash of `state.runConfig`) to provenance and to `adapterConfigDigest`/`detectAdapterDrift`; schema bump, then regenerate result fixtures.

## F3 - LOW: manifest records only four run-mode fields

- Where: `src/farmbench/persistence/run-manifest.ts#writeRunManifest` (73-90) records rulesetId, difficulty, observability and perturbation; `verifyRunManifest` (134-140) can only check those.
- Why it matters: stance, inspection probability, livestock detail, cell size and flags cannot be verified from the manifest.
- Fix: write `runConfigHash` (or the full run-mode provenance) into the manifest and compare it in `verifyRunManifest`.

## Checks that held

- The catalog hash is stamped at creation and refused on restore on mismatch.
- Catalog caching fingerprints content, and a live run keeps its loaded bundle, so an on-disk swap cannot reprice it.
- State never embeds catalog objects; references are checked at dispatch and commit.
- `verifyRunManifest` and `verifyRunArchive` recompute hashes rather than trusting stored flags.
- Replay reads persisted snapshots; it does not re-price from the current catalog.
