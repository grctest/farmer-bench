# Stage 8 — Profit and repeatability — flower value-added farmer

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economics **not verifiable**. Audit control: seed 1 (recorded, not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Settled | ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/nav.ts#detailedNavSync` | finished lots in generic inventory; no flower VA bucket | source-verified |
| Durable | invariants | `engine/state/invariants-extra.ts#assertValueAddedState`, `#assertHistoryAndGradedLots`, `#assertCertifications` | guards present, no runtime replay | source-verified |
| Repeatable | second batch/cycle | `engine/value-added-processing.ts#processValueAddedBatch` | reusable with capacity bound (24) | source-verified |

## Trace

- Reconciliation intended: raw stems + line capital + labour/energy + packaging (absent) + spoilage haircut → finished-good cash via provisional prices (VA-06).
- A second batch/sale cycle and year boundary reuse the same functions; invariants source-verified only.
- **Economic viability:** not computed — no fixed-seed run, no authorized probe; no profitability claim.

## Gaps

- VA-04 (packaging), VA-05 (lineage view), VA-06 (price authority), AUD-02 (heat).

## Verdict rationale

The chain is source-supported end-to-end but profit and terminal durability are explicitly not verifiable here.
