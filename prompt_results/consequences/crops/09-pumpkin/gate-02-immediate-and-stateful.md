# Gate 2 — Immediate and stateful (pumpkin)

The first material effect of each pumpkin failure changes persisted stand, fruit-quality, work-order, inventory, safety or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stand creation | Planting persists a stand record | src/farmbench/engine/phenology.ts#createCropStand (source-verified) |
| Stand daily mutation | Climate advance mutates persisted stand | src/farmbench/engine/phenology.ts#advanceStandDayWithClimate (source-verified) |
| Planting-yield mutation | Off-window factor enters stand yield | src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor (source-verified) |
| Crusting/stand loss | Emergence loss fraction persisted | src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction (source-verified) |
| Frost injury mutation | Named frost-injury share computed on stand/lot | src/farmbench/engine/crop-quality.ts#pumpkinFrostInjuryPct (source-verified) |
| Frost grade ceiling | Injury share caps grade via ceiling helper | src/farmbench/engine/crop-quality.ts#pumpkinFrostGradeCeiling (source-verified) |
| Harvest mutation | Harvest posts inventory lots | src/farmbench/engine/harvest.ts#harvestToInventory (source-verified) |
| Holding mutation | Stored-quality advance mutates lots | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Ledger mutation | Costs/revenue post ledger entries | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Invariant guard | State invariants asserted post-mutation | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |

Verdict: **Pass** — immediate effects are persisted mutations, not advisory text.
Evidence class: **source-verified**.
