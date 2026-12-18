# Gate 4 — Propagating

**Verdict: Partial.** Within the farm, soybean failure reaches real coupled entities (the next crop's rotation memory and N pool, shared bins, shared machines, the apiary, buyer standing and the ledger/NAV). Off-farm spread is explicitly out of scope by policy, and one propagation path is defective (F1).

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | Any failed/neglected soybean season, plus the next season's `plant_field`, `store_grain`, `spray_field`, `manage_bees`, `sell_spot`. |
| Registration and availability predicate | Same registry; the apiary path needs colonies, the storage path needs structures, the machine path needs a delivered sprayer. |
| Handler | `crop-completion.ts#applyPlantCompletion` (unharvested carryover, rotation fitness), `agronomy.ts` (rotation quality), `application-constraints.ts` (shared-machine resistance), `market-system.ts` (bin co-storage), `bees.ts` (hive health/drift), `marketing-contracts.ts`/`community.ts` (buyer standing). |
| Engine mutation | `unharvestedCarryoverFitnessFactor` into planting fitness; `refinedRotationQualityFactor` into daily management quality; `crossFieldResistanceUplift` into the next field's spray resistance; `binMixingSpoilageShare` and `coStoredMycotoxinRisk` across lots in one bin; colony health and honey value from drift/siting. |
| Scheduler/Night caller | `runTick` system order: agronomy → livestock/apiary → markets; `market-system.ts#createMarketSystem`; `apiary` Night pass in `bees.ts`. |
| Persisted state | Next stand's `yieldPotentialPerAcre`/`cumulativeQuality`, `field.weedSeedbank`, `fieldHistory`, `coStoredMateRiskIndexes`, colony `healthPct`/honey lot value, counterparty standing. |
| Observation/alert | Rotation readiness in `get_field_status`, resistance readout, apiary quality, buyer standing. |
| Recovery action | Rotate to a non-host, clean the sprayer, isolate the wet lot (`CO_STORAGE_ISOLATION_COST_CENTS` 500), appeal standing. |
| Buyer/disposal gate | A blacklisted buyer is refused structurally (`buyer-standing.ts#buyerStandingBlock`, `BUYER_SUSPENDED`). |
| Ledger/NAV settlement | Successor yield, N-credit soil value, lot write-downs and standing all reach `computeNav`. |
| Exact source symbol | `field-history.ts#unharvestedCarryoverFitnessFactor`; `crop-quality.ts#refinedRotationQualityFactor`, `#rotationPathogenPressure`; `application-constraints.ts#crossFieldResistanceUplift`; `drying.ts#coStoredMycotoxinRisk`; `storage-logistics.ts#binMixingSpoilageShare`; `bees.ts` drift/siting path; `buyer-standing.ts#getBuyerStanding`. |
| Evidence class | source-verified. |

**Why partial.** The documented policy `infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`/`#offFarmSpreadPolicy` says neighbours hold standing rather than lots and water bodies carry no quality stamp, so cross-farm spread is deliberately not modelled. The one within-farm rotation path that should punish an abandoned soybean season cannot fire for a stand cleared without a harvest, because no history row is written and soybean is not in the marker table (F1) — so propagation through rotation memory is absent exactly for the abandonment this prompt audits. Bin, machine, apiary and standing propagation are wired.
