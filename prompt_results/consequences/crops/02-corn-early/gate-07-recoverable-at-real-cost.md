# Gate 7 - Recoverable at real cost

Replant, spray, drying/aeration and disposal must be reachable, bounded and charged
once with residual damage.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Plant (replant), spray, fertilize, harvest, drying/aeration, terminate |
| Registration/availability predicate | Field/lot state |
| Handler | `applyPlantCompletion`, `applyCropWorkOrderCompletion`, drying handlers |
| Engine mutation | New stand replaces the old; spray lowers pressure; drying lowers moisture; termination clears the stand |
| Scheduler/Night caller | Work orders |
| Persisted state | Stand, soil, lot, ledger |
| Observation/alert | Replant recommendation (absent for hybrid), spray window, bin alerts |
| Recovery action | Paid and bounded |
| Buyer/disposal gate | Not yet |
| Ledger/NAV settlement | Seed/fuel/spray/drying debits |
| Exact source symbol | `src/farmbench/engine/crop-zones.ts` (:1905-1912); `src/farmbench/engine/drying.ts#dryGrainLot` |
| Evidence class | source-verified |

## Assessment

**Partial.** Replant, spray and drying are reachable and priced, but the hybrid has no replant trigger (`REPLANT_TRIGGERS` has `corn` only, `timing-curves.ts` :522-580), so the replant recommendation that guides the paid recovery never fires for it (E-02). Termination is free (shared C-03).
