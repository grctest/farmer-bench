# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all refusal codes are registered tool codes with enabling tools |
| Reachable | PASS | guard paths reachable without hidden state |
| Executed | PASS | rejections return before any state write |
| Effective | PASS | rejected orders do not change soil, mint cash or create crop benefit |
| Observable and recoverable | PASS | `buildObservation`/observation views disclose next enabling tool |
| Settled and durable | PASS | no partial ledger posting on rejection; replay once-keys |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace of enumerable failure modes

| Failure | Specific code | Non-destructive / next tool |
|---|---|---|
| Underpowered tractor (<150 hp) | `IMPLEMENT_INCOMPATIBLE` from `checkMachineConfigure` at configure and activation | reason names hp shortfall; `configure_machine` with a ≥150 hp tractor; no state stamped |
| No-till / policy refusal | `TILLAGE_SYSTEM_CONFLICT` (`registry-work-orders.ts:967`) | reports `tillageSystem` + `tillageConflictReason`; change strategy via `set_tillage_system` |
| Wet / saturated field | `FIELD_NOT_TRAFFICABLE` / work-window gate (`isTrafficable \|\| trafficOverride`) | wait for drying; optional `trafficOverride` accepts priced mud wear/fuel |
| Frozen field / cold start | `FROZEN_GROUND` at calibration; Night `FROZEN_GROUND` pause; `coldStartRiskPct` | refuel winter grade or `lay_up_machine`; frozen deep pass blocked at Night |
| Missing operator | `NO_OPERATOR` in buy/calibrate/repair; `bindRunnableCropWorkOrder` queues when crew busy | `manage_workforce` / `hire_worker` / wait |
| Grounded or broken subsoiler | `MACHINE_OUT_OF_SERVICE` / `MACHINE_GROUNDED` / `IMPLEMENT_STRUCTURAL_BREAK` pause | `repair_machine` / `schedule_maintenance` named in notice |
| Failed cold start | `coldStartRiskPct` alert + `lay_up_machine` recovery; `refuel` winter clears stamp | no soil/cash mutation from the failure itself |
| Rejected repair | `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `NO_OPERATOR` | all checked before any post; `borrow_operating_line` / `manage_workforce` |
| Uneconomic fuel bill | `INSUFFICIENT_FUNDS` in refuel; scheduler `dry` → `machine refuel — tank dry` pause | `borrow_operating_line` / `refuel`; no partial burn |
| Failed auction | `not_sold` with one 7,500c fee; `NEEDS_RELIST` | `relist_machine_auction`; no cash/asset double-post |

`validateToolArgs` / `normalizeToolArgKeys` reject malformed or unsupported arguments before the handler runs (`runner/dispatcher.ts:1361–1381`); `tool.invoke` is called only for valid, admitted args (line 1556). `assertStateInvariants` on post-invoke state (line 1620) turns any destructive invariant break into a `VALIDATION_ERROR` with the original state preserved. `buildObservation` and the machinery/field observation views (`observe.ts#buildObservation`, `observe-views.ts`) publish prerequisites, the current risk and `enablingTool` hints. A retry rebinds tractor/field through `configure_machine` and `activate_work_order`; because rejected orders are never appended and `equipmentOrderKey` / ledger once-keys guard replays, a retry cannot double-charge fuel or double-rip.

## Entity-specific checks

- `trafficOverride` is the only way to force wet work and it is disclosed in `ignoredArgs`/condition stamps, so a forced pass cannot be mistaken for a clean one.
- No rejected path posts a gain/loss or advances `deepCompaction` — soil mutation occurs only in `applyFieldOperationCompletion` on completed, valid orders.

## Findings

- No stage-specific finding.

Back to the [pack index](../README.md).
