# Config in provenance

## What the design promises

- `lat.md/provenance-integrity.md#Cross-linking`: provenance binds rules, catalog, scoring, engine build, model settings, horizon, season commitment and bundle hash, plus optional stance, inspection, difficulty, observability, perturbation, ruleset, livestock detail and cell size.
- `lat.md/design-decisions.md#Comparability contracts`: runs that claim the same benchmark must run the exact same systems, in the same order.

## What the code does (source-verified)

`src/farmbench/runner/results.ts#buildResultProvenance` (561-594):

- Reads the caller's `stance`, `inspectionProbability`, `difficulty`, `observability`, `perturbation`.
- **Hardcodes** `rulesetId: 'realism_v1'`, `livestockDetail: 'cohort'`, `spatialCellM: 1` - even though `ResultProvenanceInput` declares `rulesetId`, `livestockDetail` and `spatialCellM` fields (552-556) that are never read. The engine default is `individual` (`resolveLivestockDetail`), so the published provenance can misstate the detail level.
- `modelSettingsJson` covers model settings only; run-config feature flags are not part of it.

`src/farmbench/validity/bundles.ts#detectAdapterDrift` compares provider, model, `modelSettingsJson`/engine build/CLI identity, rules, catalog and scoring hashes. `src/farmbench/runner/results.ts#adapterConfigDigest` hashes rules, catalog, scoring, engine build, CLI identity, model settings, horizon, season commitment and bundle hash. Neither includes stance, inspection, difficulty, observability, perturbation, ruleset, detail, cell size or the opt-in flags.

## Consequence

Two attempts that differ only in, e.g., `sprayStandingPricingEnabled`, `strictLODEnforcementEnabled`, `shardParityCheckEnabled`, `variableRegimeEnabled`, `enablePowerAvailabilityBucket` or `reservedRasterKernels` have identical provenance and identical adapter digests, so they are treated as one adapter entry. The same is true for two runs with different `livestockDetail` or `spatialCellM` because those fields are overwritten with constants.

## Verdict

FAIL for the "every behaviour-affecting flag reflected" criterion; the pin itself passes. See F1/F2.
