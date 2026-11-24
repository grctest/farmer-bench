# Stage 6 — Mycotoxin path (v4)

**Intended behavior (lat.md).** Warm wet storage spoilage and mycotoxin risk should reach feed quality before feeding (`lat.md/crops.md#Forage enterprise and storage`).

**Works now (partial improvement).** `mycotoxinRiskIndex` is used in the observation context (`src/farmbench/engine/observe-views.ts:337-370`) and surfaces in `settle_elevator` output (`src/farmbench/tools/registry/logistics.ts:663-669,918-919`). `failedStorageSpoilageFactor` now has a live sale-side caller (`src/farmbench/engine/market-system.ts:283`).

**Broken / missing (FH-7).** Mycotoxin risk is still computed at sale/observation time, not persisted as a pre-feed lot assay; grain temperature is hardcoded rather than weather-driven. The prompt-cited helper lives in `src/farmbench/engine/infrastructure-assets.ts:304`, not `storage-logistics.ts` — citation drift persists. `manage_storage` has no inspection action (FH-9), and reserve quality remains a price proxy (FH-10).

**Exact fixes.** Persist lot assays pre-feed, drive grain temperature from weather, add `manage_storage action=inspect`, and correct the lat.md symbol link.
