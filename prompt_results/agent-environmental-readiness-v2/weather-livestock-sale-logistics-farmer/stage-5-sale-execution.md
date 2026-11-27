# Stage 5 — Sale execution

**Question:** is `sellLivestockProduct` exposed to native tool callers and settled?

**Design intent:** `lat.md/tool-catalog.md#Markets and logistics` says `sell_product` is livestock-only and its accepted aliases normalize before settlement; `lat.md/livestock-systems.md#Movement, processing, and reportables` describes the processing path.

**Source-verified exposure and mutation:**
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:356` exports `sellLivestockProduct`; registered through `src/farmbench/tools/registry/markets.ts:654` (`sell_product`, invoke at `:773`) and `src/farmbench/tools/registry/market-channels.ts:758` (`sell_direct`/channel path).
- Product is catalog-resolved (`:388-405`); caller price keys are rejected as `INVALID_SALE` (`:383-396`); caller quality/standing keys are echoed in `ignoredCallerArgs` (`:365-385`).
- `channel` (`:423-480`) accepts `processor`, `auction`, `spot`; `schedulePickup: true` or `channel: 'processor'` books the scheduled pickup item (`:1292-1303`, with `pickupDay`, `dueDay`, `headRemoved`).
- Inventory and cash mutate through the shared sale settlement; result data reports `channel`, `scheduledId`, `headRemoved` (`:1285-1303`).
- Argument expressibility: `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` / `#COMMON_TOOL_ARG_KEYS` include `species`, `speciesId`, `quantityKg`, `channel`, `machineId`, `pickupDay`, `schedulePickup`, `weightKg` (`:290-437,655-753`), so a native caller can express species, weight, channel and quantity.

**Assessment:** Exposed, reachable, functional and settled. No dead-route found. The only quality caveat is the post-hoc enabling tool on the `COOLER_FAILURE` milk path (covered in the cold-chain audit), not this sale path.
