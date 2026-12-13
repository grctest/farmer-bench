# Stage 1 - Orientation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** unless
noted.

## Verdict

**Fully functional for discovery, with one friction point.** The four named
reads exist, are provider-visible and phase-open, and they disclose field
state, the spray work window and a stop-cutoff check. The gap is that
`get_spray_stop_status` does not read the booked ticket: it takes a caller
re-supplied `stopRule`, so the agent must remember its own cutoff.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `get_observation` | order 0, phase `*` | observe entry | none (read) | - | - | full `Observation` | - | `src/farmbench/tools/registry/observe.ts:315`; `buildObservation` | source-verified |
| Exposed | `get_field_status` | order 1.5, phase `*`, readOnly | observability entry | none | - | reads field/stand/REI | field view | - | `src/farmbench/tools/registry/observability.ts:500` | source-verified |
| Exposed | `get_spray_stop_status` | order 1.96, phase `*`, readOnly, `observe` | `src/farmbench/tools/registry/observability.ts:2825-2908` | none | - | caller `stopRule` only | workWindow.spray, breach, enablingTool | - | `getSprayStopStatus` | source-verified |
| Exposed | `scout_field` | `field_work`, phase `M/A/E` | `src/farmbench/tools/registry/field-work.ts:698` | scouting history | booking gate reads it | scouting record | pest/threshold view | - | `scout_field` entry | source-verified |
| Reachable | inventory + machine + operator | `spray_field` requires product_id and rate_l_ac | - | - | activation enforces certifications | - | `QUEUED` names `order_input` | - | `registry-work-orders.ts:1990-2012` | source-verified |
| Observable | next enabling tool | `enablingTool` on breach | - | - | - | - | `manage_work_windows` or `spray_field` | - | `observability.ts:2903` | source-verified |

## Trace

- `get_observation` is the round-level projection of fields, work orders,
  alerts, deadlines, notices and the work-window state; it is registered
  first in `observeToolEntries` and available in every phase
  (`observe.ts:315`; `lat.md/tools.md#Observations`).
- `get_field_status` (`observability.ts:500`) and `get_spray_stop_status`
  (`observability.ts:2825`) are read-only `observe` entries at orders 1.5 and
  1.96. Both are in `observabilityToolEntries` (`observability.ts:2912`), so
  `TOOL_REGISTRY` exposure is a single registration each with no shadow
  entry.
- `get_spray_stop_status` resolves the field, calls
  `assessWorkWindow(state, field.trafficable)`, formats the supplied cutoff
  with `formatSprayStopRule`, and - only when the invocation context carries
  a seed - compares it to `weatherForSprayStop` for the requested
  completion day (default today). With no seed it reports
  `{breached:false}` rather than guessing (`observability.ts:2864-2874`).
- `scout_field` is a `field_work` mutation in `M/A/E`; the spray booking
  description says fresh scouting below the economic threshold or extreme
  same-mode resistance refuses the booking, so scouting is a real
  prerequisite, not advice.
- Trafficability, wind and rain are visible before booking through the work
  window and the stop check. Inventory and qualified operators are visible
  through observation and the `QUEUED` result that names `order_input`.

## Friction

- The stop check takes `fieldId`, `completionDay` and a raw `stopRule`
  (`observability.ts:2834`). It accepts no `orderId`, and a work order's
  `effectData.stopRule` is not read back by any observability entry, so the
  agent must re-enter the exact cutoff to test its own ticket. A mismatch
  between the tested and booked cutoff is silent.
- Neighbour distances, sensitive-neighbour identity and the buffer actually
  used by drift geometry are not published by this tool; only the work
  window and the breach reasons are.

No finding above Low is assigned to this stage; the friction is folded into
SP-05/SP-06 in `findings-and-fixes.md`.
