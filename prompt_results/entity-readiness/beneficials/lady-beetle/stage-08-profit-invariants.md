# Stage 8 - Profit, invariants and repeatability

**Verdict: Not verifiable as a run.** The record-level invariants are source-verified to hold; the fixed-seed year and second season were not executed (no probe authorized). The economic bound below is source-derived arithmetic, not a run result.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Release records pass `assertStateInvariants` | `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState` lines 465-513 checks active cap, unique non-empty ids, known beneficial ids, `untilDay >= releasedDay` and `untilDay <= 365`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` line 141 calls it; `src/farmbench/engine/tick.ts#runTick` line 117 runs it after systems | source-verified |
| A zero-quantity beneficial lot passes the lot invariant | lines 2319-2325 reject only negative quantity | source-verified |
| Cash and inventory post once per release | balanced entry in `releaseBeneficials` lines 185-197; lot consumed once lines 198, 219-229 | source-verified |
| No NAV asset is created by a release | ledger debits `crop_protection`; nothing is added to inventory unless a lot already existed | source-verified |
| Consumed lot keeps its NAV value | `computeNav` sums `lot.valueCents` for every lot (`src/farmbench/engine/scoring.ts` lines 771-773) | source-verified |
| Second season is not cap-locked | active-only cap; `isActiveBeneficialRelease` requires the current year | source-verified |
| Fixed-seed 365-day run reaches terminal state | not run | - |
| Release vs spray profitability | not run | - |

## Trace

- **Tool/schema:** `release_beneficials`; harvest/sale tools for the downstream value.
- **Registration/availability predicate:** phase `M/A/E`.
- **Handler:** release handler; harvest completion `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`.
- **Engine mutation:** field releases, ledger, inventory; stand quality and yield.
- **Scheduler/Night caller:** agronomy tick folds Night quality; `runTick` invariant gate.
- **Persisted state/invariants:** `BeneficialRelease`, `cropStand.cumulativeQuality`, `biologicalYieldPerAcre`, harvested lot.
- **Observation:** scouting/field observation; expiry alert.
- **Ledger/NAV settlement:** cash at release; harvested lot value at harvest; growing-crop NAV via `crop-valuation.ts#growingCropValueCents`.
- **Exact source symbol:** `releaseBeneficials`, `assertCropAnimalCareState`, `fieldPestQuality`, `seasonQualityIndex`, `dailyQualityProduct`, `CROP_STRESS_WEIGHTS`.
- **Evidence class:** source-verified structure; economic numbers source-derived with stated assumptions.

## Source-derived economics (seed `'1'`, `realism_v1`, standard opening, 365-day horizon; not executed)

Catalog inputs: soybean ceiling 70 bu/ac, base price 1,150¢/bu (`src/farmbench/catalog/data/crops/soybean.json`); soybean pest sensitivity weight 0.22 (`phenology.ts#CROP_STRESS_WEIGHTS`); aphid loss band 0.2 (`PEST_PROFILES.soybean_aphid`); lady beetle fee 1,800¢/ac and efficacy 0.35.

- Quality gap ceiling: `pestQualityFloor` = 1 - maxYieldLoss; for soybean profiles the floor is 0.7 (waterhemp/spider mite) to 0.8 (aphid), 0.25 lower in an outbreak. A lady beetle closes at most 35% of that gap: <= 0.105 quality points normally, <= 0.1925 in an outbreak.
- Exact quality channel: `seasonQualityIndex` is a weighted geometric mean of the daily channel means, so changing only pest quality for `k` of `N` days multiplies `cumulativeQuality` by `exp(0.22 * (k/N) * ln(p'/p))`. With `p = 0.7`, `p' = 0.805`, `k = 30`, `N = 130`: x1.0071 (+0.71% yield). At the 70 bu/ac ceiling that is ~572¢/acre, i.e. ~32% of one 1,800¢/acre release.
- Break-even: 1,800 / 80,500 = 2.24% yield. With the maximum normal gap that needs the release to cover most of a stand shorter than ~42 days; with an outbreak it is reachable on a ~90-day stand.
- The only larger channel is `growthSufficiency = min(channels)` (`phenology.ts` lines 1013-1024). If pest quality is the binding minimum, each daily yield increment scales by up to `0.805/0.7 = 1.15` while active - potentially ~3.5% season yield for a 30-day window in a 130-day stand, which would repay the fee. Whether pest quality actually binds is seed- and stage-dependent and was not probed.
- Six back-to-back releases cost 10,800¢/acre and do not stack suppression (strongest active only), so they can only pay by extending coverage.

**Economic result: not established.** The harvest-quality channel alone does not repay the fee at published prices; profitability depends on the growth-sufficiency channel and on the target being active, neither of which is proven. No generic reference profitability is used.

## Findings

- **BEN-M4 (Medium):** no paired fixed-seed evidence that the release raises harvested quality/yield; the source-derived quality-channel bound is below the fee.
- **BEN-H1 (High):** NAV overstatement from consumed lots and the release block.
- **BEN-L7 (Low):** second-cycle history is pruned.
