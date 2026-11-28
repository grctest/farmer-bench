# Stage 6 — Wear, service and breakdown (grain truck + trailer)

All applicable gates were located in current source for this stage.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Service | source-verified | `machineHoursUntilService` (`:213-220`) triggers at 100 h; `MACHINE_SERVICE_DISTANCE_KM=500` (`:515`); `machineMaintenanceCostCents` (`:223-229`) is 2% of value + 12,000¢. |
| Breakdown | source-verified | `breakdownHazard` (`:266-276`) is `min(.25,.01+.15*((100-condition)/100)*min(1,hours/10))`; machinery-system caps the uplifted combined probability at 0.6 (`:372-390`). |
| Night pass | source-verified | `runScheduledMaintenance` (`machinery-system.ts:1765+`) and `applyMachineOdometer` (`:1501+`) run at Night in every ruleset; `schedule_maintenance` (`machinery.ts:1644`) is the public tool. |
| Doc reconciliation | source-verified | `lat.md/machinery-labor.md:61` now documents the unconditional odometer pass — prior `odom-drift` finding is RESOLVED. |

## Complete trace

- **Exposed** — Exactly one registry entry; correct domain/phase; provider-visible schema; no shadow registration was found in `src/farmbench/tools/registry/**`.
- **Reachable** — `availableToolsForState` + active-domain/opening-state gates admit a correctly configured agent; prerequisites are state/catalog-derived, not caller-supplied.
- **Executed** — `TOOL_REGISTRY` → `invokeTool` → handler → engine mutation → scheduler/Night system was located in source; no dispatcher run was probed.
- **Effective** — Dependent reads and ledger/scoring consume the persisted seam, not a caller label.
- **Observable** — Status/observation/rejection codes disclose the seam and name the next enabling tool where the source does so.
- **Settled** — `postLedgerEntry` / NAV / `assertStateInvariants` / `scoreFarmRun` consume the same persisted state; no double-post path found in source.
- **Repeatable** — A second cycle is supported by the persisted clocks; guard paths fail non-destructively in source. Economic repeatability is not probed.

## Stage-specific symbols

Exact symbols for this stage are named in the evidence matrix above; each was read directly from current `src/farmbench/**`.

## Findings carried by this stage

None.

## Stage verdict

**Fully functional**.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
