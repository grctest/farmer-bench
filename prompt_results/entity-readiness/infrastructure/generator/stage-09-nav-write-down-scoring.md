# Stage 09 — NAV, write-down and scoring — generator

**Verdict: Partial (source-verified).** A live NAV bucket prices this asset once; a divergent, uncalled helper and a producer-less power bucket remain.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| NAV bucket includes all infrastructure assets | source-verified | scoring.ts:557-565,626,725; scoring-nav-helpers.ts:35-48 |
| Failed asset carries one repair-cost write-down | source-verified | scoring-nav-helpers.ts:38-44 |
| Registration debits cash once, no NAV offset double count | source-verified | infrastructure.ts:133-157; scoring.ts:557-565 |
| Divergent `infrastructureAssetNavCents` has no live caller | source-verified | infrastructure-service.ts:299-305 (re-export only) |
| Power `availabilityFactor` bucket has no engine producer | source-verified | scoring.ts:449-456; only writer is reference lens runner/lifecycle-drivers-environmental.ts:530 |

## Trace

- `infrastructureAssetNavValueCents` (scoring-nav-helpers.ts:35-48) sums `max(0, round(basis*condition/100) - (failed ? repairCostCents : 0))`. `collectRawSums` adds it to the `structures` bucket (scoring.ts:557-565) and publishes it as a named sub-bucket (:626, :725). This is the single NAV authority for the asset; failure writes it down once and repair restores it from persisted condition/failure state.
- `infrastructureAssetNavCents` (infrastructure-service.ts:299-305) uses a *different* formula (`failed ? 0 : condition`, no repair-cost write-down) and is only re-exported by infrastructure-assets.ts:13,30-38 — no production caller consumes it (F-06).
- `failedStorageSpoilageFactor` and `FAILED_BIN_SPOILAGE_STEP = 0.25` (infrastructure-assets.ts:691-719) reach the sale side only for `grain_bin`/`silo`, not `generator`.
- The power-continuity bucket `extendedSystems.power.availabilityFactor` is read by scoring.ts:452 but never written by an engine producer (the only assignment is a reference-lens driver, not production). `powerContinuityCents` is therefore always 0 in a real run; it must not be credited to this asset (scope guardrail confirmed).

No runtime probe; NAV arithmetic is source-derived.
