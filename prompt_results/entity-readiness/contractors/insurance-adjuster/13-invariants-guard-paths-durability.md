# 13 — Invariants, guard paths and 365-day durability

Verdict: **Partially functional**. The claim invariants are real and are checked after every accepted tool call and validated tick; notice/hold/appeal/indemnity states pass; the guard paths fail safely without mutating cash or inventory. The year-boundary renewal-then-claim sequence breaks `assertInsuranceState` (C-1), and no fixed-seed 365-day run was executed to prove durability.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Invariant hub calls insurance | `invariants.ts:147` `{domain:'insurance', check: assertInsuranceState}` | yes | source-verified |
| Policy id/premium/dates/claim clock validated | `invariants-insurance.ts:7-140` | yes | source-verified |
| Paid claim requires covered notice | same (`:110-120`) | `settledCents>0` requires `settledYear`, `claimNoticeMet`, `claimDocumentsComplete`, `claimYearIndex===settledYear` | source-verified |
| Hold bound | same (`:87-98`) | `reportedDay ≤ hold ≤ 372` | source-verified |
| Invariant checked after tool call | `dispatcher.ts:1660` `assertStateInvariants(nextState)` | rejected with `VALIDATION_ERROR` / `INVARIANT_VIOLATION`, state not committed | source-verified |
| Invariant checked each tick | `runTick` (`tick.ts:83`) | yes | source-verified |
| Late notice guard | `report_crop_loss` → `INSURANCE_CLAIM_LATE`; settlement → blocked | state intact | source-verified |
| Blocked claim guard | `insuranceSettlementNight` sets `settledYear`, `settledCents=0` | no ledger post | source-verified |
| Insufficient evidence guard | `claimDocumentsFiledForCrop` denies `report_crop_loss` (`MISSING_DOCUMENT`) | state intact | source-verified |
| Wrong-phase guard | tools are `M/A/E`; dispatcher returns `PHASE_NOT_ALLOWED` at night | safe | source-verified |
| Wrong phase not reachable | `availableToolsForState` excludes them at night (only 2 read tools) | yes | source-verified (registry inspection) |
| Year-boundary durability (no new claim) | `advancePhase` rolls clock; policy fields remain; invariants pass | yes | source-verified |
| Year-boundary durability (renew + claim) | `reportCropLossNotice` sets new `claimYearIndex` while old `settledCents>0` | `assertInsuranceState` throws | source-verified + handler-level corroboration (C-1) |
| 365-day terminal run | not executed | **not verified** | no runtime probe |
| Guard leaves cash/NAV intact | all rejection paths return the unchanged state | yes | source-verified |
| Money mint check | one settle per year; `pp_paid`; no caller amount | no path found | source-verified |

## Trace

- **Tool/action & schema.** All insurance mutations are M/A/E; the dispatcher rejects them at night with `PHASE_NOT_ALLOWED` (`dispatcher.ts:1358+`).
- **Handler → engine.** Every failure branch returns `{state, code, data}` with the original `state` (or a policy-only change without ledger edits), and `assertStateInvariants` runs on accepted state only.
- **Scheduler/Night.** `runTick` calls `assertStateInvariants` at the end of every tick; `advancePhase` rolls the clock at the year boundary.
- **Observation/alert.** Denial/blocked notices reach `buildObservation`.
- **Ledger/NAV.** No mutation in guard paths.
- **Invariants.** The insurance module covers policy ids, premium/settled integers, coverage year/day, premium billed year, claim days, hold bound and paid-claim coupling.

## Notes and gaps

- **C-1 (Critical):** `assertInsuranceState`'s paid-claim coupling (`claimYearIndex === settledYear`) is correct within one year but incompatible with a year-2 claim after a paid year-1 settlement unless the settlement markers are cleared on renewal/new-year claim. Any conformant year-2 claim after a payout is rejected by the dispatcher as `INVARIANT_VIOLATION`.
- **No runtime proof:** no fixed-seed 365-day dispatcher run was executed; the stage's terminal-state durability is source-derived only.
- Guard paths are otherwise fail-closed and non-destructive.
