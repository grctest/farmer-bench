# Gate 9 - Settled and durable

Seed, fuel, spray, drying, freight, crop inventory, receivables, liabilities and NAV
must post once and survive replay/year rollover.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Plant/harvest/spray/fertilize completions; storage; sale |
| Registration/availability predicate | Work order or lot |
| Handler | `applyCropWorkOrderCompletion`, `applyHarvestCompletion`, `sellSpotLot` |
| Engine mutation | Balanced ledger postings; stand cleared at harvest; lot minted; summary upsert keyed `fieldId:cropId:yearIndex` |
| Scheduler/Night caller | Agronomy system; market system |
| Persisted state | Ledger, inventory, receivables, `harvestSummaries` |
| Observation/alert | Harvest summary and settlement ticket |
| Recovery action | None after posting |
| Buyer/disposal gate | Sale gate before consumption |
| Ledger/NAV settlement | `postLedgerEntry`; NAV from `computeNav` |
| Exact source symbol | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |
| Evidence class | source-verified |

## Assessment

**Pass with one caveat.** Harvest summaries are idempotent per field/crop/year and invariants reconcile `netCents = revenue - cost`; duplicate completion and replay are guarded by the order id key. The caveat is the same unharvested seam: a stand that is never harvested has no completion, so no summary, no history row and no receivable exists - durable by absence rather than by an explicit carry record (C-01).
