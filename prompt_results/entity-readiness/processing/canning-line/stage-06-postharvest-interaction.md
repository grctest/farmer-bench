# Stage 06 — Postharvest interaction — canning line

**Stage verdict:** Fully functional (source-verified)

The raw lot's booked value (set by `processHarvestLot` and its 7-day dated window) flows into the batch; the finished grade is engine-controlled, never caller-supplied.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Raw quality into value | `engine/value-added-processing.ts#processValueAddedBatch:687-694` | source-verified | PASS — output value derives from `source.valueCents` + actual labour/energy cost. |
| Postharvest lines | `engine/postharvest.ts#POSTHARVEST_LINES:36-95 / #processHarvestLot:397` | source-verified | PASS — wash/pack, hydro/forced-air cooler, grader/sizer produce `*-GRADED` lots. |
| Seven-day window | `engine/postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS:136` | source-verified | PASS — graded lots expire in seven days before they can be booked. |
| Engine grade | `engine/value-added-processing.ts#processValueAddedBatch:756-761` | source-verified | PASS — `profile.grade` (`preserved`) is used for non-flower lots; caller grade ignored. |

## Complete trace

1. Public tools: `process_harvest_lot` (`crop-animal-expansion.ts:106`) upstream, then `process_value_added_batch`; both `field_work`, phase M/A/E.
2. Registration/availability: postharvest lines are a separate optional seam (`MAX_POSTHARVEST_LINES = 8`); a graded raw lot is just an inventory lot with a `-GRADED` id and a valued packhouse premium.
3. Handler: the processor resolves the raw lot by id, checks its input alias family, then carries `source.valueCents` (the quality-derived booked value) into `outputValueCents`; it never accepts a caller grade or price.
4. Engine mutation: consume raw quantity, append finished lot with engine grade; the postharvest lot's value is preserved rather than re-marked at the register price.
5. Scheduler/Night: `advancePostharvestNight` ages graded lots; `advanceProcessingNight` ages finished lots; both post cash-neutral write-downs.
6. Observation/alert: `postharvestAlerts` discloses capacity/expiry for the raw side; `get_value_added_status` discloses the finished side. Ledger/NAV: `computeNav` inventory bucket includes both lots at booked value.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs are cross-referenced in the matrix above; every material claim is labelled `source-verified` (direct current-source read) or, where noted, `historical` from the dated predecessor pack. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.
