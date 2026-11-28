# Stage 6 — Auction tools

Listing, settlement and relisting are all exposed, reachable and gated.

**Verified `[SV][RP]`.** `auctionToolEntries` (`tools/registry/machinery-auction.ts:24-472`) is spread into `machineryToolEntries` at `tools/registry/machinery.ts:1639`, so the three actions appear in the public tool catalog at orders 45.5/45.6/45.7. Each handler validates machine ownership, leased status, work-order binding (`MACHINE_IN_USE`), liens and listing state before mutating. Caller `reservePriceCents` is a legitimate listing parameter (a gate, not a price override); `priceCents`-style keys are never read by the settlement handler.

**Gap `[RP]`.** Probe calls including `priceCents:1` on list/settle produced no `ignoredArgs` echo. The caller price is ineffective but the agent is not told so explicitly, unlike `sell_structure` (`tools/registry/structures.ts:189-192`).

**Fix.** Echo ignored price keys in the auction tool result data.
