# Stage 7 — Observation and alerts (`skid_loader_blade`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `get_machinery_status` (phase `*`), `configure_machine` result, `get_observation`, `get_work_orders`, `get_notices`. |
| Registration | Read-only tools admitted in all phases including reflection (`lat.md/tools.md`); single status entry. |
| Handler | Per-machine condition, engine hours, service countdown, odometer, grounded/delivered, fuel/cold regime, lease/lay-up, attachment header ids and resale/sale quotes (`registry/machinery.ts:743-855`). |
| Engine/scheduler | `lowFuelReserveObservation` and `machineHoursUntilService` are shared read authorities; mismatch alerts name `configure_machine`/`buy_machine`. |
| State/invariants | Read-only; no mutation. |
| Observation/alert | `buildObservation` publishes per-machine fuel reserve (`observe.ts:184-201`) and v6 machine rows with condition/grounded/available/cold-start risk plus `enablingTool: repair_machine` when needed (`observe-views.ts:1522-1541`). |
| Ledger/NAV | Quotes disclosed (`saleQuoteCents`, `fullConditionValueCents`, `conditionAtResaleCents`, `:842-854`). |
| Symbols | `registry/machinery.ts:694-860`; `observe.ts#buildObservation`; `machinery.ts#lowFuelReserveObservation`. |

**Evidence matrix:** condition/hours/attachment/service due — source-verified; next enabling tool — source-verified (`observe-views.ts:1538-1540`); published burn rate — source-verified gap (`pumpRateLPerHour` null for blade, BLF-04).

**Regressions:** positive — status shows a separate blade row after purchase; negative — grounded blade read carries `repair_machine` and mutates no cash.
