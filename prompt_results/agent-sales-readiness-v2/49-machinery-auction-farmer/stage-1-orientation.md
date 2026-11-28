# Stage 1 — Orientation

Auction lots and hammer guidance are not in the headline observation; the agent must discover the listing tools.

**Observed `[RP]`.** Seed-1 `get_observation` published `sales: { energyExport: ... }` only. `get_machinery_status` exposes `machines`, `sellerConflict`, `equipmentCatalog` and `contractor`, but no `machineAuctions` summary. There is no read-side hammer estimate or reserve guidance before listing.

**Source `[SV]`.** `auctionToolEntries` descriptions at `tools/registry/machinery-auction.ts:32-33,118-119,373-374` explain the formula, so a tool-schema-reading agent can infer it, but no observation slice publishes an actual estimate for a specific machine.

**Fix.** Add an `auctionLots` observation slice with `machineId`, `reserveGuidanceCents`, `hammerEstimateCents` and `enablingTool:'list_machine_auction'`, reusing `auctionRealisedGrossCents` as the read-side authority.
