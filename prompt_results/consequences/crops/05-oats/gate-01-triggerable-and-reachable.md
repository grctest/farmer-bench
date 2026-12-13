# Gate 1 - Triggerable and reachable (oats)

**Verdict: Pass.** Every audited oats omission has a public entry point; the
harvest-window omission is reachable but only warned.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `plant_intercrop`/`terminate_intercrop` (oats nurse), `manage_storage`, `sell_grain`, straw tools, `get_field_status`, `get_replant_advice`. `tools/registry.ts#TOOL_REGISTRY`. |
| Registration and availability predicate | Planting: `registry-work-order-planting.ts`. Harvest: `registry-work-order-harvest.ts#createHarvestWorkOrder` (mature :278-300, trafficable :300, priced :305, dated window :324-360). Intercrop: `registry-work-order-planting`/intercropping tools. |
| Handler | `crop-completion.ts#applyCropWorkOrderCompletion`; `#applyPlantCompletion` (:757); `#applyHarvestCompletion` (:1776); terminate (:1721); `intercropping.ts#plantIntercrop`, `#terminateIntercrop`. |
| Engine mutation | Stand creation with GDD/quality; seed debited in bushels; harvest lot + straw lot + history; intercrop companion record. |
| Scheduler/Night caller | `tick.ts#runTick`; agronomy tick; `market-system.ts` Night. |
| Persisted state | `cropStand`, `field.fieldHistory`, soil, grain/straw lots, companion crop state, ledger. |
| Observation/alert | Planting deadline (`plant_field`), infection/bloom alerts, wet/silo notices, harvest-moisture view. |
| Recovery action | Replant (oats trigger exists, day 130), spray, dry/aerate, graze/terminate companion, diversion. |
| Buyer/disposal gate | `settledLotPriceCents`, `buildSettlementTicket`, `CONTRACT_DISCOUNTED_CROPS` (oats: 0.8 fallback without a buyer), straw income stamp. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`. |
| Exact source symbols | `catalog/data/crops/oats.json`; `catalog/seed-populations.ts#SEED_BUSHEL_CROP` (:89-98), `#seedCountMetadataFor`; `core/units.ts#BUSHEL_WEIGHT_POUNDS.oats = 32`; `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain` (:378-383), `#FINAL_PLANTING_DAYS.oats = 120`; `intercropping.ts#INTERCROP_PROFILES.oats_nurse` (:64-70). |
| Evidence class | source-verified; catalog committed-artifact. Runtime not re-probed. |

## Reachability notes

- Planting is accepted Mar 20-Apr 25; the calibrated spring-grain optimum is
  Apr 1-25 with -1%/day after May 1 (Jan day 122), and the non-RMA final day is
  120 (Apr 30). Planting after that is committable free will with the 0.7
  insurance-void factor.
- Harvest is reachable from maturity; the Jul 5-25 catalog window is only a
  warning for oats (year offset 0, not dry_bean/sugar_beet).
- The oats nurse companion is reachable through `plant_intercrop` and is a
  different entity from the oats stand; it has no grain lot.
- Never harvesting is reachable by omission; termination is free.
