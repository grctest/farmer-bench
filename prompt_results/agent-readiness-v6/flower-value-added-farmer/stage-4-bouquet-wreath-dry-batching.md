# 97 Stage 4 — Bouquet / wreath / dry batching

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `process_value_added_batch` (`registry/value-added-processing.ts:97-148`); handler reads `lineId, lotId, packaged`; schema fallback admits `packaged` (`input-schema-fallbacks.ts:248`) |
| Reachable | Pass | Requires owned line + existing source lot; cull flower/perennial refused lots are disposed through the costed exit instead of processed (`disposeRefusedLotForProcessing`, :32-68) |
| Executed | Pass | `processValueAddedBatch` (`value-added-processing.ts:618-909`): capacity-capped partial consumption, whole-bunch flooring for flower lots (:699-702), `outputKg>0` required (:733-741), batch cap `MAX_PROCESSING_BATCHES=24` (:694-696) |
| Effective | Pass | Output lot `processed_<kind>`, unit `kg`, quantity `outputKg = floor(consumedKg × yieldRatio ×1000)/1000`; flower grade/storage quality preserved (:839-848); yields bouquet .92 / wreath .85 / dried .35 (:156-194) |
| Observable | Pass | Returns `processedKg, outputKg, remainingSourceQuantity, remainingCapacityKg, packagingCostCents` (:884-907); caller grade/price echoed `ignoredArgs` |
| Settled/durable | Pass | Labour `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE=25` (:304,742-747) + energy + packaging post to `inventory`/`cash` (:805-824); chain-audit row recorded via `recordChainAudit` (:828-883) |
| Repeatable | Pass | Rejections return before any mutation (state returned unchanged); second pass on remainder works within daily capacity |

Bounds verified: bunch→kg conversion uses catalog net weight (0.8 lb cut_flowers / 1.2 lb sunflower_flowers) via `rawLotQuantityKg` (:262-284) — a bunch is never read as a kg. Source must have positive booked value or `NO_PROVENANCE` (:760-762).
