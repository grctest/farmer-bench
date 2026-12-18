# Stage 7 - Service quality and gates

**Gate (Effective):** rented colonies actually land on the contracted field through apiary seams, the pollination-sensitive hive requirements hold (pumpkin 1 hive/acre; canola/sunflower/potato/alfalfa 0.5; soybean 0.25), hives stop contributing on-farm when rented so a second use is impossible, and a hive shortfall reduces pollination instead of silently succeeding.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Colonies land on the contracted field | Seams are written at acceptance for field offers (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:505-519`) and credited by `rentedHivesForField` only when the seam field matches (`src/farmbench/engine/bees.ts:803-829`) | source-verified |
| Hive-per-acre requirements | `CROP_POLLINATION`: pumpkin `1`, canola `0.5`, sunflower `0.5`, soybean `0.25`, alfalfa `0.5`, dry bean `0.5`, sugar beet `0.25` (`src/farmbench/engine/bees.ts:617-639`); `requiredHivesPerAcre` reads it (`:641-644`) | source-verified |
| Potato requirement | No `potato` entry, so `requiredHivesPerAcre('potato') = 0` and `pollinationSensitivity('potato') = 0`; the catalog row also has `pollination_effect: null`. The prompt's documented 0.5 hive/acre for potato is not implemented (`src/farmbench/engine/bees.ts:618-639`; `src/farmbench/catalog/data/crops/potato.json:71`) | source-verified |
| Rented hives leave the on-farm pool in-window | `effectiveHives(state.apiary, rentedColonyIds)` excludes every colony in an active contract (`src/farmbench/engine/agronomy.ts:1286-1291`; `src/farmbench/engine/bees.ts:780-795`) | source-verified |
| Second use is blocked in-window | Reserved colonies cannot be sold, disposed or split (`src/farmbench/engine/bees.ts:2085-2091`, `:2149-2156`; `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:993-1001`) and produce no honey (`src/farmbench/engine/bees.ts:1291-1304`) | source-verified |
| Shortfall reduces pollination | `pollinationFactor` scales with `coverage = min(1, effectiveHives/(acres*required))` (`src/farmbench/engine/bees.ts:703-712`); the contract also records `coverageShortfall` and multiplies `feeFactor` by `coverage = fulfilled/requiredHives` (`registry-apiary-contracts.ts:496-501`; `src/farmbench/engine/bees.ts:1776-1787`) | source-verified |
| Hive effectiveness weights | `effectiveHives` and `rentedHivesForField` use `healthPct/100 * placementFactor` only; population is checked only for `> 0` (`src/farmbench/engine/bees.ts:785-794`, `:818-827`). `pollinationContribution` (health x population, `:441-444`) has no production caller | source-verified |
| Harvest gate uses the same authority | `harvestPollinationValueFactor` combines on-farm and field-rented hives at harvest (`src/farmbench/engine/crop-completion-harvest.ts:217-249`); after the contract window closes, `activePollinationContractColonyIds` is empty, so the formerly rented colonies rejoin the farm-wide pool for every field's harvest valuation | source-verified |
| Spray/bee hazard is checked | `beeHazardYieldFactor` returns 0.88 for a bloom insecticide with foraging colonies (`src/farmbench/engine/crop-quality.ts:2078-2084`; `src/farmbench/engine/crop-completion-harvest.ts:255-282`); contract fee docks 25% on a recorded bloom-spray breach (`src/farmbench/engine/apiary-quality.ts:1061-1078`) | source-verified |
| Apiary gates interact with the rental | Reserved colonies need a stand plan for later moves (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:120-151`); split/place/harvest gates are applied as described above | source-verified |
| Settlement requires end-day flowering | `deliveredColonyIds` refuses unless the stand is flowering *on* `endDay` (`src/farmbench/engine/bees.ts:1712-1736`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=accept_contract`; apiary upkeep `plan_move`/`place`; `harvest`.
- **Registration and availability predicate:** `manage_bees`, `M/A/E`; apiary tick every phase (`src/farmbench/engine/tick.ts:26-43`).
- **Handler:** `manageApiaryContracts`; `manageBeesPlace`/`planHiveMove` (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:158-249`).
- **Engine mutation:** seams, contract coverage fields; colony honey suppression; agronomy daily-quality `pollinationFactor` (`src/farmbench/engine/agronomy.ts:1401-1412`, `:2054`); harvest valuation (`src/farmbench/engine/crop-completion-harvest.ts:1323-1329`).
- **Scheduler/Night caller:** apiary tick (`src/farmbench/engine/bees.ts:1051-2048`); no work order is bound by the contract.
- **Persisted state and invariants:** `apiarySeams`, contract colony ids/required hives/coverage shortfall; `assertApiarySeams` and `assertApiaryContracts`.
- **Observation/alert:** field status publishes `pollination` factor, `hivesEffective`, `hivesRequired` (per-acre), `pollinationDeficit` and `manage_bees` enabling hint (`src/farmbench/tools/registry/observability.ts:765-829`); apiary alerts cover colony health/water/feed, not contract coverage.
- **Ledger/NAV settlement:** apiary asset value and contract fee.
- **Exact source symbols:** `CROP_POLLINATION`, `requiredHivesPerAcre`, `pollinationSensitivity`, `pollinationFactor`, `effectiveHives`, `rentedHivesForField`, `beeHazardYieldFactor`, `beekeeperFallout`, `splitGate`, `requireStandPlan`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** A field contract genuinely seames colonies onto the target field, removes them from the on-farm pool, and lets the per-acre coverage reduce both the pollination factor and the fee. The coverage model has four defects: hive credit ignores population (BEE-M10); potato has no published requirement at all (BEE-L5); settlement demands end-day flowering, which is the 70% GDD boundary (BEE-H1); and after the window the same colonies count for every field's harvest pollination (BEE-M12). The field-status readout also compares total hives against a per-acre requirement (BEE-M9).
