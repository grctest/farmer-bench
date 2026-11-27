# Stage 1 — Orientation — spray-ticket writer

## Stage verdict

Partially functional.

## Scope

Use `get_field_status`, `get_spray_stop_status`, `get_observation` and `scout_field` to discover crop stage, scouting, trafficability, wind/rain, buffers, sensitive neighbours, inventory, qualified operators and next enabling tool before booking.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_spray_stop_status` `registry/observability.ts:1327`, phase `*`, readOnly | Exposed | source-verified |
| Provider schema / fallback / aliases | stop-status args via fallback keys | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; `availableToolsForState` | Enforced | source-verified |
| Handler | `observability.ts:1357` calls `sprayStopBreach`, `weatherForSprayStop` | Real read | source-verified |
| Engine mutation | None (read-only) | N/A | source-verified |
| Scheduler / Night caller | None | N/A | source-verified |
| Persisted state / invariants | `assertStateInvariants` | Guarded | source-verified |
| Observation | `buildObservation`; no `sprayTicketInputs` field | Partial | source-verified |
| Ledger / NAV / scoring | None at orientation | N/A | source-verified |

## Positive path

`get_spray_stop_status` composes field weather (`weatherForSprayStop`, `spray-ticket-terms.ts:226`) and a live `sprayStopBreach` (`spray-ticket-terms.ts:241`), so a wind breach is visible before or after booking. `observe-alerts.ts:866` names `get_spray_stop_status` as the enabling tool under leaf-wetness pressure.

## Negative / guard path

There is no `sprayTicketInputs` field in `buildObservation` and no `get_spray_ticket_brief` tool, so the agent must assemble ticket inputs from several reads. No consolidated brief names the next enabling tool for an incomplete ticket.

## Exact citations

- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (`:1327`)
- `src/farmbench/engine/spray-ticket-terms.ts#weatherForSprayStop` (`:226`)
- `src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach` (`:241`)
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts` (`:866`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| S-04 | Medium | No consolidated ticket brief or `sprayTicketInputs` observation field. |
