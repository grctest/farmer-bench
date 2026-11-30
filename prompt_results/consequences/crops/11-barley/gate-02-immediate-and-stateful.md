# Gate 2 — Immediate and stateful (barley)

The first material effect changes persisted stand, protein, disease-pressure, moisture, grade, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stand creation | Planting persists stand | src/farmbench/engine/phenology.ts#createCropStand (source-verified) |
| Stand advance | Climate advance mutates stand | src/farmbench/engine/phenology.ts#advanceStandDayWithClimate (source-verified) |
| Protein mutation | N rate converts to persisted protein | src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen (source-verified) |
| Malting gate | Protein/grade evaluated at completion | src/farmbench/engine/crop-quality.ts#maltingBarleyQuality (source-verified) |
| Disease pressure | Infection pressure persisted | src/farmbench/engine/pests.ts#diseaseInfectionPressure (source-verified) |
| Rotation pressure | History-derived pressure persisted | src/farmbench/engine/crop-quality.ts#rotationPathogenPressure (source-verified) |
| Harvest mutation | Harvest posts inventory | src/farmbench/engine/harvest.ts#harvestToInventory (source-verified) |
| Stored-quality mutation | Advance rewrites lots | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Ledger mutation | Costs post entries | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Invariant guard | Post-mutation assertion | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |

Verdict: **Pass** — immediate effects are persisted mutations.
Evidence class: **source-verified**.
