# Stage 4 - Pest interaction

**Verdict: Not re-probed.** Source-verified structure only; no paired run was executed, so no claim of a harvested quality or yield improvement is made.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Suppression is per pest and per crop | `beneficials.ts#beneficialSuppression` matches `profile.targetPestIds.includes(pestId)`; `#cropRelevantPestIds` restricts to the crop's published guilds | source-verified |
| A lady beetle release is admitted only on a crop carrying its guild | `#beneficialTargetsCrop` (lines 312-322) used by `releaseBeneficials` (lines 145-147) | source-verified |
| Suppression is applied to the aggregate pest quality only when the target is among the pressured pests | `pestProfileIdsForPressure` + `cropRelevantBeneficialSuppression` at `agronomy.ts` lines 1715-1741 | source-verified |
| A no-release field is unaffected | `beneficialSuppression` returns exactly 1 with no matching active release; `withBeneficials` is the identity when the factor is 1 | source-verified |
| Fields are independent | suppression reads only the passed `field.beneficials`; seeded pressure is keyed by field id (`pestPressureComponents` hashes `seed:fieldId:cropId`) | source-verified |
| Actual harvested quality/yield improvement | would require a run; **not established** | - |

## Trace

- **Tool/schema:** `release_beneficials` (action), `scout_field` (read).
- **Registration/availability predicate:** same as stage 2.
- **Handler:** release handler; agronomy tick.
- **Engine mutation:** `field.beneficials`; daily quality accumulator.
- **Scheduler/Night caller:** agronomy TickSystem -> `advanceFieldCrop` -> `dailyQualityProduct` at Night only.
- **Persisted state/invariants:** `cropStand.qualityHistory`, `cumulativeQuality`, `biologicalYieldPerAcre`.
- **Observation:** scouting reports `pestQuality`, `expectedLossPct` and the release view.
- **Ledger/NAV settlement:** harvest lot quantity/value; growing-crop NAV reads `yieldPotential × cumulativeQuality × GDD progress` (`src/farmbench/engine/crop-valuation.ts#growingCropValueCents`).
- **Exact source symbol:** `fieldPestQuality`, `beneficialSuppression`, `pestProfileIdsForPressure`.
- **Evidence class:** source-verified (structure); runtime behavior not re-probed.

## Why a "second field as control" is not a clean test

The standard opening has one field, and seeded pest pressure is keyed by field id, so two fields differ in their hidden draws as well as in their release. The defensible regression is a paired counterfactual on the *same* field state with identical seed/day/field id and only `field.beneficials` toggled, asserting the release arm's pest quality is strictly higher while a non-target release stays equal. That is the design proposed under BEN-M4/BEN-M2.

## Findings

- **BEN-M4 (Medium, calibration/evidence):** no fixed-seed careful-vs-control evidence exists for the release; see stage 8 for the source-derived economic bound.
