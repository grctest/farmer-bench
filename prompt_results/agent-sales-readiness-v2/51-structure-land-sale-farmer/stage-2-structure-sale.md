# Stage 2 — Structure sale

The stale "no dedicated structure sale tool" finding is fixed: `sell_structure` is live, settled and engine-quoted.

**Verified `[SV][RP]`.** `structuresToolEntries` (`tools/registry/structures.ts:131-464`) registers `sell_structure` at order 46.6 in the `machinery` domain; it is spread into `TOOL_REGISTRY` at `tools/registry.ts:95,134`. The handler checks occupancy (`structureInUse`, `:49-117,162-173`), liens (`:174-188`), ignores caller price/transport keys (`:189-192`), quotes `structureResaleValueAtCondition` (`:120-127`), nets `auctionSettlement` (`:193-198`), posts cash/structures/gain/loss (`:205-229+`) and removes the structure. Seed-1 probe: selling `grain_bin_hopper` yielded cash +761,000c, gross 800,000c, book 800,000c, loss 39,000c, `ignoredArgs:['priceCents','transportCents']`.

**Fix.** None for functionality; add an observation hint so agents discover the tool (stage 1).
