# Stage 7 — Observation and alerts (`skid_loader_forks`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tools | `get_machinery_status` (phase `*`), `configure_machine` result, `get_observation`, `get_work_orders`, `get_notices`. |
| Registration | Single status entry, read-only admitted in all phases. |
| Handler | Publishes condition/hours/service/odometer/grounded/delivered/fuel/cold/lease/lay-up/attachment and resale/sale quotes per machine (`registry/machinery.ts:743-855`). |
| Engine/scheduler | Shared read authorities `lowFuelReserveObservation`, `machineHoursUntilService`; mismatch rejections name enabling tools. |
| State/invariants | Read-only. |
| Observation/alert | `buildObservation` includes fuel reserve rows (`observe.ts:184-201`) and v6 machine rows with condition/grounded/available/cold-risk plus `enablingTool: repair_machine` (`observe-views.ts:1522-1541`). |
| Ledger/NAV | Quotes disclosed (`registry/machinery.ts:842-854`). |
| Symbols | `registry/machinery.ts:694-860`; `observe.ts#buildObservation`; `machinery.ts#lowFuelReserveObservation`. |

**Evidence matrix:** condition/hours/attachment/service due — source-verified; next enabling tool — source-verified; published burn rate — source-verified gap (`pumpRateLPerHour: null`, FRK-04).

**Regressions:** positive — status shows a separate forks row after purchase; negative — grounded forks row includes `repair_machine` with no cash mutation.
