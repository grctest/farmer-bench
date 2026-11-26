# Stage 11 — Observation and the next enabling tool

**Stage verdict: Partially functional.** Quotes, standing, bookings, seed
availability, soil temperature and `allowExternalLabor` are all published
somewhere in the public surface, and the enabling rejection names
`plant_field`. No drill-specific alert fires, the booking record omits
service/field, and `contractorSource` is on a different tool than the prompt
expects.

## Persona anchors

Seed `1`, `standard`, day 1–365. The persona reads observation each Morning,
consults `get_contractor_market` for the 8-week drill surface, and follows the
named enabling tool rather than guessing.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| 8-week quotes disclosed | source-verified | `machinery.ts:206-233`, `:854-869` | pass (read tools) |
| Booked share / remaining crew-days | source-verified | `contractor-capacity.ts#contractorWeekQuote` :229-256; `machinery.ts:214-226` | pass |
| Booked week/field/locked cost in observation | source-verified | `observe.ts:1503-1513`, `observe-views.ts:2372-2384` | partial — no field/service — CD-08 |
| Seed availability in observation | source-verified | `observe.ts` inventory/observation views; `get_inventory` | pass via general inventory |
| Soil temperature disclosed | source-verified | `registry/observability.ts:255`, `registry/scheduler.ts:139-150`; `plant_field` response :1089-1090 | pass |
| `allowExternalLabor` disclosed | source-verified | `observe.ts:1749` | pass |
| Enabling rejection names `plant_field` | source-verified | `machinery.ts:975-992`; `COLD_SEEDBED_ZERO_YIELD` `registry-work-order-planting.ts:940` | pass |
| Alerts point to next action (rebook/meet quote/buy seed/wait soil/plant/cancel) | source-verified | `machinery.ts` failure data; `observe-alerts.ts` generic payable wall :20; `profit-opportunities.ts:296-301` (`custom_capacity` lever) | partial — no dedicated drill alert chain |
| `contractorSource` in `get_shared_market` | source-verified | `foundation.ts:612-620` | **no** — CD-03 |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `get_observation` (no args), `get_machinery_status`, `get_contractor_market`, `get_competitors`, `get_shared_market`, `get_fields`, `get_inventory`, `get_profit_levers`. |
| Registration / availability predicate | All read tools phase `*`; no external-labour gate. |
| Handler | `observe.ts#buildObservation`; `machinery.ts:190-304, 851-883`; `advanced-systems.ts:1790-1814`; `foundation.ts:817-819`. |
| Engine mutation | None. |
| Scheduler/Night caller | Observation is built from state after ticks; no mutation. |
| Persisted state + invariants | Reads `state.scheduled`, `state.reputation`, `state.fields`, `state.inventory`, `state.runConfig`. |
| Observation / alert | `observe-views.ts:2372-2384` contractor bookings; `observe.ts:1749` allowExternalLabor; `observe-alerts.ts:20` obligations wall; settlement notices `coop-system.ts`. |
| Ledger / NAV settlement | None at observation stage. |
| Exact source symbols | `observe.ts#buildObservation`, `observe-views.ts#contractor`, `machinery.ts#get_machinery_status#getContractorMarketToolEntry`, `advanced-systems.ts#competitorsTool`, `foundation.ts#sharedMarketReport`, `enabling-tool-integrity.ts#validateRegisteredToolReference`, `profit-opportunities.ts#PROFIT_LEVERS`. |
| Evidence class | source-verified. |

## Gate disposition

- **Exposed / Reachable:** pass.
- **Executed / Effective:** pass for reads; enabling references are validated against the live registry (`enabling-tool-integrity.ts:87-138`, installed at `registry.ts:444`) so `plant_field` is a real registered tool.
- **Observable/recoverable:** partial — CD-03, CD-08 and the absence of a dedicated drill alert sequence.
- **Settled/durable:** not applicable.
- **Repeatable/economical:** not verifiable.

## Related findings

CD-03, CD-04, CD-08.
