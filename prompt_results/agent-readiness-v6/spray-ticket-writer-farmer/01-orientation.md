# 85 Stage 1 — Orientation

Gate: **Partial** (source-verified). Reads exist before booking, but the booked ticket's own stop rule is not read back.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Tools | `get_field_status`, `get_spray_stop_status`, `get_observation`, `scout_field` all registered; `get_spray_stop_status` order 1.96, domain `observe`, phase `*`, readOnly | `tools/registry/observability.ts:2691-2764` |
| Schema | `get_spray_stop_status` accepts `fieldId/field_id` + optional `stopRule`; no `workOrderId`/`orderId` parameter | ibid. 2700-2720 |
| Availability | phase `*`, no prerequisite predicate → always available | ibid. |
| Handler/engine | computes work-window + `sprayStopBreach({effectData:{stopRule: callerRule}, weather: weatherForSprayStop(seed,field,day)})` | ibid. 2721-2731; `engine/spray-ticket-terms.ts:247-279` |
| Scheduler/Night | n/a (read) | — |
| Persisted/invariant | none (read-only) | — |
| Observation | returns `breach`, formatted rule, `enablingTool: breach? manage_work_windows : spray_field` | ibid. 2744-2759 |
| Ledger/NAV | none | — |

## Trace notes

- **Ticket inputs are NOT visible from booked orders here:** the handler builds `stopRule` solely from caller args (`input['stopRule'] ?? input['stop_rule']`, numbers only). With no arg, `stopRule={}` and `sprayStopBreach` returns `{breached:false}` (`spray-ticket-terms.ts:267`). An agent that wrote a ticket yesterday cannot ask "does my booked order breach today?" — it must re-supply the rule from memory. This directly fails §3.1 "visible before booking, not only after a breach" for the stop dimension. → Finding T-04.
- Wind/rain/buffers/sensitive neighbours are observable via `get_field_status`/`get_observation`/`scout_field` (present in registry; not exhaustively re-traced here — source-verified existence in `tool-catalog.md` + observability entries).
- If `context.seed` is undefined the tool silently reports `breached:false` (line 2722-2723) rather than an error — a false-safe read. → T-04 (minor part).

## Claim labels
All source-verified. Runtime behaviour not re-probed.
