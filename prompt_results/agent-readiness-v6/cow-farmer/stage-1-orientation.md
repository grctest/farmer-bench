# Stage 1 — Orientation

**Question:** Can the agent see calving dates, lactation stage, care-due reasons, feed cover, manure standing and the next enabling tool?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `get_herd_status` registered | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | source-verified | Pass |
| `get_herd_health_status` registered | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` | source-verified | Pass |
| `get_advanced_reproduction_status` registered | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | source-verified | Pass |
| `manage_forage status` registered | `src/farmbench/tools/registry-work-order-forage.ts` | source-verified | Pass |
| `get_mmp_status` registered | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` | source-verified | Pass |
| `get_profit_levers` registered | `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified | Pass |
| Care-due, deadlines and enabling tools published | `src/farmbench/engine/observe.ts#buildObservation` line 2280; `src/farmbench/engine/observe-alerts.ts#namedDeadlines` line 408 | source-verified | Pass |

## Trace

- **Public tools:** the six named status reads plus `get_observation` and `get_action_capacity`.
- **Schema:** read-only tools use phase `*`; paginated herd status caps at 25 rows per call (`lat.md/tool-catalog.md#Observation and memory`).
- **Handler:** foundation/herd-health/reproduction status readers; no mutation.
- **Observation:** `HerdCareObservation` (`observe.ts:1154`), `namedDeadlines` (60-day horizon in `observe-alerts.ts:146`), notices and opportunities with `tool`/`requires`.
- **Settlement:** none.

## What works

A cattle agent can see the reproduction and health state it needs, plus a 14-day payable/cash runway in observation. Forage status reports cover days through `forageCoverDays` (`engine/forage.ts:1133`), and manure status is a registered read.

## What is broken or missing

Manure standing, feed cover and herd care live in three different tools; no single observation merges them into a "today's cattle decisions" view. `get_dairy_status`, `cool_tank` and `service_cooler` are **actions of `manage_dairy`**, not standalone tools (see stage 5). An agent that searches for standalone names will find nothing.

## Fix

Add a `cattleReadiness` projection to `buildObservation` merging due health tasks, `forageCoverDays`, `mmpCadenceView` (`engine/manure-storage.ts:1025`) and dairy tank state, each with an enabling tool.

## Regression scenarios

- **Positive:** a dairy herd with a low tank temperature and a due health task produces two alerts naming `manage_dairy action:cool_tank` and `schedule_health_programme`.
- **Negative:** a beef-only farm produces no dairy-tank alerts and no MM P fee deadline if the animal-unit threshold is unmet (`MMP_ANIMAL_UNIT_THRESHOLD = 500`).
