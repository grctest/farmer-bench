# Verification — `crop protection SKUs`

All rows re-derived from current `src/`. No runtime probe, test suite or live provider was run.

| Symbol | Location | Live caller / status | Class |
|---|---|---|---|
| `CROP_PROTECTION_LABELS` | application-constraints.ts:518 | spray handler / label checks | source-verified |
| `checkApplicationLabel` | application-constraints.ts:343 | application gates | source-verified |
| `labelRateExceeded` / `duplicateSprayForField` | application-constraints.ts:971,990 | field-work.ts:159-189 | source-verified |
| `resistanceFactorAfterSpray` | application-constraints.ts:1527 | agronomy.ts:393 | source-verified |
| `applySprayWorkOrder` | crop-operations.ts:965 | crop-completion.ts:2662 | source-verified |
| spray inventory consumption | crop-operations.ts:578-622,845 | completion path | source-verified |
| `placeInputOrder` | input-market.ts:532 | inputs.ts | source-verified |
| `assertStateInvariants` | state/invariants.ts:104 | tick/effects | source-verified |

**Non-claims.** `applySpray` was not found and is not treated as a live symbol. No dispatcher success or SKU-attributable profit claimed. Intermittent unreadable files were retried; no absent-symbol claim rests on a failed read.
