# Stage 6 — Hazards

Persona question: with `moldRisk`, `minerals` and `set_mineral_deficiencies`, do contaminated feed, mineral correction, copper toxicity, treatment records and withdrawal work, and does every live-animal and product sale outlet apply the authoritative gate before cash/receivables post?

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=feed` accepts `moldRisk`; `manage_livestock action=minerals`, `manage_feed_safety`, `set_mineral_deficiencies` advertised (livestock.ts L97; `lat.md/tool-catalog.md` w3-read-tools `assess_mineral_status`/`assess_copper_risk`). |
| Reachable | Pass | source-verified | feed handler sourced from persisted lot assay (`feedSafetyAssay(lot)`) plus caller `moldRisk`, worst-of wins (registry-livestock.ts L697-713). |
| Executed | Pass | source-verified | `assessFeedHazard` (`livestock-ration.ts#assessFeedHazard` L375), `feedHazardHealthFactor` (`livestock-health.ts#feedHazardHealthFactor`), `feedHazardTrigger` (`livestock-depth.ts#feedHazardTrigger`), copper helpers (`livestock-nutrition.ts`), `livestockSaleGate` (`livestock-sale-gate.ts#livestockSaleGate` L471). |
| Effective | Pass | source-verified | Moldy feed cuts health and forces dairy milk dump (`registry-livestock.ts L953-961`); copper assessment posts a treatment + vet ledger and persists `copperDoseStamps` + withdrawal (L746-793, L945-952). `applyCopperPoisoning` returns herd with treatment/withdrawal (`livestock-nutrition.ts#applyCopperPoisoning` L781, outcome L752). |
| Observable / recoverable | Pass | source-verified | `herdDecisionProjection` publishes `withdrawalUntil` from `saleGateForHerd` and copper margin (`observe-alerts.ts L4178-4195`); refusals name enabling tools (`livestockSaleEnablingTool`, sale-gate.ts L124). `manage_feed_safety sample/hold/release/dispose/replace` is the recovery path. |
| Settled / durable | Pass | source-verified | Sale gate checked **before** inventory/cash mutation in all six outlets (callers below); rejected calls return the original `state`. |
| Repeatable / economical | Pass | source-verified | Copper dose keyed by `(lotId, yearIndex, day)` prevents double dosing (registry-livestock.ts L755-761); residue fines once-keyed (`livestock-sale-gate.ts#livestockResidueTest`, `residueFineOnceKey`). |

## Sale-gate outlet coverage (all six checked)

| Outlet | Source | Gate caller |
|---|---|---|
| `manage_livestock action=sell` | `tools/livestock/registry-livestock.ts` L2648 | `livestockSaleGate` + `lotFoodSafetyBlock` L2695 |
| `cull_livestock` | `tools/registry/animal-care.ts` L1283 | `livestockSaleGate` before head removal |
| `process_livestock` / `manage_processor_queue` | `tools/livestock/registry-livestock-depth.ts` L285, L528 | `livestockSaleGate` + `lotFoodSafetyBlock` L321/L563 + `livestockResidueTest` L577 |
| `send_to_processing` | `tools/registry/markets.ts` L1533 | `livestockSaleGate` |
| `sell_product` (livestock products) | `tools/livestock/registry-livestock-sales.ts` L419 | `livestockProductGateBlock`, `livestockLotWithdrawalBlock` L783, residue L799 |
| auction / processor delivery | `tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` L285 | `livestockSaleGate`; `livestock-processing.ts#processorDeliveryAcceptance` |

Caller price/grade/transport keys are ignored and echoed: `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts`), `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts`), `AUCTION_RESERVE_FRACTION`/`AUCTION_SHRINK_PCT` engine-owned (`lat.md/tool-plumbing.md#Livestock sales and processing`); `sell_product` settles from catalog `base_price` via `settledLotPriceCents` (L677-683), never a caller price. `procedureAdjustedSaleCents` (`livestock-sale-gate.ts#procedureAdjustedSaleCents` L145) is used by live-sale pricing (registry-livestock.ts L2617/L2797).

## Full trace

- **Public tool/action + schema:** feed `moldRisk` (`none|suspect|moldy`); `minerals`, `set_mineral_deficiencies`, `manage_feed_safety`, `collect/...` etc.
- **Registration/availability predicate:** livestock domain tools, gated on herd presence.
- **Handler:** `feedLivestock`; `manageLivestockFollowups` (`registry-livestock-followups.ts#manageLivestockFollowups`, mineral path L747-777 — **RF-06 resolved**: `mineralBalancingDose` has live callers); `manageFeedSafety` in registry-livestock.ts.
- **Engine mutation:** `assessFeedHazard` → health penalty + `valueFactor` applied to reserve value (registry-livestock.ts L928-931); copper → `applyCopperPoisoning` + vet ledger; `supplementMinerals`/`mineralBalancingDose`/`assessCopperPoisoning` (`livestock-nutrition.ts` L238/L316/L558).
- **Scheduler/Night caller:** `advanceHerdForTick` derives clinical sickness (`livestock-health.ts#deriveClinicalSick`, tick.ts L1453) and health penalty; `feedHazardHealthFactor` cuts the health contribution of contaminated rations (`livestock-health.ts` L395+).
- **Persisted state/invariants:** `HerdState.copperDoseStamps`, `treatments`, `clinicalSick`, `minerals`, feed-safety lot holds; feed-safety residue once keys; invariants at commit/tick.
- **Observation/alert:** withdrawal countdown/cause (`herdWithdrawalClocks`), `get_food_safety_status` (w3-read-tools), sale-gate refusals with enabling tools.
- **Ledger/NAV settlement:** vet cost posted balanced (registry-livestock.ts L774-793); residue fine once-keyed; rejected sale posts nothing.
- **Exact source symbols:** `livestock-ration.ts#assessFeedHazard`/`#FEED_COMPOSITION_CATALOG`/`#feedHazardFromCatalog`, `livestock-health.ts#feedHazardHealthFactor`/`#deriveClinicalSick`/`#withdrawalTicksRemaining`, `livestock-depth.ts#feedHazardTrigger`/`#feedSafetyAssay`, `livestock-nutrition.ts#mineralBalancingDose`/`#supplementMinerals`/`#assessCopperPoisoning`/`#applyCopperPoisoning`/`#COPPER_TOXICITY_WITHDRAWAL_DAYS`, `livestock-sale-gate.ts#livestockSaleGate`/`#lotFoodSafetyBlock`/`#livestockResidueTest`/`#livestockLotWithdrawalBlock`/`#livestockSaleEnablingTool`/`#procedureAdjustedSaleCents`.

**Stage verdict: fully functional with one qualification** — the gate/persistence chain is live and uniform; feed-hazard *recognition* is thin because only two SKUs carry composition profiles (RF-03, Low). **Evidence class: source-verified.**
