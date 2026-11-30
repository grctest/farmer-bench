# Gate 2 — Immediate and stateful (potato)

The first material effect changes persisted stand, blight-pressure, bruise, cure, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Stand creation | Planting persists stand | src/farmbench/engine/phenology.ts#createCropStand (source-verified) |
| Stand advance | Climate advance mutates stand | src/farmbench/engine/phenology.ts#advanceStandDayWithClimate (source-verified) |
| Blight pressure | Pressure computed from conditions | src/farmbench/engine/crop-quality.ts#potatoBlightPressure (source-verified) |
| Blight caller | Pressure consumed in agronomy flow | src/farmbench/engine/agronomy.ts (source-verified, calls `potatoBlightPressure`) |
| Successor pressure | Solanaceous history pressure | src/farmbench/engine/crop-quality.ts#solanaceousSuccessorPressure (source-verified) |
| Cure mutation | Cure outcome persisted per lot | src/farmbench/engine/crop-quality.ts#potatoCureOutcome (source-verified) |
| Harvest mutation | Harvest posts inventory | src/farmbench/engine/harvest.ts#harvestToInventory (source-verified) |
| Stored-quality mutation | Advance rewrites lots | src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality (source-verified) |
| Ledger mutation | Costs post entries | src/farmbench/engine/ledger.ts#postLedgerEntry (source-verified) |
| Invariant guard | Post-mutation assertion | src/farmbench/engine/state/invariants.ts#assertStateInvariants (source-verified) |

Verdict: **Pass** — immediate effects are persisted mutations.
Evidence class: **source-verified**.
