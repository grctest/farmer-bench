# Stage 7 — Profit and repeatability — label-compliant applicator

## Stage verdict

Not verifiable.

## Scope

Complete legal and rejected spray cycles, recovery/rebooking and a second mode rotation within 365 days; separate technical support from economic viability.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | spray and activation tools across M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | ticket + mode keys admitted | Admits keys | source-verified |
| Dispatcher validation | `invokeTool` idempotency + budgets | Enforced | source-verified |
| Handler | work-order create/activate/complete chain | Real handler | source-verified |
| Engine mutation | `applySprayWorkOrder`, inventory draw, ledger post | Mutates | source-verified |
| Scheduler / Night caller | `runScheduler`, Night complaint pass | Runs | source-verified |
| Persisted state / invariants | `assertStateInvariants` survives ticks/year | Guarded | source-verified |
| Observation | observation + alerts | Observable | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `scoreFarmRun`; reference artifact | Settled | committed-artifact |

## Positive path

A legal spray books, activates, completes, posts inventory/cost once and closes REI; a rejected spray leaves state unchanged and can be rebooked after the reason clears. `withRecordedSprayMode` records the mode of action for later resistance accounting.

## Negative / guard path

No fixed-seed 365-day persona run was executed, so a second within-season rotation and label-clean profitability are not demonstrated. The committed reference year is profitable on seeds 2–3 and unprofitable on seed 1; reference profitability is not label-discipline profitability.

## Exact citations

- `src/farmbench/runner/dispatcher.ts#invokeTool` (`:798`)
- `src/farmbench/engine/scheduler/index.ts#runScheduler` (`:343`)
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `docs/reference/scripted-year-baseline.json`

## Evidence labels

committed-artifact (reference baseline); source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| L-07 | High | No label-clean versus ungated persona counterfactual; seed 1 reference is negative. |
