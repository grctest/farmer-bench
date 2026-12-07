# Stage 9 — NAV, write-down and scoring

A failed or damaged pump must move NAV once through the single structure write-down authority and be restored on repair; failed-storage spoilage must reach the sale side.

## Verdict

**Fully functional for pump NAV accounting.** The pump's NAV is the registration basis scaled by condition, with one failure write-down; repair restores it. The bin/silo spoilage path is separate and reaches the Night sale/shrink path.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `infrastructureAssetNavValueCents = Σ max(0, round(basis*condition/100) − (failed ? repairCost : 0))` | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| This bucket is added into the structures sum in `collectRawSums` used by `computeNav`/`computeDetailedNav` | `src/farmbench/engine/scoring.ts:582-590,646` | source-verified |
| Registration cost is the NAV basis for every kind | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Condition is written by weather/flood/failure on the same asset record | `src/farmbench/engine/infrastructure-assets.ts:1264-1364,1756-1836,3123-3131` | source-verified |
| `FAILED_BIN_SPOILAGE_STEP = 0.25` and `failedStorageSpoilageFactor` cap at 2× | `src/farmbench/engine/infrastructure-assets.ts:1157,1172-1200` | source-verified |
| Spoilage factor is consumed by Night market shrink for stored lots | `src/farmbench/engine/market-system.ts:515-528` | source-verified |
| Registration posts cash −100,000c and structures +100,000c, so NAV is unchanged at registration | `src/farmbench/tools/registry/infrastructure.ts:144-168`; `scoring.ts:584-590` | source-verified |

## Trace

- **Public tool/action:** no NAV tool; NAV is computed by scoring.
- **Registration/availability predicate:** n/a.
- **Handler:** `infrastructureAssetNavValueCents`.
- **Engine mutation:** none (read-only from persisted asset state).
- **Scheduler/Night caller:** scoring at run outcome; spoilage at Night.
- **Persisted state/invariants:** asset condition/failure.
- **Observation/alert:** status tools.
- **Ledger/NAV settlement:** structures bucket includes the asset; forced basis applies structure haircuts.
- **Exact symbols:** `infrastructureAssetNavValueCents`, `failedStorageSpoilageFactor`, `FAILED_BIN_SPOILAGE_STEP`.
- **Evidence class:** source-verified.

## Notes

- A failed pump at condition 85 prices at `85,000 − 15,000 = 70,000`; repair restores it to 100,000. The write-down is applied once per NAV computation from persisted state, so there is no double post.
- The pump has no `state.structures` row, so it does not double count with the structures sum. Opening `grain_bin`/`silo` do have both a structure row and an asset row; that overlap is outside pump scope but is worth a separate review.
