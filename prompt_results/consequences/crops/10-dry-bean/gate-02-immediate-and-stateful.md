# Gate 2 — Immediate and stateful (dry bean)

The first material effect changes persisted stand, pathogen-pressure, moisture, grade, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stand creation | Planting persists a stand record | src/farmbench/engine/phenology.ts#createCropStand (source-verified) |
| Stand advance | Climate advance mutates persisted stand | src/farmbench/engine/phenology.ts#advanceStandDayWithClimate (source-verified) |
| Sclerotinia grade | Timing grade computed at completion | src/farmbench/engine/crop-quality.ts#sclerotiniaTimingGrade (source-verified) |
| Shatter loss | Pod-shatter pounds computed on stand | src/farmbench/engine/crop-quality.ts#dryBeanPodShatterLb (source-verified) |
| Moisture state | Safe-moisture + drying estimate persist lot moisture | src/farmbench/engine/drying.ts#safeStorageMoisture (source-verified) |
| Heat damage | Overheat share computed at drying | src/farmbench/engine/drying.ts#cropHeatDamageShare (source-verified) |
| Harvest mutation | Harvest posts inventory lots | src/farmbench/engine/harvest.ts#harvestToInventory (source-verified) |
| Stored-quality mutation | Advance rewrites persisted lots | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Ledger mutation | Costs post ledger entries | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Invariant guard | Post-mutation invariant assertion | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |

Verdict: **Pass** — immediate effects are persisted mutations.
Evidence class: **source-verified**.
