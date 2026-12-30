# 13. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day canola year through seed, N (80 lb/ac, no legume credit), P/K, lime, crop protection, 7 L/ha planting, hired hive, fuel, drying, freight, insurance and custom work, then through graded 1,050¢/bu sale, receivables, inventory and NAV; second-season rotation durability; guard paths.

## Run identity

Seed `1`, ruleset `standard`, opening `buildStartingState` (40-acre `F-001`), 365 days; second season to year 1. **No runtime probe was run**, so the numeric reconciliation is not performed and cannot be claimed.

## Evidence matrix

| Gate | Public tool / action | Registration / availability | Handler → engine | Persisted state / observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Input cost chain | `plant_field`, `fertilise_field`, `spray_field`, `manage_bees` | phase-gated | seed/fuel/fert/spray/hive charges through ledger on completion/bookings | `ledger`, `finance.cashCents` | ledger entries | source-verified |
| 80 lb/ac N, no credit | `fertilise_field` / `get_nutrient_status` | `M/A/E` | `fertilizerNutrientApplication`; no canola legume credit (`rotationQualityCreditEligibleSuccessor=false`) | `field.soil` pools; `field.fieldHistory` | input debit + yield | source-verified |
| 7 L/ha planting | `plant_field` | `*` | catalog seed rate 5.5 lb/ac (FS25 7 L/ha provenance-only) | order/stand | fuel/seed cost | source-verified |
| Hive boost vs cost | `manage_bees` | bee tool | `bees.ts#pollinationFactor` ±7.5% at 0.5 hives/ac | apiary contract; pollination factor | yield vs hive fee | source-verified (mechanism only) |
| Harvest/sale | `harvest_field`, `sell_spot`/`settle_specialty_contract` | `*` / `E` | `harvestToInventory`; `settledLotPriceCents` (1,050¢/bu) | lot, `finance`, `ledger` | cash/receivable | source-verified |
| NAV/scoring | `scoreFarmRun` | end of run | `scoring.ts#scoreFarmRun`; `growingCropValueCents`; inventory NAV | score card | opening/terminal NAV | source-verified |
| Invariants | `tick.ts#runTick` | each tick | `state/invariants.ts#assertStateInvariants` | state | crash-free guard | source-verified |
| Second season | `runTick` year boundary | automatic | `field.fieldHistory` (4 seasons), `ROTATION_INTERVAL_YEARS.canola=2`, `rotationPathogenPressure` | history persisted; `unharvested` markers only pumpkin/dry_bean | repeat penalty | source-verified (marker gap CAN-A02) |
| Guard paths | planting/harvest/storage/sale | gated | frozen/untrafficable refusal, broken combine (`outOfService`), 13% gate, `binEntryAllowed` | refusals/notices | no unsafe completion | source-verified (mechanism) |

## Source arithmetic bounds (not a runtime result)

- Planted population: 5.5 lb/ac × 110,000 seeds/lb = 605,000 seeds/ac; associated final stand 0.65 → 393,250 plants/ac.
- Realised yield ceiling: catalog 60 bu/ac × 0.65 stand × soil/fitness/pollination/shatter/quality factors, always ≤ 39 bu/ac before stress unless the catalog ceiling multiplier is applied at the yield-potential layer (it is, so the realised ceiling is bounded by 60 × 0.65 = 39 bu/ac before stress).
- Hive pollination: ±0.15 × 0.5 = ±7.5% of yield.
- Canola shatter: 0–25% quantity and a US No. 2 ceiling at ≥20%.
- Drying: output = qty × (100 − moisture)/(100 − target), dry-matter conserving.
- Canola price: 1,050¢/bu spot; specialty premium +120¢/bu only with persisted identity gates.

## Technical vs economic

- **Technical support:** partially functional. The full canola chain is present in source, with one High and four Medium gaps (see findings) and five Low drifts.
- **Economic viability:** **not verifiable**. No fixed-seed 365-day run was executed; committed reference profitability or one seed would not establish canola profitability in any case.

## Verdict

**Not verifiable (economic) / partially functional (technical, source-only).** No runtime probe was run.
