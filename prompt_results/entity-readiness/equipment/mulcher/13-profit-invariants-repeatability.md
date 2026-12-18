# Stage 13: Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Evidence class: **source-verified** for the ledger/invariant/scoring plumbing; **no runtime-probed** evidence exists for a completed season. Persona seed `mulcher-audit-seed-1`, ruleset `realism`, horizon 365 days — declared but NOT executed (fixed-seed dispatcher probe skipped per operator instruction).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all mulcher tools provider-visible |
| Reachable | PASS | gates/activation paths present |
| Executed | PARTIAL | handlers and Night systems source-wired; dispatcher path not re-probed |
| Effective | PARTIAL | state variables change in code; not observed in a run |
| Observable and recoverable | PASS | status/notice/alert surface present |
| Settled and durable | PASS | `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` present |
| Repeatable and economical | NOT VERIFIED | no 365-day or second-season run |

## Complete trace

- **Settlement plumbing:** every cash-moving action posts through `src/farmbench/engine/ledger.ts#postLedgerEntry` / `applyEffects`; `finance.cashCents` is recomputed from ledger balances; `src/farmbench/engine/tick.ts#runTick` advances the four-phase clock, runs systems in canonical order and calls `assertStateInvariants` each tick (lines 83–120).
- **Scoring:** `src/farmbench/engine/scoring.ts#scoreFarmRun` folds the same NAV components at opening and termination, with holding and forced-liquidation marks; machine resale is counted once (lines 780–781); bankruptcy forces liquidation basis.
- **Invariants:** `src/farmbench/engine/state/invariants.ts#assertStateInvariants` validates unique machine ids, bound-machine uniqueness, lay-up structure references, land/asset value bounds and notice stability; runs post-invoke (dispatcher) and per tick.
- **Persistence across boundary:** `condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `calibrationDays`, `coldExposureCount`, `lastMulchDay`, `intercrop.terminatedYearIndex` and `fieldHistory` are persisted fields that survive the year boundary; `layUpThroughYearIndex` carries winter cover into spring.
- **Economic reconciliation (not executed):** a fixed-seed path would be purchase/lease 1,200,000¢ new or 630,000¢ used (27,000¢/mo lease), diesel at 120¢/L + 15¢ delivery, 0.5 h attach + 8 kph travel, 100 h/500 km service quote, breakdown parts/downtime, 8,500¢ lay-up, 3% + 15,000¢ auction transport, and cover biomass N/residue credited where the model books them. No such run was performed, so no profitability figure is asserted.
- **Second season:** condition/hours/service/intercrop memory are persisted, but repeatability is not demonstrated by any executed run in this audit.

## Entity-specific checks

- Technical support is source-proven; economic viability is not established by any evidence in this pack.
- The used-purchase NAV haircut (MULCHER-M-02) is a disincentive that any profitability argument must absorb; the residue-calibration debit (MULCHER-M-01) and dual N authority (MULCHER-M-03) are remaining correctness gaps.

## Findings

- No new stage-specific finding. This stage is **Not verifiable** because runtime success was not re-probed; see [verification.md](verification.md).

Back to the [pack index](README.md).
