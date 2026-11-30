# Gate 07 — Recoverable at real cost (ornamental sunflower)

Hive hire, irrigation, N, reseed, re-cut, re-cool, cooler build/repair, and cull disposal are reachable, bounded, and charged once, without free full-grade restoration.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Hive hire, water, and nutrient applications are paid work paths | Field-work and apiary tools; `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; `src/farmbench/engine/bees.ts` |
| Registration/availability | Cooler build posts one construction entry with published capital basis | `src/farmbench/engine/infrastructure-assets.ts#buildFlowerCoolerStructure`; `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC` |
| Handler | Re-hold rewrites setpoints only; decayed grade is not restored | `src/farmbench/tools/registry/storage.ts#holdFlowers` (caller grade/price args ignored) |
| Engine mutation | Cut labour booked once per crop-year-cut key | `src/farmbench/engine/labor.ts#postFlowerCutLabour` |
| Scheduler/Night caller | Re-cooling only slows future decay; past vase-life loss persists | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` (monotonic downgrade) |
| Persisted state | Failed-holding stamp follows the lot to settlement as cull | `src/farmbench/engine/infrastructure-assets.ts#flowerLotHoldingFailed` |
| Observation/alert | Repair/due-day tracking keeps cooler recovery priced | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay`; repair cost at 15% of build spec |
| Recovery action | Paid per-bunch disposal clears refused stems, mints nothing | `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot` (`FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH` = 25) |
| Buyer/disposal gate | Donation/processing/forced-sale route refused lots through the same paid disposal | `src/farmbench/tools/registry/community.ts`; `src/farmbench/tools/registry/value-added-processing.ts`; `src/farmbench/tools/registry/market-channels.ts` disposal shims |
| Ledger/NAV settlement | Each recovery posts exactly one ledger entry (losses for disposal) | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Verdict: Pass

Evidence class: source-verified.
