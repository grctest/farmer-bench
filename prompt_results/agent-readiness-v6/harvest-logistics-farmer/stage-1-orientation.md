# Stage 1 - Orientation

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Source of truth |
|---|---|---|---|
| `get_field_status` | `*` | `src/farmbench/tools/registry/observability.ts:500` | stand/stage, trafficability context, harvest moisture, field history, `strawFate` display (`observe-views.ts:2854`) |
| `get_action_capacity` | `*` | `src/farmbench/tools/registry/scheduler.ts:192` | state-derived capacity from delivered fleet and employed crew (`src/farmbench/engine/scheduler/capacity.ts:355-430`) |
| `get_machinery_status` | `*` | `src/farmbench/tools/registry/machinery.ts:655` | machine condition, delivery, grounding |
| `get_contractor_market` | `*` | `machinery.ts:1957` | regional week quotes (`contractorWeekQuote`) and capacity |
| `manage_harvest action=status` | `M/A/E` | `src/farmbench/tools/registry/harvest-logistics.ts:26` | carts, crews, straw fates and alerts (`harvest-logistics.ts:110-130`) |

All are read-only or status-only; `manage_harvest` status returns the records
without mutation (`registry/harvest-logistics.ts:110-130`).

## What is real versus advisory

- Scheduler slots are derived from the delivered, serviceable fleet and
  payroll crew (`capacity.ts:355-430`), not from harvest-logistics records.
- Cart and crew records are advisory: `harvestLogisticsAlerts` is merged into
  the observation (`observe-views.ts:4438`), and nothing else reads them.
- Contractor market quotes are seed-derived and agent-visible without exposing
  the seed (`contractor-capacity.ts:311-338`).

## Stage verdict

**Partially functional.** Orientation is complete and truthful, but it also
reveals the core weakness: the logistics records it displays do not consume
capacity.
