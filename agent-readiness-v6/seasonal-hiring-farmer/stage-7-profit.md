# Stage 7 — Profit — seasonal-hiring farmer

## Stage verdict

Not verifiable.

## Scope

Compare thin versus timely crews under a fixed seed through schedulable capacity, task quality, overtime, hiring surge, payroll fines, comp claims and emergency losses into cash and dual-basis NAV; verify a second peak cycle, year-boundary payroll state and terminal settlement.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | hire/payroll/schedule tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | hire and pay aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `invokeTool` idempotency/cash gate | Enforced | source-verified |
| Handler | hire, payroll, reserve handlers | Real handler | source-verified |
| Engine mutation | wages, premiums, claims, penalties to ledger | Mutates cash | source-verified |
| Scheduler / Night caller | `runNightDomainPasses`, `payrollPenaltyNight` | Runs | source-verified |
| Persisted state / invariants | `assertStateInvariants`, `assertFoundationSeams` | Guarded | source-verified |
| Observation | crew/pay readouts | Observable | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `scoreFarmRun`; reference artifact | Settled | committed-artifact |

## Positive path

A timely hire raises the hired-crew pool, payroll settles on time, and wages/premiums/penalties post to cash and NAV once through `scoreFarmRun`. Year-boundary payroll state is guarded by `assertStateInvariants`.

## Negative / guard path

No fixed-seed thin-versus-timely crew A/B was executed. The committed reference is profitable on seeds 2–3 and negative on seed 1, and no staffed-crew NAV reference exists. Source-only cannot establish persona profitability.

## Exact citations

- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/engine/state/invariants-foundation.ts#assertFoundationSeams` (`:36`)
- `docs/reference/scripted-year-baseline.json`

## Evidence labels

committed-artifact; source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| SH-07 | High | No staffed-crew reference or thin-vs-timely counterfactual; seed 1 negative. |
