# Gate 7 - Recoverable at real cost

Replant, spray, drying, aeration, cleanup and disposal must be reachable, bounded
and charged once with residual damage.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Plant (replant), spray, fertilize, harvest, drying/aeration tools, terminate |
| Registration/availability predicate | Field/lot state |
| Handler | `applyPlantCompletion`, `applyCropWorkOrderCompletion`, drying handlers |
| Engine mutation | Replant replaces the stand (new seed cost, prior stand discarded); spray writes pressure down while residual seedbank remains; drying reduces moisture and grades |
| Scheduler/Night caller | Work orders; Night storage |
| Persisted state | Stand, soil, lot, ledger |
| Observation/alert | Replant recommendation (population trigger), spray windows, bin alerts |
| Recovery action | Paid; bounded; replant once per field policy |
| Buyer/disposal gate | Not yet |
| Ledger/NAV settlement | Seed/fuel/spray/drying debits |
| Exact source symbol | `src/farmbench/engine/crop-zones.ts` (:1905-1912 replant); `src/farmbench/engine/drying.ts#dryGrainLot` (:~780) |
| Evidence class | source-verified |

## Assessment

**Partial.** Replant, spray, drying and aeration are reachable and priced, and `terminate_crop` is reachable too - but termination of a mature unharvested stand is **free** (no disposal charge, no history marker), so the cheapest "recovery" from an abandoned corn crop is to erase it at zero cost (`crop-completion.ts` :1721-1734, C-03).
