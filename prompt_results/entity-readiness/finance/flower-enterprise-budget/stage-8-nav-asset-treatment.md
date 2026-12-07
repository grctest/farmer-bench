# Stage 8 - NAV and asset treatment

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Infrastructure NAV | `infrastructureAssetNavValueCents(state)` added under `structures` | `engine/scoring.ts:578-589` | source-verified |
| Cooler asset | registered `flower_cooler_asset`, priced `FLOWER_COOLER_CAPITAL_CENTS` | `engine/infrastructure-assets.ts:346-356`; `engine/infrastructure-service.ts:92` | source-verified |
| Margin asset | futures margin bucket | `engine/scoring.ts:611`; `engine/market-system.ts:1349-1351` | source-verified |
| Detailed NAV | `computeDetailedNav` reconciles named buckets | `engine/scoring.ts:1647` | source-verified |
| Terminal NAV | `terminalNavAssessment`, `terminalNavCents` | `engine/scoring.ts`; `engine/state/nav.ts` | source-verified |
| Resale proceeds | sold assets are removed from state, so proceeds are not counted twice | structure sale paths remove the structure | source-verified |
| Budget cooler treatment | build capital counted as an enterprise expense | `engine/flower-enterprise.ts:197-217` | source-verified |

## Trace

The cooler is a registered infrastructure asset and is counted once in NAV through the infrastructure bucket (the dated FBE-05 "cooler absent from NAV" defect does not reproduce). Processing-line structures are NAV-bearing too (`value-added-processing.ts:579-586`). The problem is the opposite direction: the enterprise budget treats the cooler **build capital** as a cost, so the same 400,000c is both an asset in NAV and an expense in margin. That double-counts capital and makes the enterprise margin look worse than the true operating margin.

## Verdict

**Partially functional.** NAV counts the assets correctly; the enterprise margin double-counts capital (finding FBE-05).
