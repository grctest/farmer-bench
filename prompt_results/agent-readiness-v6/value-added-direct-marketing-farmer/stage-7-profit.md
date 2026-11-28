# Stage 7 — Profit (value-added)

**Verdict:** Settlement mechanics are live and balanced; payback is **Not verifiable**, and a spoiled-lot sale can post revenue at one outlet (F10-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Transformation / sale postings | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | pass |
| Spoilage write-down | `value-added-processing.ts#advanceProcessingNight:818` | source-verified | pass |
| Receivables | `marketing-contracts.ts#settleDueCollections:310` | source-verified | pass |
| NAV includes finished lots/capital | `src/farmbench/engine/scoring.ts#computeDetailedNav:1484`, `#scoreFarmRun:968` | source-verified | pass |
| Spoiled revenue leak | `markets-specialty.ts:995` + `finishedGoodSaleGate:417` | source-verified | **F10-01** |

## Complete trace

- **Exposed / reachable / executed:** public sale and collection tools settle through shared state-derived helpers.
- **Effective:** raw cost, capital, labor/energy, spoilage write-down and channel friction post once; inventory falls and cash/receivable rises.
- **Observable/recoverable:** status and post-expiry notice exist; pre-expiry signal missing (F10-03).
- **Settled/durable:** balanced ledger writes; `assertValueAddedState` bounds batches/lines; snapshots survive Night/year.
- **Repeatable/economical:** a second batch/sale cycle is mechanically repeatable; no payback is claimed. One outlet can book a spoiled-lot sale (F10-01), so a "careful vs control" spoilage comparison is not trustworthy at that outlet.
- **Finding links:** F10-01, F10-02, F10-03.
