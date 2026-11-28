# Stage 6 — NAV aggregation

The structures bucket is realizable: `sell_structure` removes the asset and books cash, so the scored value can be converted.

**Verified `[SV][RP]`.** `collectRawSums` (`engine/scoring.ts:559-565`) sums `structureNavBasisCents` (`:276`) plus infrastructure/manure sub-buckets. `sell_structure` removal drops the structure from that sum and posts cash (`tools/registry/structures.ts:205-260`), so NAV changes by cash − book plus gain/loss. Seed-1 probe confirmed cash +761,000c and loss 39,000c for the hopper. The stale "structures bucket unrealizable / no sale tool" claim is resolved.

**Fix.** None.
