# Stage 6: Cost control

## Verdict

**Partially functional.** get_field_budget exposes a budget view but its figures are caller-authored assumptions, not proof of return.

## Public surface and trace

- **Public tool / action:** get_field_budget (*)
- **Exact schema / aliases:** Read-only; caller-supplied budget figures accepted as assumptions.
- **Registration & availability predicate:** observe/finance registries.
- **Handler:** Budget view.
- **Engine mutation:** None.
- **Scheduler / Night caller:** Costs settle in Night passes.
- **Persisted state & invariants:** ledger.
- **Observation / alert:** Budget view.
- **Ledger / NAV settlement:** postLedgerEntry.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One read tool (source-verified). |
| Reachable | Field state (source-verified). |
| Executed | N/A. |
| Effective | Costs persist (source-verified). |
| Observable | Budget disclosed (source-verified). |
| Settled | Ledger (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Soil test, lime, spreader and machine costs modeled | source-verified | soil-test.ts:11; manure/registry-work-order-lime.ts; scheduler |
| Budget figures are assumptions | source-verified | no economic regression band published |

## Notes

No additional stage-specific notes.
