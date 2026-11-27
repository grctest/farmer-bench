# Stage 7 — Observation and alerts (`skid_loader_bucket`)

**Stage verdict: Functional (source-verified).**

## Full trace

| Gate | Evidence |
|---|---|
| Tools | `get_machinery_status` (phase `*`), `configure_machine` result, `get_observation` / `get_work_orders` / `get_notices`. |
| Schema/registration | All generated closed schemas; read-only tools admitted in every phase, including reflection per `lat.md/tools.md`. |
| Handler | Status maps every machine to condition, hours, service countdown, odometer, grounded/delivered, fuel reserve, cold regime, lease/lay-up state, attachment and resale/sale quotes (`registry/machinery.ts:743-855`). |
| Engine | `lowFuelReserveObservation` and `machineHoursUntilService` are the single authorities used by both status and observation. |
| Scheduler/Night | Paused order alerts name both `repair_machine` and `activate_work_order`; mismatched implement rejections name `configure_machine`/`buy_machine`. |
| Persisted state/invariants | Observation is read-only; no mutation. |
| Observation/alert | `buildObservation` includes per-machine fuel reserve rows (`observe.ts:184-201`) and v6 machine rows with condition/grounded/available/cold start risk and enabling tool (`observe-views.ts:1522-1541`). |
| Ledger/NAV | `saleQuoteCents`, `fullConditionValueCents`, `conditionAtResaleCents` are disclosed (`:842-854`). |
| Exact symbols | `registry/machinery.ts#machineryToolEntries` status entry; `observe.ts#buildObservation`; `machinery.ts#lowFuelReserveObservation`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| Condition, hours, attachment state, service due | source-verified | Fields present per machine in status response; `attachmentId` distinguishes bucket from base loader. |
| Next enabling tool | source-verified | Grounded machine rows carry `enablingTool: repair_machine` (`observe-views.ts:1538-1540`); omission of operation at configure names `start_work_order` (`registry/machinery-configure.ts:158-162`). |
| `pumpRateLPerHour` for the bucket | source-verified (gap) | Status resolves `fuel_l_per_hour` from the bucket's catalog row, which is null (`:833-835`); the effective 5 L/h fallback is not published here — part of SLB-04. |

**Findings:** SLB-04 (Low). **Regressions:** positive — after buying a bucket, status shows an extra machine row with `attachmentId` and a 70 L tank; negative — a grounded bucket row includes `enablingTool: repair_machine` and no cash mutation occurs from the read.
