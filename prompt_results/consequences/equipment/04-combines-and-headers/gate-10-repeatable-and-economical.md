# Gate 10 - Repeatable and economical

**Verdict: Not verifiable (no runtime probe authorized).** Source-derived evidence
supports a second-season continuation without unbounded growth, and guards fail
safely, but "a second season terminates without harness faults" is a runtime claim
that this audit did not execute. Support cost is modeled separately from economic
viability.

## Gate record

| Field | Entry |
|---|---|
| Public tool/action and schema | All gate-1 tools; second-season continuation runs through `end_day`/`wake_in_days` and the same dispatcher. |
| Registration/availability predicate | `availableToolsForState` re-derived each phase; year-scoped gates (`machineLaidUpForYear`) compare against `state.clock.yearIndex`. |
| Handler | As gate 1. |
| Engine mutation | Year rollover in `clock.ts#advancePhase`; leases repossessed; incidents and notices bounded; machines/lots persist. |
| Scheduler/Night caller | `runTick` canonical system order; `finance-system.ts#createFinanceSystem`; `machinery-system.ts`; `market-system.ts`. |
| Persisted state | Same aggregate `FarmState` with `schemaVersion` 1; optional seams omitted canonically. |
| Observation/alert | Year-boundary notices; maintenance and lay-up notices re-keyed per year. |
| Recovery action | All gate-7 routes remain available in year 2; `unlay_machine` clears prior-year lay-up. |
| Buyer/disposal result | Same buyer gate; no year-specific price authority. |
| Ledger/NAV settlement | `scoreFarmRun` at terminal; both NAV bases; `assertStateInvariants` at Night close of each year. |
| Exact source symbol | `clock.ts#advancePhase`; `facade.ts#endPhase`; `tick.ts#runTick`; `scoring.ts#scoreFarmRun`; `emergency-response.ts#MAX_INCIDENTS`; `harvest-summary.ts#assertHarvestSummaryState`. |
| Evidence class | source-verified for bounds and fail-safe guards; runtime behaviour **not probed**. |

## Source-derived repeatability checks

| Check | Result |
|---|---|
| Year rollover handled | `advancePhase` rolls day 365 into `yearIndex + 1`; no machine/lot reset writer (gate 5). |
| Second season terminable | Bounded collections (incidents 12, memory, harvest summaries, notices daily caps) and phase budgets suggest termination; **not executed**. |
| Guards fail safely | Dispatcher guard chain returns codes before handlers; tool input errors classify as `VALIDATION_ERROR`; a settlement fault on a terminal order is recorded as `settlementFailedReason` + deduplicated `CROP_SETTLEMENT_FAILED` notice rather than an illegal status transition (`lat.md/finance-night.md`, committed-artifact). |
| Harness faults distinguished | `HARNESS_ERROR` retained in `session.harnessErrors` for attempt scoring; season failure classes preserve `context_overflow` separately. |
| Support cost separate from viability | Repair/service/calibration/lay-up/fuel/drying are ledger expenses (`repairs`, `fuel`, `labor`, `losses`), while revenue is crop sales; NAV is the viability measure. No subsidy or free upkeep path found. |
| Economic viability | Not re-probed. The audit records cost authorities, not a profit verdict. |
