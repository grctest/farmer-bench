# Gate 9 - Settled and durable

Premium seed, inputs, drying, inventory, receivables, liabilities and NAV must post
once and survive replay/year rollover.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Plant/harvest/spray completions; storage; sale |
| Registration/availability predicate | Work order or lot |
| Handler | `applyCropWorkOrderCompletion`, `applyHarvestCompletion`, `sellSpotLot` |
| Engine mutation | Balanced postings; inventory lot; harvest summary keyed by field/crop/year |
| Scheduler/Night caller | Agronomy; market |
| Persisted state | Ledger, inventory, receivables, summaries |
| Observation/alert | Harvest summary, ticket |
| Recovery action | None after posting |
| Buyer/disposal gate | Sale gate |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` |
| Exact source symbol | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Evidence class | source-verified |

## Assessment

**Pass.** The hybrid settles under its own crop id in the harvest summary and inventory, so its premium seed cost and lot value are recorded once. As with corn, a stand that is never harvested produces no summary and no receivable (E-01).
