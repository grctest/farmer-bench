# Gate 1 — Triggerable and reachable

## Verdict

**Functional for colonies, honey and contracts; not reachable for paid pollination income and apiary fire/spill/breakdown.** Every starvation, mite, dearth, queen, drift, harvest, storage and contract action is reachable through public tools except the `rent-out` cash leg (F-01) and the fire/spill/breakdown failure classes (F-08).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_bees` (`src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`, order 82, phase `M/A/E`) dispatches `inspect, establish, place, reposition, split, feed, water, treat, requeen, harvest, extraction, storage, clean_storage, grade, forage_report, standing, plan_move, stand_upkeep, dispose_colony, sell_hive, contracts (offers, accept_contract, cancel_contract, inspect_contracts)`. `sell_product` (`src/farmbench/tools/registry/markets.ts`, order 52) is the honey outlet. Reads: `get_apiary_quality` (`foundation.ts` order 133), `get_bee_treatment_guard` (`tools/livestock/bees.ts` order 41), `get_food_safety_status`; recovery: `clear_honey_residue` (`food-safety-residue-lab.ts` order 458), `manage_sprayer action=notify` (spray coordination). |
| Registration / availability | `manage_bees` has no `prerequisite`/`available`, so it is admitted with an empty apiary (needed to `establish`). `sell_product` is in `LIVESTOCK_ONLY_TOOLS` with an apiary exemption at `src/farmbench/tools/registry.ts` gated on `hasDomain(state,'apiary')` (`state.apiary.length > 0`, `active-domains.ts`); an empty apiary with no livestock hides it again (F-14). |
| Handler | `manageBees` → `manageBeesCore` (`registry-livestock-bees.ts`); actions split across `registry-livestock-bees-actions.ts`, `registry-apiary-contracts.ts`, `registry-apiary-harvest.ts`, `registry-apiary-upkeep.ts`, `registry-livestock-bees-storage.ts`; honey sale → `sellLivestockProduct` (`registry-livestock-sales.ts`); `applyApiaryChore` counter via `withApiaryChoreCount`. |
| Engine mutation | `createApiarySystem` (`src/farmbench/engine/bees.ts`) → `updateColony`, `consumeColonyWater`, `settleApiaryWinterAndStorage`; exit → `disposeColony` / `sellHiveColony`; contracts → `reconcileApiaryContractsAfterColonyLoss`; gates → `allocateColonyId`, `splitGate`, `contractBloomSpray`. |
| Scheduler / Night caller | `createStandardSystems` (`systems.ts:264-266`) pushes `createApiarySystem(options.apiary)` whenever the apiary catalog is loaded; its `run` executes every tick and checks `context.completedClock.phase` for the Night-only branches (winter settlement, contract settlement, storage day). |
| Persisted state | `state.apiary[]` (`ColonyState` + `ApiaryState` seams), `state.apiarySeams[]`, `state.hiveMovePlans[]`, `state.apiaryContracts[]`, `extendedSystems.apiaryColonyHighWater`, inventory honey lots (`honey_extracted`), `state.notices`, `state.ledger`, `state.finance`. |
| Observation / alert | `get_apiary_quality` (`foundation.ts#apiaryQuality`), `manage_bees action=inspect` (`forageReadoutFor`), `apiaryAlerts` merged in `observe-views.ts`, `apiaryStorageAlerts` (`observe-alerts.ts`), `get_bee_treatment_guard`. |
| Recovery action | `feed` (sugar-syrup), `water` (2c/L), `treat` (mite-treatment), `requeen` (requeening), `split` (colony-split), `reposition`/`place` + `plan_move`, `clean_storage`, `harvest` (evening only), `clear_honey_residue`, `stand_upkeep`, `dispose_colony`/`sell_hive`. |
| Buyer / disposal gate | `apiarySaleBlocked`/`honeyTradeBlocked` (withdrawal + residue); `sellLivestockProduct` grade + `buyerChannelGate`; `neighbourSaleBlock` (`community.ts`); `disposeColony`/`sellHiveColony` refuse reserved contracts (and, for sale, zero population, withdrawal, distressed). |
| Ledger / NAV settlement | `postLedgerEntry`/`postOnceKeyedLedgerEntry` (once-key short-circuit inside `postLedgerEntry`); ledger `apiary` asset account; `computeNav` sums `state.apiary[].valueCents` and adds the `honeyGradeCents` book adjustment (`scoring.ts`). |
| Exact source symbols | `apiary.ts#apiaryToolEntries`; `registry-livestock-bees.ts#manageBees`, `#forageReadoutFor`; `bees.ts#createApiarySystem`, `#updateColony`, `#disposeColony`, `#sellHiveColony`, `#apiaryAlerts`; `apiary-gates.ts#allocateColonyId`, `#splitGate`, `#contractBloomSpray`; `apiary-quality.ts#assessHiveSiting`, `#harvestCapacity`, `#buyerChannelGate`; `registry-apiary-contracts.ts#manageApiaryContracts`; `registry-apiary-harvest.ts#harvestApiaryHoney`; `food-safety.ts#apiarySaleBlocked`. |
| Evidence class | `source-verified`; catalog facts `committed-artifact`. No runtime probe. |

## Reachability notes

- `establish`, `feed`, `water`, `treat`, `requeen`, `split`, `place`, `reposition`, `harvest`, `storage`, `clean_storage`, `grade`, `standing`, `dispose_colony` and `sell_hive` all map to live handler functions in `manageBeesCore`.
- `pollinationOffers` builds offers only from `state.fields`; `accept_contract` requires `bindingFieldId` be a farm field (`UNKNOWN_FIELD` otherwise) and `pollinationContractIsInternal` is then always true → `direction:'internal'`, `feeDepositCents 0`, `nightPayableCents 0` (F-01).
- `manage_bees` has no fire/spill/equipment-repair action; `ventilate_storage` aliases `clean_storage` (smoke taint only) (F-08).
- Therefore the fire, spill and breakdown triggers cannot be reached through any public tool (recorded explicitly as not implemented).
