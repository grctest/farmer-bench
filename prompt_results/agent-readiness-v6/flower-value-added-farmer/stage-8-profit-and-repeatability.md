# Stage 8 — Profit and repeatability (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

A second batch/sale cycle and year rollover are mechanically supported; profitability is not established without a run.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| repeat batch cycle | `processValueAddedBatch` re-run on new raw lot | source-verified | supported |
| cash/receivables/inventory/NAV | `postLedgerEntry`, `scoreFarmRun`, `detailedNavSync` | source-verified | supported |
| invariants | `assertValueAddedState`, `assertHistoryAndGradedLots`, `assertCertifications` | source-verified | supported |
| price authority | in-code provisional register | source-verified | **VA-06 (open)** |
| 365-day terminal state | no fixed-seed run performed | not runtime-probed | unverified |

**Trace:** repeated batch → sale → Night spoilage → ledger/NAV → invariants. Technical support **partial** (VA-04, VA-06, AUD-02 open). Economic viability **not verifiable** from source and reported separately.

**Verdict: partial (technical); economic verdict not verifiable.**

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `getLotProvenance`, `processValueAddedBatch` (`packaged` arg now passed), `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`. Historical stage analysis above is retained.
