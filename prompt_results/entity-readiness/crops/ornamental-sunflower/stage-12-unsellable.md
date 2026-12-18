# Stage 12 — Unsellable and failed output

Evidence class: **source-verified** (no runtime probe). Gates E/R/X/F/O/S/P.

## Gate summary

| Gate | Result | Note |
|---|---|---|
| Exposed | pass | cull channel, disposal, forced-sale path, insurance/replant paths |
| Reachable | pass | cull/disposal reachable with explicit enabling tools |
| Executed | pass | refusal gates run before cash; disposal removes lot and posts cost |
| Effective | pass | cull earns -60% channel or paid disposal; no cash mint |
| Observable/recoverable | pass | refusal codes name the blocking check and next tool |
| Settled/durable | pass | losses posting, settlement key once-only, inventory removal persist |
| Repeatable/economical | pass (static) | replant and second-season paths rebind resources |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Cull-only florist channel | `markets.json#flower_cull` (accepted_grades `[cull]`, -60%, 900 bunch/day); `market-channels.ts#channelAcceptsGrade`/`#isCullChannel` | source-verified |
| Paid disposal, no mint | `flower-enterprise.ts#disposeFlowerLot`, `#FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH=25`; posts `losses`/`cash` and consumes lot | source-verified |
| Forced-sale disposal of refused lot | `market-channels.ts#disposeRefusedLotForForcedSale` (cull flowers → `disposeFlowerLot`) | source-verified |
| Mass-path refusal | `flower-enterprise.ts#flowerLotMassPathRefusal` → `FLOWER_BUNCH_ONLY_CODE`; `market-sale-paths.ts#bushelOnlyLotBlock` | source-verified |
| Sale-grade floor to cull | `flower-quality.ts#persistedFlowerSaleGrade` (stamped grade → snapshot → cull); `qualityAdjustedPriceCents` with cull 0.65 | source-verified |
| No double sale | `settleFloristDemand` once-key `yearIndex:cropId:day` → `ALREADY_SETTLED`; `marketSalePaths.directSalesCounterKey` | source-verified |
| Phantom-inventory guard | `crop-completion.ts#applyFlowerHarvestCompletion` refuses/queues before `harvestToInventory`; `assertStateInvariants` validates lots/cut ledger | source-verified |
| Contract fallback | `timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR=0.8`, `#CONTRACT_DISCOUNTED_CROPS` (flowers not in set → no artificial no-sale gate) | source-verified |

## Complete trace

- **Public tool/action + schema:** `sell_direct channel=flower_cull`, `manage_storage action=hold_flowers`, `dispose` action, `activate_work_order` (replant), insurance/prevented-planting tools.
- **Registration & availability:** disposal/cull paths registered; refusal returns `QUALITY_REFUSED`/`UNACCEPTED_GRADE` with `enablingTool: sell_direct`.
- **Handler:** `settleFloristDemand` refuses non-saleable lots (`QUALITY_REFUSED`, no mutation); `disposeFlowerLot` posts a costed loss and consumes inventory; `disposeRefusedLotForForcedSale` routes cull to disposal.
- **Engine mutation:** inventory removal, `losses`/`cash` posting, settlement queue, work-order queue for failed stands.
- **Scheduler/Night caller:** Night notices for expiry/settlement; kill gates can fail a stand (hail/frost/drown/heat) which is then replantable.
- **Persisted state & invariants:** `assertStateInvariants` (lot ids, cut ledger, inventory/ledger consistency), once-key settlements.
- **Observation/alert:** `get_inventory`, cull tray (`src/_astro/src/game/flower-cull-tray.ts#flowerSaleGate`), notices and refusal codes.
- **Ledger/NAV settlement:** only posted disposal cost and (for low non-cull grades) a real sale; no phantom cash or inventory.
- **Exact source symbols:** `flower-enterprise.ts#settleFloristDemand`, `#disposeFlowerLot`, `#flowerLotMassPathRefusal`; `flower-quality.ts#persistedFlowerSaleGrade`; `market-channels.ts#disposeRefusedLotForForcedSale`.

## Findings

None at this stage. A pollination-failed crop produces fewer bunches and a lower grade from stand quality — no phantom premium lot. (The degree of grade response is OS-02, tracked at stage 4/10.)

**Stage verdict: fully functional** (fail-closed refusal and costed disposal are live).
