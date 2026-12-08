# Gate 5 — Persistent

| Field | Value |
|---|---|
| Persisted state | truck condition/hours/odometer, lot provenance `L-<order.id>-ELEV`, trailer bed `lastProductId`/cleanout stamps, receivables |
| Boundary | year rollover; storage structure |
| Evidence class | source-verified (state) / not re-probed (rollover) |

Assessment: lot provenance is persisted in the received lot id, but the trailer-bed
claim is wrong as written (enhancement pass): no bed is ever registered
(`recordTrailerBedCleanout` has no caller, `crop-haul.ts:235-293`), so the bed
never remembers a last product and contamination cannot follow the bed across
hauls. Year-boundary reset was not runtime-verified.
