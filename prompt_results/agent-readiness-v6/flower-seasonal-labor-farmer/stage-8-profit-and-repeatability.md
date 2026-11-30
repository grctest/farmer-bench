# Stage 8 — Profit and repeatability (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

A second seasonal hiring/cutting cycle and a year boundary are mechanically supported; profitability is not established without a run.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| second hiring/cutting cycle | `hireWorker`, `flowerCutCycleForYear` renewal | source-verified | supported |
| labour cost reconciliation | ledger payroll + per-cut labour + comp + PPE | source-verified | supported |
| cash/receivables/inventory/NAV | `postLedgerEntry`, `scoreFarmRun`, `detailedNavSync` | source-verified | supported |
| invariants / year rollover | `assertStandingDutiesState`, `assertHistoryAndGradedLots` | source-verified | supported |
| crew-to-delivery binding | absent (SL-05) | source-verified | **SL-05 (open)** |
| 365-day terminal state | no fixed-seed run performed | not runtime-probed | unverified |

**Trace:** repeated cycle → ledger/NAV → Night/year settlement → invariants. Technical support **partial** (SL-05, AUD-02 open). Economic viability **not verifiable** from source and reported separately.

**Verdict: partial (technical); economic verdict not verifiable.**

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `applyFlowerHarvestCompletion` (Flower cut labour line), `setStandingDuty`, `handHarvestLabourRequirementForCrop`, `workerSkillFactor`. Historical stage analysis above is retained.
