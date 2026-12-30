# 06. Settlement

**Evidence class:** source-verified (no runtime probe).
**Probe parameters (not executed):** seed = run seed, `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

## Stage verdict

**Fully functional.** Loss-adjusted yield, grade ceilings, cracked-grain grade downgrade and dockage all land on the persisted lot, the ledger and NAV; every sale outlet prices the same persisted lot through `effectiveGradeForLot` and `settledLotPriceCents` rather than a caller attestation.

## Evidence matrix

| Gate | Evidence | Source | Class |
|---|---|---|---|
| Loss-adjusted yield | `applyHarvestCompletion` computes `harvestedYieldPerAcre` from `harvestedYield(biological, (1 - harvestLossPct/100) × shatterFactor)`, then the lot quantity multiplies `quality.quantityFactor`, `(1 - stoneDockage)`, `combineQuantityFactor`, `exposureQuantityFactor`, minus dry-bean shatter | `src/farmbench/engine/crop-completion-harvest.ts:900-940`, `:1485-1510` | source-verified |
| Moisture / delay loss | `moistureCoupledHarvestLossPct` is applied via `harvestLossPct` and the calibrated `harvestShatterFactor`; branch disabled for produce and null moisture | `src/farmbench/engine/crop-completion-harvest.ts:880-905` | source-verified |
| Test weight & grade | `harvestTestWeightLbPerBu` gives realized test weight; `worstGrade([crackedDowngrade, maltingGrade, combinedGrade, sproutGrade, quality.grade, harvestGradeForCrop])` sets `grade`; `crackedGrainPct > 0.08` forces `sample` | `src/farmbench/engine/crop-completion-harvest.ts:1440-1560` | source-verified |
| Cracked-grain + dockage report | `harvestReport` carries `rotorLossPct`, `crackedGrainPct`, `dockageCentsPerBu`; a `COMBINE_SETTINGS_LOSS` notice is emitted | `src/farmbench/engine/crop-completion-harvest.ts:1560-1575`, `:1830-1850` | source-verified |
| Lot value | `valueCentsPerUnit = max(0, round(base × settledValueFactor) - dockageCentsPerUnit)`; `harvestToInventory` multiplies `quantity × price`, and `headerMismatch` also cuts quantity 18% and docks 5%/bu | `src/farmbench/engine/crop-completion-harvest.ts:1545-1555`; `src/farmbench/engine/harvest.ts:828-965` | source-verified |
| Fuel / wear / repairs | Scheduler posts fuel and wear per tick; harvest completion posts rock (25,000¢) and repair debits / cash credits; repair_machine and shop bits post via once-keyed ledger guards; maintenance debits repairs/cash at Night | `src/farmbench/engine/scheduler/index.ts` (`createSchedulerSystem`), `src/farmbench/engine/crop-completion-harvest.ts:630-665`, `src/farmbench/engine/machinery-system.ts:2895-2930` | source-verified |
| NAV | `computeNav` values inventory at persisted `valueCents` on the holding basis and applies `FORCED_LIQUIDATION_HAIRCUTS` on the liquidation basis; machinery condition drives resale/NAV | `src/farmbench/engine/scoring.ts:1141`, `:1163` | source-verified |
| Sale outlet parity | Spot, elevator settle, direct/contract, specialty and lease paths all price the persisted lot through `settledLotPriceCents` (which reads `effectiveGradeForLot`); the outlet count includes `markets.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `markets-specialty.ts`, plus flower/lease/animal paths | `src/farmbench/engine/market-sale-paths.ts`; `src/farmbench/tools/registry/markets.ts:1267`, `logistics.ts:1886`, `market-channels.ts:1305`, `markets-specialty.ts:1395` | source-verified |
| Caller economics blocked | Sale handlers ignore caller price/grade/premium args (echoed in `ignoredArgs`); `validateToolArgs` rejects/echoes attestation keys, and settlement reads persisted lot quality | `src/farmbench/runner/tool-validation.ts:70-140`; `src/farmbench/tools/registry/logistics.ts:1886-1945` | source-verified |
| Harvest summary durability | `upsertHarvestSummary` persists one row per field/crop-year; `assertHarvestSummaryState` (called from `assertStateInvariants`) rejects duplicate keys, bad years, negative values and non-reconciling `netCents` | `src/farmbench/engine/harvest-summary.ts`; `src/farmbench/engine/state/invariants.ts:256` | source-verified |
| Unique IDs | Work-order ids come from a persisted high-water sequence (`allocateWorkOrderId`); harvest lot id derives from the order id (`L-<order.id>`), zoned from field/zone/crop/year; the combine loss stamp prevents re-minting | `src/farmbench/engine/scheduler/work-orders.ts`; `src/farmbench/tools/registry-work-order-harvest.ts`; `src/farmbench/engine/crop-zones.ts:1478` | source-verified |

## Trace

1. `applyCropWorkOrderCompletion` → `applyHarvestCompletion` (or `settleZonedHarvest` per zone).
2. Biological yield × (1 − moisture/delay/shatter) → quantity × `combineQuantityFactor` → `harvestToInventory` (header mismatch applied there) → inventory lot with grade, moisture, test weight, `valueCents`, `combineLossApplied`.
3. Ledger: fuel/wear per tick; rock and repair postings; harvest cost terms folded into `harvestSummary.costCents`.
4. NAV: inventory at `valueCents`, machinery at condition-scaled resale; forced liquidation haircuts.
5. Sale: every outlet re-reads the lot grade (`effectiveGradeForLot`) and price (`settledLotPriceCents`), so cracked-grain `sample` grade and header/rock-degraded lots cannot be sold at a clean price.
6. Invariants: `assertStateInvariants` validates inventory uniqueness, harvest summaries and ledger balances each tick.

## Status

- Exposed: yes
- Reachable: yes
- Executed: yes
- Effective: yes (quantity, grade, dockage and cost all reach persisted truth)
- Observable: yes (harvestReport, notices, lot fields)
- Settled / durable: yes (lot + summary + ledger; invariants)
- **Outcome:** fully functional.
