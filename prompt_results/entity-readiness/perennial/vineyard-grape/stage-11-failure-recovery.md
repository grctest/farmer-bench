# Stage: Failure modes and recovery

Verdict: **Fully functional**

Rejections are specific, non-destructive and recoverable.

| Scenario | Code | Destructive? | Evidence |
|---|---|---|---|
| unknown field | `UNKNOWN_FIELD` | no | source-verified (337, 439, 487, 857, 1199) |
| occupied field | `FIELD_OCCUPIED` | no | source-verified (345-355) |
| insufficient cash | `INSUFFICIENT_FUNDS` | no | source-verified (357-359, 453-455, 504-506) |
| no block | `NO_PERENNIAL_BLOCK` | no | source-verified (440, 488, 859, 1201); `tool-codes.ts` (281,737) |
| out of window / repeated work | `PRECONDITION_FAILED` | no | source-verified (443-448, 494-499) |
| juvenile harvest | `NOT_BEARING` | no | source-verified (864-870) |
| double harvest / duplicate lot | `ALREADY_HARVESTED` / `DUPLICATE_LOT` | no | source-verified (873-886) |
| refused grade | `QUALITY_REFUSED` | no (paid disposal is the exit) | source-verified (1055-1057) |
| pledged lot | `SALE_REQUIRES_LIEN_RELEASE` | no | source-verified (1058-1061) |

Trace: every engine failure returns `ok:false` with a code and the tool returns the original `state`, so no failed action mints a lot or cash. Establishment builds the new state only after all checks pass. Recovery paths exist: prune clears frost injury, disposal clears a refused lot, `pay_off_lien` is the enabling tool for a lien block, and a not-bearing block remains a NAV asset. Retry after a same-year guard requires the next year, which the alert discloses (subject to M-02). No runtime probe was performed.
