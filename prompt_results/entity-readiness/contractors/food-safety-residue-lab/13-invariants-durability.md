# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict:** Not verifiable for a 365-day run; invariant/gate wiring is
source-verified.
**Evidence class:** source-verified; no runtime probe.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `assertStateInvariants` is exported and runs from `runTick` (`tick.ts:83`) and on persisted reads. |
| Reachable | Pass | Every validated tick calls the hub; the hub calls `assertFoodSafetyState` (`invariants.ts:176`). |
| Executed | Pass | `assertFoodSafetyState` validates `lotHoldUntilTick` (non-negative safe integer), `residueTestResult` shape/reason/riskPct/fineCents and `residueTestRetests` (`invariants.ts:496-556`). |
| Effective | Partial | `runTick` advances `clock`; `advancePhase` keeps ticks monotonic across the year boundary, so withdrawal clocks persist and drain. A held lot's gate code crashes the dispatcher (LAB-C1); a cash-short fine evaporates (LAB-H2); honey cannot sell (LAB-C2). |
| Observable / recoverable | Partial | Overflow/corruption throws a named `TypeError`; no repair path. `dispose_residue_failed_lot` and `clear_honey_residue` are the recoveries. |
| Settled / durable | Partial | Fee/fine ledger and lot result survive ticks; `residueFinePosted` keyed by year is invariant-checked as literal `true` (`invariants-extra.ts:3490`). |
| Repeatable / economical | Not verifiable | No fixed-seed 365-day run was executed. |

## Guard-path audit

| Guard path | Expected | Actual |
|---|---|---|
| Active withdrawal | Reject `WITHDRAWAL_ACTIVE`, no fee | yes (`residueLabGate`) |
| Positive screen | Reject sale, fine once, `RESIDUE_REJECTED` | yes on sale; fine skipped if cash short (LAB-H2) |
| Missing lineage | Reject `TRACEABILITY_INCOMPLETE` | yes on sale; honey lot always hits it (LAB-C2) |
| Apiary residue block | Reject honey | yes on sale; but harvest + `clear_honey_residue` bypass (LAB-H3) |
| Held lot | Reject `RESIDUE_HOLD_ACTIVE` | returns unregistered code → `HARNESS_ERROR` (LAB-C1) |
| Caller self-certify | Ignored/echoed | yes (`FORBIDDEN_RESULT_ARGS`) |
| Duplicate tool registration | Throw | yes (`registry.ts:948`) |
| Year boundary | Clock/keys survive | yes statically (year-scoped fine key; absolute ticks) |

## 365-day durability

- `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = 1460`
  (`core/calendar.ts:6-14`). Withdrawal clocks and `lotHoldUntilTick` are absolute ticks.
- `residueTestOutcome` draws use a stable coordinate (`rngPhaseCoordinate(0,'stable',…)`)
  so a replayed lot does not re-roll across days/phases.
- No harness fault was observed because no run was executed; the `RESIDUE_HOLD_ACTIVE`
  dispatch path is a statically identified crash source.

## Findings

- **LAB-C1**, **LAB-C2**, **LAB-H2**, **LAB-H3**, **LAB-M2**.
