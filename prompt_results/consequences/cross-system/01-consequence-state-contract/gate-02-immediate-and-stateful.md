# Gate 2 - Immediate and stateful

**Verdict: PASS**

- Evidence class: source-verified.
- First persisted effect: herd health episodes are persisted rows `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` (pathogen, `startedYearIndex`, `startedDay`, optional `herdId`, `materialLotId`, `vectorKind`), written by `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode`.
- Field soil: `src/farmbench/engine/state/field-state.ts#FieldState` carries compaction, `deepCompaction`, weed seedbank, herbicide carryover and bounded `fieldHistory`; written by `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` and Night soil passes.
- Inventory: `src/farmbench/engine/state/storage-state.ts#InventoryLotState` carries `wetHoldingHours`, `heatDamageApplied`, `lotHoldUntilTick`, grade and source ids.
- Records: `src/farmbench/engine/state/record-state.ts#NoticeState` carries `yearIndex` and optional `enablingTool`.
- The first effect is a state mutation, not a notice: notices are appended beside the mutation (for example `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` posts the ledger entry before the notice).
- No caller label was found as the first writer in the sampled paths; grade/hold writers read persisted lot state (`src/farmbench/engine/drying.ts#effectiveGradeForLot`).
