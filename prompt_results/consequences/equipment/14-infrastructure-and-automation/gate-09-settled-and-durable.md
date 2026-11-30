# Gate 09 — Settled and durable

Repairs, maintenance, energy and liability entries, receivables and NAV post once and
survive replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Dispatch derives an idempotency key per call so replays cannot double-post | `src/farmbench/runner/dispatcher.ts#invokeTool` (per `lat.md/navigation.md`) — committed-artifact |
| Registration/availability predicate | Per-event, per-construct and per-year stamps block duplicate effects | `src/farmbench/engine/infrastructure-assets.ts#lastStormDamageEventId`, `#lastConstructWorkOrderId`, `src/farmbench/engine/automation-assets.ts#lastMaintenanceYearIndex` |
| Handler | Two construct work orders on one asset cannot double-restore (stamp checked) | `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` |
| Engine mutation | Annual maintenance accrues once per asset per year; energy settles once per season | `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance`, `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` |
| Scheduler/Night caller | Night settlement passes post ledger entries once per night close | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | Maintenance year, failure year/day and blockage persist across rollover | `src/farmbench/engine/infrastructure-assets.ts#InfrastructureAssetState` |
| Observation/alert | Duplicate inspection/repair cannot re-emit settled effects | `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` |
| Recovery action | Second repair/maintenance claims in the same year are priced no-ops | `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` |
| Buyer/disposal gate | Disposal proceeds deterministic on persisted liability | `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` |
| Ledger/NAV settlement | Opening/terminal NAV on both bases; invariants asserted on Night close; succession transfer preserves stamps | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional
Evidence class: source-verified (dispatcher idempotency: committed-artifact via design doc)
