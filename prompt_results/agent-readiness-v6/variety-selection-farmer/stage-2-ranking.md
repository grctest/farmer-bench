# Stage 2: Ranking

## Verdict

**Partially functional.** rankVarieties is validated and live; it cannot consume per-field stress or destination, so the strategy must combine it with field/market reads.

## Public surface and trace

- **Public tool / action:** get_variety_ranking crop, remainingGdd, frostRisk
- **Exact schema / aliases:** remainingGdd finite >=0; frostRisk finite 0..1; throws VALIDATION_ERROR otherwise.
- **Registration & availability predicate:** observeToolEntries.
- **Handler:** rankVarieties (varieties.ts:197).
- **Engine mutation:** None.
- **Scheduler / Night caller:** N/A.
- **Persisted state & invariants:** Catalog varieties (catalog/varieties.ts).
- **Observation / alert:** Ranking reason strings name late-maturity/cold-tolerance tradeoff.
- **Ledger / NAV settlement:** No cash.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One tool (source-verified). |
| Reachable | Catalog available (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Advisory ranking; not bound to field (source-verified). |
| Observable | Reason strings (source-verified). |
| Settled | No cash (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| remainingGdd/frostRisk validated | source-verified | varieties.ts:202-209 |
| rankVarietiesCanonical used by planting work order | source-verified | tools/registry-work-order-planting.ts:1297 |
| varietiesForCrop filters registered varieties | source-verified | varieties.ts:189-191 |

## Notes

No additional stage-specific notes.
