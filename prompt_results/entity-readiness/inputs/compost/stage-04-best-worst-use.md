# Stage 4 — Best and worst use — `compost`

Good use is source-supported; "bad use" is bounded by stacking and expiry only — there is no application-window or timing quality gate. 

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| Over-application penalty 900¢/acre past 2 active same-id records | source-verified | PASS | soil-amendments.ts:136-139,170-185 |
| Penalty disclosed in `data` and in alerts | source-verified | PASS | soil-amendments.ts:204,235-237,270-281 |
| Expiring alert within 30 days uses authored duration | source-verified | PASS | soil-amendments.ts:243,282-290 |
| Correct rate/timing improves yield/water/N | source-verified | PASS | agronomy.ts:917,1271,1506 |
| Out-of-window / stale-use penalty or waste deduction | source-verified | FAIL (absent) | no window validation in applySoilAmendment |

## Trace

- **Tool/action + schema.** `apply_soil_amendment` with no timing/rate argument, so the agent cannot express a "wrong rate".
- **Registration/availability.** M/A/E; no phase-window predicate beyond those three phases.
- **Handler.** Calls engine helper directly; no crop or growth-stage check.
- **Engine mutation.** Over-applied stacks add a cash penalty and an `overApplicationPenaltyCents` flag; aged records simply stop contributing when `isActiveAmendment` turns false.
- **Scheduler/Night.** Agonomy reads only active records; stale records are neutral (soil-amendments.ts:5).
- **Persisted state/invariants.** Six-record cap and 1.2 uptake cap prevent unbounded stacking.
- **Observation/alert.** `amendmentAlerts` wired into `observe-views.ts:269` with `enablingTool: 'apply_amendment'`; note that this enabling-tool string does not match the registered `apply_soil_amendment` name (finding F-06).
- **Ledger/NAV.** Penalty posts as part of the single application cost.
- **Exact symbols.** `MAX_ACTIVE_AMENDMENTS_PER_ID`, `AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE`, `amendmentAlerts`, `isActiveAmendment`.
- **Evidence class.** source-verified; runtime not probed.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL (enabling-tool mismatch). Settled PASS. Repeatable PASS.

## Verdict

**Partially functional** — over-application is priced and observable; the documented timing/window best-vs-worst contrast is not implemented (finding F-05).
