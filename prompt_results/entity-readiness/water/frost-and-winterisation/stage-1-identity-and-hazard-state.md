# Stage 1 — Identity and hazard state

Verdict: **Fully functional** [source-verified]. The frost/winterisation/burst outcomes are persisted field/right state with live readers, not catalog sources or notices. (One observability exception — FW-01 — is tracked in stage 10.)

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_winterisation_status` registered once at `tools/registry/infrastructure.ts:593`; `get_water_status` at `tools/registry/water.ts:117`; `manage_water_ops action:status` at `tools/registry/water-operations.ts:346`. |
| Reachable | Pass | `get_winterisation_status` phase `'*'`; `get_water_status` phase `'*'`; no domain prerequisite. |
| Executed | Pass | Handlers read persisted `field.winterisedYearIndex/winterisedDay`, `field.burstUntilDay`, `state.water.rights`, `state.clock`. |
| Effective | Pass | `winterisationStatus` derives `winterised`/`overdue`/`dueDay` from the stamp; `burstActive` compares `absoluteDay(clock) < field.burstUntilDay`. |
| Observable/recoverable | Partial | Deadline/flag/window disclosed, but a dryland field is over-alerted (FW-01) and an active burst has no proactive alert (FW-06). |
| Settled/durable | Pass | Stamps survive the tick; invariants validate `expiresYearIndex`, `usedMl`, well capacity. |
| Repeatable/economical | Pass (static) | Stamp is year-scoped; a second `repair_burst_pipe` cannot double-charge (`burstCostPosted`). |

## Complete trace

- **Public tools/actions & schema**: `get_winterisation_status` (`tools` fallback keys `action,fieldId,field_id`), `get_water_status` (`get_status`, phase `'*'`), `manage_water_ops` (`action:status`), `get_field_status` (reads `fieldWaterBudgetView`).
- **Registration/availability**: `tools/registry/infrastructure.ts:590-649`; `tools/registry/water.ts:113-314`; `tools/registry/water-operations.ts:84-95`.
- **Handler**: `get_winterisation_status` filters `hasIrrigationSystem(...)` and returns `deadlineDay: WINTERISATION_DEADLINE_DAY`, `burstRepairCostCents: BURST_PIPE_REPAIR_COST_CENTS`, per-field `status`, `daysUntil`, `burstActive`, `burstUntilDay`, and `enablingTool` (`repair_burst_pipe` when active, else `winterise_irrigation` when not winterised). `get_water_status` returns `winterisation: winterisationStatus(...)` and `burst: burstActive(field, clock)` per field.
- **Engine mutation**: none in these reads; `winterisationStatus` (`water-rights.ts:1062-1076`) is pure; `burstActive` (`:1137-1145`) is pure.
- **Scheduler/Night caller**: Night burst stamping at `agronomy-field-weather.ts:250-298` (gated on `hasIrrigationSystem`), applied at `agronomy.ts:2180-2193`.
- **Persisted state/invariants**: `field.winterisedYearIndex`, `field.winterisedDay`, `field.burstUntilDay`, `field.burstCostPosted` (augmentations at `water-rights.ts:45-54`); `water.rights[].expiresYearIndex`, `usedMl` validated in `state/invariants-sensing-marketing-water.ts:359-407`.
- **Observation/alert**: `observe.ts:3184-3195` (`extendedSystems.winterisation` advisory block), `observe-views.ts:2933-2954`, `observe-alerts.ts:1275-1293` (FW-01).
- **Ledger/NAV settlement**: none for the reads; the hazard consequences settle in stage 11.
- **Exact symbols**: `water-rights.ts#WINTERISATION_DEADLINE_DAY` (=280, `:1032`), `#winterisationStatus` (`:1062`), `#burstPipeOutcome` (`:1093`), `#BURST_PIPE_REPAIR_COST_CENTS` (=65,000, `:1041`), `#BURST_REPAIR_WINDOW_DAYS` (=21, `:1044`), `#burstActive` (`:1137`), `#absoluteDay` (`:1047`).
- **Evidence class**: source-verified.

## Notes

- `frostPlantingGate` (`:1322`) is a forecast gate, not stored state; its risk value is stamped into the planting work order (`frostStandFailed`) and reaches yield via `crop-completion.ts:954` — see stage 7.
- `FROST_CROP_HARDINESS_C` lives in `weather.ts:55` and is re-exported by `water-rights.ts:1260`; `FROST_TENDER_CROPS` is its key set (`:1297`). The prior report's WF-08 drift is **resolved**.
- No catalog source is mistaken for a hazard: `catalog/data/water/water.json` lists supply sources only (`domestic_well`, `river_surface_right`).
