# Stage 9 - Interaction with fields, herds, machines and staff

**Gate (Effective):** the contract touches only apiary and field state - colonies are seamed onto the target field, pollination-sensitive crop yield responds, and no work order, machine or staff capacity is bound. Spraying a blooming field beside rented hives is checked, apiary quality gates do not conflict with the rental, and no hidden state blocks a correct accept.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Only apiary/field state is touched | Accept writes `apiaryContracts`, `apiarySeams`, `ledger`, `finance.cashCents` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:552-568`); it creates no work order, machine booking or worker task | source-verified |
| No machine/staff capacity is bound | `accept_contract` is not in `DIRECT_CHARGE_CHORE_ACTIONS` (`src/farmbench/tools/livestock/registry-livestock-bees.ts:45-56`) and posts no labour ledger account (`registry-apiary-contracts.ts:520-540`) | source-verified |
| Colonies are bound to the field | Seam upsert per colony (`registry-apiary-contracts.ts:505-519`); field-side credit (`src/farmbench/engine/bees.ts:803-829`) | source-verified |
| Pollination-sensitive yield responds | Flowering-tick `dailyQuality.pollinationFactor` (`src/farmbench/engine/agronomy.ts:1401-1412`, `:2054`) and harvest valuation factor (`src/farmbench/engine/crop-completion-harvest.ts:1323-1329`) | source-verified |
| Spray/bloom bee hazard is checked | `harvestBeeHazardFactor` applies `beeHazardYieldFactor` (0.88) when an insecticide was completed at flowering while colonies forage (`src/farmbench/engine/crop-completion-harvest.ts:255-282`; `src/farmbench/engine/crop-quality.ts:2078-2084`) | source-verified |
| Contract-side spray evidence is state-derived | `contractBloomSpray` reads persisted spray work orders in the contract year/day window (`src/farmbench/engine/apiary-gates.ts:145-181`) and the 25% fee dock follows `beekeeperFallout` (`src/farmbench/engine/apiary-quality.ts:1061-1078`; `src/farmbench/engine/bees.ts:1748-1765`) | source-verified |
| Spray evidence is insecticide- and bloom-specific | It is not: any `spray_field` order (herbicide, fungicide) in the window counts, an active order uses `createdTick`, and the only bloom test is whether the field is flowering on settlement day (`apiary-gates.ts:159-177`; `src/farmbench/engine/bees.ts:1752-1757`) | source-verified |
| Coordination path exists | `manage_sprayer action=notify` records a pollinator notice (`src/farmbench/tools/registry/sprayer-hygiene.ts:139-166`; `src/farmbench/engine/sprayer-hygiene.ts:770-801`), read by `pollinatorNoticeActive` (`:863-879`) | source-verified |
| Apiary gates do not conflict | Reserved colonies are excluded from sale/split; later moves need a stand plan (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:120-151`) | source-verified |
| No hidden state blocks a correct accept | Offers are recomputed at accept; stale windows return `STALE_OFFER` with a fresh id (`registry-apiary-contracts.ts:351-398`). Hidden constraints remain: cash must cover a deposit that is actually paid *to* the farm (`:470-480`), and reserved colonies from another year do not reduce capacity (`:428-435`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=accept_contract`; `manage_sprayer action=notify`; `plan_move`/`place` for later seam changes.
- **Registration and availability predicate:** `manage_bees` `M/A/E`; apiary tick every phase.
- **Handler:** `manageApiaryContracts`, `manageBeesPlace`/`planHiveMove`, `notifyPollinators`.
- **Engine mutation:** seams, contract, ledger, cash; agronomy quality and harvest value; no scheduler mutation.
- **Scheduler/Night caller:** apiary tick (`src/farmbench/engine/bees.ts:1051-2048`); agronomy runs first in canonical order (`src/farmbench/engine/tick.ts:26-43`).
- **Persisted state and invariants:** `apiarySeams`, `apiaryContracts`, `sprayerHygiene.notices`; `assertApiarySeams`, `assertApiaryContracts`.
- **Observation/alert:** drift geometry and siting hazard read the apiary neighbour (`src/farmbench/engine/observe-views.ts:4340-4370`); bee-hazard alert on bloom insecticide (`src/farmbench/engine/observe-alerts.ts:1588-1607`); contract fee-dock evidence after settlement.
- **Ledger/NAV settlement:** contract fee (see stage 10); crop value through harvest.
- **Exact source symbols:** `contractBloomSpray`, `beekeeperFallout`, `beeHazardYieldFactor`, `harvestBeeHazardFactor`, `pollinatorNoticeActive`, `requireStandPlan`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The contract cleanly touches only apiary, field and ledger state - no machine, worker or work order is consumed - and it does reach the same pollination factor the crop settlement uses. The spray check is only partly sound: the harvest-side `beeHazardYieldFactor` is insecticide/bloom-aware, but the contract-side evidence treats any spray in the window as a breach regardless of product, actual bloom at application, or progress (BEE-M5). No hidden gate blocks a correct accept beyond the contradictory cash check on an inflow (BEE-C1).
