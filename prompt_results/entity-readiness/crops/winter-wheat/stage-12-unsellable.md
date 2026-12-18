# Stage 12 — Unsellable and failed output

**Verdict: Partially functional** (High WW-03 seed cost path; Medium WW-04 missing DON stamp; Critical WW-01 leaves no lot at all in the horizon). Evidence class: `source-verified`.

## Evidence matrix

| Claim | Exact source symbol | Class |
|---|---|---|
| Lot fails 16% severe-moisture gate / sample grade on sprout / mycotoxin / DON / contract quality failure | `grain-handling.json#winter_wheat.elevator_severe_moisture_pct = 16`; `engine/market-sale-paths.ts#settledLotPriceCents:520-522` (severe → sample); `engine/harvest.ts#SPROUT_SAMPLE_GRADE_PCT:615`; `engine/drying.ts#mycotoxinRiskIndex` | source-verified |
| Spot sale at grade haircut; contract fallback factor 0.8 when no buyer | `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1111 = 0.8`, `#contractSettlementMode:1102`; `engine/market-sale-paths.ts#contractFallbackPriceCents:346` | source-verified |
| Drying/reconditioning path | `engine/drying.ts#estimateDrying`, `#planDryerBatch`, `#dryGrainLot`; `tools/registry/storage.ts#dry_batch` | source-verified |
| Diversion to feed/manure, hard stop rather than cash mint | `engine/market-sale-paths.ts#refusedSaleDisposal:242`, `#CROP_QUALITY_REFUSED_CODE`; `engine/crop-quality.ts#cropQualityRefusal` | source-verified |
| Traceability/residue-test holds | `engine/food-safety.ts`, `engine/food-safety-residue-lab.ts` (lot holds) | source-verified |
| `assertStateInvariants` prevents rejected lot becoming cash / graded lot sold twice | `engine/state/invariants.ts#assertStateInvariants` (called `engine/tick.ts:117`, run-store, dispatcher); outlet idempotency | source-verified |
| Failed/un-vernalized crop that never harvests: no phantom grain/straw across boundary | harvest gate refuses (`OUTSIDE_HARVEST_WINDOW`), no lot minted; failed stands refused by `createHarvestWorkOrder` (`CROP_FAILED`) | source-verified |
| **Seed priced at 1¢/seed floor (cost-path defect)** | `catalog/data/products/seed.json#seed-winter_wheat:58`; `catalog/economics.ts#FLOOR_PRICED_SEED_COST_SHARE:23` → WW-03 | source-verified |
| **At-harvest DON not stamped for winter wheat** | `engine/crop-completion-harvest.ts:1158-1164`, `:1439` → WW-04 | source-verified |

## Complete trace

- **Public tool / action + schema:** `sell_spot` (refusal code surfaces), `sell_product`/`settle_elevator`, `dry_batch`, `manage_storage` (`dispose`), `sign_marketing_contract` / `settle_contract`, `get_food_safety_status`, `get_inventory`, `check_machine_configure`.
- **Registration / availability:** markets/logistics/storage/food-safety tool groups; `tools/registry.ts#availableToolsForState`.
- **Handler:** `settledLotPriceCents` resolves grade/refusal from persisted evidence; `refusedSaleDisposal` returns a zero-value disposal with posted cost; `contractSettlementMode` returns `spot_fallback` with `CONTRACT_FALLBACK_FACTOR` when no signed buyer.
- **Engine mutation:** refused lot pays zero and is removed only via a posted disposal cost; dried lot reconditions `storageQuality`; contract loss books buyback/shortfall without blacklisting; failed stands refuse harvest.
- **Scheduler / Night caller:** `engine/market-system.ts` nightly contract/delivery/collections settlement; `engine/finance/transfers-night.ts` theft/loss; grain aging.
- **Persisted state / invariants:** lot holds, refusal stamps, contract markers, disposal costs; `engine/state/invariants.ts` money/inventory sweep; `engine/state/invariants-foundation.ts` validates lot fields.
- **Observation / alert:** `CROP_QUALITY_REFUSED_CODE` with specific reason, `NO_SUCH_LOT`/`NON_BUSHEL_LOT` codes, enabling tools (`dry_batch`, `order_input`, `manage_harvest`); food-safety status shows holds.
- **Ledger / NAV settlement:** refused sale never credits cash; disposal posts a cost; contract fallback settles at 0.8× spot; `scoreFarmRun` counts assets/liabilities.
- **Exact symbols:** as in matrix; all `source-verified`.

## Findings

- **WW-03 (High):** buying real winter-wheat seed inventory costs ~$13,500/ac at the 1¢/seed floor, which is economically ruinous and pushes the agent onto the provisional 10%-of-gross fallback. This is the main *cost-side* defect for the entity. Fix in `findings-and-fixes.md`.
- **WW-04 (Medium):** a wet, unsprayed winter-wheat head lacks the at-harvest `donRiskPct` stamp, so the sale-time DON refusal input is not populated for wheat (the storage mycotoxin index still applies).
- **WW-01 (Critical):** in the scored horizon no lot exists at all, so "unsellable wheat" manifests as an unreachable crop, not a graded/refused lot. No phantom grain or straw is minted — this guard works.

## Resolved since prior audit

- "Rejected lot becoming cash / graded lot sold twice" prevented by shared refusal + idempotency (source-verified).
- "Failed/unvernalized crop minting phantom lot across boundary" prevented by harvest gate + `CROP_FAILED` refusal.
