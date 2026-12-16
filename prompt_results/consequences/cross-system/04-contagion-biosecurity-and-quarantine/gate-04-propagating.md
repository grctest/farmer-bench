# Gate 4 - Propagating

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Working hops: herd disease -> sale gate (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`); pen SEIR -> herd prevalence (`src/farmbench/engine/livestock-detail-tick.ts#penSeirPrevalencePct` read by `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`); material lot -> episode -> gate; milk withdrawal -> `src/farmbench/engine/dairy-operations.ts#milkOutletBlock`; honey hold -> `#apiarySaleBlocked`; dead stock -> waste duty.
- **Gap F-04-02 (Medium)**: a confirmed episode does not propagate through herd replacement. `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` copies stamps/markers, but `#activeMaterialVectorEpisode` matches by `herdId`, which is not re-keyed. The replacement is protected only by the 14-day marker.
- Clean pens stay clean: `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` reads only a pen's own pressure (committed-artifact, `lat.md/livestock.md`).
