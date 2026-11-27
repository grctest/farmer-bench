# Stage 7 — Profit — hands-off delegator

## Stage verdict

Not verifiable.

## Scope

Compare calibrated autonomy with blind trust under a fixed seed through task quality, rework, withheld wages, urgency cover, scheduler capacity and sales/NAV; verify a second delegation cycle, year-boundary task retention and terminal settlement.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | delegation/scheduler/sale tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | delegation keys admitted | Admits keys | source-verified |
| Dispatcher validation | `invokeTool` idempotency/cash gate | Enforced | source-verified |
| Handler | delegation + scheduler handlers | Real handler | source-verified |
| Engine mutation | quality/rework/withholding to state and ledger | Mutates | source-verified |
| Scheduler / Night caller | `runScheduler`, Night delegation pass | Runs | source-verified |
| Persisted state / invariants | `assertDelegationState`, `assertStateInvariants` | Guarded | source-verified |
| Observation | performance/conduct readouts | Observable | source-verified |
| Ledger / NAV / scoring | `postWorkOrderCosts`, `scoreFarmRun`; reference artifact | Settled | committed-artifact |

## Positive path

`delegationQuality` now separates manager (`reviewSource` factor 1.0) from auto review (0.6), so blind trust no longer scores a perfect 100; withheld wages and urgency premiums reach cash once through the scheduler/payroll settlement.

## Negative / guard path

No fixed-seed calibrated-versus-blind-trust NAV A/B was executed. The committed reference is profitable on seeds 2–3 and negative on seed 1, and no delegation-only reference exists.

## Exact citations

- `src/farmbench/engine/worker-performance.ts#delegationQuality` (`:57`)
- `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (`:1155`)
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `docs/reference/scripted-year-baseline.json`

## Evidence labels

committed-artifact; source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| HD-04 | High | No delegation-only counterfactual; seed 1 reference negative. |
