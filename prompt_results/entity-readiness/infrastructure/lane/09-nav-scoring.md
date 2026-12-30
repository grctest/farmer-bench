# 09 — NAV, write-down and scoring

## Scope

Verify `computeNav` / `computeDetailedNav` carry the single-authority infrastructure NAV (`infrastructureAssetNavValueCents`), that the failed-asset write-down is applied once and restored on repair, that storm damage feeds the same write-down, and that `FAILED_BIN_SPOILAGE_STEP` reaches the sale side.

## Evidence matrix

| Gate | Source | Formula / behaviour | Status | Evidence |
|---|---|---|---|---|
| NAV basis | `src/farmbench/engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents` | `round(basis × condition/100) − (failed ? repairCostCents : 0)`, basis = `registrationCostCents ?? infrastructureRegistrationCostCents(kind)` | **pass** | source-verified |
| Lane basis | `infrastructureRegistrationCostCents('lane') = 100_000` | register records cost; failed lane at condition 85 → `85_000 − 15_000 = 70_000` | **pass** | source-verified |
| NAV totals | `scoring.ts#rawNavSums` line ~877 | added once into the `structures` bucket via `unlinkedInfrastructureAssetNavCents` (linked bin/cooler assets excluded to avoid double count); `infrastructureAssetNavCents` reported separately outside the sums | **pass** | source-verified |
| Partial / forced NAV | `scoring.ts` `NAV_BUCKET_BASES` + `computeDetailedNav` | both bases include the structures bucket | **pass** | source-verified |
| Storm write-down | `applyStructureWeatherDamage` lowers `conditionPct` → NAV reprices on next `computeNav` | single authority (no separate NAV write) | **pass** | source-verified |
| Repair restore | `repairInfrastructureAsset` sets condition 100 and `failed:false` | NAV returns to 100,000 for 15,000 cash | **pass** | source-verified |
| `failedStorageSpoilageFactor` | `FAILED_BIN_SPOILAGE_STEP = 0.25`, cap 2 | consumed in `market-system.ts#nightShrink` (line 652), `crop-quality.ts` (line 1401), `registry/storage.ts` (line 2686), `observe-views-slices.ts` (line 375) | **pass** (not lane — bin/silo/cooler only, correct) | source-verified |
| `infrastructureAssetNavCents` helper | `infrastructure-service.ts` line 356 delegates to the nav helper | single pricer | **pass** | source-verified |

## Trace

1. Registration debits `cash` and credits `structures` for 100,000c and records `registrationCostCents` on the asset; the asset is unlinked (no structure carries `infrastructureAssetId`), so `rawNavSums` includes it in the `structures` NAV via `unlinkedInfrastructureAssetNavCents`.
2. Failure (inspection/Night) reduces `conditionPct` by 15 and sets `failed`, which lowers NAV from 100,000 to 70,000 (85% of basis minus the 15,000 repair write-down) — one condition write and one failure write-down.
3. `repairInfrastructureAsset` restores condition to 100, clears `failed`, charges 15,000c cash → NAV returns to 100,000.
4. Storm/flood damage lowers condition via `applyStructureWeatherDamage` / `applyFloodAssetExposure` → NAV follows the same `infrastructureAssetNavValueCents` pricer (no parallel write-down ledger).
5. `computeDetailedNav` and the reconciliation breakdown expose `infrastructureAssetNavCents` as an audit sub-bucket without double counting (already inside `structures`).
6. `failedStorageSpoilageFactor` and `FAILED_BIN_SPOILAGE_STEP` are correct but apply to linked bins/silos/flower coolers, not lanes; they do not create a lane spoilage path.

## Findings

- No NAV or scoring defect specific to lane.
- Architectural note: the source-derived NAV math is verified, but no fixed-seed run confirms an observed NAV move (**runtime-probed: none**).

## Verdict

- **Fully functional** at the source level.
- Evidence class: `source-verified`; `runtime-probed`: none.
