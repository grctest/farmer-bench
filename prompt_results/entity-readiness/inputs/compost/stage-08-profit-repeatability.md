# Stage 8 — Profit, invariants and repeatability — `compost`

Multi-year persistence and invariant coverage are source-supported. Profitability and a fixed-seed 365-day terminal run are **not verifiable** in a source-only audit and were not probed. 

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| Authored duration survives day/year boundary (`durationDays`, `untilYearIndex`) | source-verified | PASS | soil-amendments.ts:100-130,192-204 |
| Invariant hub live at phase boundaries | source-verified | PASS | state/invariants.ts:104; tick.ts:19 |
| Ledger/cash settle once | source-verified | PASS | soil-amendments.ts:206-230 |
| Scoring includes crop quality/soil effect | source-verified | PASS | scoring.ts:968 |
| Fixed-seed year reaches terminal state without harness faults | runtime-probed | NOT PROBED | no dispatcher probe authorized |
| Compost-attributable profit for seed 1001 | source-verified | NOT VERIFIABLE | no counterfactual in source |

## Trace

- **Tool/action + schema.** `apply_soil_amendment` repeated on later days/years.
- **Registration/availability.** As stage 1.
- **Handler.** Same deterministic helper; second-season record appends with new year stamp.
- **Engine mutation.** Each season's record is independent; up to 6 retained.
- **Scheduler/Night.** Night agronomy recomputes from active records each day.
- **Persisted state/invariants.** `assertStateInvariants` (state/invariants.ts:104) and amendment record shape invariants.
- **Observation/alert.** Status tool reports all retained records.
- **Ledger/NAV.** One cost posting per application; value through sale.
- **Exact symbols.** `assertStateInvariants`, `scoreFarmRun`, `computeNav`, `amendmentDurationDays`.
- **Evidence class.** source-verified for structure; economic result not verified.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS (structural). Economically NOT VERIFIABLE.

## Verdict

**Partially functional** — technical repeatability source-supported; economics explicitly not claimed.
