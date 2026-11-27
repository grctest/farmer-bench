# Stage 6: Stand value

## Verdict

**Partially functional.** growingCropValueCents is the NAV authority for stands; queued/proposed orders are not valued as completed stands.

## Public surface and trace

- **Public tool / action:** get_field_status; computeNav reads
- **Exact schema / aliases:** Read-only.
- **Registration & availability predicate:** observe/scoring.
- **Handler:** growingCropValueCents (crop-valuation.ts:42).
- **Engine mutation:** None.
- **Scheduler / Night caller:** N/A.
- **Persisted state & invariants:** stand state.
- **Observation / alert:** NAV and field status.
- **Ledger / NAV settlement:** scoring.ts:1120 adds growing stand value.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Read only (source-verified). |
| Reachable | Persisted stand (source-verified). |
| Executed | N/A. |
| Effective | Thin stand valued lower (source-verified). |
| Observable | NAV (source-verified). |
| Settled | NAV once per compute (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| growingCropValueCents used by scoring | source-verified | scoring.ts:1120 |
| Zone valuation uses same helper | source-verified | zone-observability.ts:173 |
| Value computed from persisted stand not order | source-verified | crop-valuation.ts:42 |

## Notes

No additional stage-specific notes.
