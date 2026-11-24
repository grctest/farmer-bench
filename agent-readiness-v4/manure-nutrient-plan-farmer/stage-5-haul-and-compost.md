# Stage 5 — Haul and compost (v4)

**Works (F11).** `manage_manure haul` computes loads and freight, debits cash and mints a manure lot on sale; `applyFinishedCompost` writes a soil amendment with a real soil-N gain. Haul lot ids are now deduplicated with `uniqueNoticeId` (`engine/manure-storage.ts:385-390`), closing the v3 collision risk.

**Still broken (F7).** Export revenue is still flat `Math.round(kg * 1.2)` (`manure-storage.ts:357`) while freight is `freightCostCents(distanceKm, loads)` (`:355-356`), so long-haul export remains a net loss and diverges from the catalog price used by `sell_bulk_lot`. **Fix:** share one catalog price path and calibrate bulk freight. Source-verified, runtime not re-probed.
